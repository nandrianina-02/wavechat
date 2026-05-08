import { Router, Response } from 'express';
import { protect, AuthRequest } from '../middleware/auth.middleware';
import User from '../models/User.model';

const router = Router();
router.use(protect);

// GET /api/users?search=username
router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const search = req.query.search as string;
    const query = search
      ? { username: { $regex: search, $options: 'i' }, _id: { $ne: req.userId } }
      : { _id: { $ne: req.userId } };

    const users = await User.find(query).select('username avatar isOnline lastSeen').limit(20);
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur', error: err });
  }
});

export default router;