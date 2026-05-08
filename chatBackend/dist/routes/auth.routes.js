"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const User_model_1 = __importDefault(require("../models/User.model"));
const router = (0, express_1.Router)();
const generateToken = (userId) => jsonwebtoken_1.default.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
// POST /api/auth/register
router.post('/register', async (req, res) => {
    try {
        const { username, email, password } = req.body;
        if (!username || !email || !password) {
            res.status(400).json({ message: 'Tous les champs sont requis' });
            return;
        }
        const exists = await User_model_1.default.findOne({ $or: [{ email }, { username }] });
        if (exists) {
            res.status(409).json({ message: 'Email ou username déjà utilisé' });
            return;
        }
        const hashed = await bcryptjs_1.default.hash(password, 12);
        const user = await User_model_1.default.create({ username, email, password: hashed });
        res.status(201).json({
            token: generateToken(user._id.toString()),
            user: { id: user._id, username: user.username, email: user.email, avatar: user.avatar },
        });
    }
    catch (err) {
        res.status(500).json({ message: 'Erreur serveur', error: err });
    }
});
// POST /api/auth/login
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User_model_1.default.findOne({ email });
        if (!user) {
            res.status(401).json({ message: 'Identifiants invalides' });
            return;
        }
        const match = await bcryptjs_1.default.compare(password, user.password);
        if (!match) {
            res.status(401).json({ message: 'Identifiants invalides' });
            return;
        }
        user.isOnline = true;
        await user.save();
        res.json({
            token: generateToken(user._id.toString()),
            user: { id: user._id, username: user.username, email: user.email, avatar: user.avatar },
        });
    }
    catch (err) {
        res.status(500).json({ message: 'Erreur serveur', error: err });
    }
});
// GET /api/auth/me
router.get('/me', async (req, res) => {
    // utilisé avec le middleware protect dans une version étendue
    res.json({ message: 'Route /me — à brancher avec protect middleware' });
});
exports.default = router;
