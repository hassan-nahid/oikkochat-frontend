import { useEffect, useState, useRef } from 'react';
import { useAppDispatch, useAppSelector } from '../hooks/useRedux';
import { useNavigate } from 'react-router';
import {
  fetchConversations,
  fetchMessages,
  sendMessage,
  markAsRead,
  setActiveConversation,
  receiveMessage,
  setOnlineUsers,
  addOnlineUser,
  removeOnlineUser,
  updateMessagesReadStatus,
  addOptimisticMessage,
  reconcileMessage,
  markMessageFailed,
  setTyping,
} from '../store/slices/chatSlice';
import { updateFriendOnlineStatus, getOnlineFriends } from '../store/slices/friendsSlice';
import { toast } from 'sonner';
import { getMe } from '../store/slices/authSlice';
import { getSocket } from '../config/socket';
import { Send, Search, UserPlus, MoreVertical, Loader2, MessageCircle, Paperclip, Image as ImageIcon, X } from 'lucide-react';
import { Button } from '../components/ui/button';
import FriendsList from '../components/FriendsList';
import AddFriendModal from '../components/AddFriendModal';
import { FriendRequestsPanel } from '../components/FriendRequestsPanel';
import FriendProfileModal from '../components/FriendProfileModal';
import type { IMessage } from '../types';

export default function Chat() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);
  const { conversations, messages, activeConversation, onlineUsers, typingUsers, loading } = useAppSelector((state) => state.chat);
  const { friends } = useAppSelector((state) => state.friends);
  const [messageInput, setMessageInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddFriendModalOpen, setIsAddFriendModalOpen] = useState(false);
  const [isFriendProfileOpen, setIsFriendProfileOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    // Fetch conversations
    dispatch(fetchConversations());

    // Initialize socket listeners
    const socket = getSocket();

    
    if (socket) {
      // Debug: Log ALL socket events
      socket.onAny((eventName, ...args) => {
        console.log(`🔔 Socket event received: ${eventName}`, args);
      });

      // Listen for new messages from others
      socket.on('new-message', (message: IMessage) => {

        dispatch(receiveMessage(message));
      });

      // Listen for message sent confirmation
      socket.on('message-sent', (message: IMessage) => {
        console.log('✅ MESSAGE SENT CONFIRMATION:', message);
        // Message already added optimistically, just update if needed
      });

      // Listen for message status updates
      socket.on('message-status-update', (data: { messageId: string; status: string }) => {
        console.log('📬 Message status update:', data);
        // Update message status in state
      });

      // Listen for messages read
      socket.on('messages-read', (data: { conversationId: string; readBy: string }) => {
        console.log('👁️ Messages read event received:', {
          conversationId: data.conversationId,
          readBy: data.readBy,
          currentMessages: messages[activeConversation || '']?.map(m => ({ 
            id: m._id, 
            status: m.status, 
            senderId: m.senderId, 
            receiverId: m.receiverId 
          }))
        });
        // Update read status for messages in this conversation read by the other user
        dispatch(updateMessagesReadStatus({ conversationId: data.conversationId, readBy: data.readBy }));
      });

      // Listen for online users list
      socket.on('online-friends-list', (data: { onlineFriends: string[] }) => {
        dispatch(setOnlineUsers(data.onlineFriends));
      });

      // Listen for user online
      socket.on('user-online', (data: { userId: string }) => {
        dispatch(addOnlineUser(data.userId));
        dispatch(updateFriendOnlineStatus({ userId: data.userId, isOnline: true }));
      });

      // Listen for user offline
      socket.on('user-offline', (data: { userId: string }) => {
        dispatch(removeOnlineUser(data.userId));
        dispatch(updateFriendOnlineStatus({ userId: data.userId, isOnline: false }));
      });

      // Listen for typing
      socket.on('user-typing', (data: { userId: string }) => {
        dispatch(setTyping({ userId: data.userId, isTyping: true }));
      });

      // Listen for stop typing
      socket.on('user-stop-typing', (data: { userId: string }) => {
        dispatch(setTyping({ userId: data.userId, isTyping: false }));
      });

      // Listen for friend request sent (by you)
      socket.on('friend-request-sent', () => {
        // Refetch user data to update sent requests list
        dispatch(getMe());
        dispatch(fetchConversations());
      });

      // Listen for friend request received
      socket.on('friend-request-received', () => {
        // Refetch user data to update friend requests
        dispatch(getMe());
        dispatch(fetchConversations());
        dispatch(getOnlineFriends());
      });

      // Listen for friend request accepted
      socket.on('friend-request-accepted', () => {
        // Refetch user data to update friends list
        dispatch(getMe());
        // Refetch conversations to show new friend
        dispatch(fetchConversations());
        // Refetch online friends
        dispatch(getOnlineFriends());
      });

      // Listen for friend added
      socket.on('friend-added', () => {
        // Refetch user data
        dispatch(getMe());
        // Refetch conversations
        dispatch(fetchConversations());
        // Refetch online friends
        dispatch(getOnlineFriends());
      });

      // Listen for friend removed
      socket.on('friend-removed', () => {
        // Refetch user data to update friends list
        dispatch(getMe());
        // Refetch conversations
        dispatch(fetchConversations());
      });

      // Listen for user blocked
      socket.on('user-blocked', () => {
        // Refetch user data to update blocked list
        dispatch(getMe());
        // Refetch conversations
        dispatch(fetchConversations());
      });
    }

    return () => {
      if (socket) {
        socket.offAny(); // Remove the catch-all listener
        socket.off('new-message');
        socket.off('message-sent');
        socket.off('message-status-update');
        socket.off('messages-read');
        socket.off('online-friends-list');
        socket.off('user-online');
        socket.off('user-offline');
        socket.off('user-typing');
        socket.off('user-stop-typing');
        socket.off('friend-request-sent');
        socket.off('friend-request-received');
        socket.off('friend-request-accepted');
        socket.off('friend-added');
        socket.off('friend-removed');
        socket.off('user-blocked');
      }
    };
  }, [isAuthenticated, navigate, dispatch]);

  useEffect(() => {
    if (activeConversation) {
      dispatch(fetchMessages(activeConversation));
      
      // Find conversation to get conversationId and mark messages as read
      const conversation = conversations.find(c => 
        Array.isArray(c.participants) && c.participants.includes(activeConversation)
      );
      
      if (conversation && conversation.unreadCount > 0) {
        dispatch(markAsRead(conversation._id));
      }
    }
  }, [activeConversation, dispatch, conversations]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, activeConversation]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!messageInput.trim() && !selectedFile) || !activeConversation || isSending) return;

    setIsSending(true);

    if (selectedFile) {
      // Send file with progress
      const tempId = `tmp-${Date.now()}`;
      const optimisticMessage = {
        _id: tempId,
        senderId: user?._id,
        receiverId: activeConversation,
        messageType: selectedFile.type.startsWith('image/') ? 'IMAGE' : 'FILE',
        fileUrl: filePreview || '',
        fileName: selectedFile.name,
        fileSize: selectedFile.size,
        status: 'sending',
        createdAt: new Date().toISOString(),
      };

      // Add optimistically to UI
      dispatch(addOptimisticMessage(optimisticMessage));

      // Upload file
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('receiverId', activeConversation);
      formData.append('messageType', selectedFile.type.startsWith('image/') ? 'IMAGE' : 'FILE');

      try {
        setUploadProgress(10);
        const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';
        const response = await fetch(`${apiBaseUrl}/message/send-file`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
          },
          body: formData,
        });

        setUploadProgress(100);

        if (response.ok) {
          const data = await response.json();
          // Replace optimistic message with server-confirmed message
          dispatch(reconcileMessage({ tempId, message: data.data }));
          setSelectedFile(null);
          setFilePreview(null);
          setUploadProgress(0);
        } else {
          // Mark as failed
          const errorData = await response.json();
          toast.error(errorData.message || 'Failed to upload file');
          dispatch(markMessageFailed({ tempId, conversationId: activeConversation }));
          setUploadProgress(0);
        }
      } catch (error: unknown) {
        console.error('Failed to send file:', error);
        const err = error as { response?: { data?: { message?: string } } };
        const errorMessage = err?.response?.data?.message || 'Failed to upload file. Please try again.';
        toast.error(errorMessage);
        dispatch(markMessageFailed({ tempId, conversationId: activeConversation }));
        setUploadProgress(0);
      } finally {
        setIsSending(false);
      }
    } else if (messageInput.trim()) {
      // Send text message with optimistic UI
      const messageContent = messageInput.trim();
      const tempId = `tmp-${Date.now()}`;
      
      const optimisticMessage = {
        _id: tempId,
        senderId: user?._id,
        receiverId: activeConversation,
        messageType: 'TEXT',
        content: messageContent,
        status: 'sending',
        createdAt: new Date().toISOString(),
      };

      // Add optimistically
      dispatch(addOptimisticMessage(optimisticMessage));
      setMessageInput('');

      try {
        const result = await dispatch(sendMessage({
          receiverId: activeConversation,
          content: messageContent,
        })).unwrap();

        // Replace with server message
        dispatch(reconcileMessage({ tempId, message: result }));
      } catch (error) {
        console.error('Failed to send message:', error);
        dispatch(markMessageFailed({ tempId, conversationId: activeConversation }));
      } finally {
        setIsSending(false);
      }
    }

    // Stop typing
    const socket = getSocket();
    if (socket) {
      socket.emit('stop-typing', { receiverId: activeConversation });
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      
      // Create preview for images
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setFilePreview(reader.result as string);
        };
        reader.readAsDataURL(file);
      } else {
        setFilePreview(null);
      }
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setFilePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMessageInput(e.target.value);

    if (!activeConversation) return;

    const socket = getSocket();
    if (socket) {
      socket.emit('typing', { receiverId: activeConversation });

      // Clear existing timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      // Set new timeout to stop typing after 2 seconds
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit('stop-typing', { receiverId: activeConversation });
      }, 2000);
    }
  };

  const handleConversationClick = (userId: string) => {
    dispatch(setActiveConversation(userId));
  };

  const activeMessages = activeConversation ? messages[activeConversation] || [] : [];
  const isActiveUserOnline = activeConversation ? onlineUsers.includes(activeConversation) : false;
  const isActiveUserTyping = activeConversation ? typingUsers[activeConversation] : false;

  // Find active conversation user details (safely check participants)
  const activeUser = conversations.find((conv) => {
    return Array.isArray(conv?.participants) && activeConversation
      ? conv.participants.includes(activeConversation)
      : false;
  });

  return (
    <div className="flex h-[calc(100vh-4rem)] bg-gray-50">
      {/* Sidebar - hidden on mobile when conversation is active */}
      <div className={`${activeConversation ? 'hidden md:flex' : 'flex'} w-full md:w-80 bg-white border-r flex-col`}>
        {/* Search Header */}
        <div className="p-4 border-b">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <Button
            className="w-full mt-3"
            onClick={() => setIsAddFriendModalOpen(true)}
          >
            <UserPlus className="h-4 w-4 mr-2" />
            Add Friend
          </Button>
        </div>

        {/* Friend Requests Panel */}
        <FriendRequestsPanel />

        {/* Conversations List */}
        <div className="flex-1 overflow-y-auto">
          <FriendsList
            onConversationClick={handleConversationClick}
            activeConversation={activeConversation}
            searchQuery={searchQuery}
          />
        </div>
      </div>

      {/* Chat Area - full width on mobile, flex-1 on desktop */}
      <div className={`${activeConversation ? 'flex' : 'hidden md:flex'} flex-1 flex-col`}>
        {activeConversation ? (
          <>
            {/* Chat Header */}
            <div className="bg-white border-b px-4 md:px-6 py-3 md:py-4 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                {/* Back button for mobile */}
                <button
                  onClick={() => dispatch(setActiveConversation(null))}
                  className="md:hidden p-2 hover:bg-gray-100 rounded-full"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <div className="relative">
                  { /* Use friend info if available */ }
                  {friends && friends.length > 0 && friends.find(f => f._id === activeConversation) ? (
                    (() => {
                      const af = friends.find(f => f._id === activeConversation);
                      return af?.picture ? (
                        <img src={af.picture} alt={af.name} className="h-8 w-8 md:h-10 md:w-10 rounded-full object-cover" />
                      ) : (
                        <div className="h-8 w-8 md:h-10 md:w-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold text-sm">
                          {af?.name?.charAt(0).toUpperCase() || 'U'}
                        </div>
                      );
                    })()
                  ) : (
                    <div className="h-8 w-8 md:h-10 md:w-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold text-sm">
                      {activeUser?.participants[0]?.charAt(0).toUpperCase() || 'U'}
                    </div>
                  )}
                  {isActiveUserOnline && (
                    <div className="absolute bottom-0 right-0 h-2 w-2 md:h-3 md:w-3 bg-green-500 border-2 border-white rounded-full"></div>
                  )}
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 text-sm md:text-base">
                    {friends && friends.length > 0 && friends.find(f => f._id === activeConversation)
                      ? friends.find(f => f._id === activeConversation)?.name
                      : activeConversation}
                  </h3>
                  <p className="text-xs md:text-sm text-gray-500">
                    {isActiveUserTyping ? 'typing...' : isActiveUserOnline ? 'Online' : 'Offline'}
                  </p>
                  {/* <p className="text-xs text-gray-400">{activeConversation}</p> */}
                </div>
              </div>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => setIsFriendProfileOpen(true)}
                title="View friend profile"
              >
                <MoreVertical className="h-5 w-5" />
              </Button>
            </div>

            {/* Messages Area */}
            <div 
              className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4"
              onClick={() => {
                // Mark messages as read when user clicks in the chat area
                if (activeConversation) {
                  const conversation = conversations.find(c => 
                    Array.isArray(c.participants) && c.participants.includes(activeConversation)
                  );
                  
                  if (conversation && conversation.unreadCount > 0) {
                    console.log('📖 Marking messages as read on chat area click');
                    dispatch(markAsRead(conversation._id));
                  }
                }
              }}
            >
              {loading ? (
                <div className="flex items-center justify-center h-full">
                  <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                </div>
              ) : activeMessages.length === 0 ? (
                <div className="flex items-center justify-center h-full text-gray-500">
                  No messages yet. Start the conversation!
                </div>
              ) : (
                <>
                  {activeMessages.map((message, index) => {
                    const isSentByMe = message.senderId === user?._id;
                    
                    // Debug: Log message alignment
                    if (index === 0) {
                      console.log('👤 Current user ID:', user?._id);
                      console.log('💬 First message senderId:', message.senderId);
                      console.log('📍 Is sent by me?', isSentByMe);
                    }
                    
                    const showDate = index === 0 || 
                      new Date(activeMessages[index - 1].createdAt).toDateString() !== 
                      new Date(message.createdAt).toDateString();
                    
                    const messageDate = new Date(message.createdAt);
                    const today = new Date();
                    const isToday = messageDate.toDateString() === today.toDateString();
                    const isYesterday = new Date(today.setDate(today.getDate() - 1)).toDateString() === messageDate.toDateString();
                    
                    let dateLabel = '';
                    if (showDate) {
                      if (isToday) dateLabel = 'Today';
                      else if (isYesterday) dateLabel = 'Yesterday';
                      else dateLabel = messageDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                    }

                    return (
                      <div key={message._id}>
                        {/* Date separator */}
                        {showDate && (
                          <div className="flex items-center justify-center my-4">
                            <div className="bg-gray-200 text-gray-600 text-xs px-3 py-1 rounded-full">
                              {dateLabel}
                            </div>
                          </div>
                        )}
                        
                        {/* Message bubble */}
                        <div className={`flex ${isSentByMe ? 'justify-end' : 'justify-start'}`}>
                          <div className={`flex flex-col ${isSentByMe ? 'items-end' : 'items-start'} max-w-md`}>
                            {/* Sender name - show for both sent and received */}
                            <span className={`text-xs font-semibold mb-1 ${isSentByMe ? 'mr-2' : 'ml-2'} ${
                              isSentByMe ? 'text-blue-600' : 'text-gray-700'
                            }`}>
                              {isSentByMe ? (
                                'You'
                              ) : (
                                /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
                                (message as any).sender?.name || 'Friend'
                              )}
                            </span>
                            
                            <div
                              className={`px-4 py-2 rounded-lg ${
                                isSentByMe
                                  ? 'bg-blue-600 text-white rounded-br-none'
                                  : 'bg-gray-200 text-gray-900 rounded-bl-none'
                              }`}
                            >
                              {/* Image Message */}
                              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                              {((message as any).messageType === 'IMAGE' || message.type === 'image') && message.fileUrl && (
                                <div className="mb-2">
                                  <img
                                    src={message.fileUrl}
                                    alt="Shared image"
                                    className="max-w-xs max-h-96 rounded-lg cursor-pointer hover:opacity-90"
                                    onClick={() => window.open(message.fileUrl, '_blank')}
                                  />
                                </div>
                              )}
                              
                              {/* Video Message */}
                              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                              {((message as any).messageType === 'VIDEO' || message.type === 'video') && message.fileUrl && (
                                <div className="mb-2">
                                  <video
                                    controls
                                    className="max-w-xs max-h-96 rounded-lg"
                                    src={message.fileUrl}
                                  >
                                    Your browser does not support the video tag.
                                  </video>
                                </div>
                              )}
                              
                              {/* File Message */}
                              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                              {((message as any).messageType === 'FILE' || message.type === 'file' || 
                                /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
                                (message as any).messageType === 'AUDIO' || message.type === 'audio') && message.fileUrl && (
                                <div className={`flex items-center space-x-2 p-3 rounded ${
                                  isSentByMe ? 'bg-blue-700' : 'bg-gray-300'
                                }`}>
                                  <Paperclip className="h-5 w-5" />
                                  <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium truncate">
                                      {message.fileName || 'Download file'}
                                    </p>
                                    <a
                                      href={message.fileUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className={`text-xs underline hover:no-underline ${
                                        isSentByMe ? 'text-blue-100' : 'text-blue-600'
                                      }`}
                                    >
                                      Download
                                    </a>
                                  </div>
                                </div>
                              )}
                              
                              {/* Text Content */}
                              {message.content && (
                                <p className="wrap-break-word">{message.content}</p>
                              )}
                            </div>
                            
                            {/* Timestamp and status */}
                            <div className={`flex items-center space-x-1 mt-1 ${isSentByMe ? 'mr-2' : 'ml-2'}`}>
                              <span className="text-xs text-gray-500">
                                {messageDate.toLocaleTimeString('en-US', {
                                  hour: 'numeric',
                                  minute: '2-digit',
                                  hour12: true
                                })}
                              </span>
                              
                              {/* Status indicators for sent messages */}
                              {isSentByMe && (
                                <span className="text-xs flex items-center gap-1">
                                  {message.status === 'sending' ? (
                                    <>
                                      <Loader2 className="h-3 w-3 animate-spin text-gray-400" />
                                      <span className="text-gray-400">Sending...</span>
                                    </>
                                  ) : message.status === 'failed' ? (
                                    <span className="text-red-500 flex items-center gap-1" title="Failed to send">
                                      ⚠️ Failed
                                    </span>
                                  ) : message.status?.toUpperCase() === 'READ' ? (
                                    <span className="text-blue-500" title="Read">✓✓</span>
                                  ) : message.status?.toUpperCase() === 'DELIVERED' ? (
                                    <span className="text-gray-500" title="Delivered">✓✓</span>
                                  ) : message.status?.toUpperCase() === 'SENT' ? (
                                    <span className="text-gray-400" title="Sent">✓</span>
                                  ) : (
                                    <span className="text-gray-400" title={`Unknown: ${message.status}`}>✓</span>
                                  )}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  
                  {/* Typing indicator */}
                  {isActiveUserTyping && (
                    <div className="flex justify-start">
                      <div className="bg-gray-200 text-gray-900 px-4 py-3 rounded-lg rounded-bl-none">
                        <div className="flex space-x-1">
                          <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                          <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                          <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <div className="bg-white border-t px-3 md:px-6 py-3 md:py-4">
              {/* File Preview with Upload Progress */}
              {selectedFile && (
                <div className="mb-2 md:mb-3 p-2 md:p-3 bg-gray-100 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2 md:space-x-3">
                      {filePreview ? (
                        <img src={filePreview} alt="Preview" className="h-12 w-12 md:h-16 md:w-16 object-cover rounded" />
                      ) : (
                        <Paperclip className="h-6 w-6 md:h-8 md:w-8 text-gray-500" />
                      )}
                      <div>
                        <p className="text-xs md:text-sm font-medium text-gray-900 truncate max-w-[150px] md:max-w-none">{selectedFile.name}</p>
                        <p className="text-xs text-gray-500">{(selectedFile.size / 1024).toFixed(2)} KB</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveFile}
                      className="p-1 hover:bg-gray-200 rounded-full"
                      disabled={isSending}
                    >
                      <X className="h-4 w-4 md:h-5 md:w-5 text-gray-500" />
                    </button>
                  </div>
                  {/* Upload Progress Bar */}
                  {uploadProgress > 0 && uploadProgress < 100 && (
                    <div className="mt-2">
                      <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
                        <span>Uploading...</span>
                        <span>{uploadProgress}%</span>
                      </div>
                      <div className="w-full bg-gray-300 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${uploadProgress}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                </div>
              )}
              
              <form onSubmit={handleSendMessage} className="flex items-center space-x-2">
                {/* File Input (Hidden) */}
                <input
                  ref={fileInputRef}
                  type="file"
                  onChange={handleFileSelect}
                  className="hidden"
                  accept="image/*,video/*,.pdf,.doc,.docx,.txt"
                />
                
                {/* Image Upload Button */}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  title="Attach file"
                  disabled={isSending}
                  className="p-2"
                >
                  <ImageIcon className="h-4 w-4 md:h-5 md:w-5" />
                </Button>
                
                {/* Text Input */}
                <input
                  type="text"
                  value={messageInput}
                  onChange={handleTyping}
                  onFocus={() => {
                    // Mark messages as read when user focuses on input
                    if (activeConversation) {
                      const conversation = conversations.find(c => 
                        Array.isArray(c.participants) && c.participants.includes(activeConversation)
                      );
                      
                      if (conversation && conversation.unreadCount > 0) {
                        console.log('📖 Marking messages as read on input focus');
                        dispatch(markAsRead(conversation._id));
                      }
                    }
                  }}
                  placeholder="Type a message..."
                  className="flex-1 px-3 md:px-4 py-2 text-sm md:text-base border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  disabled={isSending}
                />
                
                {/* Send Button */}
                <Button 
                  type="submit" 
                  disabled={(!messageInput.trim() && !selectedFile) || isSending}
                  className="relative p-2"
                >
                  {isSending ? (
                    <Loader2 className="h-4 w-4 md:h-5 md:w-5 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4 md:h-5 md:w-5" />
                  )}
                </Button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex items-center justify-center h-full text-gray-500">
            <div className="text-center px-4">
              <MessageCircle className="h-12 w-12 md:h-16 md:w-16 mx-auto mb-4 text-gray-300" />
              <p className="text-base md:text-lg">Select a conversation to start chatting</p>
            </div>
          </div>
        )}
      </div>

      {/* Add Friend Modal */}
      <AddFriendModal
        isOpen={isAddFriendModalOpen}
        onClose={() => setIsAddFriendModalOpen(false)}
      />

      {/* Friend Profile Modal */}
      {activeConversation && (
        <FriendProfileModal
          isOpen={isFriendProfileOpen}
          onClose={() => setIsFriendProfileOpen(false)}
          friend={friends.find(f => f._id === activeConversation) || null}
        />
      )}
    </div>
  );
}
