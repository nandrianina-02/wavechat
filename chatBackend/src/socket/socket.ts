import { Server as HttpServer } from 'http';
import { Server as SocketServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import Message from '../models/Message.model';
import Conversation from '../models/Conversation.model';

const MAX_CONTENT_LENGTH = 2000;
const RATE_LIMIT_WINDOW_MS = 5000;
const RATE_LIMIT_MAX = 10;
const TYPING_TIMEOUT_MS = 3000;

// userId -> Set<socketId>
const onlineUsers = new Map<string, Set<string>>();

// socketId -> conversationId actuellement ouverte
const activeConversation = new Map<string, string>();

// Rate limiting
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

// Typing timeouts
const typingTimeouts = new Map<string, ReturnType<typeof setTimeout>>();

function isRateLimited(socketId: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(socketId);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(socketId, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }
  if (entry.count >= RATE_LIMIT_MAX) return true;
  entry.count++;
  return false;
}

function isConversationActiveForUser(userId: string, conversationId: string): boolean {
  const sockets = onlineUsers.get(userId);
  if (!sockets) return false;
  for (const socketId of sockets) {
    if (activeConversation.get(socketId) === conversationId) return true;
  }
  return false;
}

function isUserOnline(userId: string): boolean {
  const sockets = onlineUsers.get(userId);
  return !!sockets && sockets.size > 0;
}

export const initSocket = (httpServer: HttpServer) => {
  const io = new SocketServer(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // Auth JWT middleware
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    if (!token) return next(new Error('Authentication error: token manquant'));
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string };
      socket.data.userId = decoded.userId;
      next();
    } catch {
      next(new Error('Authentication error: token invalide'));
    }
  });

  io.on('connection', async (socket: Socket) => {
    const userId = socket.data.userId as string;
    console.log(`🔌 Socket connecté : ${socket.id} (user: ${userId})`);

    const isFirstConnection = !onlineUsers.has(userId);
    if (!onlineUsers.has(userId)) onlineUsers.set(userId, new Set());
    onlineUsers.get(userId)!.add(socket.id);
    io.emit('users:online', Array.from(onlineUsers.keys()));

    // ✅ À la connexion : passer tous les messages "sent" destinés à ce user → "delivered"
    // et notifier les expéditeurs concernés
    if (isFirstConnection) {
      try {
        // Trouver tous les messages sent reçus par ce user
        const sentMessages = await Message.find({
          senderId: { $ne: userId },
          status: 'sent',
        }).populate({
          path: 'conversationId',
          match: { participants: userId },
        });

        // Filtrer ceux dont la conversation inclut bien ce user (populate peut retourner null)
        const toUpdate = sentMessages.filter((m) => m.conversationId !== null);

        if (toUpdate.length > 0) {
          const ids = toUpdate.map((m) => m._id);
          await Message.updateMany({ _id: { $in: ids } }, { status: 'delivered' });

          // Grouper par conversation pour notifier les expéditeurs
          const byConv = new Map<string, string[]>();
          for (const m of toUpdate) {
            const convId = m.conversationId._id?.toString() ?? m.conversationId.toString();
            if (!byConv.has(convId)) byConv.set(convId, []);
            byConv.get(convId)!.push(m._id.toString());
          }

          for (const [conversationId, messageIds] of byConv) {
            // Notifier tous les sockets de la room (expéditeur inclus)
            io.to(conversationId).emit('messages:bulkStatus', {
              conversationId,
              status: 'delivered',
            });

            // Si l'expéditeur n'est pas dans la room, lui envoyer quand même
            const msg = toUpdate.find(
              (m) => (m.conversationId._id?.toString() ?? m.conversationId.toString()) === conversationId
            );
            if (msg) {
              const senderId = msg.senderId.toString();
              const senderSockets = onlineUsers.get(senderId);
              if (senderSockets) {
                for (const senderSocketId of senderSockets) {
                  const senderSocket = io.sockets.sockets.get(senderSocketId);
                  if (senderSocket) {
                    senderSocket.emit('messages:bulkStatus', {
                      conversationId,
                      status: 'delivered',
                    });
                  }
                }
              }
            }
          }
        }
      } catch (err) {
        console.error('Erreur mise à jour delivered à la connexion:', err);
      }
    }

    // ── conversation:join ────────────────────────────────────────────────────
    socket.on('conversation:join', async (conversationId: string) => {
      if (!conversationId || typeof conversationId !== 'string') return;

      const prev = activeConversation.get(socket.id);
      if (prev && prev !== conversationId) socket.leave(prev);

      socket.join(conversationId);
      activeConversation.set(socket.id, conversationId);

      // Ouvrir la conversation → tout passe en read
      const updated = await Message.updateMany(
        {
          conversationId,
          senderId: { $ne: userId },
          status: { $in: ['sent', 'delivered'] },
        },
        { status: 'read' }
      );

      if (updated.modifiedCount > 0) {
        io.to(conversationId).emit('messages:bulkStatus', {
          conversationId,
          status: 'read',
        });
      }
    });

    // ── conversation:leave ───────────────────────────────────────────────────
    socket.on('conversation:leave', (conversationId: string) => {
      if (!conversationId || typeof conversationId !== 'string') return;
      socket.leave(conversationId);
      if (activeConversation.get(socket.id) === conversationId) {
        activeConversation.delete(socket.id);
      }
    });

    // ── message:send ─────────────────────────────────────────────────────────
    socket.on('message:send', async (data: { conversationId: string; content: string }) => {
      try {
        const senderId = userId;

        if (!data?.conversationId || typeof data.conversationId !== 'string') {
          socket.emit('error', { message: 'conversationId invalide' });
          return;
        }

        const content = data.content?.trim();
        if (!content) {
          socket.emit('error', { message: 'Message vide' });
          return;
        }
        if (content.length > MAX_CONTENT_LENGTH) {
          socket.emit('error', { message: `Message trop long (max ${MAX_CONTENT_LENGTH} caractères)` });
          return;
        }
        if (isRateLimited(socket.id)) {
          socket.emit('error', { message: 'Trop de messages envoyés, ralentissez' });
          return;
        }

        const { conversationId } = data;

        const conversation = await Conversation.findById(conversationId);
        if (!conversation) {
          socket.emit('error', { message: 'Conversation introuvable' });
          return;
        }

        const recipientId = conversation.participants
          .map((p: any) => p.toString())
          .find((id: string) => id !== senderId);

        let initialStatus: 'sent' | 'delivered' | 'read' = 'sent';
        if (recipientId) {
          if (isConversationActiveForUser(recipientId, conversationId)) {
            initialStatus = 'read';
          } else if (isUserOnline(recipientId)) {
            initialStatus = 'delivered';
          }
        }

        const message = await Message.create({ conversationId, senderId, content, status: initialStatus });
        const populated = await message.populate('senderId', 'username avatar');

        await Conversation.findByIdAndUpdate(conversationId, { lastMessage: message._id });

        // Envoyer à la room
        io.to(conversationId).emit('message:receive', populated);

        // Confirmer le statut à l'expéditeur
        socket.emit('message:status', {
          messageId: message._id,
          conversationId,
          status: initialStatus,
        });

        // Livrer au destinataire s'il est connecté mais pas dans la room
        if (recipientId && isUserOnline(recipientId) && initialStatus === 'delivered') {
          const recipientSockets = onlineUsers.get(recipientId);
          if (recipientSockets) {
            for (const recipientSocketId of recipientSockets) {
              const recipientSocket = io.sockets.sockets.get(recipientSocketId);
              if (recipientSocket) {
                recipientSocket.emit('message:receive', populated);
              }
            }
          }
        }

      } catch (err) {
        console.error('Erreur message:send', err);
        socket.emit('error', { message: 'Erreur envoi message' });
      }
    });

    // ── messages:read (manuel) ────────────────────────────────────────────────
    socket.on('messages:read', async (conversationId: string) => {
      if (!conversationId || typeof conversationId !== 'string') return;
      try {
        const updated = await Message.updateMany(
          { conversationId, senderId: { $ne: userId }, status: { $in: ['sent', 'delivered'] } },
          { status: 'read' }
        );
        if (updated.modifiedCount > 0) {
          io.to(conversationId).emit('messages:bulkStatus', { conversationId, status: 'read' });
        }
      } catch (err) {
        console.error('Erreur messages:read', err);
      }
    });

    // ── typing ───────────────────────────────────────────────────────────────
    socket.on('typing:start', (conversationId: string) => {
      if (!conversationId || typeof conversationId !== 'string') return;
      socket.to(conversationId).emit('typing:start', { userId, conversationId });

      const key = `${userId}:${conversationId}`;
      const existing = typingTimeouts.get(key);
      if (existing) clearTimeout(existing);

      typingTimeouts.set(key, setTimeout(() => {
        socket.to(conversationId).emit('typing:stop', { userId, conversationId });
        typingTimeouts.delete(key);
      }, TYPING_TIMEOUT_MS));
    });

    socket.on('typing:stop', (conversationId: string) => {
      if (!conversationId || typeof conversationId !== 'string') return;
      const key = `${userId}:${conversationId}`;
      const existing = typingTimeouts.get(key);
      if (existing) { clearTimeout(existing); typingTimeouts.delete(key); }
      socket.to(conversationId).emit('typing:stop', { userId, conversationId });
    });

    // ── disconnect ───────────────────────────────────────────────────────────
    socket.on('disconnect', () => {
      activeConversation.delete(socket.id);
      rateLimitMap.delete(socket.id);

      const sockets = onlineUsers.get(userId);
      if (sockets) {
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          onlineUsers.delete(userId);
          io.emit('users:online', Array.from(onlineUsers.keys()));
          console.log(`❌ User déconnecté : ${userId}`);
        }
      }
    });
  });

  return io;
};