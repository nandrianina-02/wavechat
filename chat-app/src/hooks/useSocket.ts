import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAppDispatch, useAppSelector } from './redux';
import {
  addMessage,
  updateMessageStatus,
  bulkUpdateMessageStatus,
} from '../store/slices/messagesSlice';

const SOCKET_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5000';

export const useSocket = () => {
  const socketRef = useRef<Socket | null>(null);
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.currentUser);

  useEffect(() => {
    if (!user) return;

    // ✅ FIX — Le token JWT est passé dans l'auth handshake (validé côté serveur)
    const token = localStorage.getItem('token');
    if (!token) return;

    socketRef.current = io(SOCKET_URL, {
      withCredentials: true,
      auth: { token }, // ← transmis au middleware io.use()
    });

    const socket = socketRef.current;

    socket.on('connect', () => {
      console.log('🔌 Socket connecté');
      // Plus besoin d'émettre user:online manuellement — userId vient du JWT
    });

    socket.on('message:receive', (message) => {
      dispatch(
        addMessage({
          id: message._id,
          conversationId: message.conversationId,
          senderId: message.senderId._id ?? message.senderId,
          content: message.content,
          timestamp: message.createdAt,
          status: message.status ?? 'sent',
        })
      );
    });

    socket.on('message:status', ({ messageId, conversationId, status }) => {
      dispatch(updateMessageStatus({ messageId, conversationId, status }));
    });

    socket.on('messages:bulkStatus', ({ conversationId, status }) => {
      dispatch(bulkUpdateMessageStatus({ conversationId, status }));
    });

    socket.on('connect_error', (err) => {
      console.error('❌ Socket erreur:', err.message);
    });

    socket.on('disconnect', () => {
      console.log('❌ Socket déconnecté');
    });

    return () => {
      socket.disconnect();
    };
  }, [user]);

  const joinConversation = (conversationId: string) => {
    socketRef.current?.emit('conversation:join', conversationId);
  };

  const leaveConversation = (conversationId: string) => {
    socketRef.current?.emit('conversation:leave', conversationId);
  };

  const sendMessage = (conversationId: string, content: string) => {
    socketRef.current?.emit('message:send', { conversationId, content });
  };

  // ✅ FIX — Marquer les messages comme lus
  const markAsRead = (conversationId: string) => {
    socketRef.current?.emit('messages:read', conversationId);
  };

  const startTyping = (conversationId: string) => {
    socketRef.current?.emit('typing:start', conversationId);
  };

  const stopTyping = (conversationId: string) => {
    socketRef.current?.emit('typing:stop', conversationId);
  };

  return {
    joinConversation,
    leaveConversation,
    sendMessage,
    markAsRead,
    startTyping,
    stopTyping,
  };
};