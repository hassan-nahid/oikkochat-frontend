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
  friends?: (string | IUser)[]; // Can be populated or just IDs
  pendingRequests?: (string | IUser)[]; // Friend requests received
  sentRequests?: (string | IUser)[]; // Friend requests sent
  blockedUsers?: string[];
  isOnline?: boolean;
  lastSeen?: Date;
  relationshipStatus?: 'none' | 'friend' | 'blocked' | 'request_sent' | 'request_received';
}

export interface IMessage {
  _id: string;
  senderId: string;
  receiverId: string;
  content?: string;
  type: 'text' | 'file' | 'image' | 'video' | 'audio';
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
  status: 'sent' | 'delivered' | 'read' | 'sending' | 'failed' | 'SENT' | 'DELIVERED' | 'READ' | 'SENDING' | 'FAILED';
  isDeleted?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IConversation {
  _id: string;
  participants: string[];
  lastMessage?: IMessage;
  unreadCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthState {
  user: IUser | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
}

export interface ChatState {
  conversations: IConversation[];
  messages: { [conversationId: string]: IMessage[] };
  activeConversation: string | null;
  onlineUsers: string[];
  typingUsers: { [userId: string]: boolean };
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
