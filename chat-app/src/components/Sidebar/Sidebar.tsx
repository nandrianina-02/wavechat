import { format, isToday, isYesterday } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { setActiveConversation, startConversation } from '../../store/slices/conversationsSlice';
import { logout } from '../../store/slices/authSlice';
import type { Conversation } from '../../types';
import { useState, useRef, useEffect } from 'react';
import ProfileModal from '../Profile/ProfileModal';

function formatConvTime(iso: string): string {
  const d = new Date(iso);
  if (isToday(d)) return format(d, 'HH:mm');
  if (isYesterday(d)) return 'Hier';
  return format(d, 'dd/MM', { locale: fr });
}

// ─── Avatar ───────────────────────────────────────────────────────────────────
function Avatar({
  initials,
  isOnline,
  size = 'md',
  color = 'default',
}: {
  initials: string;
  isOnline: boolean;
  size?: 'sm' | 'md' | 'lg';
  color?: 'default' | 'blue' | 'green' | 'purple' | 'amber';
}) {
  const sizes    = { sm: 'w-7 h-7 text-[10px]', md: 'w-9 h-9 text-[11px]', lg: 'w-11 h-11 text-sm' };
  const dotSizes = { sm: 'w-[7px] h-[7px] border', md: 'w-2.5 h-2.5 border-2', lg: 'w-3 h-3 border-2' };
  const colors = {
    default: 'bg-[#1c2333] text-[#6b7585]',
    blue:    'bg-[rgba(59,110,245,0.18)] text-[#7ba4f8]',
    green:   'bg-[rgba(34,197,94,0.14)] text-[#4ade80]',
    purple:  'bg-[rgba(139,92,246,0.18)] text-[#c4b5fd]',
    amber:   'bg-[rgba(245,158,11,0.15)] text-[#fbbf24]',
  };
  return (
    <div className="relative flex-shrink-0">
      <div className={`${sizes[size]} rounded-full ${colors[color]} font-semibold flex items-center justify-center ring-[0.5px] ring-white/[0.08] tracking-wide`}>
        {initials}
      </div>
      <span className={`absolute bottom-0 right-0 ${dotSizes[size]} rounded-full border-[#0b1018] ${isOnline ? 'bg-emerald-400' : 'bg-[#374151]'}`} />
    </div>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────
function ConversationSkeleton() {
  return (
    <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl animate-pulse">
      <div className="w-9 h-9 rounded-full bg-white/[0.05] flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-2.5 bg-white/[0.05] rounded-full w-2/3" />
        <div className="h-2 bg-white/[0.03] rounded-full w-full" />
      </div>
      <div className="h-2 bg-white/[0.03] rounded-full w-7 flex-shrink-0" />
    </div>
  );
}

export { Avatar };

const AVATAR_COLORS: Array<'blue' | 'green' | 'purple' | 'amber'> = ['blue', 'green', 'purple', 'amber'];

function getColor(id?: string): 'blue' | 'green' | 'purple' | 'amber' {
  if (!id) return 'blue';
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = id.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function getInitials(name?: string, username?: string): string {
  const source = name || username || '??';
  return source.slice(0, 2).toUpperCase();
}

// ─── Modal nouvelle conversation ──────────────────────────────────────────────
function NewConversationModal({
  onClose,
  onStart,
}: {
  onClose: () => void;
  onStart: (id: string) => void;
}) {
  const [search, setSearch]     = useState('');
  const [results, setResults]   = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const handleSearch = async (value: string) => {
    setSearch(value);
    if (!value.trim()) { setResults([]); return; }
    setSearching(true);
    try {
      const res = await fetch(
        `http://localhost:5000/api/users?search=${encodeURIComponent(value)}`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      setResults(await res.json());
    } catch { setResults([]); }
    finally { setSearching(false); }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(6px)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="w-full max-w-[360px] mx-4 rounded-2xl overflow-hidden"
        style={{
          background: '#0f1623',
          border: '1px solid rgba(255,255,255,0.09)',
          boxShadow: '0 32px 64px rgba(0,0,0,0.7), 0 0 0 0.5px rgba(255,255,255,0.05)',
        }}
      >
        {/* Header modal */}
        <div className="flex items-center justify-between px-5 pt-5 pb-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <div>
            <h3 className="text-[14px] font-semibold text-[#e8eef8] tracking-[-0.01em]">Nouvelle conversation</h3>
            <p className="text-[11px] text-[#4a5a70] mt-0.5">Rechercher un utilisateur</p>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-lg text-[#556070] hover:text-[#94a3b8] hover:bg-white/[0.06] transition-all"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        {/* Search */}
        <div className="px-4 py-3">
          <div
            className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 transition-all"
            style={{ background: '#1a2235', border: '1px solid rgba(255,255,255,0.08)' }}
          >
            {searching ? (
              <div className="w-3.5 h-3.5 border-2 border-[#2251cc] border-t-transparent rounded-full animate-spin flex-shrink-0" />
            ) : (
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#556070" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
            )}
            <input
              ref={inputRef}
              type="text"
              value={search}
              onChange={e => handleSearch(e.target.value)}
              placeholder="Nom ou identifiant…"
              className="flex-1 bg-transparent text-[13px] text-[#d4dce8] placeholder-[#4a5a70] outline-none"
            />
            {search && (
              <button onClick={() => { setSearch(''); setResults([]); }} className="text-[#4a5a70] hover:text-[#7b8fa6] flex-shrink-0">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Résultats */}
        <div className="px-3 pb-4 max-h-[260px] overflow-y-auto scrollbar-hide">
          {!search && (
            <div className="flex flex-col items-center justify-center py-8 gap-2">
              <div className="w-10 h-10 rounded-xl bg-[#1a2235] border border-white/[0.06] flex items-center justify-center">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4a5a70" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
              </div>
              <p className="text-[12px] text-[#4a5a70]">Tapez un nom pour chercher</p>
            </div>
          )}
          {search && !searching && results.length === 0 && (
            <div className="text-center py-8">
              <p className="text-[12px] text-[#4a5a70]">Aucun utilisateur trouvé</p>
            </div>
          )}
          {results.map((user: any) => {
            const color = getColor(user._id);
            return (
              <button
                key={user._id}
                onClick={() => onStart(user._id)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/[0.05] transition-all text-left group"
              >
                <Avatar initials={getInitials(user.name, user.username)} isOnline={user.isOnline ?? false} color={color} />
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-medium text-[#d4dce8] truncate group-hover:text-[#e8eef8] transition-colors">
                    {user.name ?? user.username}
                  </p>
                  <p className="text-[11px] mt-0.5 font-medium" style={{ color: user.isOnline ? '#4ade80' : '#64748b' }}>
                    {user.isOnline ? '● En ligne' : '○ Hors ligne'}
                  </p>
                </div>
                <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#556070" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
                  </svg>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── Sidebar principale ───────────────────────────────────────────────────────
export default function Sidebar() {
  const dispatch    = useAppDispatch();
  const { items, activeConversationId, isLoading } = useAppSelector(s => s.conversations);
  const currentUser = useAppSelector(s => s.auth.currentUser);

  const [showModal,   setShowModal]   = useState(false);
  const [convSearch,  setConvSearch]  = useState('');
  const [showProfile, setShowProfile] = useState(false);

  const getOther = (conv: Conversation) =>
    conv.participants.find(p => p.id && p.id !== currentUser?.id)
    ?? conv.participants.find(p => p.id !== undefined)
    ?? conv.participants[0];

  const handleStartConversation = async (recipientId: string) => {
    await dispatch(startConversation(recipientId));
    setShowModal(false);
  };

  const filtered = items.filter(conv => {
    if (!convSearch.trim()) return true;
    const other = getOther(conv);
    const name = other?.name ?? other?.username ?? '';
    return name.toLowerCase().includes(convSearch.toLowerCase());
  });

  const totalUnread = items.reduce((sum, c) => sum + (c.unreadCount ?? 0), 0);

  return (
    <>
      <aside
        className="w-[260px] min-w-[260px] h-screen flex flex-col"
        style={{ background: '#0b1018', borderRight: '1px solid rgba(255,255,255,0.06)' }}
      >

        {/* ── Header ─────────────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-4 pt-4 pb-4">
          {/* Logo + nom */}
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: 'linear-gradient(135deg, #2251cc, #3b6ff5)', boxShadow: '0 4px 12px rgba(34,81,204,0.4)' }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            </div>
            <div>
              <span className="text-[14px] font-semibold text-[#e8eef8] tracking-[-0.02em]">WaveChat</span>
              {totalUnread > 0 && (
                <span className="ml-1.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-[#2251cc] text-white">
                  {totalUnread > 99 ? '99+' : totalUnread}
                </span>
              )}
            </div>
          </div>

          {/* Actions header */}
          <div className="flex items-center gap-0.5">
            <button
              onClick={() => setShowModal(true)}
              title="Nouvelle conversation"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#556070] hover:text-[#94a3b8] hover:bg-white/[0.06] transition-all"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
            </button>
            <button
              onClick={() => dispatch(logout())}
              title="Déconnexion"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#556070] hover:text-[#f87171] hover:bg-red-500/10 transition-all"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                <polyline points="16 17 21 12 16 7"/>
                <line x1="21" y1="12" x2="9" y2="12"/>
              </svg>
            </button>
          </div>
        </div>

        {/* ── Search ─────────────────────────────────────────────────────────── */}
        <div className="px-3 pb-3">
          <div
            className="flex items-center gap-2.5 rounded-xl px-3 py-2 transition-all"
            style={{ background: '#141d2e', border: '1px solid rgba(255,255,255,0.07)' }}
            onFocusCapture={e => {
              (e.currentTarget as HTMLElement).style.borderColor = 'rgba(34,81,204,0.4)';
            }}
            onBlurCapture={e => {
              (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.07)';
            }}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#4a5a70" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <input
              type="text"
              value={convSearch}
              onChange={e => setConvSearch(e.target.value)}
              placeholder="Rechercher…"
              className="flex-1 bg-transparent text-[13px] text-[#d4dce8] placeholder-[#4a5a70] outline-none"
            />
            {convSearch && (
              <button onClick={() => setConvSearch('')} className="text-[#4a5a70] hover:text-[#7b8fa6] flex-shrink-0 transition-colors">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* ── Label section ──────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-4 pb-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#4a5a70]">
            Messages
          </p>
          {filtered.length > 0 && (
            <span className="text-[10px] text-[#364150] tabular-nums">{filtered.length}</span>
          )}
        </div>

        {/* ── Liste conversations ────────────────────────────────────────────── */}
        <ul className="flex-1 overflow-y-auto px-2 space-y-0.5 pb-3 scrollbar-hide">
          {isLoading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <li key={i}><ConversationSkeleton /></li>
            ))
          ) : filtered.length === 0 ? (
            <li className="flex flex-col items-center justify-center py-12 gap-2">
              <div className="w-10 h-10 rounded-xl bg-[#141d2e] border border-white/[0.06] flex items-center justify-center">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4a5a70" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                </svg>
              </div>
              <p className="text-[12px] text-[#4a5a70]">
                {convSearch ? 'Aucun résultat' : 'Aucune conversation'}
              </p>
            </li>
          ) : (
            filtered.map(conv => {
              const other      = getOther(conv);
              const isActive   = conv.id === activeConversationId;
              const color      = getColor(other?.id);
              const initials   = getInitials(other?.name, other?.username);
              const displayName = other?.name ?? other?.username ?? 'Inconnu';
              const hasUnread  = (conv.unreadCount ?? 0) > 0;

              return (
                <li key={conv.id}>
                  <button
                    onClick={() => dispatch(setActiveConversation(conv.id))}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left group"
                    style={isActive ? {
                      background: 'rgba(34,81,204,0.14)',
                      border: '1px solid rgba(34,81,204,0.25)',
                    } : {
                      border: '1px solid transparent',
                    }}
                    onMouseEnter={e => {
                      if (!isActive) (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.04)';
                    }}
                    onMouseLeave={e => {
                      if (!isActive) (e.currentTarget as HTMLElement).style.background = 'transparent';
                    }}
                  >
                    <Avatar initials={initials} isOnline={other?.isOnline ?? false} color={color} />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between mb-[3px]">
                        <span className={`text-[13px] font-medium truncate ${
                          isActive ? 'text-[#7ba4f8]' : hasUnread ? 'text-[#e2e8f2]' : 'text-[#b0bbc8]'
                        }`}>
                          {displayName}
                        </span>
                        {conv.lastMessage && (
                          // CORRIGÉ : #2e3a4a → #4a5a70
                          <span className="text-[10px] text-[#4a5a70] flex-shrink-0 ml-2 tabular-nums">
                            {formatConvTime(conv.lastMessage.timestamp)}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <p className={`text-[12px] truncate leading-tight ${
                          hasUnread ? 'text-[#7b8fa6] font-medium' : 'text-[#4a5a70]'
                        }`}>
                          {conv.lastMessage?.content ?? 'Nouvelle conversation'}
                        </p>
                        {hasUnread && (
                          <span className="flex-shrink-0 min-w-[18px] h-[18px] px-1.5 rounded-full bg-[#2251cc] text-white text-[10px] font-bold flex items-center justify-center leading-none">
                            {conv.unreadCount! > 99 ? '99+' : conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })
          )}
        </ul>

        {/* ── Footer — utilisateur connecté ──────────────────────────────────── */}
        <div
          className="px-3 py-3 flex items-center gap-3"
          style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}
        >
          <Avatar
            initials={getInitials(currentUser?.name, currentUser?.username)}
            isOnline={true}
            color="blue"
          />
          <div className="flex-1 min-w-0">
            {/* CORRIGÉ : #c0c8d6 → #d4dce8 */}
            <p className="text-[13px] font-medium text-[#d4dce8] truncate tracking-[-0.01em]">
              {currentUser?.name ?? currentUser?.username ?? 'Mon compte'}
            </p>
            <p className="text-[11px] text-emerald-400 font-medium">● En ligne</p>
          </div>
          <button
            onClick={() => setShowProfile(true)}
            title="Paramètres du profil"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-[#556070] hover:text-[#94a3b8] hover:bg-white/[0.06] transition-all flex-shrink-0"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="8" r="4"/>
              <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
            </svg>
          </button>
        </div>
      </aside>

      {/* ── Modal ──────────────────────────────────────────────────────────────── */}
      {showModal && (
        <NewConversationModal
          onClose={() => setShowModal(false)}
          onStart={handleStartConversation}
        />
      )}

      {showProfile && (
        <ProfileModal isOpen={showProfile} onClose={() => setShowProfile(false)} />
      )}
    </>
  );
}