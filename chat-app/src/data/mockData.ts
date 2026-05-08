import type { User, Message, Conversation } from '../types';

export const mockUsers: User[] = [
  { id: 'u1', name: 'Alice Moreau',   avatar: 'AM', isOnline: true },
  { id: 'u2', name: 'Baptiste Léon',  avatar: 'BL', isOnline: false, lastSeen: '2026-05-07T10:30:00Z' },
  { id: 'u3', name: 'Clara Dupont',   avatar: 'CD', isOnline: true },
  { id: 'u4', name: 'David Kim',      avatar: 'DK', isOnline: false, lastSeen: '2026-05-06T18:00:00Z' },
  { id: 'me', name: 'Moi',            avatar: 'ME', isOnline: true },
];

export const mockMessages: Record<string, Message[]> = {
  c1: [
    { id: 'm1', conversationId: 'c1', senderId: 'u1', content: 'Salut ! Tu as vu le rapport final ?', timestamp: '2026-05-07T09:00:00Z', status: 'read' },
    { id: 'm2', conversationId: 'c1', senderId: 'me', content: "Oui, je l'ai relu ce matin. Il y a quelques corrections à faire.", timestamp: '2026-05-07T09:05:00Z', status: 'read' },
    { id: 'm3', conversationId: 'c1', senderId: 'u1', content: 'Ok je corrige ça maintenant 👍', timestamp: '2026-05-07T09:08:00Z', status: 'read' },
    { id: 'm4', conversationId: 'c1', senderId: 'u1', content: "C'est bon, je t'envoie la version mise à jour.", timestamp: '2026-05-07T09:45:00Z', status: 'delivered' },
  ],
  c2: [
    { id: 'm5', conversationId: 'c2', senderId: 'u2', content: 'La réunion est confirmée pour vendredi ?', timestamp: '2026-05-07T08:00:00Z', status: 'read' },
    { id: 'm6', conversationId: 'c2', senderId: 'me', content: 'Oui, 14h en salle B.', timestamp: '2026-05-07T08:15:00Z', status: 'read' },
  ],
  c3: [
    { id: 'm7', conversationId: 'c3', senderId: 'u3', content: 'Hey ! On se retrouve ce soir ?', timestamp: '2026-05-07T11:00:00Z', status: 'delivered' },
    { id: 'm8', conversationId: 'c3', senderId: 'u3', content: 'Je pensais au restaurant du coin 🍕', timestamp: '2026-05-07T11:01:00Z', status: 'delivered' },
    { id: 'm9', conversationId: 'c3', senderId: 'u3', content: 'Réponds-moi dès que tu peux !', timestamp: '2026-05-07T11:30:00Z', status: 'delivered' },
  ],
  c4: [
    { id: 'm10', conversationId: 'c4', senderId: 'me', content: 'David, les specs sont prêtes.', timestamp: '2026-05-06T17:00:00Z', status: 'read' },
    { id: 'm11', conversationId: 'c4', senderId: 'u4', content: 'Super, je les lis demain matin.', timestamp: '2026-05-06T17:30:00Z', status: 'read' },
  ],
};

export const mockConversations: Conversation[] = [
  { id: 'c1', participants: [mockUsers[0], mockUsers[4]], lastMessage: mockMessages.c1[3], unreadCount: 0, updatedAt: '2026-05-07T09:45:00Z' },
  { id: 'c2', participants: [mockUsers[1], mockUsers[4]], lastMessage: mockMessages.c2[1], unreadCount: 0, updatedAt: '2026-05-07T08:15:00Z' },
  { id: 'c3', participants: [mockUsers[2], mockUsers[4]], lastMessage: mockMessages.c3[2], unreadCount: 3, updatedAt: '2026-05-07T11:30:00Z' },
  { id: 'c4', participants: [mockUsers[3], mockUsers[4]], lastMessage: mockMessages.c4[1], unreadCount: 0, updatedAt: '2026-05-06T17:30:00Z' },
];