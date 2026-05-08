export interface User {
  email: string;
  phone: string;
  bio: string;
  status: string;
  statusMessage: string;
  username: string;
  id: string;
  name: string;
  avatar: string;
  isOnline: boolean;
  lastSeen?: string;
  initials?: string;  // ← add this
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  timestamp: string;
  status: 'sent' | 'delivered' | 'read';
}

export interface Conversation {
  id: string;
  participants: User[];
  lastMessage?: Message;
  unreadCount: number;
  updatedAt: string;
}

export interface AuthState {
  user: any;
  currentUser: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

export interface ConversationsState {
  active: any;
  items: Conversation[];
  activeConversationId: string | null;
  isLoading: boolean;
}

export interface MessagesState {
  byConversationId: Record<string, Message[]>;
  isLoading: boolean;
  isSending: boolean;
}

export interface ProfileFormData {
  name: string;
  username: string;
  email: string;
  phone: string;
  bio: string;
  status: string;
  statusMessage: string;
  avatar?: string;
}