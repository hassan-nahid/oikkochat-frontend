import { useEffect, useState, useRef, useCallback, useMemo, type CSSProperties } from 'react';
import { useNavigate } from 'react-router';
import {
  ArrowDown,
  Check,
  CheckCheck,
  Clock,
  FileText,
  KeyRound,
  Loader2,
  Lock,
  MessageSquare,
  Pin,
  Search,
  ShieldCheck,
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
import MediaLightbox from '../components/chat/MediaLightbox';
import CreateGroupModal from '../components/chat/CreateGroupModal';
import ProfileSettingsModal from '../components/chat/ProfileSettingsModal';
import ChatInfoDrawer from '../components/chat/ChatInfoDrawer';
import ForwardMessageModal from '../components/chat/ForwardMessageModal';
import CommandPalette from '../components/chat/CommandPalette';
import ChatSidebarHeader from '../components/chat/ChatSidebarHeader';
import ChatFilterChips from '../components/chat/ChatFilterChips';
import ConversationRow from '../components/chat/ConversationRow';
import SidebarUserFooter from '../components/chat/SidebarUserFooter';
import ChatConversationHeader from '../components/chat/ChatConversationHeader';
import { HoverReactionBar, MobileMessageActionSheet } from '../components/chat/MessageActionBar';
import VoiceMessageBubble from '../components/chat/VoiceMessageBubble';
import CallHistoryCard from '../components/chat/CallHistoryCard';
import TypingIndicatorPill from '../components/chat/TypingIndicatorPill';
import ChatComposerBar from '../components/chat/ChatComposerBar';
import UserAvatar from '../components/ui/UserAvatar';
import { useAccentTheme } from '../context/AccentThemeContext';
import {
  isBrowserNotifEnabled,
  playMessageSound,
  showBrowserNotification,
  subscribeToWebPush,
} from '../lib/notifications';
import { initCapacitorPush } from '../lib/capacitorPush';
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
  const [darkMode] = useState(true);
  const [sidebarTab, setSidebarTab] = useState<'chats' | 'friends' | 'requests'>('chats');
  const [chatFilter, setChatFilter] = useState<'all' | 'direct' | 'group' | 'unread'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showInfoDrawer, setShowInfoDrawer] = useState(false);
  const [showPalette, setShowPalette] = useState(false);

  // Modals
  const [showAddFriend, setShowAddFriend] = useState(false);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [showProfileSettings, setShowProfileSettings] = useState(false);
  const [e2eeModalMode, setE2eeModalMode] = useState<'backup' | 'restore' | null>(null);
  const [e2eeModalMandatory, setE2eeModalMandatory] = useState(false);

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
  const [actionSheetMsg, setActionSheetMsg] = useState<IMessage | null>(null);
  const [forwardingMsg, setForwardingMsg] = useState<IMessage | null>(null);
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
  const { getChatTheme, getChatWallpaper } = useAccentTheme();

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
        let backupCheckSucceeded = false;
        try {
          const backupRes = await api.get('/user/e2ee/backup');
          backupCheckSucceeded = true;
          if (backupRes.data?.data?.ciphertext) {
            existingCloudBackup = backupRes.data.data;
            if (!cancelled) setCloudKeyBackup(existingCloudBackup);
          }
        } catch {
          // Offline / transient error — skip mandatory modal until server is reachable
        }

        // 2. Check if this device already has a local key pair
        const existingLocalPub = await getLocalPublicKeyBase64(user._id);

        if (!existingLocalPub && existingCloudBackup) {
          // Brand new device AND user already has a PIN backup -> require PIN unlock before chatting
          if (!cancelled) {
            setE2eeModalMandatory(true);
            setE2eeModalMode('restore');
          }
          return;
        }

        const { publicKeyBase64 } = await initUserE2EE(user._id);
        await api.put('/user/e2ee/public-key', { publicKey: publicKeyBase64 });
        if (!cancelled) {
          setE2eeReady(true);
          if (backupCheckSucceeded && !existingCloudBackup) {
            // Mandatory one-time 6-digit PIN setup so messages & voice notes stay unlocked across devices
            setShowBackupPrompt(true);
            setE2eeModalMandatory(true);
            setE2eeModalMode('backup');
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

  // Initial data load + automatic Web Push subscription sync
  useEffect(() => {
    dispatch(fetchConversations());
    dispatch(getMe());
    dispatch(getOnlineFriends());

    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted' &&
      isBrowserNotifEnabled()
    ) {
      void subscribeToWebPush(api);
    }

    void initCapacitorPush();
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

  const bgSurface = 'bg-white/[0.04]';
  const borderCol = 'border-white/[0.08]';
  const mutedText = 'text-[#8895a1]';

  const getMessageDisplayText = (msg: IMessage): string => {
    if (msg.isDeletedForEveryone) return 'This message was deleted';
    if (msg.isEncrypted) {
      return decryptedMap[msg._id] || msg.decryptedContent || 'Decrypting...';
    }
    return msg.content || '';
  };

  // Keyboard shortcut: Ctrl+K / Cmd+K opens Command Palette
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowPalette((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Android hardware back button handler (Capacitor)
  useEffect(() => {
    const handleAndroidBack = (e: Event) => {
      if (e2eeModalMode) {
        e.preventDefault();
        if (!e2eeModalMandatory) {
          setE2eeModalMode(null);
        }
      } else if (lightboxMedia) {
        e.preventDefault();
        setLightboxMedia(null);
      } else if (actionSheetMsg) {
        e.preventDefault();
        setActionSheetMsg(null);
      } else if (showPalette) {
        e.preventDefault();
        setShowPalette(false);
      } else if (showAddFriend) {
        e.preventDefault();
        setShowAddFriend(false);
      } else if (showCreateGroup) {
        e.preventDefault();
        setShowCreateGroup(false);
      } else if (showProfileSettings) {
        e.preventDefault();
        setShowProfileSettings(false);
      } else if (forwardingMsg) {
        e.preventDefault();
        setForwardingMsg(null);
      } else if (pendingFile) {
        e.preventDefault();
        setPendingFile(null);
      } else if (showInfoDrawer) {
        e.preventDefault();
        setShowInfoDrawer(false);
      } else if (activeConversation) {
        e.preventDefault();
        dispatch(setActiveConversation(null));
      } else if (sidebarTab !== 'chats') {
        e.preventDefault();
        setSidebarTab('chats');
      }
    };

    window.addEventListener('oikko:android-back', handleAndroidBack);
    return () => window.removeEventListener('oikko:android-back', handleAndroidBack);
  }, [
    actionSheetMsg,
    activeConversation,
    dispatch,
    e2eeModalMandatory,
    e2eeModalMode,
    forwardingMsg,
    lightboxMedia,
    pendingFile,
    showAddFriend,
    showCreateGroup,
    showInfoDrawer,
    showPalette,
    showProfileSettings,
    sidebarTab,
  ]);

  // Seed a single guarded history entry on /chat mount
  useEffect(() => {
    window.history.pushState({ oikkoChatGuard: true }, '', '/chat');
  }, []);

  // Browser / PWA History Guard: prevent Back button from jumping back to Google OAuth or /login
  useEffect(() => {
    const handlePopState = () => {
      if (lightboxMedia) {
        setLightboxMedia(null);
      } else if (actionSheetMsg) {
        setActionSheetMsg(null);
      } else if (showInfoDrawer) {
        setShowInfoDrawer(false);
      } else if (activeConversation) {
        dispatch(setActiveConversation(null));
      } else if (sidebarTab !== 'chats') {
        setSidebarTab('chats');
      }
      // Keep the user inside /chat instead of backing out to accounts.google.com or /login
      window.history.pushState({ oikkoChatGuard: true }, '', '/chat');
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [actionSheetMsg, activeConversation, dispatch, lightboxMedia, showInfoDrawer, sidebarTab]);

  const handleLogout = async () => {
    await dispatch(logout());
    navigate('/login');
  };

  const totalUnreadConversations = useMemo(
    () => conversations.filter((c) => (c.unreadCount || 0) > 0).length,
    [conversations]
  );

  const activeChatTheme = getChatTheme(activeMessageKey);
  const activeChatWallpaper = getChatWallpaper(activeMessageKey);
  const scopedChatStyle = useMemo(
    () =>
      ({
        ...(activeConversation ? activeChatWallpaper.style : {}),
        '--ac': activeChatTheme.primary,
        '--ac2': activeChatTheme.secondary,
      }) as CSSProperties,
    [activeConversation, activeChatWallpaper.style, activeChatTheme.primary, activeChatTheme.secondary]
  );

  return (
    <div className="fixed inset-0 z-10 flex h-[100dvh] w-full gap-0 overflow-hidden bg-transparent p-0 pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)] text-[#eef3f6] lg:gap-3.5 lg:p-3.5">
      {/* Left Floating Glass Panel: Conversations, Friends & Requests */}
      <section
        className={`${
          activeConversation ? 'hidden lg:flex' : 'flex'
        } oikko-glass w-full shrink-0 flex-col overflow-hidden rounded-none border-0 lg:w-[356px] lg:rounded-[30px] lg:border`}
      >
        <ChatSidebarHeader
          pendingRequestsCount={friendRequests.received.length}
          onGoHome={() => {
            setSidebarTab('chats');
            setChatFilter('all');
            setSearchQuery('');
            dispatch(setActiveConversation(null));
          }}
          onOpenRequests={() => setSidebarTab(sidebarTab === 'requests' ? 'chats' : 'requests')}
          onCreateGroup={() => setShowCreateGroup(true)}
          onAddFriends={() => setShowAddFriend(true)}
        />

        {/* Quick Mode Switcher when viewing Friends or Requests */}
        {sidebarTab !== 'chats' && (
          <div className="mx-4 mb-2 flex items-center justify-between rounded-2xl border border-white/[0.08] bg-white/[0.04] px-3.5 py-2 text-xs">
            <span className="font-bold text-[#eef3f6]">
              {sidebarTab === 'friends' ? 'Friends Directory' : 'Friend Requests'}
            </span>
            <button
              type="button"
              onClick={() => setSidebarTab('chats')}
              className="cursor-pointer font-bold text-[var(--ac)] hover:underline"
            >
              Back to chats
            </button>
          </div>
        )}

        {/* Search + Command Palette Trigger & Filter Chips */}
        {sidebarTab === 'chats' && (
          <>
            <div className="mx-4 mb-2.5 mt-1 flex items-center gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.045] px-3.5 text-[#8895a1] focus-within:border-[var(--ac)]/40">
              <Search className="h-4 w-4 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search or jump to…"
                className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-[#eef3f6] placeholder-[#8895a1] outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPalette(true)}
                className="hidden shrink-0 cursor-pointer rounded-lg border border-white/[0.09] px-1.5 py-0.5 text-[11px] font-bold text-[#8895a1] transition hover:bg-white/[0.08] hover:text-[#eef3f6] sm:inline-block"
                title="Open Command Palette (Ctrl+K)"
              >
                Ctrl K
              </button>
            </div>

            <ChatFilterChips
              active={chatFilter}
              onChange={setChatFilter}
              unreadCount={totalUnreadConversations}
            />
          </>
        )}

        {/* Sidebar Body */}
        <div className="flex-1 overflow-y-auto px-2 pb-2">
          {sidebarTab === 'chats' && (
            <div className="space-y-0.5">
              {filteredConversations.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                  <div className="grid h-14 w-14 place-items-center rounded-[20px] bg-white/[0.05] text-[#8895a1]">
                    <MessageSquare className="h-6 w-6" />
                  </div>
                  <p className="mt-3.5 text-sm font-bold text-[#eef3f6]">Nothing here yet</p>
                  <p className="mt-1 text-xs text-[#8895a1]">
                    Start a chat from Friends or tap + to add someone.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSidebarTab('friends')}
                    className="oikko-btn-ghost mt-4 cursor-pointer rounded-xl px-4 py-2 text-xs"
                  >
                    Browse friends ({friends.length})
                  </button>
                </div>
              ) : (
                filteredConversations.map((conv) => {
                  const isGroup = conv.type === 'group';
                  const title = isGroup ? conv.name || 'Group' : conv.otherUser?.name || 'User';
                  const avatar = isGroup ? conv.avatar : conv.otherUser?.picture;
                  const isSelected = activeMessageKey === conv._id;
                  const isOnline = Boolean(
                    !isGroup &&
                      conv.otherUser &&
                      (onlineUsers.includes(conv.otherUser._id) || conv.otherUser.isOnline)
                  );

                  const convTypingEntry =
                    typingUsers[conv._id] ||
                    (!isGroup && conv.otherUser ? typingUsers[conv.otherUser._id] : undefined);
                  const isConvTyping = Boolean(convTypingEntry);

                  let preview = 'No messages yet';
                  if (conv.lastMessage) {
                    if (conv.lastMessage.isDeletedForEveryone) {
                      preview = 'Message deleted';
                    } else if (conv.lastMessage.messageType === 'IMAGE') {
                      preview = 'Sent a photo';
                    } else if (conv.lastMessage.messageType === 'VIDEO') {
                      preview = 'Sent a video';
                    } else if (conv.lastMessage.messageType === 'AUDIO') {
                      preview = 'Voice message';
                    } else if (conv.lastMessage.messageType === 'FILE') {
                      preview = conv.lastMessage.fileName || 'Sent a file';
                    } else if (conv.lastMessage.messageType === 'CALL') {
                      const info = parseCallLog(conv.lastMessage.content);
                      preview =
                        info.outcome === 'missed'
                          ? `Missed ${info.callType} call`
                          : info.outcome === 'declined'
                            ? `Declined ${info.callType} call`
                            : `${info.callType === 'video' ? 'Video' : 'Audio'} call`;
                    } else if (conv.lastMessage.isEncrypted) {
                      preview = decryptedMap[conv.lastMessage._id] || 'Encrypted message';
                    } else {
                      preview = conv.lastMessage.content || '';
                    }
                  }

                  return (
                    <ConversationRow
                      key={conv._id}
                      name={title}
                      avatar={avatar}
                      preview={preview}
                      timeLabel={conv.lastMessageAt ? formatTime(conv.lastMessageAt) : undefined}
                      unreadCount={conv.unreadCount}
                      isOnline={isOnline}
                      isGroup={isGroup}
                      isActive={isSelected}
                      isTyping={isConvTyping}
                      onClick={() => handleSelectConversation(conv)}
                    />
                  );
                })
              )}

              {friends.length > 0 && filteredConversations.length > 0 && (
                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={() => setSidebarTab('friends')}
                    className="cursor-pointer rounded-full px-3 py-1 text-xs font-semibold text-[#8895a1] transition hover:bg-white/[0.06] hover:text-[#eef3f6]"
                  >
                    View all friends ({friends.length})
                  </button>
                </div>
              )}
            </div>
          )}

          {sidebarTab === 'friends' && (
            <div className="space-y-0.5">
              {friends.length === 0 ? (
                <p className="py-12 text-center text-xs text-[#8895a1]">
                  No friends yet. Tap Add friends to connect.
                </p>
              ) : (
                friends.map((friend) => {
                  const online = onlineUsers.includes(friend._id) || Boolean(friend.isOnline);
                  return (
                    <ConversationRow
                      key={friend._id}
                      name={friend.name}
                      avatar={friend.picture}
                      preview={`@${friend.username} · ${online ? 'Online' : 'Offline'}`}
                      isOnline={online}
                      isActive={false}
                      onClick={() => handleSelectFriend(friend)}
                    />
                  );
                })
              )}
            </div>
          )}

          {sidebarTab === 'requests' && <FriendRequestsPanel darkMode={darkMode} />}
        </div>

        <SidebarUserFooter
          name={user?.name}
          picture={user?.picture}
          e2eeReady={e2eeReady}
          onOpenProfile={() => setShowProfileSettings(true)}
          onOpenKeys={() => {
            setE2eeModalMandatory(false);
            setE2eeModalMode(cloudKeyBackup ? 'restore' : 'backup');
          }}
          onLogout={handleLogout}
        />
      </section>

      {/* Center Floating Glass Panel: Active Conversation (scoped per-chat theme & wallpaper) */}
      <main
        onPaste={handlePaste}
        style={scopedChatStyle}
        className={`${
          activeConversation ? 'flex' : 'hidden lg:flex'
        } ${
          activeConversation
            ? 'border-white/[0.08] shadow-[0_30px_80px_rgba(0,0,0,0.52)]'
            : 'oikko-glass'
        } relative min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-none border-0 transition-[background] duration-300 lg:rounded-[30px] lg:border`}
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
            <div
              className="grid h-16 w-16 place-items-center rounded-[22px] text-[var(--ac)]"
              style={{ background: 'color-mix(in srgb, var(--ac) 12%, transparent)' }}
            >
              <ShieldCheck className="h-8 w-8" />
            </div>
            <h2 className="mt-4 text-xl font-extrabold tracking-[-0.02em] text-[#eef3f6]">
              Messages that stay only yours
            </h2>
            <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-[#8895a1]">
              Select a conversation, create an encrypted group, or press{' '}
              <kbd className="rounded-md border border-white/[0.1] bg-white/[0.06] px-1.5 py-0.5 font-mono text-xs text-[#eef3f6]">
                Ctrl K
              </kbd>{' '}
              to jump anywhere.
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
                    onClick={() => {
                      setE2eeModalMandatory(true);
                      setE2eeModalMode('backup');
                    }}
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
            <ChatConversationHeader
              title={
                isActiveGroup
                  ? activeConvObj?.name || 'Group'
                  : activeDirectFriend?.name || 'Chat'
              }
              subtitle={
                isActiveGroup
                  ? `${activeConvObj?.participants.length || 0} members`
                  : isDirectOnline
                    ? 'Online now'
                    : formatLastSeen(activeDirectFriend?.lastSeen)
              }
              avatar={isActiveGroup ? activeConvObj?.avatar : activeDirectFriend?.picture}
              isOnline={!isActiveGroup && isDirectOnline}
              isGroup={isActiveGroup}
              isEncrypted={isE2eeActiveForChat}
              isTyping={Boolean(activeTypingInfo)}
              showInfoActive={showInfoDrawer}
              onBack={() => dispatch(setActiveConversation(null))}
              onToggleSearch={() => {
                setShowInChatSearch((v) => !v);
                if (showInChatSearch) setInChatQuery('');
              }}
              onStartAudioCall={
                !isActiveGroup && activeDirectFriend
                  ? () => videoCall.callPeer(activeDirectFriend._id, false, activeDirectFriend.name)
                  : undefined
              }
              onStartVideoCall={
                !isActiveGroup && activeDirectFriend
                  ? () => videoCall.callPeer(activeDirectFriend._id, true, activeDirectFriend.name)
                  : undefined
              }
              onToggleInfo={() => setShowInfoDrawer((v) => !v)}
            />

            {/* Pinned Message Banner */}
            {pinnedMessage && (
              <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/[0.08] bg-white/[0.03] px-4 py-2 text-xs">
                <div className="flex min-w-0 items-center gap-2">
                  <Pin className="h-3.5 w-3.5 shrink-0 text-[var(--ac)]" />
                  <span className="truncate font-semibold text-[#eef3f6]">
                    {getMessageDisplayText(pinnedMessage) || pinnedMessage.fileName || 'Pinned attachment'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleTogglePin(pinnedMessage._id)}
                  className="shrink-0 cursor-pointer rounded-lg p-1 text-[#8895a1] hover:bg-white/[0.08] hover:text-[#eef3f6]"
                  title="Unpin message"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* In-Chat Search Bar */}
            {showInChatSearch && (
              <div className="flex shrink-0 items-center gap-2.5 border-b border-white/[0.08] bg-white/[0.03] px-4 py-2.5">
                <Search className="h-4 w-4 text-[#8895a1]" />
                <input
                  type="text"
                  value={inChatQuery}
                  onChange={(e) => setInChatQuery(e.target.value)}
                  placeholder="Search messages in this chat…"
                  autoFocus
                  className="flex-1 bg-transparent text-xs text-[#eef3f6] placeholder-[#8895a1] outline-none"
                />
                {inChatQuery && (
                  <button
                    type="button"
                    onClick={() => setInChatQuery('')}
                    className="cursor-pointer rounded-lg p-1 text-[#8895a1] hover:text-[#eef3f6]"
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
                        <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-3.5 py-1 text-[12px] font-medium text-[#8895a1]">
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
                          <div className={`my-2 flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
                            <CallHistoryCard
                              title={label}
                              subtitle={`${durText ? `${durText} · ` : ''}${formatTime(msg.createdAt)}`}
                              isMissed={isMissedOrDeclined}
                              isVideo={callInfo.callType === 'video'}
                              isOutgoing={isOwn}
                              onCallBack={
                                !isActiveGroup && activeDirectFriend
                                  ? () =>
                                      videoCall.callPeer(
                                        activeDirectFriend._id,
                                        callInfo.callType === 'video',
                                        activeDirectFriend.name
                                      )
                                  : undefined
                              }
                            />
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
                            <HoverReactionBar
                              isOutgoing={isOwn}
                              canEdit={Boolean(isOwn && msg.messageType === 'TEXT')}
                              isPinned={Boolean(msg.isPinned)}
                              onReact={(emoji) => handleReact(msg._id, emoji)}
                              onReply={() => setReplyingTo(msg)}
                              onEdit={() => {
                                setEditingMessage(msg);
                                setMessageInput(displayText);
                              }}
                              onPin={() => handleTogglePin(msg._id)}
                              onForward={() => setForwardingMsg(msg)}
                              onDelete={() => handleUnsend(msg._id)}
                            />
                          )}

                          {/* Message Bubble (double-click reacts ❤️; tap/long-press on mobile opens Action Sheet) */}
                          <div
                            onDoubleClick={() => {
                              if (!msg.isDeletedForEveryone) {
                                handleReact(msg._id, '❤️');
                              }
                            }}
                            onClick={(e) => {
                              if (msg.isDeletedForEveryone) return;
                              const target = e.target as HTMLElement;
                              if (target.closest('a, button, img, video, audio')) return;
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
                            className={`animate-oikko-pop px-3.5 py-2.5 text-[15px] leading-relaxed ${
                              msg.isDeletedForEveryone
                                ? 'rounded-[20px] border border-white/[0.08] bg-white/[0.03] italic text-[#8895a1]'
                                : isOwn
                                  ? 'oikko-bubble-out'
                                  : 'oikko-bubble-in'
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
                                  <VoiceMessageBubble
                                    src={msg.fileUrl}
                                    durationHint={msg.fileMetadata?.duration}
                                    isOutgoing={isOwn}
                                  />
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
              {activeTypingInfo && (
                <div className="flex items-end justify-start gap-2 pb-1 pt-2">
                  <TypingIndicatorPill label={activeTypingInfo} />
                </div>
              )}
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
                className="oikko-glass-strong absolute bottom-24 right-5 z-20 grid h-10 w-10 cursor-pointer place-items-center rounded-full text-[var(--ac)] shadow-xl transition hover:scale-105"
                title="Scroll to latest messages"
                aria-label="Scroll to bottom"
              >
                <ArrowDown className="h-4.5 w-4.5" />
              </button>
            )}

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

            {/* Floating Glass Composer Bar */}
            <ChatComposerBar
              value={messageInput}
              onChange={handleInputChange}
              onSubmit={handleSendMessage}
              onAttachClick={() => fileInputRef.current?.click()}
              onSendVoice={(audioFile, dur) => uploadAttachment(audioFile, '', dur)}
              replyBanner={
                replyingTo
                  ? {
                      senderName:
                        replyingTo.senderId === user?._id
                          ? 'You'
                          : typeof replyingTo.sender === 'object' && replyingTo.sender?.name
                            ? replyingTo.sender.name
                            : 'Reply',
                      preview:
                        getMessageDisplayText(replyingTo) ||
                        replyingTo.fileName ||
                        'Attachment',
                    }
                  : null
              }
              onClearReply={() => setReplyingTo(null)}
              editingBanner={editingMessage ? getMessageDisplayText(editingMessage) : null}
              onCancelEdit={() => {
                setEditingMessage(null);
                setMessageInput('');
              }}
              uploading={isUploading}
            />
          </>
        )}
      </main>

      {/* Responsive Info, Group Admin & Media Gallery Drawer */}
      {activeConversation && user?._id && (
        <ChatInfoDrawer
          isOpen={showInfoDrawer}
          chatId={activeMessageKey}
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
          onStartAudioCall={
            !isActiveGroup && activeDirectFriend
              ? () => videoCall.callPeer(activeDirectFriend._id, false, activeDirectFriend.name)
              : undefined
          }
          onStartVideoCall={
            !isActiveGroup && activeDirectFriend
              ? () => videoCall.callPeer(activeDirectFriend._id, true, activeDirectFriend.name)
              : undefined
          }
        />
      )}

      {/* Modals & Overlays */}
      <ProfileSettingsModal
        isOpen={showProfileSettings}
        darkMode={darkMode}
        onClose={() => setShowProfileSettings(false)}
        onOpenE2eeBackup={() => {
          setE2eeModalMandatory(false);
          setE2eeModalMode(cloudKeyBackup ? 'restore' : 'backup');
        }}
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
          mandatory={e2eeModalMandatory}
          userId={user._id}
          existingBackup={cloudKeyBackup}
          onClose={() => {
            if (!e2eeModalMandatory) {
              setE2eeModalMode(null);
            }
          }}
          onResetToNewPin={() => {
            setCloudKeyBackup(null);
            setE2eeModalMandatory(true);
            setE2eeModalMode('backup');
          }}
          onSuccess={async () => {
            setE2eeModalMandatory(false);
            setE2eeModalMode(null);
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
              dispatch(fetchConversations());
              if (activeConvObj?._id) {
                dispatch(fetchMessages({ key: activeConvObj._id, conversationId: activeConvObj._id, page: 1 }));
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

      {/* Mobile / Touch Message Action Sheet */}
      <MobileMessageActionSheet
        open={Boolean(actionSheetMsg)}
        previewText={
          actionSheetMsg
            ? getMessageDisplayText(actionSheetMsg) || actionSheetMsg.fileName || 'Message'
            : ''
        }
        canEdit={Boolean(
          actionSheetMsg &&
            actionSheetMsg.senderId === user?._id &&
            actionSheetMsg.messageType === 'TEXT'
        )}
        canDeleteForEveryone={Boolean(actionSheetMsg && actionSheetMsg.senderId === user?._id)}
        isPinned={Boolean(actionSheetMsg?.isPinned)}
        onClose={() => setActionSheetMsg(null)}
        onReact={(emoji) => {
          if (actionSheetMsg) handleReact(actionSheetMsg._id, emoji);
        }}
        onReply={() => {
          if (actionSheetMsg) setReplyingTo(actionSheetMsg);
        }}
        onCopy={
          actionSheetMsg && getMessageDisplayText(actionSheetMsg)
            ? () => {
                navigator.clipboard
                  ?.writeText(getMessageDisplayText(actionSheetMsg))
                  .then(() => toast.success('Copied to clipboard'))
                  .catch(() => undefined);
              }
            : undefined
        }
        onEdit={() => {
          if (actionSheetMsg) {
            setEditingMessage(actionSheetMsg);
            setMessageInput(getMessageDisplayText(actionSheetMsg));
          }
        }}
        onPin={() => {
          if (actionSheetMsg) handleTogglePin(actionSheetMsg._id);
        }}
        onForward={() => {
          if (actionSheetMsg) setForwardingMsg(actionSheetMsg);
        }}
        onDeleteForMe={() => {
          if (actionSheetMsg) handleUnsend(actionSheetMsg._id);
        }}
        onDeleteForEveryone={() => {
          if (actionSheetMsg) handleUnsend(actionSheetMsg._id);
        }}
      />

      {/* Command Palette (Ctrl+K) */}
      <CommandPalette
        open={showPalette}
        onClose={() => setShowPalette(false)}
        chats={conversations.map((c) => ({
          id: c._id,
          name: c.type === 'group' ? c.name || 'Group' : c.otherUser?.name || 'User',
          isGroup: c.type === 'group',
        }))}
        onSelectChat={(id) => {
          const found = conversations.find((c) => c._id === id);
          if (found) handleSelectConversation(found);
        }}
        onAddFriends={() => setShowAddFriend(true)}
        onCreateGroup={() => setShowCreateGroup(true)}
        onOpenKeys={() => setE2eeModalMode(cloudKeyBackup ? 'restore' : 'backup')}
        onOpenProfile={() => setShowProfileSettings(true)}
        onStartAudioCall={
          !isActiveGroup && activeDirectFriend
            ? () => videoCall.callPeer(activeDirectFriend._id, false, activeDirectFriend.name)
            : undefined
        }
        onStartVideoCall={
          !isActiveGroup && activeDirectFriend
            ? () => videoCall.callPeer(activeDirectFriend._id, true, activeDirectFriend.name)
            : undefined
        }
      />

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
        isSpeakerOn={videoCall.isSpeakerOn}
        answerCall={videoCall.answerCall}
        rejectCall={videoCall.rejectCall}
        leaveCall={() => videoCall.leaveCall(true)}
        toggleScreenShare={videoCall.toggleScreenShare}
        toggleSpeaker={videoCall.toggleSpeaker}
      />
    </div>
  );
}
