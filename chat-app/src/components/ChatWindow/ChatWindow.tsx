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

function getColor(id?: string): 'blue' | 'green' | 'purple' | 'amber' {
  if (!id) return 'blue';
  const COLORS: Array<'blue' | 'green' | 'purple' | 'amber'> = ['blue', 'green', 'purple', 'amber'];
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = id.charCodeAt(i) + ((hash << 5) - hash);
  return COLORS[Math.abs(hash) % COLORS.length];
}

function getInitials(name?: string, username?: string): string {
  const source = name || username || '??';
  return source.slice(0, 2).toUpperCase();
}

// ─── CORRECTIONS CONTRASTE ───────────────────────────────────────────────────
// #2e3a4a → #64748b  (texte secondaire, "Hors ligne", labels)
// #2a3344 → #4a5a70  (timestamps, texte tertiaire)
// #3a4556 → #556070  (icônes header inactives)
// #c0cad8 → #d4dce8  (texte messages reçus)
// #dde8ff → #eef3ff  (texte messages envoyés)
// #141b28 → #1a2235  (fond bulle reçue)
// border-white/[0.05] → border-white/[0.09]  (bordure bulle reçue)
// bg-white/[0.04] → bg-white/[0.08]  (séparateur date)
// ─────────────────────────────────────────────────────────────────────────────

function StatusIcon({ status }: { status: Message['status'] }) {
  if (status === 'read') {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="18 7 9.5 15.5 6 12"/><polyline points="22 7 13.5 15.5 11 13"/>
      </svg>
    );
  }
  if (status === 'delivered') {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="18 7 9.5 15.5 6 12"/><polyline points="22 7 13.5 15.5 11 13"/>
      </svg>
    );
  }
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  );
}

function EmptyState() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-5 bg-[#080d14]">
      {/* Cercles décoratifs concentriques */}
      <div className="relative flex items-center justify-center">
        <div className="absolute w-32 h-32 rounded-full border border-white/[0.03]" />
        <div className="absolute w-20 h-20 rounded-full border border-white/[0.05]" />
        <div className="w-14 h-14 rounded-2xl bg-[#111827] border border-white/[0.07] flex items-center justify-center">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#334155" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
        </div>
      </div>
      <div className="text-center space-y-1.5">
        <p className="text-[13px] font-medium text-[#64748b]">Sélectionnez une conversation</p>
        <p className="text-[12px] text-[#374151]">Choisissez dans la liste à gauche</p>
      </div>
    </div>
  );
}

function MessageContent({ content, isMine }: { content: string; isMine: boolean }) {
  // CORRIGÉ : meilleur contraste pour les deux types de messages
  const colorClass = isMine ? 'text-[#eef3ff]' : 'text-[#d4dce8]';
  const linkClass  = isMine ? 'text-[#bdd0ff] underline underline-offset-2' : 'text-[#7ba4f8] underline underline-offset-2';
  const urlRegex   = /(https?:\/\/[^\s]+)/g;
  const parts      = content.split(urlRegex);
  return (
    <p className={`text-[13.5px] leading-[1.65] break-words whitespace-pre-wrap ${colorClass}`}>
      {parts.map((part, i) =>
        urlRegex.test(part) ? (
          <a key={i} href={part} target="_blank" rel="noopener noreferrer" className={linkClass}>{part}</a>
        ) : part
      )}
    </p>
  );
}

interface Props {
  onSendMessage:      (conversationId: string, content: string) => void;
  onJoinConversation: (conversationId: string) => void;
  onMarkAsRead:       (conversationId: string) => void;
  onTypingStart?:     (conversationId: string) => void;
  onTypingStop?:      (conversationId: string) => void;
}

export default function ChatWindow({
  onSendMessage,
  onJoinConversation,
  onMarkAsRead,
  onTypingStart,
  onTypingStop,
}: Props) {
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const prevConvId    = useRef<string | null>(null);

  const currentUser = useAppSelector(s => s.auth.currentUser);
  const { items, activeConversationId } = useAppSelector(s => s.conversations);
  const byConvId    = useAppSelector(s => s.messages.byConversationId);
  const [showInfo, setShowInfo] = useState(false);

  const activeConv: Conversation | undefined = items.find(c => c.id === activeConversationId);
  const messages: Message[] = activeConversationId ? (byConvId[activeConversationId] ?? []) : [];

  const other = activeConv?.participants.find(
    p => p.id && p.id !== currentUser?.id
  ) ?? activeConv?.participants[0];

  const otherColor    = getColor(other?.id);
  const otherInitials = getInitials(other?.name, other?.username);
  const otherName     = other?.name ?? other?.username ?? 'Inconnu';

  useEffect(() => {
    if (!scrollAreaRef.current || messages.length === 0) return;
    const el = scrollAreaRef.current;

    if (activeConversationId !== prevConvId.current) {
      prevConvId.current = activeConversationId;
      el.scrollTop = el.scrollHeight;
      return;
    }

    const isNearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 100;
    if (isNearBottom) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, activeConversationId]);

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
    <div className="flex-1 flex min-w-0 bg-[#080d14]">
      <div className="flex-1 flex flex-col min-w-0">

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div className="flex items-center gap-3 px-5 py-3.5 border-b border-white/[0.06] bg-[#0b1018] flex-shrink-0">
          <Avatar initials={otherInitials} isOnline={other?.isOnline ?? false} color={otherColor} />
          <div className="flex-1 min-w-0">
            <p className="text-[14px] font-semibold text-[#e8eef8] leading-tight truncate tracking-[-0.01em]">
              {otherName}
            </p>
            <p className="text-[11px] leading-tight mt-0.5">
              {other?.isOnline
                ? <span className="text-emerald-400 font-medium">En ligne</span>
                // CORRIGÉ : #2e3a4a → #64748b
                : <span className="text-[#64748b]">Hors ligne</span>
              }
            </p>
          </div>

          <div className="flex items-center gap-0.5">
            {[
              { title: 'Appel audio', icon: <PhoneIcon /> },
              { title: 'Appel vidéo', icon: <VideoIcon /> },
            ].map(({ title, icon }) => (
              <button
                key={title}
                title={title}
                // CORRIGÉ : #3a4556 → #556070
                className="w-8 h-8 flex items-center justify-center rounded-lg text-[#556070] hover:text-[#94a3b8] hover:bg-white/[0.06] transition-all duration-150"
              >
                {icon}
              </button>
            ))}
            <button
              onClick={() => setShowInfo(v => !v)}
              title="Informations"
              className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all duration-150 ${
                showInfo
                  ? 'text-[#7ba4f8] bg-[#1e3a7a]/30'
                  : 'text-[#556070] hover:text-[#94a3b8] hover:bg-white/[0.06]'
              }`}
            >
              <InfoIcon />
            </button>
            <button className="w-8 h-8 flex items-center justify-center rounded-lg text-[#556070] hover:text-[#94a3b8] hover:bg-white/[0.06] transition-all duration-150">
              <DotsIcon />
            </button>
          </div>
        </div>

        {/* ── Zone messages ────────────────────────────────────────────────── */}
        <div
          ref={scrollAreaRef}
          className="flex-1 overflow-y-auto px-5 py-6 scrollbar-hide"
          style={{ scrollBehavior: 'smooth' }}
        >
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#111827] border border-white/[0.06] flex items-center justify-center">
                <Avatar initials={otherInitials} isOnline={other?.isOnline ?? false} color={otherColor} size="sm" />
              </div>
              {/* CORRIGÉ : #2e3a4a → #64748b, #4a5a6e → #7b8fa6 */}
              <p className="text-[13px] text-[#64748b]">
                Démarrez la conversation avec{' '}
                <span className="text-[#7b8fa6] font-medium">{otherName}</span>
              </p>
            </div>
          )}

          {messages.map((msg, idx) => {
            const isMine        = msg.senderId === currentUser?.id;
            const showDate      = idx === 0 || isDifferentDay(messages[idx - 1].timestamp, msg.timestamp);
            const prevMsg       = messages[idx - 1];
            const nextMsg       = messages[idx + 1];
            const isConsecutive = prevMsg && prevMsg.senderId === msg.senderId && !isDifferentDay(prevMsg.timestamp, msg.timestamp);
            const isLastInGroup = !nextMsg || nextMsg.senderId !== msg.senderId || isDifferentDay(msg.timestamp, nextMsg.timestamp);

            return (
              <div key={msg.id}>

                {/* Séparateur de date */}
                {showDate && (
                  <div className="flex items-center justify-center my-7">
                    {/* CORRIGÉ : bg-white/[0.04] → bg-white/[0.08] */}
                    <div className="h-px flex-1 bg-white/[0.08]" />
                    {/* CORRIGÉ : #2e3a4a → #64748b */}
                    <span className="text-[11px] text-[#64748b] px-4 capitalize font-medium tracking-wide">
                      {formatDateSep(msg.timestamp)}
                    </span>
                    <div className="h-px flex-1 bg-white/[0.08]" />
                  </div>
                )}

                <div className={`flex items-end gap-2 ${isMine ? 'flex-row-reverse' : 'flex-row'} ${isConsecutive ? 'mt-[2px]' : 'mt-4'}`}>

                  {/* Avatar espace */}
                  <div className="w-7 flex-shrink-0 flex items-end justify-center mb-[2px]">
                    {!isMine && isLastInGroup && (
                      <Avatar initials={otherInitials} isOnline={other?.isOnline ?? false} color={otherColor} size="sm" />
                    )}
                  </div>

                  <div className={`flex flex-col max-w-[62%] ${isMine ? 'items-end' : 'items-start'}`}>

                    {/* Bulle */}
                    <div className={`px-[14px] py-[10px] ${
                      isMine
                        ? 'bg-[#2251cc] rounded-[16px] rounded-br-[4px] shadow-[0_2px_12px_rgba(34,81,204,0.35)]'
                        // CORRIGÉ : #141b28 → #1a2235, border-white/[0.05] → border-white/[0.09]
                        : 'bg-[#1a2235] border border-white/[0.09] rounded-[16px] rounded-bl-[4px]'
                    }`}>
                      <MessageContent content={msg.content} isMine={isMine} />
                    </div>

                    {/* Timestamp + statut */}
                    {isLastInGroup && (
                      <div className={`flex items-center gap-1.5 mt-1 px-1 ${isMine ? 'flex-row-reverse' : 'flex-row'}`}>
                        {/* CORRIGÉ : #2a3344 → #4a5a70 */}
                        <span className="text-[10px] text-[#4a5a70]">{formatMsgTime(msg.timestamp)}</span>
                        {isMine && <StatusIcon status={msg.status} />}
                      </div>
                    )}

                  </div>
                </div>
              </div>
            );
          })}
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

      {/* ── Panneau info ────────────────────────────────────────────────────── */}
      {showInfo && other && (
        <div className="w-64 flex-shrink-0 bg-[#0b1018] border-l border-white/[0.06] flex flex-col">

          {/* Header panneau */}
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/[0.06]">
            {/* CORRIGÉ : #8b95a8 → #94a3b8 (titre légèrement plus visible) */}
            <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#64748b]">Détails</span>
            <button
              onClick={() => setShowInfo(false)}
              className="w-6 h-6 flex items-center justify-center rounded-md text-[#556070] hover:text-[#94a3b8] hover:bg-white/[0.06] transition-all"
            >
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>

          {/* Avatar + nom */}
          <div className="flex flex-col items-center gap-3 px-4 py-8 border-b border-white/[0.06]">
            <Avatar initials={otherInitials} isOnline={other.isOnline} color={otherColor} size="lg" />
            <div className="text-center">
              {/* CORRIGÉ : #d0d8e4 → #e2e8f2 */}
              <p className="text-[14px] font-semibold text-[#e2e8f2] tracking-[-0.01em]">{otherName}</p>
              <p className="text-[11px] mt-1 font-medium" style={{ color: other.isOnline ? '#4ade80' : '#64748b' }}>
                {other.isOnline ? '● En ligne' : '○ Hors ligne'}
              </p>
            </div>
          </div>

          {/* Stats */}
          <div className="px-4 py-5 space-y-4">
            {/* CORRIGÉ : #2e3a4a → #64748b */}
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#64748b]">Statistiques</p>
            <div className="space-y-3">
              {[
                { label: 'Messages échangés', value: messages.length },
                { label: 'Envoyés par vous',  value: messages.filter(m => m.senderId === currentUser?.id).length },
                { label: 'Reçus',             value: messages.filter(m => m.senderId !== currentUser?.id).length },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between items-center">
                  {/* CORRIGÉ : #3a4556 → #556070 */}
                  <span className="text-[12px] text-[#556070]">{label}</span>
                  {/* CORRIGÉ : #6b7a8d → #7b8fa6 */}
                  <span className="text-[12px] font-semibold text-[#7b8fa6] tabular-nums">{value}</span>
                </div>
              ))}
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