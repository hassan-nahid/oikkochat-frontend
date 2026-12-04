/* eslint-disable @typescript-eslint/no-explicit-any */
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import api from '../../config/api';
import type { ChatState, IConversation, IMessage } from '../../types';

const CONVERSATIONS_CACHE_KEY = 'oikko_cached_conversations';

function loadCachedConversations(): IConversation[] {
  try {
    const raw = localStorage.getItem(CONVERSATIONS_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCachedConversations(conversations: IConversation[]) {
  try {
    localStorage.setItem(CONVERSATIONS_CACHE_KEY, JSON.stringify(conversations.slice(0, 40)));
  } catch {
    // Ignore storage quota errors
  }
}

const initialState: ChatState = {
  conversations: loadCachedConversations(),
  messages: {},
  activeConversation: null,
  activeConversationType: 'direct',
  onlineUsers: [],
  typingUsers: {},
  loading: false,
  error: null,
};

function normalizeMessage(message: any): IMessage {
  const senderId =
    typeof message.sender === 'object' && message.sender?._id
      ? message.sender._id
      : message.senderId || message.sender || '';
  const receiverId =
    typeof message.receiver === 'object' && message.receiver?._id
      ? message.receiver._id
      : message.receiverId || message.receiver;

  return {
    ...message,
    senderId,
    receiverId,
    status: message.status ? String(message.status).toUpperCase() : 'SENT',
  };
}

// Async thunks
export const fetchConversations = createAsyncThunk(
  'chat/fetchConversations',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('/conversation');
      return response.data.data as IConversation[];
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch conversations');
    }
  }
);

export const fetchMessages = createAsyncThunk(
  'chat/fetchMessages',
  async (
    arg: string | { key: string; conversationId?: string; otherUserId?: string; page?: number },
    { rejectWithValue }
  ) => {
    try {
      const isObj = typeof arg === 'object';
      const key = isObj ? arg.key : arg;
      const page = isObj && arg.page ? arg.page : 1;
      const baseUrl =
        isObj && arg.conversationId
          ? `/message/conversation/${arg.conversationId}`
          : `/message/${isObj ? arg.otherUserId || key : key}`;

      const response = await api.get(`${baseUrl}?page=${page}&limit=50`);
      return {
        key,
        page,
        messages: response.data.data as IMessage[],
        meta: response.data.meta as { page: number; limit: number; total: number; totalPage: number } | undefined,
      };
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch messages');
    }
  }
);

export const sendMessage = createAsyncThunk(
  'chat/sendMessage',
  async (
    payload: {
      receiverId?: string;
      conversationId?: string;
      content: string;
      replyTo?: string;
      isEncrypted?: boolean;
      encryption?: { iv: string; keyVersion?: number; algorithm?: string };
    },
    { rejectWithValue }
  ) => {
    try {
      const response = await api.post('/message/send', payload);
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
    setActiveConversation: (
      state,
      action: PayloadAction<string | null | { id: string | null; type?: 'direct' | 'group' }>
    ) => {
      if (action.payload && typeof action.payload === 'object') {
        state.activeConversation = action.payload.id;
        state.activeConversationType = action.payload.type || 'direct';
      } else {
        state.activeConversation = action.payload;
      }
    },
    upsertConversation: (state, action: PayloadAction<IConversation>) => {
      const idx = state.conversations.findIndex((c) => c._id === action.payload._id);
      if (idx !== -1) {
        state.conversations[idx] = action.payload;
      } else {
        state.conversations.unshift(action.payload);
      }
      saveCachedConversations(state.conversations);
    },
    updateConversationPreview: (
      state,
      action: PayloadAction<{
        conversationId: string;
        message: IMessage;
        incrementUnread?: boolean;
      }>
    ) => {
      const { conversationId, message, incrementUnread } = action.payload;
      const idx = state.conversations.findIndex((c) => c._id === conversationId);
      if (idx === -1) return;

      const conv = state.conversations[idx];
      conv.lastMessage = message;
      conv.lastMessageAt = message.createdAt || new Date().toISOString();
      if (incrementUnread) {
        conv.unreadCount = (conv.unreadCount || 0) + 1;
      }

      // Move updated conversation to the top of the list
      if (idx > 0) {
        state.conversations.splice(idx, 1);
        state.conversations.unshift(conv);
      }
      saveCachedConversations(state.conversations);
    },
    removeConversation: (state, action: PayloadAction<string>) => {
      state.conversations = state.conversations.filter((c) => c._id !== action.payload);
      if (state.activeConversation === action.payload) {
        state.activeConversation = null;
      }
    },
    addOptimisticMessage: (state, action: PayloadAction<{ key: string; message: IMessage }>) => {
      const { key, message } = action.payload;
      if (!state.messages[key]) state.messages[key] = [];
      state.messages[key].push(message);
    },
    reconcileMessage: (
      state,
      action: PayloadAction<{ key: string; tempId: string; message: any }>
    ) => {
      const { key, tempId, message } = action.payload;
      if (!state.messages[key]) state.messages[key] = [];

      const normalized = normalizeMessage(message);
      const idx = state.messages[key].findIndex((m) => m._id === tempId);
      if (idx !== -1) {
        state.messages[key][idx] = {
          ...normalized,
          decryptedContent: state.messages[key][idx].decryptedContent || normalized.decryptedContent,
        };
      } else if (!state.messages[key].some((m) => m._id === normalized._id)) {
        state.messages[key].push(normalized);
      }
    },
    markMessageFailed: (state, action: PayloadAction<{ tempId: string; key: string }>) => {
      const list = state.messages[action.payload.key];
      if (!list) return;
      const msg = list.find((m) => m._id === action.payload.tempId);
      if (msg) msg.status = 'failed';
    },
    receiveMessage: (state, action: PayloadAction<{ key: string; message: any }>) => {
      const { key, message } = action.payload;
      if (!state.messages[key]) state.messages[key] = [];
      const normalized = normalizeMessage(message);
      if (!state.messages[key].some((m) => m._id === normalized._id)) {
        state.messages[key].push(normalized);
      }
    },
    updateMessageEdited: (state, action: PayloadAction<{ key: string; message: any }>) => {
      const list = state.messages[action.payload.key];
      if (!list) return;
      const normalized = normalizeMessage(action.payload.message);
      const idx = list.findIndex((m) => m._id === normalized._id);
      if (idx !== -1) {
        list[idx] = { ...list[idx], ...normalized };
      }
    },
    updateMessageReactions: (
      state,
      action: PayloadAction<{ messageId: string; reactions: { emoji: string; userId: string }[] }>
    ) => {
      Object.keys(state.messages).forEach((key) => {
        const msg = state.messages[key].find((m) => m._id === action.payload.messageId);
        if (msg) msg.reactions = action.payload.reactions;
      });
    },
    markMessageDeletedForEveryone: (state, action: PayloadAction<{ messageId: string }>) => {
      Object.keys(state.messages).forEach((key) => {
        const msg = state.messages[key].find((m) => m._id === action.payload.messageId);
        if (msg) {
          msg.isDeletedForEveryone = true;
          msg.isDeleted = true;
          msg.content = '';
          msg.decryptedContent = '';
          msg.fileUrl = undefined;
        }
      });
    },
    updateMessagePinned: (
      state,
      action: PayloadAction<{ messageId: string; isPinned: boolean }>
    ) => {
      Object.keys(state.messages).forEach((key) => {
        const msg = state.messages[key].find((m) => m._id === action.payload.messageId);
        if (msg) {
          msg.isPinned = action.payload.isPinned;
        }
      });
    },
    updateMessageStatus: (
      state,
      action: PayloadAction<{ messageId: string; status: string }>
    ) => {
      const normalizedStatus = action.payload.status.toUpperCase() as IMessage['status'];
      Object.keys(state.messages).forEach((key) => {
        const msg = state.messages[key].find((m) => m._id === action.payload.messageId);
        if (msg) msg.status = normalizedStatus;
      });
    },
    markConversationMessagesAsRead: (
      state,
      action: PayloadAction<{ conversationKey?: string; conversationId?: string; readBy?: string }>
    ) => {
      const { conversationKey, conversationId, readBy } = action.payload;
      const keysToUpdate = new Set<string>();
      if (conversationKey) keysToUpdate.add(conversationKey);
      if (conversationId) keysToUpdate.add(conversationId);
      if (readBy) keysToUpdate.add(readBy);

      keysToUpdate.forEach((k) => {
        if (state.messages[k]) {
          state.messages[k].forEach((m) => {
            if (!readBy || m.senderId !== readBy) {
              m.status = 'READ';
            }
          });
        }
      });

      if (conversationId) {
        const conv = state.conversations.find((c) => c._id === conversationId);
        if (conv && !readBy) conv.unreadCount = 0;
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
      state.onlineUsers = state.onlineUsers.filter((id) => id !== action.payload);
    },
    setUserTyping: (
      state,
      action: PayloadAction<{ key: string; userId: string; userName?: string; isTyping: boolean }>
    ) => {
      const { key, userId, userName, isTyping } = action.payload;
      if (isTyping) {
        state.typingUsers[key] = { userId, userName };
      } else {
        delete state.typingUsers[key];
      }
    },
    clearChatError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchConversations.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchConversations.fulfilled, (state, action) => {
        state.loading = false;
        state.conversations = action.payload || [];
        saveCachedConversations(state.conversations);
      })
      .addCase(fetchConversations.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(fetchMessages.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchMessages.fulfilled, (state, action) => {
        state.loading = false;
        const { key, messages, page } = action.payload;
        const normalized = (messages || []).map(normalizeMessage);
        if (page > 1 && state.messages[key]) {
          const existingIds = new Set(state.messages[key].map((m) => m._id));
          const uniqueOlder = normalized.filter((m) => !existingIds.has(m._id));
          state.messages[key] = [...uniqueOlder, ...state.messages[key]];
        } else {
          state.messages[key] = normalized;
        }
      })
      .addCase(fetchMessages.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const {
  setActiveConversation,
  upsertConversation,
  updateConversationPreview,
  removeConversation,
  addOptimisticMessage,
  reconcileMessage,
  markMessageFailed,
  receiveMessage,
  updateMessageEdited,
  updateMessageReactions,
  markMessageDeletedForEveryone,
  updateMessagePinned,
  updateMessageStatus,
  markConversationMessagesAsRead,
  setOnlineUsers,
  addOnlineUser,
  removeOnlineUser,
  setUserTyping,
  clearChatError,
} = chatSlice.actions;

export default chatSlice.reducer;
