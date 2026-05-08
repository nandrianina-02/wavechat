"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middleware/auth.middleware");
const Message_model_1 = __importDefault(require("../models/Message.model"));
const Conversation_model_1 = __importDefault(require("../models/Conversation.model"));
const router = (0, express_1.Router)();
router.use(auth_middleware_1.protect);
// GET /api/messages/:conversationId
router.get('/:conversationId', async (req, res) => {
    try {
        const { conversationId } = req.params;
        // Vérifie que l'utilisateur fait partie de la conversation
        const conversation = await Conversation_model_1.default.findOne({
            _id: conversationId,
            participants: req.userId,
        });
        if (!conversation) {
            res.status(403).json({ message: 'Accès refusé' });
            return;
        }
        const messages = await Message_model_1.default.find({ conversationId })
            .populate('senderId', 'username avatar')
            .sort({ createdAt: 1 });
        res.json(messages);
    }
    catch (err) {
        res.status(500).json({ message: 'Erreur serveur', error: err });
    }
});
// POST /api/messages — envoyer un message (REST, sera remplacé/complété par Socket en phase 4)
router.post('/', async (req, res) => {
    try {
        const { conversationId, content } = req.body;
        if (!conversationId || !content) {
            res.status(400).json({ message: 'conversationId et content requis' });
            return;
        }
        const conversation = await Conversation_model_1.default.findOne({
            _id: conversationId,
            participants: req.userId,
        });
        if (!conversation) {
            res.status(403).json({ message: 'Accès refusé' });
            return;
        }
        const message = await Message_model_1.default.create({
            conversationId,
            senderId: req.userId,
            content,
        });
        // Met à jour lastMessage de la conversation
        conversation.lastMessage = message._id;
        await conversation.save();
        const populated = await message.populate('senderId', 'username avatar');
        res.status(201).json(populated);
    }
    catch (err) {
        res.status(500).json({ message: 'Erreur serveur', error: err });
    }
});
exports.default = router;
