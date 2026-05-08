import { useEffect, useRef, useState } from 'react';
import { format, isToday, isYesterday } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useAppSelector } from '../../hooks/redux';
import MessageInput from '../MessageInput/MessageInput';
import { Avatar } from '../Sidebar/Sidebar';
import type { Conversation, Message } from '../../types';

function formatMsgTime(iso: string) {
  return format(new Date(iso), 'HH:mm');
}

function formatDateSep(iso: string): string {
  const d = new Date(iso);
  if (isToday(d)) return "Aujourd'hui";
  if (isYesterday(d)) return 'Hier';
  return format(d, 'EEEE d MMMM', { locale: fr });
}

function isDifferentDay(a: string, b: string) {
  return new Date(a).toDateString() !== new Date(b).toDateString();
}

function StatusIcon({ status }: { status: Message['status'] }) {
  if (status === 'read') {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="18 7 9.5 15.5 6 12"/><polyline points="22 7 13.5 15.5 11 13"/>
      </svg>
    );
  }
  if (status === 'delivered') {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2e3a4a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="18 7 9.5 15.5 6 12"/><polyline points="22 7 13.5 15.5 11 13"/>
      </svg>
    );
  }
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#2e3a4a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  );
}

function EmptyState() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-5 bg-[#0a0f18]">
      <div className="w-16 h-16 rounded-2xl bg-[#141b28] border border-white/[0.06] flex items-center justify-center">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#2a3547" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
        </svg>
      </div>
      <div className="text-center space-y-1">
        <p className="text-[14px] font-medium text-[#3a4556]">Sélectionnez une conversation</p>
        <p className="text-[12px] text-[#2a3344]">Choisissez dans la liste à gauche</p>
      </div>
    </div>
  );
}

const AVATAR_COLORS: Array<'blue' | 'green' | 'purple' | 'amber'> = ['blue', 'green', 'purple', 'amber'];
function getColor(id: string): 'blue' | 'green' | 'purple' | 'amber' {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = id.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

// Rendu du contenu avec support des sauts de ligne et URL cliquables
function MessageContent({ content, isMine }: { content: string; isMine: boolean }) {
  const colorClass = isMine ? 'text-[#dde8ff]' : 'text-[#c0cad8]';
  const linkClass = isMine ? 'text-[#93b4ff] underline' : 'text-[#6b8ef7] underline';

  // Détection des URLs
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const parts = content.split(urlRegex);

  return (
    <p className={`text-[13.5px] leading-[1.6] break-words whitespace-pre-wrap ${colorClass}`}>
      {parts.map((part, i) =>
        urlRegex.test(part) ? (
          <a
            key={i}
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
          >
            {part}
          </a>
        ) : (
          part
        )
      )}
    </p>
  );
}

interface Props {
  onSendMessage: (conversationId: string, content: string) => void;
  onJoinConversation: (conversationId: string) => void;
  onMarkAsRead: (conversationId: string) => void;
  onTypingStart?: (conversationId: string) => void;
  onTypingStop?: (conversationId: string) => void;
}

export default function ChatWindow({
  onSendMessage,
  onJoinConversation,
  onMarkAsRead,
  onTypingStart,
  onTypingStop,
}: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const currentUser = useAppSelector(s => s.auth.currentUser);
  const { items, activeConversationId } = useAppSelector(s => s.conversations);
  const byConvId = useAppSelector(s => s.messages.byConversationId);
  const [showInfo, setShowInfo] = useState(false);

  const activeConv: Conversation | undefined = items.find(c => c.id === activeConversationId);
  const messages: Message[] = activeConversationId ? (byConvId[activeConversationId] ?? []) : [];
  const other = activeConv?.participants.find(p => p.id !== currentUser?.id);
  const otherColor = other ? getColor(other.id) : 'blue';

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (activeConversationId) {
      onJoinConversation(activeConversationId);
      onMarkAsRead(activeConversationId);
      setShowInfo(false);
    }
  }, [activeConversationId]);

  if (!activeConv) {
    return <div className="flex-1 flex flex-col"><EmptyState /></div>;
  }

  return (
    <div className="flex-1 flex min-w-0 bg-[#0a0f18]">
      {/* Main chat column */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-3 border-b border-white/[0.05] bg-[#0d1117] flex-shrink-0">
          <Avatar initials={other?.avatar ?? ''} isOnline={other?.isOnline ?? false} color={otherColor} />
          <div className="flex-1 min-w-0">
            <p className="text-[14px] font-semibold text-[#e0e6f0] leading-tight truncate">{other?.name}</p>
            <p className="text-[11px] leading-tight mt-0.5">
              {other?.isOnline
                ? <span className="text-emerald-400 font-medium">En ligne</span>
                : <span className="text-[#2e3a4a]">Hors ligne</span>
              }
            </p>
          </div>
          <div className="flex items-center gap-[2px]">
            {[
              { title: 'Appel audio', icon: <PhoneIcon /> },
              { title: 'Appel vidéo', icon: <VideoIcon /> },
            ].map(({ title, icon }) => (
              <button
                key={title}
                title={title}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-[#3a4556] hover:text-[#8b95a8] hover:bg-white/[0.05] transition-all"
              >
                {icon}
              </button>
            ))}
            <button
              onClick={() => setShowInfo(v => !v)}
              title="Informations"
              className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all ${
                showInfo ? 'text-[#6b8ef7] bg-[#2251cc]/10' : 'text-[#3a4556] hover:text-[#8b95a8] hover:bg-white/[0.05]'
              }`}
            >
              <InfoIcon />
            </button>
            <button className="w-8 h-8 flex items-center justify-center rounded-lg text-[#3a4556] hover:text-[#8b95a8] hover:bg-white/[0.05] transition-all">
              <DotsIcon />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-0 scrollbar-hide">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#141b28] border border-white/[0.06] flex items-center justify-center">
                <Avatar initials={other?.avatar ?? ''} isOnline={other?.isOnline ?? false} color={otherColor} size="sm" />
              </div>
              <p className="text-[13px] text-[#2e3a4a]">
                Démarrez la conversation avec{' '}
                <span className="text-[#4a5a6e]">{other?.name}</span>
              </p>
            </div>
          )}

          {messages.map((msg, idx) => {
            const isMine = msg.senderId === currentUser?.id;
            const showDate = idx === 0 || isDifferentDay(messages[idx - 1].timestamp, msg.timestamp);
            const prevMsg = messages[idx - 1];
            const nextMsg = messages[idx + 1];
            const isConsecutive = prevMsg && prevMsg.senderId === msg.senderId && !isDifferentDay(prevMsg.timestamp, msg.timestamp);
            const isLastInGroup = !nextMsg || nextMsg.senderId !== msg.senderId || isDifferentDay(msg.timestamp, nextMsg.timestamp);

            return (
              <div key={msg.id}>
                {showDate && (
                  <div className="flex items-center justify-center my-6">
                    <div className="h-px flex-1 bg-white/[0.04]" />
                    <span className="text-[11px] text-[#2e3a4a] px-4 capitalize font-medium">
                      {formatDateSep(msg.timestamp)}
                    </span>
                    <div className="h-px flex-1 bg-white/[0.04]" />
                  </div>
                )}

                <div className={`flex items-end gap-2 ${isMine ? 'flex-row-reverse' : 'flex-row'} ${isConsecutive ? 'mt-[2px]' : 'mt-3'}`}>
                  {/* Avatar slot */}
                  <div className="w-7 flex-shrink-0 flex items-end justify-center mb-[2px]">
                    {!isMine && isLastInGroup && (
                      <Avatar initials={other?.avatar ?? ''} isOnline={other?.isOnline ?? false} color={otherColor} size="sm" />
                    )}
                  </div>

                  <div className={`flex flex-col max-w-[60%] ${isMine ? 'items-end' : 'items-start'}`}>
                    <div
                      className={`px-[14px] py-[9px] ${
                        isMine
                          ? 'bg-[#2251cc] rounded-[14px] rounded-br-[5px]'
                          : 'bg-[#141b28] border border-white/[0.05] rounded-[14px] rounded-bl-[5px]'
                      }`}
                    >
                      {/* ✅ Composant dédié : supporte \n, Shift+Enter, URLs cliquables */}
                      <MessageContent content={msg.content} isMine={isMine} />
                    </div>

                    {isLastInGroup && (
                      <div className={`flex items-center gap-1 mt-[3px] px-1 ${isMine ? 'flex-row-reverse' : 'flex-row'}`}>
                        <span className="text-[10px] text-[#2a3344]">{formatMsgTime(msg.timestamp)}</span>
                        {isMine && <StatusIcon status={msg.status} />}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        {activeConversationId && (
          <MessageInput
            conversationId={activeConversationId}
            onSendMessage={onSendMessage}
            onTypingStart={() => onTypingStart?.(activeConversationId)}
            onTypingStop={() => onTypingStop?.(activeConversationId)}
          />
        )}
      </div>

      {/* Info panel */}
      {showInfo && other && (
        <div className="w-64 flex-shrink-0 bg-[#0d1117] border-l border-white/[0.05] flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.05]">
            <span className="text-[13px] font-semibold text-[#8b95a8]">Informations</span>
            <button
              onClick={() => setShowInfo(false)}
              className="w-6 h-6 flex items-center justify-center rounded-lg text-[#3a4556] hover:text-[#8b95a8] hover:bg-white/[0.05] transition-all"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>

          <div className="flex flex-col items-center gap-3 px-4 py-6 border-b border-white/[0.05]">
            <Avatar initials={other.avatar} isOnline={other.isOnline} color={otherColor} size="lg" />
            <div className="text-center">
              <p className="text-[14px] font-semibold text-[#d0d8e4]">{other.name}</p>
              <p className="text-[12px] mt-1" style={{ color: other.isOnline ? '#4ade80' : '#2e3a4a' }}>
                {other.isOnline ? 'En ligne' : 'Hors ligne'}
              </p>
            </div>
          </div>

          <div className="px-4 py-4 space-y-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#2e3a4a]">Statistiques</p>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-[12px] text-[#3a4556]">Messages échangés</span>
                <span className="text-[12px] font-medium text-[#6b7a8d]">{messages.length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[12px] text-[#3a4556]">Envoyés par vous</span>
                <span className="text-[12px] font-medium text-[#6b7a8d]">
                  {messages.filter(m => m.senderId === currentUser?.id).length}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[12px] text-[#3a4556]">Reçus</span>
                <span className="text-[12px] font-medium text-[#6b7a8d]">
                  {messages.filter(m => m.senderId !== currentUser?.id).length}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PhoneIcon() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 1.18h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.73a16 16 0 0 0 5.95 5.95l1.62-1.62a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7a2 2 0 0 1 1.72 2.01z"/></svg>;
}
function VideoIcon() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>;
}
function InfoIcon() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>;
}
function DotsIcon() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/></svg>;
}