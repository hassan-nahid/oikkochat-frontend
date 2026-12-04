export interface IUser {
  _id: string;
  name: string;
  username: string;
  email: string;
  phone?: string;
  picture?: string;
  address?: string;
  isVerified?: boolean;
  role: string;
  friends?: (string | IUser)[];
  pendingRequests?: (string | IUser)[];
  sentRequests?: (string | IUser)[];
  blockedUsers?: string[];
  isOnline?: boolean;
  lastSeen?: Date | string;
  e2eePublicKey?: string;
  relationshipStatus?: 'none' | 'friend' | 'blocked' | 'request_sent' | 'request_received';
}

export interface IMessageReaction {
  emoji: string;
  userId: string;
}

export interface IMessageEncryption {
  iv: string;
  keyVersion?: number;
  algorithm?: string;
}

export interface IMessageFileMetadata {
  iv?: string;
  mimeType?: string;
  duration?: number;
}

export interface IMessage {
  _id: string;
  conversationId?: string;
  sender?: string | { _id: string; name: string; username: string; picture?: string };
  receiver?: string | { _id: string; name: string; username: string; picture?: string };
  senderId: string;
  receiverId?: string;
  content?: string;
  decryptedContent?: string;
  type?: 'text' | 'file' | 'image' | 'video' | 'audio' | 'system' | 'call';
  messageType?: 'TEXT' | 'IMAGE' | 'VIDEO' | 'FILE' | 'AUDIO' | 'SYSTEM' | 'CALL';
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
  fileMetadata?: IMessageFileMetadata;
  isEncrypted?: boolean;
  encryption?: IMessageEncryption;
  replyTo?: string | {
    _id: string;
    content?: string;
    messageType?: string;
    fileName?: string;
    sender?: { _id: string; name: string; username: string };
    isEncrypted?: boolean;
    encryption?: IMessageEncryption;
    isDeletedForEveryone?: boolean;
  };
  reactions?: IMessageReaction[];
  readBy?: { userId: string; readAt: string }[];
  status: 'sent' | 'delivered' | 'read' | 'sending' | 'failed' | 'SENT' | 'DELIVERED' | 'READ' | 'SENDING' | 'FAILED';
  isEdited?: boolean;
  editedAt?: Date | string;
  isPinned?: boolean;
  expiresAt?: Date | string;
  isDeleted?: boolean;
  isDeletedForEveryone?: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface IEncryptedGroupKeyEntry {
  ciphertext: string;
  iv: string;
  senderPublicKey: string;
  keyVersion: number;
}

export interface IConversation {
  _id: string;
  type: 'direct' | 'group';
  name?: string | null;
  description?: string | null;
  avatar?: string | null;
  participants: (string | IUser)[];
  admins?: string[];
  createdBy?: string | null;
  otherUser?: IUser | null;
  lastMessage?: IMessage | null;
  lastMessageAt?: Date | string;
  unreadCount: number;
  keyVersion?: number;
  disappearingSeconds?: number;
  inviteCode?: string | null;
  myEncryptedGroupKey?: IEncryptedGroupKeyEntry | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface AuthState {
  user: IUser | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
}

export interface ChatState {
  conversations: IConversation[];
  messages: { [conversationKey: string]: IMessage[] };
  activeConversation: string | null;
  activeConversationType: 'direct' | 'group';
  onlineUsers: string[];
  typingUsers: { [key: string]: { userId: string; userName?: string } | boolean };
  loading: boolean;
  error: string | null;
}

export interface FriendsState {
  friends: IUser[];
  friendRequests: {
    sent: IUser[];
    received: IUser[];
  };
  searchResults: IUser[];
  loading: boolean;
  error: string | null;
}
