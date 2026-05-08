import { Router, Response } from 'express';
import { protect, AuthRequest } from '../middleware/auth.middleware';
import Message from '../models/Message.model';
import Conversation from '../models/Conversation.model';

const router = Router();
router.use(protect);

// GET /api/messages/:conversationId
router.get('/:conversationId', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { conversationId } = req.params;

    // Vérifie que l'utilisateur fait partie de la conversation
    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.userId,
    });

    if (!conversation) {
      res.status(403).json({ message: 'Accès refusé' });
      return;
    }

    const messages = await Message.find({ conversationId })
      .populate('senderId', 'username avatar')
      .sort({ createdAt: 1 });

    res.json(messages);
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur', error: err });
  }
});

// POST /api/messages — envoyer un message (REST, sera remplacé/complété par Socket en phase 4)
router.post('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { conversationId, content } = req.body;

    if (!conversationId || !content) {
      res.status(400).json({ message: 'conversationId et content requis' });
      return;
    }

    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.userId,
    });

    if (!conversation) {
      res.status(403).json({ message: 'Accès refusé' });
      return;
    }

    const message = await Message.create({
      conversationId,
      senderId: req.userId,
      content,
    });

    // Met à jour lastMessage de la conversation
    conversation.lastMessage = message._id as typeof conversation.lastMessage;
    await conversation.save();

    const populated = await message.populate('senderId', 'username avatar');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur', error: err });
  }
});

export default router;