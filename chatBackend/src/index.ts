import express from 'express';
import { createServer } from 'http';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';

import authRoutes from './routes/auth.routes';
import conversationRoutes from './routes/conversation.routes';
import messageRoutes from './routes/message.routes';
import { initSocket } from './socket/socket';
import userRoutes from './routes/user.routes';


dotenv.config();

const app = express();
const httpServer = createServer(app); // ← http server pour Socket.io
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/messages', messageRoutes);
app.get('/api/health', (_, res) => res.json({ status: 'ok' }));
app.use('/api/users', userRoutes);

initSocket(httpServer); // ← initialise Socket.io

mongoose
  .connect(process.env.MONGO_URI!)
  .then(() => {
    console.log('✅ MongoDB connecté');
    httpServer.listen(PORT, () => console.log(`🚀 Serveur sur http://localhost:${PORT}`));
  })
  .catch((err) => console.error('❌ Erreur MongoDB :', err));