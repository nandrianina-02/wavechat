import { createSlice, createAsyncThunk, type PayloadAction } from '@reduxjs/toolkit';
import type { ConversationsState, Conversation, Message } from '../../types';

const API = 'http://localhost:5000/api';

const authHeader = () => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${localStorage.getItem('token')}`,
});

// Charger toutes les conversations
export const fetchConversations = createAsyncThunk('conversations/fetch', async (_, { rejectWithValue }) => {
  try {
    const res = await fetch(`${API}/conversations`, { headers: authHeader() });
    const data = await res.json();
    if (!res.ok) return rejectWithValue(data.message);

    // Normalise le format MongoDB → format frontend
    return data.map((conv: any) => ({
      id: conv._id,
      participants: conv.participants.map((p: any) => ({
        id: p._id,
        name: p.username,
        avatar: p.username?.slice(0, 2).toUpperCase() ?? '??',
        isOnline: p.isOnline ?? false,
        lastSeen: p.lastSeen,
      })),
      lastMessage: conv.lastMessage ? {
        id: conv.lastMessage._id,
        conversationId: conv._id,
        senderId: conv.lastMessage.senderId,
        content: conv.lastMessage.content,
        timestamp: conv.lastMessage.createdAt,
        status: conv.lastMessage.status ?? 'sent',
      } : undefined,
      updatedAt: conv.updatedAt,
      unreadCount: 0,
    })) as Conversation[];
  } catch {
    return rejectWithValue('Erreur réseau');
  }
});

// Créer ou récupérer une conversation avec un user
export const startConversation = createAsyncThunk('conversations/start', async (
  recipientId: string,
  { rejectWithValue }
) => {
  try {
    const res = await fetch(`${API}/conversations`, {
      method: 'POST',
      headers: authHeader(),
      body: JSON.stringify({ recipientId }),
    });
    const data = await res.json();
    if (!res.ok) return rejectWithValue(data.message);
    return data as Conversation;
  } catch {
    return rejectWithValue('Erreur réseau');
  }
});

const initialState: ConversationsState = {
  items: [],
  activeConversationId: null,
  isLoading: false,
  active: undefined,
};

const conversationsSlice = createSlice({
  name: 'conversations',
  initialState,
  reducers: {
    setActiveConversation(state, action: PayloadAction<string>) {
      state.activeConversationId = action.payload;
      const conv = state.items.find(c => c.id === action.payload);
      if (conv) conv.unreadCount = 0;
    },
    updateLastMessage(state, action: PayloadAction<{ conversationId: string; message: Message }>) {
      const conv = state.items.find(c => c.id === action.payload.conversationId);
      if (conv) {
        conv.lastMessage = action.payload.message;
        conv.updatedAt = action.payload.message.timestamp;
      }
      state.items = [...state.items].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
    },
  },
  extraReducers: builder => {
    builder
      .addCase(fetchConversations.pending, state => { state.isLoading = true; })
      .addCase(fetchConversations.fulfilled, (state, action) => {
        state.isLoading = false;
        state.items = action.payload;
      })
      .addCase(fetchConversations.rejected, state => { state.isLoading = false; })
      .addCase(startConversation.fulfilled, (state, action) => {
        const exists = state.items.find(c => c.id === action.payload.id);
        if (!exists) state.items.unshift(action.payload);
        state.activeConversationId = action.payload.id;
      });
  },
});

export const { setActiveConversation, updateLastMessage } = conversationsSlice.actions;
export default conversationsSlice.reducer;