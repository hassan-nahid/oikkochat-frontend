/* eslint-disable @typescript-eslint/no-explicit-any */
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import api from '../../config/api';
import type { ChatState, IMessage } from '../../types';

const initialState: ChatState = {
  conversations: [],
  messages: {},
  activeConversation: null,
  onlineUsers: [],
  typingUsers: {},
  loading: false,
  error: null,
};

// Async thunks
export const fetchConversations = createAsyncThunk(
  'chat/fetchConversations',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('/message/conversations');
      return response.data.data;
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch conversations');
    }
  }
);

export const fetchMessages = createAsyncThunk(
  'chat/fetchMessages',
  async (otherUserId: string, { rejectWithValue }) => {
    try {
      const response = await api.get(`/message/${otherUserId}`);
      return { otherUserId, messages: response.data.data };
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch messages');
    }
  }
);

export const sendMessage = createAsyncThunk(
  'chat/sendMessage',
  async ({ receiverId, content }: { receiverId: string; content: string }, { rejectWithValue }) => {
    try {
      const response = await api.post('/message/send', { receiverId, content });
      return response.data.data;
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      return rejectWithValue(err.response?.data?.message || 'Failed to send message');
    }
  }
);

export const markAsRead = createAsyncThunk(
  'chat/markAsRead',
  async (conversationId: string, { rejectWithValue }) => {
    try {
      const response = await api.post('/message/mark-read', { conversationId });
      return { conversationId, data: response.data.data };
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      return rejectWithValue(err.response?.data?.message || 'Failed to mark as read');
    }
  }
);

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setActiveConversation: (state, action: PayloadAction<string | null>) => {
      state.activeConversation = action.payload;
    },
    // Add an optimistic message immediately when user starts sending (temporary id)
    addOptimisticMessage: (state, action: PayloadAction<any>) => {
      const message = action.payload;
      const conversationKey = message.receiverId;

      if (!state.messages[conversationKey]) {
        state.messages[conversationKey] = [];
      }
      state.messages[conversationKey].push(message);
    },
    // Replace a temporary optimistic message with the server-confirmed message
    reconcileMessage: (state, action: PayloadAction<{ tempId: string; message: any }>) => {
      const { tempId, message } = action.payload;
      const conversationKey = message.receiverId || message.receiver || (message.senderId === state.activeConversation ? message.senderId : message.receiverId);

      if (!state.messages[conversationKey]) {
        state.messages[conversationKey] = [];
      }

      const idx = state.messages[conversationKey].findIndex(m => m._id === tempId);
      const normalizedMessage = {
        ...message,
        senderId: typeof message.sender === 'object' && message.sender?._id ? message.sender._id : (message.senderId || message.sender),
        receiverId: typeof message.receiver === 'object' && message.receiver?._id ? message.receiver._id : (message.receiverId || message.receiver),
      };

      if (idx !== -1) {
        state.messages[conversationKey][idx] = normalizedMessage;
      } else {
        state.messages[conversationKey].push(normalizedMessage);
      }
    },
    // Mark an optimistic message as failed
    markMessageFailed: (state, action: PayloadAction<{ tempId: string; conversationId: string }>) => {
      const { tempId, conversationId } = action.payload;
      if (!state.messages[conversationId]) return;
      const msg = state.messages[conversationId].find(m => m._id === tempId);
      if (msg) {
        msg.status = 'failed';
      }
    },
    addMessage: (state, action: PayloadAction<IMessage>) => {
      const message = action.payload;
      const conversationKey = message.receiverId;
      
      if (!state.messages[conversationKey]) {
        state.messages[conversationKey] = [];
      }
      state.messages[conversationKey].push(message);
    },
    receiveMessage: (state, action: PayloadAction<any>) => {
      const message = action.payload;
      
      // Handle both populated (sender as object) and unpopulated (senderId as string) formats
      const senderId = typeof message.sender === 'object' && message.sender?._id 
        ? message.sender._id 
        : (message.senderId || message.sender);
      const receiverId = typeof message.receiver === 'object' && message.receiver?._id
        ? message.receiver._id
        : (message.receiverId || message.receiver);
      
      // The senderId is the person who sent it (the friend)
      // We want to add it to that friend's conversation
      const conversationKey = senderId;
      
      if (!state.messages[conversationKey]) {
        state.messages[conversationKey] = [];
      }
      
      // Check if message already exists (avoid duplicates)
      const existingMessage = state.messages[conversationKey].find(
        m => m._id === message._id
      );
      
      if (!existingMessage) {
        // Normalize the message format for storage
        const normalizedMessage = {
          ...message,
          senderId,
          receiverId,
          status: message.status ? message.status.toUpperCase() : 'SENT', // Normalize to uppercase
        };
        state.messages[conversationKey].push(normalizedMessage);
      }
      
      // Update conversation
      const conversation = state.conversations.find(c => 
        Array.isArray(c.participants) && c.participants.includes(senderId)
      );
      if (conversation) {
        conversation.lastMessage = message;
        if (state.activeConversation !== senderId) {
          conversation.unreadCount = (conversation.unreadCount || 0) + 1;
        }
      }
    },
    setOnlineUsers: (state, action: PayloadAction<string[]>) => {
      state.onlineUsers = action.payload;
    },
    addOnlineUser: (state, action: PayloadAction<string>) => {
      if (!state.onlineUsers.includes(action.payload)) {
        state.onlineUsers.push(action.payload);
      }
    },
    removeOnlineUser: (state, action: PayloadAction<string>) => {
      state.onlineUsers = state.onlineUsers.filter(id => id !== action.payload);
    },
    setTyping: (state, action: PayloadAction<{ userId: string; isTyping: boolean }>) => {
      state.typingUsers[action.payload.userId] = action.payload.isTyping;
    },
    updateMessagesReadStatus: (state, action: PayloadAction<{ conversationId: string; readBy: string }>) => {
      // The 'readBy' user has read the messages
      // readBy is the person who READ the messages (receiver)
      // We need to mark messages sent TO readBy as 'read'
      // Messages are stored in state.messages[otherUserId]
      
      const { readBy } = action.payload;
      
     
      
      // The messages with readBy are stored in state.messages[readBy]
      if (state.messages[readBy]) {
        let updatedCount = 0;
        const beforeUpdate = state.messages[readBy].map(m => ({id: m._id, status: m.status, senderId: m.senderId, receiverId: m.receiverId}));
        
        state.messages[readBy] = state.messages[readBy].map(msg => {
          // Mark messages as read where receiverId === readBy (messages TO the person who read them)
          // These are messages the current user SENT to readBy
          const normalizedStatus = msg.status?.toUpperCase();
          if (msg.receiverId === readBy && normalizedStatus !== 'READ') {
            updatedCount++;
            return {
              ...msg,
              status: 'READ' as const
            };
          }
          return msg;
        });
        
        const afterUpdate = state.messages[readBy].map(m => ({id: m._id, status: m.status}));
        console.log(`📊 Before:`, beforeUpdate);
        console.log(`📊 After:`, afterUpdate);
        console.log(`📊 Updated ${updatedCount} messages to read status`);
      } else {
        console.log('⚠️ No messages found for conversation with user:', readBy);
      }
    },
    clearMessages: (state) => {
      state.messages = {};
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch conversations
      .addCase(fetchConversations.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchConversations.fulfilled, (state, action) => {
        state.loading = false;
        state.conversations = action.payload;
      })
      .addCase(fetchConversations.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Fetch messages
      .addCase(fetchMessages.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMessages.fulfilled, (state, action) => {
        state.loading = false;
        // Normalize messages to have senderId and receiverId
        const normalizedMessages = action.payload.messages.map((msg: any) => {
          const senderId = typeof msg.sender === 'object' && msg.sender?._id 
            ? msg.sender._id 
            : (msg.senderId || msg.sender);
          const receiverId = typeof msg.receiver === 'object' && msg.receiver?._id
            ? msg.receiver._id
            : (msg.receiverId || msg.receiver);
          
          return {
            ...msg,
            senderId,
            receiverId,
            status: msg.status ? msg.status.toUpperCase() : 'SENT', // Normalize to uppercase to match backend
          };
        });
        state.messages[action.payload.otherUserId] = normalizedMessages;
      })
      .addCase(fetchMessages.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Send message
      .addCase(sendMessage.fulfilled, (state, action) => {
        const message = action.payload;
        
        // Handle both populated (sender/receiver as object) and unpopulated formats
        const senderId = typeof message.sender === 'object' && message.sender?._id 
          ? message.sender._id 
          : (message.senderId || message.sender);
        const receiverId = typeof message.receiver === 'object' && message.receiver?._id
          ? message.receiver._id
          : (message.receiverId || message.receiver);
        
        // For sent messages, use receiverId as the conversation key
        const conversationKey = receiverId;
        
        if (!state.messages[conversationKey]) {
          state.messages[conversationKey] = [];
        }
        
        // Normalize the message format for storage
        const normalizedMessage = {
          ...message,
          senderId,
          receiverId,
        };
        
        state.messages[conversationKey].push(normalizedMessage);
      })
      // Mark as read
      .addCase(markAsRead.fulfilled, (state, action) => {
        const conversation = state.conversations.find(c => c._id === action.payload.conversationId);
        if (conversation) {
          conversation.unreadCount = 0;
        }
      });
  },
});

export const {
  setActiveConversation,
  addMessage,
  addOptimisticMessage,
  reconcileMessage,
  markMessageFailed,
  receiveMessage,
  setOnlineUsers,
  addOnlineUser,
  removeOnlineUser,
  setTyping,
  updateMessagesReadStatus,
  clearMessages,
} = chatSlice.actions;

export default chatSlice.reducer;
