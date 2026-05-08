import { Router, Response } from 'express';
import { protect, AuthRequest } from '../middleware/auth.middleware';
import User from '../models/User.model';

const router = Router();
router.use(protect);

// GET /api/users/me — profil courant
router.get('/me', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await User.findById(req.userId)
      .select('-password -__v')  // ← exclure seulement password et __v
    if (!user) { res.status(404).json({ message: 'Utilisateur introuvable' }); return }
    res.json(user)
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur', error: err })
  }
})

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

// PATCH /api/users/me — mettre à jour le profil
router.patch('/me', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId
    const { name, username, email, phone, bio, status, statusMessage, avatar } = req.body

    if (username) {
      const existing = await User.findOne({ username, _id: { $ne: userId } })
      if (existing) { res.status(400).json({ message: "Nom d'utilisateur déjà utilisé" }); return }
    }

    const updates: Record<string, any> = {}
    if (name)                        updates.name          = name
    if (username)                    updates.username      = username
    if (email)                       updates.email         = email
    if (phone !== undefined)         updates.phone         = phone
    if (bio !== undefined)           updates.bio           = bio
    if (status)                      updates.status        = status
    if (statusMessage !== undefined) updates.statusMessage = statusMessage
    if (avatar !== undefined)        updates.avatar        = avatar

    const updated = await User.findByIdAndUpdate(
      userId,
      { $set: updates },
      { returnDocument: 'after' }
    ).select('-password')

    if (!updated) { res.status(404).json({ message: 'Utilisateur introuvable' }); return }

    res.json(updated)
  } catch (err) {
    console.error('PATCH /me — erreur:', err)
    res.status(500).json({ message: 'Erreur serveur' })
  }
})

export default router;