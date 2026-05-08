import { Router, Response } from 'express';
import { protect, AuthRequest } from '../middleware/auth.middleware';
import Conversation from '../models/Conversation.model';
import User from '../models/User.model';

const router = Router();
router.use(protect);

// GET /api/conversations — toutes les conversations de l'utilisateur
router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const conversations = await Conversation.find({ participants: req.userId })
      .populate('participants', 'username avatar isOnline lastSeen')
      .populate('lastMessage')
      .sort({ updatedAt: -1 });

    res.json(conversations);
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur', error: err });
  }
});

// POST /api/conversations — créer ou récupérer une conversation avec un user
router.post('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { recipientId } = req.body;

    if (!recipientId) {
      res.status(400).json({ message: 'recipientId requis' });
      return;
    }

    const recipient = await User.findById(recipientId);
    if (!recipient) {
      res.status(404).json({ message: 'Utilisateur introuvable' });
      return;
    }

    // Cherche une conversation existante entre les deux
    let conversation = await Conversation.findOne({
      participants: { $all: [req.userId, recipientId], $size: 2 },
    })
      .populate('participants', 'username avatar isOnline lastSeen')
      .populate('lastMessage');

    if (!conversation) {
      conversation = await Conversation.create({ participants: [req.userId, recipientId] });
      conversation = await conversation.populate('participants', 'username avatar isOnline lastSeen');
    }

    res.status(201).json(conversation);
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur', error: err });
  }
});

export default router;