import Sidebar from '../components/Sidebar/Sidebar';
import ChatWindow from '../components/ChatWindow/ChatWindow';
import { useSocket } from '../hooks/useSocket';
import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../hooks/redux';
import { fetchConversations } from '../store/slices/conversationsSlice';
import { fetchMessages } from '../store/slices/messagesSlice';

export default function Chat() {
  const dispatch = useAppDispatch();
  const { joinConversation, sendMessage, markAsRead } = useSocket();
  const activeConversationId = useAppSelector((state) => state.conversations.activeConversationId);

  // Charger les conversations au montage
  useEffect(() => {
    dispatch(fetchConversations());
  }, []);

  // Rejoindre la room + charger les messages quand on change de conversation
  useEffect(() => {
    if (activeConversationId) {
      joinConversation(activeConversationId);
      dispatch(fetchMessages(activeConversationId));
    }
  }, [activeConversationId]);

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <ChatWindow
        onSendMessage={sendMessage}
        onJoinConversation={joinConversation}
        onMarkAsRead={markAsRead}
      />
    </div>
  );
}