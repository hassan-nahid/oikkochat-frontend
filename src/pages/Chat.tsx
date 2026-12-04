import { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowDown,
  ArrowLeft,
  Check,
  CheckCheck,
  Clock,
  Copy,
  FileText,
  Forward,
  Info,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  MessageSquare,
  Moon,
  Paperclip,
  Pencil,
  Phone,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
  Pin,
  Plus,
  Reply,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Smile,
  Sun,
  Trash2,
  UserPlus,
  Users,
  Video,
  WifiOff,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAppDispatch, useAppSelector } from '../hooks/useRedux';
import {
  fetchConversations,
  fetchMessages,
  setActiveConversation,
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
  addOnlineUser,
  removeOnlineUser,
  setOnlineUsers,
  setUserTyping,
  upsertConversation,
  updateConversationPreview,
  removeConversation,
  markAsRead,
} from '../store/slices/chatSlice';
import { getOnlineFriends } from '../store/slices/friendsSlice';
import { getMe, logout } from '../store/slices/authSlice';
import { useSocket } from '../hooks/useSocket';
import api from '../config/api';
import { useVideoCall } from '../hooks/useVideoCall';
import VideoCall from '../components/VideoCall';
import AddFriendModal from '../components/AddFriendModal';
import { FriendRequestsPanel } from '../components/FriendRequestsPanel';
import E2eeRecoveryModal from '../components/E2eeRecoveryModal';
import AttachmentPreviewModal from '../components/chat/AttachmentPreviewModal';
import VoiceRecorder from '../components/chat/VoiceRecorder';
import MediaLightbox from '../components/chat/MediaLightbox';
import CreateGroupModal from '../components/chat/CreateGroupModal';
import ProfileSettingsModal from '../components/chat/ProfileSettingsModal';
import ChatInfoDrawer from '../components/chat/ChatInfoDrawer';
import ForwardMessageModal from '../components/chat/ForwardMessageModal';
import UserAvatar from '../components/ui/UserAvatar';
import { playMessageSound, showBrowserNotification } from '../lib/notifications';
import { compressImageIfNeeded } from '../lib/imageCompress';
import {
  computeSafetyNumber,
  decryptText,
  deriveDirectKey,
  encryptText,
  getLocalPublicKeyBase64,
  initUserE2EE,
  isWebCryptoSupported,
  unwrapGroupKey,
} from '../lib/crypto/e2ee';
import type { IConversation, IMessage, IUser } from '../types';

const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];

function formatTime(dateInput: Date | string): string {
  const date = new Date(dateInput);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDateLabel(dateInput: Date | string): string {
  const date = new Date(dateInput);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatLastSeen(lastSeen?: Date | string): string {
  if (!lastSeen) return 'Offline';
  const date = new Date(lastSeen);
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Last seen just now';
  if (diffMin < 60) return `Last seen ${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `Last seen ${diffHr}h ago`;
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) {
    return `Last seen yesterday at ${formatTime(date)}`;
  }
  return `Last seen ${date.toLocaleDateString([], { month: 'short', day: 'numeric' })}`;
}

function formatCallLogDuration(sec?: number): string {
  if (!sec || sec <= 0) return '';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m === 0) return `${s}s`;
  return `${m}m ${s.toString().padStart(2, '0')}s`;
}

function parseCallLog(content?: string): {
  callType: 'video' | 'audio';
  outcome: 'completed' | 'missed' | 'declined';
  duration: number;
} {
  try {
    const parsed = JSON.parse(content || '{}');
    return {
      callType: parsed.callType === 'audio' ? 'audio' : 'video',
      outcome: parsed.outcome || 'completed',
      duration: Number(parsed.duration) || 0,
    };
  } catch {
    return { callType: 'video', outcome: 'completed', duration: 0 };
  }
}

export default function Chat() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { user } = useAppSelector((state) => state.auth);
  const { conversations, messages, activeConversation, onlineUsers, typingUsers } = useAppSelector(
    (state) => state.chat
  );
  const { friends, friendRequests } = useAppSelector((state) => state.friends);

  // Theme & Navigation state
  const [darkMode, setDarkMode] = useState(true);
  const [sidebarTab, setSidebarTab] = useState<'chats' | 'friends' | 'requests'>('chats');
  const [chatFilter, setChatFilter] = useState<'all' | 'direct' | 'group' | 'unread'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showInfoDrawer, setShowInfoDrawer] = useState(false);

  // Modals
  const [showAddFriend, setShowAddFriend] = useState(false);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [showProfileSettings, setShowProfileSettings] = useState(false);
  const [e2eeModalMode, setE2eeModalMode] = useState<'backup' | 'restore' | null>(null);

  // Connection, in-chat search, pagination & scroll-to-bottom state
  const [isSocketOffline, setIsSocketOffline] = useState(false);
  const [showInChatSearch, setShowInChatSearch] = useState(false);
  const [inChatQuery, setInChatQuery] = useState('');
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [paginationMap, setPaginationMap] = useState<Record<string, { page: number; totalPage: number }>>({});
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [cloudKeyBackup, setCloudKeyBackup] = useState<{
    ciphertext: string;
    iv: string;
    salt: string;
  } | null>(null);

  // Messaging & Media state
  const [messageInput, setMessageInput] = useState('');
  const [replyingTo, setReplyingTo] = useState<IMessage | null>(null);
  const [editingMessage, setEditingMessage] = useState<IMessage | null>(null);
  const [reactionMenuMsgId, setReactionMenuMsgId] = useState<string | null>(null);
  const [actionSheetMsg, setActionSheetMsg] = useState<IMessage | null>(null);
  const [forwardingMsg, setForwardingMsg] = useState<IMessage | null>(null);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [lightboxMedia, setLightboxMedia] = useState<{
    url: string;
    type: 'image' | 'video';
    name?: string;
  } | null>(null);

  // E2EE decrypted cache (messageId -> plaintext) + safety number
  const [decryptedMap, setDecryptedMap] = useState<Record<string, string>>({});
  const [e2eeReady, setE2eeReady] = useState(false);
  const [showBackupPrompt, setShowBackupPrompt] = useState(false);
  const [safetyNumber, setSafetyNumber] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const typingTimerRef = useRef<number | null>(null);
  const longPressTimerRef = useRef<number | null>(null);

  const socket = useSocket();
  const videoCall = useVideoCall(socket);

  // Resolve active conversation object or direct friend fallback
  const activeConvObj = useMemo<IConversation | null>(() => {
    if (!activeConversation) return null;
    return (
      conversations.find(
        (c) =>
          c._id === activeConversation ||
          (c.type === 'direct' && c.otherUser?._id === activeConversation)
      ) || null
    );
  }, [activeConversation, conversations]);

  const activeDirectFriend = useMemo<IUser | null>(() => {
    if (!activeConversation) return null;
    if (activeConvObj?.type === 'group') return null;
    if (activeConvObj?.otherUser) return activeConvObj.otherUser;
    return friends.find((f) => f._id === activeConversation) || null;
  }, [activeConversation, activeConvObj, friends]);

  const isActiveGroup = activeConvObj?.type === 'group';
  const activeMessageKey = activeConvObj?._id || activeConversation || '';

  const activeMessages = useMemo(
    () => (activeMessageKey ? messages[activeMessageKey] || [] : []),
    [activeMessageKey, messages]
  );

  // Initialize E2EE keys on mount — check cloud backup BEFORE overwriting public key on a new device!
  useEffect(() => {
    if (!user?._id || !isWebCryptoSupported()) return;
    let cancelled = false;

    const setupE2EE = async () => {
      try {
        // 1. Check if cloud PIN backup exists first
        let existingCloudBackup: { ciphertext: string; iv: string; salt: string } | null = null;
        try {
          const backupRes = await api.get('/user/e2ee/backup');
          if (backupRes.data?.data?.ciphertext) {
            existingCloudBackup = backupRes.data.data;
            if (!cancelled) setCloudKeyBackup(existingCloudBackup);
          }
        } catch {
          // Optional backup check
        }

        // 2. Check if this device already has a local key pair
        const existingLocalPub = await getLocalPublicKeyBase64(user._id);

        if (!existingLocalPub && existingCloudBackup) {
          // Brand new device AND user already has a PIN backup -> prompt restore instead of overwriting keys!
          if (!cancelled) {
            setE2eeModalMode('restore');
          }
          return;
        }

        const { publicKeyBase64 } = await initUserE2EE(user._id);
        await api.put('/user/e2ee/public-key', { publicKey: publicKeyBase64 });
        if (!cancelled) {
          setE2eeReady(true);
          if (!existingCloudBackup) {
            setShowBackupPrompt(true);
          }
        }
      } catch {
        // Fallback gracefully if WebCrypto unavailable
      }
    };

    setupE2EE();
    return () => {
      cancelled = true;
    };
  }, [user?._id]);

  // Initial data load
  useEffect(() => {
    dispatch(fetchConversations());
    dispatch(getMe());
    dispatch(getOnlineFriends());
  }, [dispatch]);

  // Helper: derive AES key for current active conversation (direct or group)
  const getActiveAesKey = useCallback(async (): Promise<CryptoKey | null> => {
    if (!user?._id || !e2eeReady) return null;

    try {
      if (isActiveGroup && activeConvObj?.myEncryptedGroupKey) {
        return await unwrapGroupKey(user._id, activeConvObj._id, activeConvObj.myEncryptedGroupKey);
      }

      if (!isActiveGroup && activeDirectFriend?._id) {
        let peerPub = activeDirectFriend.e2eePublicKey;
        if (!peerPub) {
          const res = await api.get(`/user/e2ee/public-key/${activeDirectFriend._id}`);
          peerPub = res.data?.data?.e2eePublicKey;
        }
        if (peerPub) {
          return await deriveDirectKey(user._id, peerPub);
        }
      }
    } catch {
      return null;
    }
    return null;
  }, [activeConvObj, activeDirectFriend, e2eeReady, isActiveGroup, user]);

  // Compute Safety Number when info drawer is open for a direct E2EE chat
  useEffect(() => {
    if (!showInfoDrawer || isActiveGroup || !user?._id || !activeDirectFriend?.e2eePublicKey) {
      return;
    }
    let cancelled = false;
    (async () => {
      const myPub = await getLocalPublicKeyBase64(user._id);
      if (myPub && activeDirectFriend.e2eePublicKey) {
        const fp = await computeSafetyNumber(myPub, activeDirectFriend.e2eePublicKey);
        if (!cancelled) setSafetyNumber(fp);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeDirectFriend?.e2eePublicKey, isActiveGroup, showInfoDrawer, user?._id]);

  // Decrypt encrypted messages in active conversation
  useEffect(() => {
    const encryptedMsgs = activeMessages.filter(
      (m) => m.isEncrypted && m.encryption?.iv && m.content && !decryptedMap[m._id]
    );
    if (encryptedMsgs.length === 0 || !e2eeReady) return;

    let cancelled = false;
    (async () => {
      const aesKey = await getActiveAesKey();
      if (!aesKey || cancelled) return;

      const updates: Record<string, string> = {};
      for (const msg of encryptedMsgs) {
        try {
          if (msg.content && msg.encryption?.iv) {
            updates[msg._id] = await decryptText(aesKey, msg.content, msg.encryption.iv);
          }
        } catch {
          updates[msg._id] = '🔒 Encrypted with a different device key';
        }
      }

      if (!cancelled && Object.keys(updates).length > 0) {
        setDecryptedMap((prev) => ({ ...prev, ...updates }));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeMessages, decryptedMap, e2eeReady, getActiveAesKey]);

  // Socket event listeners
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (msg: IMessage) => {
      const senderId =
        typeof msg.sender === 'object' && msg.sender?._id
          ? msg.sender._id
          : msg.senderId || (typeof msg.sender === 'string' ? msg.sender : '');
      const convId = msg.conversationId || senderId;

      if (convId) {
        dispatch(receiveMessage({ key: convId, message: msg }));
      }
      // If user currently has this direct friend open by friend._id before conversation existed
      if (senderId && activeConversation === senderId && convId && convId !== senderId) {
        dispatch(receiveMessage({ key: senderId, message: msg }));
        dispatch(setActiveConversation({ id: convId, type: 'direct' }));
        dispatch(fetchMessages({ key: convId, conversationId: convId }));
      }

      const isViewingThisChat = Boolean(
        convId && (convId === activeMessageKey || senderId === activeConversation)
      );

      if (convId && conversations.some((c) => c._id === convId)) {
        dispatch(
          updateConversationPreview({
            conversationId: convId,
            message: msg,
            incrementUnread: !isViewingThisChat && senderId !== user?._id,
          })
        );
      } else {
        dispatch(fetchConversations());
      }

      if (senderId && senderId !== user?._id) {
        playMessageSound();
        const senderLabel =
          typeof msg.sender === 'object' && msg.sender?.name ? msg.sender.name : 'New message';
        const notifBody =
          msg.messageType === 'IMAGE'
            ? 'Sent a photo'
            : msg.messageType === 'AUDIO'
              ? 'Sent a voice message'
              : msg.messageType === 'VIDEO'
                ? 'Sent a video'
                : msg.messageType === 'FILE'
                  ? `Sent ${msg.fileName || 'a file'}`
                  : msg.isEncrypted
                    ? 'Encrypted message'
                    : msg.content || 'New message';
        showBrowserNotification(senderLabel, notifBody);
      }

      if (isViewingThisChat && convId && senderId !== user?._id) {
        socket.emit('message-read', { conversationId: convId });
      }
    };

    const handleMessageSent = (msg: IMessage & { tempId?: string }) => {
      const convId = msg.conversationId || activeMessageKey;
      if (msg.tempId && convId) {
        dispatch(reconcileMessage({ key: convId, tempId: msg.tempId, message: msg }));
      }
      dispatch(fetchConversations());
    };

    const handleMessageEdited = (msg: IMessage) => {
      if (msg.conversationId) {
        dispatch(updateMessageEdited({ key: msg.conversationId, message: msg }));
      }
    };

    const handleMessageReaction = (data: {
      messageId: string;
      reactions: { emoji: string; userId: string }[];
    }) => {
      dispatch(updateMessageReactions(data));
    };

    const handleMessageDeleted = (data: { messageId: string }) => {
      dispatch(markMessageDeletedForEveryone({ messageId: data.messageId }));
      dispatch(fetchConversations());
    };

    const handleMessagePinned = (data: { messageId: string; isPinned: boolean }) => {
      dispatch(updateMessagePinned(data));
    };

    const handleStatusUpdate = (data: { messageId: string; status: string }) => {
      dispatch(updateMessageStatus(data));
    };

    const handleMessagesRead = (data: { conversationId: string; readBy?: string }) => {
      dispatch(
        markConversationMessagesAsRead({
          conversationId: data.conversationId,
          readBy: data.readBy,
        })
      );
    };

    const handleOnlineFriends = (data: { onlineFriends: string[] }) => {
      dispatch(setOnlineUsers(data.onlineFriends || []));
    };

    const handleUserOnline = (data: { userId: string }) => {
      dispatch(addOnlineUser(data.userId));
    };

    const handleUserOffline = (data: { userId: string }) => {
      dispatch(removeOnlineUser(data.userId));
    };

    const handleTyping = (data: { userId: string; userName?: string; conversationId?: string }) => {
      const key = data.conversationId || data.userId;
      dispatch(
        setUserTyping({
          key,
          userId: data.userId,
          userName: data.userName,
          isTyping: true,
        })
      );
    };

    const handleStopTyping = (data: { userId: string; conversationId?: string }) => {
      const key = data.conversationId || data.userId;
      dispatch(setUserTyping({ key, userId: data.userId, isTyping: false }));
    };

    const handleGroupChanged = (conv: IConversation) => {
      dispatch(upsertConversation(conv));
      socket.emit('join-conversation', { conversationId: conv._id });
    };

    const handleFriendRequestReceived = () => {
      dispatch(getMe());
      toast.info('You received a new friend request');
    };

    const handleFriendRequestAccepted = () => {
      dispatch(getMe());
      dispatch(getOnlineFriends());
      toast.success('Your friend request was accepted!');
    };

    const handleFriendListChanged = () => {
      dispatch(getMe());
      dispatch(getOnlineFriends());
      dispatch(fetchConversations());
    };

    const handleConnect = () => {
      setIsSocketOffline(false);
      // Re-sync conversations and active chat on reconnect / PWA resume
      dispatch(fetchConversations());
      if (activeConvObj?._id) {
        socket.emit('join-conversation', { conversationId: activeConvObj._id });
        dispatch(fetchMessages({ key: activeConvObj._id, conversationId: activeConvObj._id, page: 1 }));
      }
    };
    const handleDisconnect = () => setIsSocketOffline(true);

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('new-message', handleNewMessage);
    socket.on('message-sent', handleMessageSent);
    socket.on('message-edited', handleMessageEdited);
    socket.on('message-reaction', handleMessageReaction);
    socket.on('message-deleted', handleMessageDeleted);
    socket.on('message-pinned', handleMessagePinned);
    socket.on('message-status-update', handleStatusUpdate);
    socket.on('messages-read', handleMessagesRead);
    socket.on('online-friends-list', handleOnlineFriends);
    socket.on('user-online', handleUserOnline);
    socket.on('user-offline', handleUserOffline);
    socket.on('user-typing', handleTyping);
    socket.on('user-stop-typing', handleStopTyping);
    socket.on('group-created', handleGroupChanged);
    socket.on('group-updated', handleGroupChanged);
    socket.on('friend-request-received', handleFriendRequestReceived);
    socket.on('friend-request-accepted', handleFriendRequestAccepted);
    socket.on('friend-added', handleFriendListChanged);
    socket.on('friend-request-rejected', handleFriendListChanged);
    socket.on('friend-removed', handleFriendListChanged);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('new-message', handleNewMessage);
      socket.off('message-sent', handleMessageSent);
      socket.off('message-edited', handleMessageEdited);
      socket.off('message-reaction', handleMessageReaction);
      socket.off('message-deleted', handleMessageDeleted);
      socket.off('message-pinned', handleMessagePinned);
      socket.off('message-status-update', handleStatusUpdate);
      socket.off('messages-read', handleMessagesRead);
      socket.off('online-friends-list', handleOnlineFriends);
      socket.off('user-online', handleUserOnline);
      socket.off('user-offline', handleUserOffline);
      socket.off('user-typing', handleTyping);
      socket.off('user-stop-typing', handleStopTyping);
      socket.off('group-created', handleGroupChanged);
      socket.off('group-updated', handleGroupChanged);
      socket.off('friend-request-received', handleFriendRequestReceived);
      socket.off('friend-request-accepted', handleFriendRequestAccepted);
      socket.off('friend-added', handleFriendListChanged);
      socket.off('friend-request-rejected', handleFriendListChanged);
      socket.off('friend-removed', handleFriendListChanged);
    };
  }, [activeConvObj?._id, activeConversation, activeMessageKey, conversations, dispatch, socket, user?._id]);

  const activeTypingInfo = useMemo(() => {
    const entry = typingUsers[activeMessageKey] || (activeDirectFriend ? typingUsers[activeDirectFriend._id] : undefined);
    if (!entry) return null;
    if (typeof entry === 'object') return entry.userName ? `${entry.userName} is typing...` : 'Typing...';
    return 'Typing...';
  }, [activeDirectFriend, activeMessageKey, typingUsers]);

  // Scroll only the messages list (never the outer window) — also scrolls when typing bubble appears
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;
    container.scrollTo({
      top: container.scrollHeight,
      behavior: 'smooth',
    });
  }, [activeMessages.length, activeMessageKey, activeTypingInfo]);

  // Update browser tab title with total unread count
  useEffect(() => {
    const totalUnread = conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0);
    document.title =
      totalUnread > 0 ? `(${totalUnread}) Oikko.me` : 'Oikko.me — Private Realtime Messaging';
    return () => {
      document.title = 'Oikko.me — Private Realtime Messaging';
    };
  }, [conversations]);

  // Select a conversation or friend
  const handleSelectConversation = async (conv: IConversation) => {
    dispatch(setActiveConversation({ id: conv._id, type: conv.type }));
    const result = await dispatch(fetchMessages({ key: conv._id, conversationId: conv._id, page: 1 }));
    if (fetchMessages.fulfilled.match(result) && result.payload.meta) {
      setPaginationMap((prev) => ({
        ...prev,
        [conv._id]: {
          page: result.payload.meta!.page,
          totalPage: result.payload.meta!.totalPage,
        },
      }));
    }
    socket?.emit('join-conversation', { conversationId: conv._id });
    setReplyingTo(null);
    setEditingMessage(null);
    setSafetyNumber(null);
    setShowInChatSearch(false);
    setInChatQuery('');

    // Always notify sender that messages in this conversation have been seen
    socket?.emit('message-read', { conversationId: conv._id });
    if (conv.unreadCount > 0) {
      dispatch(markAsRead(conv._id));
    }
  };

  const handleLoadOlderMessages = async () => {
    if (!activeMessageKey || loadingOlder) return;
    const currentMeta = paginationMap[activeMessageKey];
    if (!currentMeta || currentMeta.page >= currentMeta.totalPage) return;

    const container = messagesContainerRef.current;
    const prevScrollHeight = container?.scrollHeight || 0;

    setLoadingOlder(true);
    try {
      const nextPage = currentMeta.page + 1;
      const result = await dispatch(
        fetchMessages({
          key: activeMessageKey,
          conversationId: activeConvObj?._id,
          otherUserId: !activeConvObj ? activeDirectFriend?._id : undefined,
          page: nextPage,
        })
      );
      if (fetchMessages.fulfilled.match(result) && result.payload.meta) {
        setPaginationMap((prev) => ({
          ...prev,
          [activeMessageKey]: {
            page: result.payload.meta!.page,
            totalPage: result.payload.meta!.totalPage,
          },
        }));
        window.requestAnimationFrame(() => {
          if (container) {
            container.scrollTop = container.scrollHeight - prevScrollHeight;
          }
        });
      }
    } finally {
      setLoadingOlder(false);
    }
  };

  const handleSelectFriend = (friend: IUser) => {
    const existingConv = conversations.find(
      (c) => c.type === 'direct' && c.otherUser?._id === friend._id
    );
    if (existingConv) {
      handleSelectConversation(existingConv);
    } else {
      dispatch(setActiveConversation({ id: friend._id, type: 'direct' }));
      dispatch(fetchMessages({ key: friend._id, otherUserId: friend._id }));
    }
    setSidebarTab('chats');
  };

  // Emit typing indicator
  const handleInputChange = (val: string) => {
    setMessageInput(val);
    if (!socket || !activeConversation) return;

    const payload = activeConvObj
      ? { conversationId: activeConvObj._id, receiverId: activeDirectFriend?._id }
      : { receiverId: activeDirectFriend?._id };

    socket.emit('typing', payload);

    if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    typingTimerRef.current = window.setTimeout(() => {
      socket.emit('stop-typing', payload);
    }, 2200);
  };

  // Send or edit text message (with automatic E2EE when keys are available)
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawText = messageInput.trim();
    if (!rawText || !user || !activeConversation) return;

    // Immediately stop typing indicator when sending
    if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    socket?.emit('stop-typing', {
      conversationId: activeConvObj?._id,
      receiverId: activeDirectFriend?._id,
    });

    // Handle editing an existing message
    if (editingMessage) {
      try {
        let contentToSend = rawText;
        let isEncrypted = false;
        let encryption: { iv: string; algorithm: string } | undefined;

        const aesKey = await getActiveAesKey();
        if (aesKey) {
          const enc = await encryptText(aesKey, rawText);
          contentToSend = enc.ciphertext;
          isEncrypted = true;
          encryption = { iv: enc.iv, algorithm: 'AES-GCM' };
        }

        const res = await api.patch(`/message/${editingMessage._id}/edit`, {
          content: contentToSend,
          isEncrypted,
          encryption,
        });
        setDecryptedMap((prev) => ({ ...prev, [editingMessage._id]: rawText }));
        dispatch(updateMessageEdited({ key: activeMessageKey, message: res.data.data }));
        setEditingMessage(null);
        setMessageInput('');
      } catch {
        toast.error('Failed to edit message');
      }
      return;
    }

    const tempId = `temp-${Date.now()}`;
    let contentToSend = rawText;
    let isEncrypted = false;
    let encryption: { iv: string; keyVersion?: number; algorithm: string } | undefined;

    const aesKey = await getActiveAesKey();
    if (aesKey) {
      try {
        const enc = await encryptText(aesKey, rawText);
        contentToSend = enc.ciphertext;
        isEncrypted = true;
        encryption = {
          iv: enc.iv,
          keyVersion: activeConvObj?.keyVersion || 1,
          algorithm: 'AES-GCM',
        };
      } catch {
        // Fallback to plaintext if encryption fails
      }
    }

    const optimistic: IMessage = {
      _id: tempId,
      conversationId: activeConvObj?._id,
      senderId: user._id,
      receiverId: activeDirectFriend?._id,
      sender: { _id: user._id, name: user.name, username: user.username, picture: user.picture },
      content: contentToSend,
      decryptedContent: rawText,
      messageType: 'TEXT',
      isEncrypted,
      encryption,
      replyTo: replyingTo
        ? {
            _id: replyingTo._id,
            content: decryptedMap[replyingTo._id] || replyingTo.decryptedContent || replyingTo.content,
            messageType: replyingTo.messageType,
            fileName: replyingTo.fileName,
          }
        : undefined,
      status: 'sending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    dispatch(addOptimisticMessage({ key: activeMessageKey, message: optimistic }));
    setDecryptedMap((prev) => ({ ...prev, [tempId]: rawText }));
    setMessageInput('');
    const replyId = replyingTo?._id;
    setReplyingTo(null);

    try {
      const response = await api.post('/message/send', {
        conversationId: activeConvObj?._id,
        receiverId: !activeConvObj ? activeDirectFriend?._id : undefined,
        content: contentToSend,
        replyTo: replyId,
        isEncrypted,
        encryption,
      });

      const saved = response.data.data as IMessage;
      setDecryptedMap((prev) => ({ ...prev, [saved._id]: rawText }));
      dispatch(
        reconcileMessage({
          key: activeMessageKey,
          tempId,
          message: { ...saved, decryptedContent: rawText },
        })
      );
      if (saved.conversationId && saved.conversationId !== activeMessageKey) {
        dispatch(
          receiveMessage({
            key: saved.conversationId,
            message: { ...saved, decryptedContent: rawText },
          })
        );
        dispatch(setActiveConversation({ id: saved.conversationId, type: 'direct' }));
        socket?.emit('join-conversation', { conversationId: saved.conversationId });
        dispatch(fetchConversations());
      } else if (saved.conversationId) {
        dispatch(
          updateConversationPreview({
            conversationId: saved.conversationId,
            message: { ...saved, decryptedContent: rawText },
            incrementUnread: false,
          })
        );
      }
    } catch {
      dispatch(markMessageFailed({ tempId, key: activeMessageKey }));
      toast.error('Failed to send message');
    }
  };

  // Upload file / voice note
  const uploadAttachment = async (file: File, caption = '', durationSec?: number) => {
    if (!activeConversation) return;
    setIsUploading(true);
    setUploadProgress(0);

    try {
      const processedFile = await compressImageIfNeeded(file);
      const formData = new FormData();
      formData.append('file', processedFile);

      let msgType: 'IMAGE' | 'VIDEO' | 'AUDIO' | 'FILE' = 'FILE';
      if (processedFile.type.startsWith('image/')) msgType = 'IMAGE';
      else if (processedFile.type.startsWith('video/')) msgType = 'VIDEO';
      else if (processedFile.type.startsWith('audio/')) msgType = 'AUDIO';

      formData.append('messageType', msgType);
      if (activeConvObj?._id) formData.append('conversationId', activeConvObj._id);
      else if (activeDirectFriend?._id) formData.append('receiverId', activeDirectFriend._id);

      if (caption) formData.append('content', caption);
      if (durationSec) formData.append('duration', String(durationSec));
      if (replyingTo?._id) formData.append('replyTo', replyingTo._id);

      const response = await api.post('/message/send-file', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          if (evt.total) {
            setUploadProgress(Math.round((evt.loaded * 100) / evt.total));
          }
        },
      });

      const saved = response.data.data as IMessage;
      const targetKey = saved.conversationId || activeMessageKey;
      dispatch(receiveMessage({ key: targetKey, message: saved }));
      if (saved.conversationId && saved.conversationId !== activeMessageKey) {
        dispatch(setActiveConversation({ id: saved.conversationId, type: 'direct' }));
        socket?.emit('join-conversation', { conversationId: saved.conversationId });
      }
      dispatch(fetchConversations());
      setPendingFile(null);
      setReplyingTo(null);
    } catch {
      toast.error('Upload failed. Check file size (max 25MB) and format.');
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleReact = async (messageId: string, emoji: string) => {
    setReactionMenuMsgId(null);
    try {
      const res = await api.post(`/message/${messageId}/react`, { emoji });
      dispatch(
        updateMessageReactions({
          messageId,
          reactions: res.data.data.reactions || [],
        })
      );
    } catch {
      toast.error('Failed to add reaction');
    }
  };

  const handleUnsend = async (messageId: string) => {
    try {
      await api.delete(`/message/${messageId}/everyone`);
      dispatch(markMessageDeletedForEveryone({ messageId }));
      dispatch(fetchConversations());
    } catch {
      toast.error('Failed to unsend message');
    }
  };

  const handleTogglePin = async (messageId: string) => {
    try {
      const res = await api.patch(`/message/${messageId}/pin`);
      dispatch(
        updateMessagePinned({
          messageId,
          isPinned: Boolean(res.data?.data?.isPinned),
        })
      );
      toast.success(res.data?.data?.isPinned ? 'Message pinned' : 'Message unpinned');
    } catch {
      toast.error('Failed to pin message');
    }
  };

  const handleForwardMessage = async (targetConv: IConversation) => {
    if (!forwardingMsg) return;
    const text = getMessageDisplayText(forwardingMsg) || forwardingMsg.fileUrl || '';
    if (!text) return;

    try {
      await api.post('/message/send', {
        conversationId: targetConv._id,
        content: `↪ Forwarded: ${text}`,
      });
      toast.success(
        `Forwarded to ${targetConv.type === 'group' ? targetConv.name : targetConv.otherUser?.name}`
      );
      dispatch(fetchConversations());
    } catch {
      toast.error('Failed to forward message');
    }
  };

  const handleLeaveGroup = async () => {
    if (!activeConvObj || activeConvObj.type !== 'group') return;
    try {
      await api.post(`/conversation/group/${activeConvObj._id}/leave`);
      dispatch(removeConversation(activeConvObj._id));
      setShowInfoDrawer(false);
      toast.success('Left group');
    } catch {
      toast.error('Failed to leave group');
    }
  };

  // Clipboard paste handler for images
  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.kind === 'file') {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          setPendingFile(file);
          return;
        }
      }
    }
  };

  // Filtered conversations list
  const filteredConversations = useMemo(() => {
    return conversations.filter((conv) => {
      if (chatFilter === 'direct' && conv.type !== 'direct') return false;
      if (chatFilter === 'group' && conv.type !== 'group') return false;
      if (chatFilter === 'unread' && (!conv.unreadCount || conv.unreadCount === 0)) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const title =
          conv.type === 'group'
            ? conv.name || ''
            : `${conv.otherUser?.name || ''} ${conv.otherUser?.username || ''}`;
        return title.toLowerCase().includes(q);
      }
      return true;
    });
  }, [chatFilter, conversations, searchQuery]);

  const isDirectOnline = activeDirectFriend
    ? onlineUsers.includes(activeDirectFriend._id) || Boolean(activeDirectFriend.isOnline)
    : false;

  const isE2eeActiveForChat = Boolean(
    e2eeReady &&
      ((isActiveGroup && activeConvObj?.myEncryptedGroupKey) ||
        (!isActiveGroup && activeDirectFriend?.e2eePublicKey))
  );

  // Find the latest own message that has been seen/read so we can display a clear "Seen" indicator under it
  const lastReadOwnMessageId = useMemo(() => {
    for (let i = activeMessages.length - 1; i >= 0; i--) {
      const m = activeMessages[i];
      if (
        m.senderId === user?._id &&
        m.messageType !== 'SYSTEM' &&
        m.messageType !== 'CALL' &&
        (m.status === 'READ' || m.status === 'read')
      ) {
        return m._id;
      }
    }
    return null;
  }, [activeMessages, user?._id]);

  const pinnedMessage = useMemo(() => {
    for (let i = activeMessages.length - 1; i >= 0; i--) {
      const m = activeMessages[i];
      if (m.isPinned && !m.isDeletedForEveryone) return m;
    }
    return null;
  }, [activeMessages]);

  // Theme tokens (Handcrafted Obsidian Dark & Warm Neutral Light)
  const bgCanvas = darkMode ? 'bg-[#0B0E14] text-zinc-100' : 'bg-[#F7F8FA] text-zinc-900';
  const bgSurface = darkMode ? 'bg-[#131720]' : 'bg-white';
  const borderCol = darkMode ? 'border-zinc-800/90' : 'border-zinc-200';
  const mutedText = darkMode ? 'text-zinc-400' : 'text-zinc-500';
  const hoverItem = darkMode ? 'hover:bg-zinc-800/60' : 'hover:bg-zinc-100';
  const inputBg = darkMode
    ? 'bg-[#0B0E14] border-zinc-800 text-zinc-100 placeholder-zinc-500'
    : 'bg-zinc-50 border-zinc-200 text-zinc-900 placeholder-zinc-400';

  const getMessageDisplayText = (msg: IMessage): string => {
    if (msg.isDeletedForEveryone) return 'This message was deleted';
    if (msg.isEncrypted) {
      return decryptedMap[msg._id] || msg.decryptedContent || 'Decrypting...';
    }
    return msg.content || '';
  };

  const handleLogout = async () => {
    await dispatch(logout());
    navigate('/login');
  };

  return (
    <div
      className={`fixed inset-0 flex h-[100dvh] w-full overflow-hidden font-['Plus_Jakarta_Sans',system-ui,sans-serif] ${bgCanvas}`}
    >
      {/* Desktop Left Navigation Rail */}
      <aside
        className={`hidden lg:flex w-16 shrink-0 flex-col items-center justify-between border-r py-4 ${bgSurface} ${borderCol}`}
      >
        <div className="flex flex-col items-center gap-3">
          <Link
            to="/"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 font-bold text-white shadow-xs transition hover:bg-emerald-500"
            title="Oikko.me Home"
          >
            O
          </Link>

          <nav className="mt-4 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setSidebarTab('chats')}
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
                sidebarTab === 'chats'
                  ? 'bg-emerald-500/15 text-emerald-500'
                  : `${mutedText} ${hoverItem}`
              }`}
              title="Chats"
            >
              <MessageSquare className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setSidebarTab('friends')}
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
                sidebarTab === 'friends'
                  ? 'bg-emerald-500/15 text-emerald-500'
                  : `${mutedText} ${hoverItem}`
              }`}
              title="Friends"
            >
              <Users className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setSidebarTab('requests')}
              className={`relative flex h-10 w-10 items-center justify-center rounded-xl transition ${
                sidebarTab === 'requests'
                  ? 'bg-emerald-500/15 text-emerald-500'
                  : `${mutedText} ${hoverItem}`
              }`}
              title="Friend Requests"
            >
              <UserPlus className="h-5 w-5" />
              {friendRequests.received.length > 0 && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-emerald-500" />
              )}
            </button>
          </nav>
        </div>

        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => setShowProfileSettings(true)}
            className="rounded-full transition hover:ring-2 hover:ring-emerald-500/60"
            title="Profile & Settings"
          >
            <UserAvatar src={user?.picture} name={user?.name} className="h-9 w-9" textClassName="text-xs" />
          </button>

          <button
            type="button"
            onClick={() => setE2eeModalMode(cloudKeyBackup ? 'restore' : 'backup')}
            className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${mutedText} ${hoverItem}`}
            title={cloudKeyBackup ? 'Restore / Manage E2EE Key Backup' : 'Backup E2EE Keys with PIN'}
          >
            <KeyRound className="h-4.5 w-4.5" />
          </button>

          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${mutedText} ${hoverItem}`}
            title="Toggle theme"
          >
            {darkMode ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${mutedText} hover:bg-red-500/10 hover:text-red-400`}
            title="Logout"
          >
            <LogOut className="h-4.5 w-4.5" />
          </button>
        </div>
      </aside>

      {/* Conversation / Friends Sidebar */}
      <section
        className={`${
          activeConversation ? 'hidden md:flex' : 'flex'
        } w-full md:w-80 lg:w-96 shrink-0 flex-col border-r ${bgSurface} ${borderCol}`}
      >
        {/* Sidebar Header */}
        <div className={`flex items-center justify-between border-b px-4 py-3.5 ${borderCol}`}>
          <div>
            <h1 className="text-base font-bold tracking-tight">
              {sidebarTab === 'chats'
                ? 'Messages'
                : sidebarTab === 'friends'
                  ? 'Friends'
                  : 'Requests'}
            </h1>
            <p className={`flex items-center gap-1 text-[11px] ${mutedText}`}>
              <Lock className="h-3 w-3 text-emerald-500" />
              {e2eeReady ? 'End-to-end encrypted' : 'Connecting encryption...'}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowCreateGroup(true)}
              className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${borderCol} ${hoverItem}`}
              title="New Group"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowAddFriend(true)}
              className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${borderCol} ${hoverItem}`}
              title="Add Friend"
            >
              <UserPlus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowProfileSettings(true)}
              className={`flex lg:hidden h-8 w-8 items-center justify-center rounded-lg border transition ${borderCol} ${hoverItem}`}
              title="Profile & Settings"
            >
              <Settings className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              className={`flex lg:hidden h-8 w-8 items-center justify-center rounded-lg border transition ${borderCol} ${hoverItem}`}
              title="Toggle theme"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className={`flex lg:hidden h-8 w-8 items-center justify-center rounded-lg border transition ${borderCol} hover:bg-red-500/10 hover:text-red-400`}
              title="Logout"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Search + Filter Pills */}
        {sidebarTab === 'chats' && (
          <div className={`space-y-2.5 border-b px-3.5 py-3 ${borderCol}`}>
            <div className="relative">
              <Search className={`absolute left-3 top-2.5 h-4 w-4 ${mutedText}`} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search chats or groups..."
                className={`w-full rounded-xl border py-2 pl-9 pr-3 text-xs outline-none focus:border-emerald-500 ${inputBg}`}
              />
            </div>

            <div className="flex items-center gap-1.5">
              {(['all', 'direct', 'group', 'unread'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setChatFilter(tab)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-medium capitalize transition ${
                    chatFilter === tab
                      ? 'bg-emerald-600 text-white'
                      : `${mutedText} ${hoverItem}`
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Sidebar Body */}
        <div className="flex-1 overflow-y-auto p-2">
          {sidebarTab === 'chats' && (
            <div className="space-y-0.5">
              {filteredConversations.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                  <MessageSquare className={`h-8 w-8 ${mutedText} opacity-50`} />
                  <p className="mt-3 text-sm font-medium">No conversations yet</p>
                  <p className={`mt-1 text-xs ${mutedText}`}>
                    Start a direct chat from Friends or create a Group.
                  </p>
                </div>
              ) : (
                filteredConversations.map((conv) => {
                  const isGroup = conv.type === 'group';
                  const title = isGroup ? conv.name || 'Group' : conv.otherUser?.name || 'User';
                  const avatar = isGroup ? conv.avatar : conv.otherUser?.picture;
                  const isSelected = activeMessageKey === conv._id;
                  const isOnline =
                    !isGroup &&
                    conv.otherUser &&
                    (onlineUsers.includes(conv.otherUser._id) || Boolean(conv.otherUser.isOnline));

                  const convTypingEntry =
                    typingUsers[conv._id] ||
                    (!isGroup && conv.otherUser ? typingUsers[conv.otherUser._id] : undefined);
                  const isConvTyping = Boolean(convTypingEntry);

                  let preview = 'No messages yet';
                  if (conv.lastMessage) {
                    if (conv.lastMessage.isDeletedForEveryone) {
                      preview = 'Message deleted';
                    } else if (conv.lastMessage.messageType === 'IMAGE') {
                      preview = '📷 Photo';
                    } else if (conv.lastMessage.messageType === 'VIDEO') {
                      preview = '🎬 Video';
                    } else if (conv.lastMessage.messageType === 'AUDIO') {
                      preview = '🎤 Voice message';
                    } else if (conv.lastMessage.messageType === 'FILE') {
                      preview = `📎 ${conv.lastMessage.fileName || 'File'}`;
                    } else if (conv.lastMessage.messageType === 'CALL') {
                      const info = parseCallLog(conv.lastMessage.content);
                      preview =
                        info.outcome === 'missed'
                          ? `📞 Missed ${info.callType} call`
                          : info.outcome === 'declined'
                            ? `📞 Declined ${info.callType} call`
                            : `📞 ${info.callType === 'video' ? 'Video' : 'Audio'} call`;
                    } else if (conv.lastMessage.isEncrypted) {
                      preview = decryptedMap[conv.lastMessage._id] || '🔒 Encrypted message';
                    } else {
                      preview = conv.lastMessage.content || '';
                    }
                  }

                  return (
                    <button
                      key={conv._id}
                      type="button"
                      onClick={() => handleSelectConversation(conv)}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                        isSelected
                          ? darkMode
                            ? 'bg-emerald-500/12 border border-emerald-500/25'
                            : 'bg-emerald-50 border border-emerald-200'
                          : `border border-transparent ${hoverItem}`
                      }`}
                    >
                      <div className="relative shrink-0">
                        {isGroup && !avatar ? (
                          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
                            <Users className="h-5 w-5" />
                          </div>
                        ) : (
                          <UserAvatar
                            src={avatar}
                            name={title}
                            className="h-11 w-11"
                            textClassName="text-xs"
                          />
                        )}
                        {isOnline && (
                          <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[#131720] bg-emerald-500" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-semibold">{title}</span>
                          {conv.lastMessageAt && (
                            <span className={`shrink-0 text-[11px] tabular-nums ${mutedText}`}>
                              {formatTime(conv.lastMessageAt)}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex items-center justify-between gap-2">
                          {isConvTyping ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                              <span className="flex items-center gap-0.5">
                                <span className="h-1 w-1 rounded-full bg-emerald-400 animate-bounce [animation-delay:-0.3s]" />
                                <span className="h-1 w-1 rounded-full bg-emerald-400 animate-bounce [animation-delay:-0.15s]" />
                                <span className="h-1 w-1 rounded-full bg-emerald-400 animate-bounce" />
                              </span>
                              <span>typing...</span>
                            </span>
                          ) : (
                            <p className={`truncate text-xs ${mutedText}`}>{preview}</p>
                          )}
                          {conv.unreadCount > 0 && (
                            <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 px-1.5 text-[10px] font-bold text-white tabular-nums">
                              {conv.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}

          {sidebarTab === 'friends' && (
            <div className="space-y-1">
              {friends.length === 0 ? (
                <p className={`py-12 text-center text-xs ${mutedText}`}>
                  No friends yet. Tap + to add someone.
                </p>
              ) : (
                friends.map((friend) => {
                  const online = onlineUsers.includes(friend._id) || Boolean(friend.isOnline);
                  return (
                    <button
                      key={friend._id}
                      type="button"
                      onClick={() => handleSelectFriend(friend)}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${hoverItem}`}
                    >
                      <div className="relative">
                        <UserAvatar
                          src={friend.picture}
                          name={friend.name}
                          className="h-10 w-10"
                          textClassName="text-xs"
                        />
                        {online && (
                          <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-[#131720] bg-emerald-500" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{friend.name}</p>
                        <p className={`truncate text-xs ${mutedText}`}>
                          @{friend.username} • {online ? 'Online' : 'Offline'}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}

          {sidebarTab === 'requests' && <FriendRequestsPanel darkMode={darkMode} />}
        </div>

        {/* Mobile Bottom Navigation Bar */}
        <nav className={`flex lg:hidden items-center justify-around border-t py-2 ${borderCol}`}>
          <button
            type="button"
            onClick={() => setSidebarTab('chats')}
            className={`flex flex-col items-center gap-0.5 text-[11px] font-medium ${
              sidebarTab === 'chats' ? 'text-emerald-500' : mutedText
            }`}
          >
            <MessageSquare className="h-5 w-5" />
            Chats
          </button>
          <button
            type="button"
            onClick={() => setSidebarTab('friends')}
            className={`flex flex-col items-center gap-0.5 text-[11px] font-medium ${
              sidebarTab === 'friends' ? 'text-emerald-500' : mutedText
            }`}
          >
            <Users className="h-5 w-5" />
            Friends
          </button>
          <button
            type="button"
            onClick={() => setSidebarTab('requests')}
            className={`relative flex flex-col items-center gap-0.5 text-[11px] font-medium ${
              sidebarTab === 'requests' ? 'text-emerald-500' : mutedText
            }`}
          >
            <UserPlus className="h-5 w-5" />
            Requests
            {friendRequests.received.length > 0 && (
              <span className="absolute -right-1 -top-0.5 h-2 w-2 rounded-full bg-emerald-500" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setE2eeModalMode(cloudKeyBackup ? 'restore' : 'backup')}
            className={`flex flex-col items-center gap-0.5 text-[11px] font-medium ${mutedText}`}
          >
            <KeyRound className="h-5 w-5" />
            Keys
          </button>
        </nav>
      </section>

      {/* Main Active Chat Area */}
      <main
        className={`${
          activeConversation ? 'flex' : 'hidden md:flex'
        } relative flex-1 flex-col min-w-0 min-h-0 overflow-hidden`}
        onDragOver={(e) => {
          e.preventDefault();
          if (activeConversation) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file && activeConversation) setPendingFile(file);
        }}
      >
        {!activeConversation ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-500">
              <ShieldCheck className="h-8 w-8" />
            </div>
            <h2 className="mt-4 text-lg font-semibold tracking-tight">Oikko.me Private Messaging</h2>
            <p className={`mt-1.5 max-w-sm text-xs leading-relaxed ${mutedText}`}>
              Select a conversation or start a new encrypted group chat. Messages are secured with
              end-to-end AES-256-GCM encryption.
            </p>
          </div>
        ) : (
          <>
            {/* Drag & Drop Overlay */}
            {isDragging && (
              <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-emerald-600/15 backdrop-blur-xs border-2 border-dashed border-emerald-500 m-3 rounded-2xl">
                <p className="text-sm font-semibold text-emerald-400">Drop file to share</p>
              </div>
            )}

            {/* Reconnecting Status Banner */}
            {isSocketOffline && (
              <div className="flex shrink-0 items-center justify-center gap-2 border-b border-amber-500/30 bg-amber-500/15 px-3 py-1.5 text-xs font-medium text-amber-300">
                <WifiOff className="h-3.5 w-3.5" />
                <span>Reconnecting to server...</span>
              </div>
            )}

            {/* E2EE Multi-Device Sync PIN Prompt Banner */}
            {showBackupPrompt && !cloudKeyBackup && (
              <div className="flex shrink-0 items-center justify-between gap-2 border-b border-emerald-500/25 bg-emerald-500/10 px-3 sm:px-5 py-1.5 text-[11px] text-emerald-300">
                <div className="flex items-center gap-1.5 min-w-0">
                  <KeyRound className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  <span className="truncate">Set a Sync PIN to read encrypted chats on other devices</span>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setE2eeModalMode('backup')}
                    className="rounded-md bg-emerald-600 px-2.5 py-0.5 text-[11px] font-semibold text-white hover:bg-emerald-500"
                  >
                    Set PIN
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowBackupPrompt(false)}
                    className="rounded p-0.5 text-emerald-300/70 hover:text-white"
                    aria-label="Dismiss"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* Chat Header */}
            <header
              className={`flex shrink-0 items-center justify-between gap-2 border-b px-2.5 sm:px-5 py-2.5 sm:py-3 ${bgSurface} ${borderCol}`}
            >
              <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => dispatch(setActiveConversation(null))}
                  className={`md:hidden shrink-0 rounded-lg p-1.5 ${hoverItem}`}
                  aria-label="Back to chats"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>

                <div className="relative shrink-0">
                  {isActiveGroup ? (
                    <div className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
                      <Users className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                    </div>
                  ) : (
                    <UserAvatar
                      src={activeDirectFriend?.picture}
                      name={activeDirectFriend?.name}
                      className="h-9 w-9 sm:h-10 sm:w-10"
                      textClassName="text-xs"
                    />
                  )}
                  {!isActiveGroup && isDirectOnline && (
                    <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-[#131720] bg-emerald-500" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <h2 className="truncate text-sm font-semibold">
                      {isActiveGroup
                        ? activeConvObj?.name || 'Group'
                        : activeDirectFriend?.name || 'Chat'}
                    </h2>
                    {isE2eeActiveForChat && (
                      <span
                        className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-emerald-500/12 px-1.5 py-0.5 text-[10px] font-medium text-emerald-500"
                        title="End-to-End Encrypted"
                      >
                        <Lock className="h-2.5 w-2.5" />
                        <span className="hidden sm:inline">E2EE</span>
                      </span>
                    )}
                  </div>
                  <p className={`truncate text-[11px] sm:text-xs ${mutedText}`}>
                    {activeTypingInfo ? (
                      <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
                        <span className="flex items-center gap-0.5">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-bounce [animation-delay:-0.3s]" />
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-bounce [animation-delay:-0.15s]" />
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-bounce" />
                        </span>
                        <span className="truncate">{activeTypingInfo}</span>
                      </span>
                    ) : isActiveGroup ? (
                      `${activeConvObj?.participants.length || 0} members`
                    ) : isDirectOnline ? (
                      'Online'
                    ) : (
                      formatLastSeen(activeDirectFriend?.lastSeen)
                    )}
                  </p>
                </div>
              </div>

              {/* Header Actions */}
              <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
                {!isActiveGroup && activeDirectFriend && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        videoCall.callPeer(activeDirectFriend._id, false, activeDirectFriend.name)
                      }
                      className={`flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl transition ${mutedText} ${hoverItem}`}
                      title="Audio call"
                    >
                      <Phone className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        videoCall.callPeer(activeDirectFriend._id, true, activeDirectFriend.name)
                      }
                      className={`flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl transition ${mutedText} ${hoverItem}`}
                      title="Video call"
                    >
                      <Video className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setShowInChatSearch((v) => !v);
                    if (showInChatSearch) setInChatQuery('');
                  }}
                  className={`hidden sm:flex h-9 w-9 items-center justify-center rounded-xl transition ${
                    showInChatSearch
                      ? 'bg-emerald-500/15 text-emerald-500'
                      : `${mutedText} ${hoverItem}`
                  }`}
                  title="Search in conversation"
                >
                  <Search className="h-4.5 w-4.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setShowInfoDrawer((v) => !v)}
                  className={`flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl transition ${
                    showInfoDrawer ? 'bg-emerald-500/15 text-emerald-500' : `${mutedText} ${hoverItem}`
                  }`}
                  title="Chat info & encryption"
                >
                  <Info className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
                </button>
              </div>
            </header>

            {/* Pinned Message Banner */}
            {pinnedMessage && (
              <div
                className={`flex shrink-0 items-center justify-between gap-2 border-b px-3 sm:px-5 py-2 text-xs ${bgSurface} ${borderCol}`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <Pin className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  <span className="truncate font-medium">
                    {getMessageDisplayText(pinnedMessage) || pinnedMessage.fileName || 'Pinned attachment'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleTogglePin(pinnedMessage._id)}
                  className={`shrink-0 rounded p-1 text-[11px] ${mutedText} ${hoverItem}`}
                  title="Unpin message"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* In-Chat Search Bar */}
            {showInChatSearch && (
              <div
                className={`flex shrink-0 items-center gap-2 border-b px-4 py-2 ${bgSurface} ${borderCol}`}
              >
                <Search className={`h-4 w-4 ${mutedText}`} />
                <input
                  type="text"
                  value={inChatQuery}
                  onChange={(e) => setInChatQuery(e.target.value)}
                  placeholder="Search messages in this chat..."
                  autoFocus
                  className={`flex-1 bg-transparent text-xs outline-none ${
                    darkMode ? 'text-zinc-100 placeholder-zinc-500' : 'text-zinc-900 placeholder-zinc-400'
                  }`}
                />
                {inChatQuery && (
                  <button
                    type="button"
                    onClick={() => setInChatQuery('')}
                    className={`rounded p-0.5 ${mutedText}`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}

            {/* Messages Timeline */}
            <div
              ref={messagesContainerRef}
              onScroll={(e) => {
                const el = e.currentTarget;
                const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
                setShowScrollBottom(distFromBottom > 220);
              }}
              className="flex-1 overflow-y-auto px-3 sm:px-6 py-4 space-y-2"
            >
              {paginationMap[activeMessageKey] &&
                paginationMap[activeMessageKey].page < paginationMap[activeMessageKey].totalPage && (
                  <div className="flex justify-center pb-2">
                    <button
                      type="button"
                      onClick={handleLoadOlderMessages}
                      disabled={loadingOlder}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-medium transition ${borderCol} ${bgSurface} ${mutedText} hover:border-emerald-500/40 hover:text-emerald-400`}
                    >
                      {loadingOlder && <Loader2 className="h-3 w-3 animate-spin" />}
                      <span>{loadingOlder ? 'Loading...' : 'Load older messages'}</span>
                    </button>
                  </div>
                )}

              {(inChatQuery.trim()
                ? activeMessages.filter((m) =>
                    getMessageDisplayText(m)
                      .toLowerCase()
                      .includes(inChatQuery.trim().toLowerCase())
                  )
                : activeMessages
              ).map((msg, idx) => {
                const isOwn = msg.senderId === user?._id;
                const isSystem = msg.messageType === 'SYSTEM';
                const prevMsg = idx > 0 ? activeMessages[idx - 1] : null;
                const showDateDivider =
                  !prevMsg ||
                  new Date(prevMsg.createdAt).toDateString() !==
                    new Date(msg.createdAt).toDateString();

                const senderName =
                  typeof msg.sender === 'object' && msg.sender?.name ? msg.sender.name : 'Member';

                const displayText = getMessageDisplayText(msg);

                return (
                  <div key={msg._id}>
                    {showDateDivider && (
                      <div className="my-4 flex justify-center">
                        <span
                          className={`rounded-full border px-3 py-0.5 text-[11px] font-medium ${borderCol} ${bgSurface} ${mutedText}`}
                        >
                          {formatDateLabel(msg.createdAt)}
                        </span>
                      </div>
                    )}

                    {isSystem ? (
                      <div className="my-2 flex justify-center">
                        <span className={`text-xs ${mutedText}`}>{msg.content}</span>
                      </div>
                    ) : msg.messageType === 'CALL' ? (
                      (() => {
                        const callInfo = parseCallLog(msg.content);
                        const isMissedOrDeclined =
                          callInfo.outcome === 'missed' || callInfo.outcome === 'declined';
                        const label =
                          callInfo.outcome === 'missed'
                            ? isOwn
                              ? `No answer • ${callInfo.callType === 'video' ? 'Video' : 'Audio'} call`
                              : `Missed ${callInfo.callType === 'video' ? 'video' : 'audio'} call`
                            : callInfo.outcome === 'declined'
                              ? `Declined ${callInfo.callType === 'video' ? 'video' : 'audio'} call`
                              : `${callInfo.callType === 'video' ? 'Video' : 'Audio'} call`;
                        const durText = formatCallLogDuration(callInfo.duration);

                        return (
                          <div
                            className={`my-2 flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                          >
                            <div
                              className={`flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 ${bgSurface} ${
                                isMissedOrDeclined
                                  ? 'border-red-500/30'
                                  : borderCol
                              }`}
                            >
                              <div
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                                  isMissedOrDeclined
                                    ? 'bg-red-500/15 text-red-400'
                                    : 'bg-emerald-500/15 text-emerald-400'
                                }`}
                              >
                                {isMissedOrDeclined ? (
                                  <PhoneMissed className="h-4.5 w-4.5" />
                                ) : callInfo.callType === 'video' ? (
                                  <Video className="h-4.5 w-4.5" />
                                ) : isOwn ? (
                                  <PhoneOutgoing className="h-4.5 w-4.5" />
                                ) : (
                                  <PhoneIncoming className="h-4.5 w-4.5" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p
                                  className={`text-xs font-semibold ${
                                    isMissedOrDeclined ? 'text-red-400' : ''
                                  }`}
                                >
                                  {label}
                                </p>
                                <p className={`text-[11px] tabular-nums ${mutedText}`}>
                                  {durText ? `${durText} • ` : ''}
                                  {formatTime(msg.createdAt)}
                                </p>
                              </div>
                              {!isActiveGroup && activeDirectFriend && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    videoCall.callPeer(
                                      activeDirectFriend._id,
                                      callInfo.callType === 'video',
                                      activeDirectFriend.name
                                    )
                                  }
                                  className="ml-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-400 transition hover:bg-emerald-500/20"
                                >
                                  Call back
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })()
                    ) : (
                      <div
                        className={`group flex items-end gap-2 ${
                          isOwn ? 'justify-end' : 'justify-start'
                        }`}
                      >
                        <div className={`relative max-w-[82%] sm:max-w-[68%]`}>
                          {/* Sender label in group chats */}
                          {isActiveGroup && !isOwn && (
                            <p className="mb-1 ml-1 text-[11px] font-medium text-emerald-500">
                              {senderName}
                            </p>
                          )}

                          {/* Hover Quick Actions */}
                          {!msg.isDeletedForEveryone && (
                            <div
                              className={`absolute -top-7 ${
                                isOwn ? 'right-0' : 'left-0'
                              } z-10 hidden group-hover:flex items-center gap-0.5 rounded-lg border px-1 py-0.5 shadow-md ${bgSurface} ${borderCol}`}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setReactionMenuMsgId(
                                    reactionMenuMsgId === msg._id ? null : msg._id
                                  )
                                }
                                className={`rounded p-1 ${hoverItem}`}
                                title="React"
                              >
                                <Smile className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setReplyingTo(msg)}
                                className={`rounded p-1 ${hoverItem}`}
                                title="Reply"
                              >
                                <Reply className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setForwardingMsg(msg)}
                                className={`rounded p-1 ${hoverItem}`}
                                title="Forward"
                              >
                                <Forward className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleTogglePin(msg._id)}
                                className={`rounded p-1 ${msg.isPinned ? 'text-emerald-400' : ''} ${hoverItem}`}
                                title={msg.isPinned ? 'Unpin' : 'Pin'}
                              >
                                <Pin className="h-3.5 w-3.5" />
                              </button>
                              {isOwn && msg.messageType === 'TEXT' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingMessage(msg);
                                    setMessageInput(displayText);
                                  }}
                                  className={`rounded p-1 ${hoverItem}`}
                                  title="Edit"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                              )}
                              {isOwn && (
                                <button
                                  type="button"
                                  onClick={() => handleUnsend(msg._id)}
                                  className="rounded p-1 text-red-400 hover:bg-red-500/10"
                                  title="Delete for everyone"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          )}

                          {/* Reaction Picker Popover */}
                          {reactionMenuMsgId === msg._id && (
                            <div
                              className={`absolute -top-11 ${
                                isOwn ? 'right-0' : 'left-0'
                              } z-20 flex items-center gap-1 rounded-full border px-2 py-1 shadow-xl ${bgSurface} ${borderCol}`}
                            >
                              {QUICK_REACTIONS.map((emoji) => (
                                <button
                                  key={emoji}
                                  type="button"
                                  onClick={() => handleReact(msg._id, emoji)}
                                  className="text-base transition hover:scale-125"
                                >
                                  {emoji}
                                </button>
                              ))}
                            </div>
                          )}

                          {/* Message Bubble (tap or long-press on mobile opens Action Sheet) */}
                          <div
                            onClick={(e) => {
                              if (msg.isDeletedForEveryone) return;
                              const target = e.target as HTMLElement;
                              if (target.closest('a, button, img, video, audio')) return;
                              // On mobile / touch screens, tapping the bubble opens the action sheet
                              if (window.matchMedia('(max-width: 767px)').matches) {
                                setActionSheetMsg(msg);
                              }
                            }}
                            onTouchStart={() => {
                              if (msg.isDeletedForEveryone) return;
                              if (longPressTimerRef.current) window.clearTimeout(longPressTimerRef.current);
                              longPressTimerRef.current = window.setTimeout(() => {
                                setActionSheetMsg(msg);
                              }, 420);
                            }}
                            onTouchEnd={() => {
                              if (longPressTimerRef.current) {
                                window.clearTimeout(longPressTimerRef.current);
                                longPressTimerRef.current = null;
                              }
                            }}
                            onTouchMove={() => {
                              if (longPressTimerRef.current) {
                                window.clearTimeout(longPressTimerRef.current);
                                longPressTimerRef.current = null;
                              }
                            }}
                            className={`rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
                              msg.isDeletedForEveryone
                                ? `italic border ${borderCol} ${mutedText}`
                                : isOwn
                                  ? 'bg-emerald-600 text-white rounded-br-sm'
                                  : `${bgSurface} border ${borderCol} rounded-bl-sm`
                            }`}
                          >
                            {/* Quoted Reply Preview */}
                            {msg.replyTo && typeof msg.replyTo === 'object' && (
                              <div
                                className={`mb-2 rounded-lg border-l-2 border-emerald-400 px-2.5 py-1 text-xs ${
                                  isOwn ? 'bg-black/15 text-emerald-50' : 'bg-zinc-500/10'
                                }`}
                              >
                                <p className="truncate opacity-85">
                                  {msg.replyTo.isDeletedForEveryone
                                    ? 'Deleted message'
                                    : decryptedMap[msg.replyTo._id] ||
                                      msg.replyTo.content ||
                                      msg.replyTo.fileName ||
                                      'Attachment'}
                                </p>
                              </div>
                            )}

                            {/* Media Rendering */}
                            {!msg.isDeletedForEveryone && msg.fileUrl && (
                              <div className="mb-1.5">
                                {msg.messageType === 'IMAGE' && (
                                  <img
                                    src={msg.fileUrl}
                                    alt={msg.fileName || 'Image'}
                                    loading="lazy"
                                    onClick={() =>
                                      setLightboxMedia({
                                        url: msg.fileUrl!,
                                        type: 'image',
                                        name: msg.fileName,
                                      })
                                    }
                                    className="max-h-72 cursor-pointer rounded-xl object-cover"
                                  />
                                )}
                                {msg.messageType === 'VIDEO' && (
                                  <video
                                    src={msg.fileUrl}
                                    controls
                                    className="max-h-72 rounded-xl"
                                  />
                                )}
                                {msg.messageType === 'AUDIO' && (
                                  <audio src={msg.fileUrl} controls className="h-9 max-w-60" />
                                )}
                                {msg.messageType === 'FILE' && (
                                  <a
                                    href={msg.fileUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`flex items-center gap-2 rounded-xl p-2 text-xs font-medium underline-offset-2 hover:underline ${
                                      isOwn ? 'bg-black/15 text-white' : 'bg-zinc-500/10'
                                    }`}
                                  >
                                    <FileText className="h-4 w-4 shrink-0" />
                                    <span className="truncate">{msg.fileName || 'Download file'}</span>
                                  </a>
                                )}
                              </div>
                            )}

                            {/* Text content */}
                            {displayText && (
                              <p className="whitespace-pre-wrap break-words">{displayText}</p>
                            )}

                            {/* Meta row: timestamp, edited, E2EE lock, status ticks */}
                            <div
                              className={`mt-1 flex items-center justify-end gap-1 text-[10px] tabular-nums ${
                                isOwn ? 'text-emerald-100/80' : mutedText
                              }`}
                            >
                              {msg.isEncrypted && <Lock className="h-2.5 w-2.5 opacity-75" />}
                              {msg.isEdited && <span>edited</span>}
                              <span>{formatTime(msg.createdAt)}</span>
                              {isOwn && !msg.isDeletedForEveryone && (
                                <>
                                  {msg.status === 'sending' || msg.status === 'SENDING' ? (
                                    <Clock className="h-3 w-3" />
                                  ) : msg.status === 'READ' || msg.status === 'read' ? (
                                    <CheckCheck
                                      className="h-3.5 w-3.5 text-cyan-200 drop-shadow-[0_0_4px_rgba(34,211,238,0.6)]"
                                      aria-label="Seen"
                                    />
                                  ) : msg.status === 'DELIVERED' || msg.status === 'delivered' ? (
                                    <CheckCheck className="h-3.5 w-3.5 opacity-80" aria-label="Delivered" />
                                  ) : (
                                    <Check className="h-3 w-3 opacity-80" aria-label="Sent" />
                                  )}
                                </>
                              )}
                            </div>
                          </div>

                          {/* Clear "Seen" indicator under the latest read message */}
                          {isOwn && msg._id === lastReadOwnMessageId && (
                            <div className="mt-1 flex items-center justify-end gap-1.5 pr-0.5 text-[11px] font-medium text-cyan-400">
                              {!isActiveGroup && activeDirectFriend && (
                                <UserAvatar
                                  src={activeDirectFriend.picture}
                                  name={activeDirectFriend.name}
                                  className="h-4 w-4"
                                  textClassName="text-[8px]"
                                />
                              )}
                              <span>Seen</span>
                            </div>
                          )}

                          {/* Reactions Row */}
                          {msg.reactions && msg.reactions.length > 0 && (
                            <div
                              className={`mt-1 flex flex-wrap gap-1 ${
                                isOwn ? 'justify-end' : 'justify-start'
                              }`}
                            >
                              {Array.from(
                                msg.reactions.reduce((acc, r) => {
                                  acc.set(r.emoji, (acc.get(r.emoji) || 0) + 1);
                                  return acc;
                                }, new Map<string, number>())
                              ).map(([emoji, count]) => (
                                <button
                                  key={emoji}
                                  type="button"
                                  onClick={() => handleReact(msg._id, emoji)}
                                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] ${bgSurface} ${borderCol}`}
                                >
                                  <span>{emoji}</span>
                                  {count > 1 && <span className="tabular-nums">{count}</span>}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Animated 3-dot Typing Indicator Bubble */}
              <AnimatePresence>
                {activeTypingInfo && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ duration: 0.18 }}
                    className="flex items-end gap-2 justify-start pt-2 pb-1"
                  >
                    <UserAvatar
                      src={!isActiveGroup ? activeDirectFriend?.picture : null}
                      name={activeDirectFriend?.name || activeConvObj?.name}
                      className="h-7 w-7"
                      textClassName="text-[10px]"
                    />
                    <div
                      className={`inline-flex items-center gap-2.5 rounded-2xl rounded-bl-sm border border-emerald-500/30 px-4 py-2.5 shadow-sm ${
                        darkMode ? 'bg-[#161D2A]' : 'bg-emerald-50/90'
                      }`}
                    >
                      <div className="flex items-center gap-1">
                        {[0, 1, 2].map((dot) => (
                          <motion.span
                            key={dot}
                            className="h-2 w-2 rounded-full bg-emerald-400"
                            animate={{ y: [0, -5, 0], opacity: [0.45, 1, 0.45] }}
                            transition={{
                              duration: 0.85,
                              repeat: Infinity,
                              delay: dot * 0.15,
                              ease: 'easeInOut',
                            }}
                          />
                        ))}
                      </div>
                      <span className="text-xs font-medium text-emerald-400">
                        {activeTypingInfo}
                      </span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Floating Scroll-to-Bottom Button */}
            {showScrollBottom && (
              <button
                type="button"
                onClick={() => {
                  messagesContainerRef.current?.scrollTo({
                    top: messagesContainerRef.current.scrollHeight,
                    behavior: 'smooth',
                  });
                }}
                className="absolute bottom-20 right-5 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-emerald-500/35 bg-[#131720]/95 text-emerald-400 shadow-lg backdrop-blur-xs transition hover:bg-emerald-600 hover:text-white"
                title="Scroll to latest messages"
                aria-label="Scroll to bottom"
              >
                <ArrowDown className="h-4 w-4" />
              </button>
            )}

            {/* Reply / Edit Banner */}
            {(replyingTo || editingMessage) && (
              <div
                className={`flex items-center justify-between border-t px-4 py-2 text-xs ${bgSurface} ${borderCol}`}
              >
                <div className="min-w-0 flex-1 border-l-2 border-emerald-500 pl-2.5">
                  <p className="font-semibold text-emerald-500">
                    {editingMessage ? 'Editing message' : 'Replying to message'}
                  </p>
                  <p className={`truncate ${mutedText}`}>
                    {getMessageDisplayText((editingMessage || replyingTo)!)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setReplyingTo(null);
                    setEditingMessage(null);
                    setMessageInput('');
                  }}
                  className={`rounded-lg p-1 ${hoverItem}`}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Composer */}
            <form
              onSubmit={handleSendMessage}
              className={`flex shrink-0 items-center gap-2 border-t px-2.5 sm:px-4 py-2.5 ${bgSurface} ${borderCol}`}
            >
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) setPendingFile(file);
                  e.target.value = '';
                }}
              />

              {!isRecordingVoice && (
                <>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${mutedText} ${hoverItem}`}
                    title="Attach file, photo, or video"
                  >
                    <Paperclip className="h-4.5 w-4.5" />
                  </button>

                  <input
                    type="text"
                    value={messageInput}
                    onChange={(e) => handleInputChange(e.target.value)}
                    onPaste={handlePaste}
                    placeholder={
                      isE2eeActiveForChat ? 'Write an encrypted message...' : 'Write a message...'
                    }
                    className={`min-w-0 flex-1 rounded-xl border px-3.5 py-2 text-sm outline-none focus:border-emerald-500 ${inputBg}`}
                  />
                </>
              )}

              {messageInput.trim() && !isRecordingVoice ? (
                <button
                  type="submit"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white transition hover:bg-emerald-500"
                  aria-label="Send message"
                >
                  <Send className="h-4 w-4" />
                </button>
              ) : (
                <VoiceRecorder
                  onSendVoice={(audioFile, dur) => uploadAttachment(audioFile, '', dur)}
                  onRecordingChange={setIsRecordingVoice}
                />
              )}
            </form>
          </>
        )}
      </main>

      {/* Responsive Info, Group Admin & Media Gallery Drawer */}
      {activeConversation && user?._id && (
        <ChatInfoDrawer
          isOpen={showInfoDrawer}
          darkMode={darkMode}
          isActiveGroup={isActiveGroup}
          activeConvObj={activeConvObj}
          activeDirectFriend={activeDirectFriend}
          currentUserId={user._id}
          friends={friends}
          messages={activeMessages}
          isE2eeActive={isE2eeActiveForChat}
          safetyNumber={safetyNumber}
          onClose={() => setShowInfoDrawer(false)}
          onGroupUpdated={(updated) => dispatch(upsertConversation(updated))}
          onLeaveGroup={handleLeaveGroup}
          onOpenLightbox={(media) => setLightboxMedia(media)}
        />
      )}

      {/* Modals & Overlays */}
      <ProfileSettingsModal
        isOpen={showProfileSettings}
        darkMode={darkMode}
        onClose={() => setShowProfileSettings(false)}
        onOpenE2eeBackup={() => setE2eeModalMode(cloudKeyBackup ? 'restore' : 'backup')}
      />
      <AddFriendModal
        isOpen={showAddFriend}
        darkMode={darkMode}
        onClose={() => setShowAddFriend(false)}
      />

      {user?._id && (
        <CreateGroupModal
          isOpen={showCreateGroup}
          currentUserId={user._id}
          friends={friends}
          onClose={() => setShowCreateGroup(false)}
          onGroupCreated={(conv) => {
            dispatch(upsertConversation(conv));
            handleSelectConversation(conv);
          }}
        />
      )}

      {user?._id && e2eeModalMode && (
        <E2eeRecoveryModal
          isOpen={Boolean(e2eeModalMode)}
          mode={e2eeModalMode}
          userId={user._id}
          existingBackup={cloudKeyBackup}
          onClose={() => setE2eeModalMode(null)}
          onSuccess={async () => {
            setE2eeReady(true);
            setShowBackupPrompt(false);
            setDecryptedMap({});
            try {
              const pub = await getLocalPublicKeyBase64(user._id);
              if (pub) {
                await api.put('/user/e2ee/public-key', { publicKey: pub });
              }
              const backupRes = await api.get('/user/e2ee/backup');
              if (backupRes.data?.data?.ciphertext) {
                setCloudKeyBackup(backupRes.data.data);
              }
            } catch {
              // Non-blocking
            }
          }}
        />
      )}

      <AttachmentPreviewModal
        file={pendingFile}
        isEncrypted={isE2eeActiveForChat}
        uploading={isUploading}
        progress={uploadProgress}
        onClose={() => setPendingFile(null)}
        onSend={(file, caption) => uploadAttachment(file, caption)}
      />

      <MediaLightbox media={lightboxMedia} onClose={() => setLightboxMedia(null)} />

      <ForwardMessageModal
        isOpen={Boolean(forwardingMsg)}
        darkMode={darkMode}
        previewText={
          forwardingMsg
            ? getMessageDisplayText(forwardingMsg) || forwardingMsg.fileName || 'Attachment'
            : ''
        }
        conversations={conversations}
        onClose={() => setForwardingMsg(null)}
        onForward={handleForwardMessage}
      />

      {/* Mobile / Touch Message Action Sheet (React, Reply, Copy, Edit, Delete) */}
      <AnimatePresence>
        {actionSheetMsg && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActionSheetMsg(null)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs p-3"
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-md overflow-hidden rounded-2xl border shadow-2xl ${bgSurface} ${borderCol}`}
            >
              {/* Quick Reactions Row */}
              <div className={`flex items-center justify-around border-b px-4 py-3 ${borderCol}`}>
                {QUICK_REACTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      handleReact(actionSheetMsg._id, emoji);
                      setActionSheetMsg(null);
                    }}
                    className="flex h-10 w-10 items-center justify-center rounded-full text-xl transition active:scale-125 hover:bg-zinc-800/60"
                  >
                    {emoji}
                  </button>
                ))}
              </div>

              {/* Action Buttons */}
              <div className="p-2 space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setReplyingTo(actionSheetMsg);
                    setActionSheetMsg(null);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium ${hoverItem}`}
                >
                  <Reply className="h-4 w-4 text-emerald-400" />
                  <span>Reply</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setForwardingMsg(actionSheetMsg);
                    setActionSheetMsg(null);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium ${hoverItem}`}
                >
                  <Forward className="h-4 w-4 text-emerald-400" />
                  <span>Forward</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    handleTogglePin(actionSheetMsg._id);
                    setActionSheetMsg(null);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium ${hoverItem}`}
                >
                  <Pin className="h-4 w-4 text-amber-400" />
                  <span>{actionSheetMsg.isPinned ? 'Unpin message' : 'Pin message'}</span>
                </button>

                {getMessageDisplayText(actionSheetMsg) && (
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard
                        ?.writeText(getMessageDisplayText(actionSheetMsg))
                        .then(() => toast.success('Copied to clipboard'))
                        .catch(() => undefined);
                      setActionSheetMsg(null);
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium ${hoverItem}`}
                  >
                    <Copy className="h-4 w-4 text-zinc-400" />
                    <span>Copy text</span>
                  </button>
                )}

                {actionSheetMsg.senderId === user?._id && actionSheetMsg.messageType === 'TEXT' && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingMessage(actionSheetMsg);
                      setMessageInput(getMessageDisplayText(actionSheetMsg));
                      setActionSheetMsg(null);
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium ${hoverItem}`}
                  >
                    <Pencil className="h-4 w-4 text-sky-400" />
                    <span>Edit message</span>
                  </button>
                )}

                {actionSheetMsg.senderId === user?._id && (
                  <button
                    type="button"
                    onClick={() => {
                      handleUnsend(actionSheetMsg._id);
                      setActionSheetMsg(null);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-red-400 hover:bg-red-500/10"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Delete for everyone</span>
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <VideoCall
        stream={videoCall.stream}
        userVideo={videoCall.userVideo}
        callAccepted={videoCall.callAccepted}
        callUser={videoCall.callUser}
        calleeName={videoCall.calleeName}
        isCalling={videoCall.isCalling}
        callType={videoCall.callType}
        callDuration={videoCall.callDuration}
        isScreenSharing={videoCall.isScreenSharing}
        answerCall={videoCall.answerCall}
        rejectCall={videoCall.rejectCall}
        leaveCall={() => videoCall.leaveCall(true)}
        toggleScreenShare={videoCall.toggleScreenShare}
      />
    </div>
  );
}
