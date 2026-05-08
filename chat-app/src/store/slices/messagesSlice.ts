import { createSlice, createAsyncThunk, type PayloadAction } from '@reduxjs/toolkit';
import type { MessagesState, Message } from '../../types';
import { updateLastMessage } from './conversationsSlice';

const API = 'http://localhost:5000/api';

const authHeader = () => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${localStorage.getItem('token')}`,
});

// Charger les messages d'une conversation
export const fetchMessages = createAsyncThunk('messages/fetch', async (
  conversationId: string,
  { rejectWithValue }
) => {
  try {
    const res = await fetch(`${API}/messages/${conversationId}`, { headers: authHeader() });
    const data = await res.json();
    if (!res.ok) return rejectWithValue(data.message);

    const messages: Message[] = data.map((m: any) => ({
      id: m._id,
      conversationId: m.conversationId,
      senderId: m.senderId._id ?? m.senderId,
      content: m.content,
      timestamp: m.createdAt,
      status: m.status ?? 'sent',
    }));

    return { conversationId, messages };
  } catch {
    return rejectWithValue('Erreur réseau');
  }
});

const initialState: MessagesState = {
  byConversationId: {},
  isLoading: false,
  isSending: false,
};

const messagesSlice = createSlice({
  name: 'messages',
  initialState,
  reducers: {
    bulkUpdateMessageStatus: (state, action: PayloadAction<{ conversationId: string; status: Message['status'] }>) => {
      const { conversationId, status } = action.payload;
      const msgs = state.byConversationId[conversationId];
      if (msgs) {
        const order: Record<Message['status'], number> = { sent: 0, delivered: 1, read: 2 };
        msgs.forEach(m => {
          // ✅ Met à jour si le nouveau statut est plus avancé (sent→delivered→read)
          if (order[m.status] < order[status]) m.status = status;
        });
      }
    },
    updateMessageStatus: (state, action: PayloadAction<{ messageId: string; conversationId: string; status: Message['status'] }>) => {
      const { messageId, conversationId, status } = action.payload;
      const msgs = state.byConversationId[conversationId];
      if (msgs) {
        const msg = msgs.find(m => m.id === messageId);
        if (msg) msg.status = status;
      }
    },
    addMessage: (state, action: PayloadAction<Message>) => {
      const { conversationId } = action.payload;
      if (!state.byConversationId[conversationId]) {
        state.byConversationId[conversationId] = [];
      }
      state.byConversationId[conversationId].push(action.payload);
    },
  },
  extraReducers: builder => {
    builder
      .addCase(fetchMessages.pending, state => { state.isLoading = true; })
      .addCase(fetchMessages.fulfilled, (state, action) => {
        state.isLoading = false;
        state.byConversationId[action.payload.conversationId] = action.payload.messages;
      })
      .addCase(fetchMessages.rejected, state => { state.isLoading = false; });
  },
});

export const { addMessage, updateMessageStatus, bulkUpdateMessageStatus } = messagesSlice.actions;
export default messagesSlice.reducer;