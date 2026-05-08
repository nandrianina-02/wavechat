"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middleware/auth.middleware");
const Conversation_model_1 = __importDefault(require("../models/Conversation.model"));
const User_model_1 = __importDefault(require("../models/User.model"));
const router = (0, express_1.Router)();
router.use(auth_middleware_1.protect);
// GET /api/conversations — toutes les conversations de l'utilisateur
router.get('/', async (req, res) => {
    try {
        const conversations = await Conversation_model_1.default.find({ participants: req.userId })
            .populate('participants', 'username avatar isOnline lastSeen')
            .populate('lastMessage')
            .sort({ updatedAt: -1 });
        res.json(conversations);
    }
    catch (err) {
        res.status(500).json({ message: 'Erreur serveur', error: err });
    }
});
// POST /api/conversations — créer ou récupérer une conversation avec un user
router.post('/', async (req, res) => {
    try {
        const { recipientId } = req.body;
        if (!recipientId) {
            res.status(400).json({ message: 'recipientId requis' });
            return;
        }
        const recipient = await User_model_1.default.findById(recipientId);
        if (!recipient) {
            res.status(404).json({ message: 'Utilisateur introuvable' });
            return;
        }
        // Cherche une conversation existante entre les deux
        let conversation = await Conversation_model_1.default.findOne({
            participants: { $all: [req.userId, recipientId], $size: 2 },
        })
            .populate('participants', 'username avatar isOnline lastSeen')
            .populate('lastMessage');
        if (!conversation) {
            conversation = await Conversation_model_1.default.create({ participants: [req.userId, recipientId] });
            conversation = await conversation.populate('participants', 'username avatar isOnline lastSeen');
        }
        res.status(201).json(conversation);
    }
    catch (err) {
        res.status(500).json({ message: 'Erreur serveur', error: err });
    }
});
exports.default = router;
