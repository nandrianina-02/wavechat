import { format, isToday, isYesterday } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { setActiveConversation, startConversation } from '../../store/slices/conversationsSlice';
import { logout } from '../../store/slices/authSlice';
import type { Conversation } from '../../types';
import { useState } from 'react';

function formatConvTime(iso: string): string {
  const d = new Date(iso);
  if (isToday(d)) return format(d, 'HH:mm');
  if (isYesterday(d)) return 'Hier';
  return format(d, 'dd/MM', { locale: fr });
}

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
  const sizes = { sm: 'w-7 h-7 text-[10px]', md: 'w-9 h-9 text-xs', lg: 'w-10 h-10 text-sm' };
  const dotSizes = { sm: 'w-2 h-2 border', md: 'w-2.5 h-2.5 border-2', lg: 'w-2.5 h-2.5 border-2' };
  const colors = {
    default: 'bg-[#1c2333] text-[#6b7585]',
    blue:    'bg-[rgba(59,110,245,0.15)] text-[#6b8ef7]',
    green:   'bg-[rgba(34,197,94,0.12)] text-[#4ade80]',
    purple:  'bg-[rgba(139,92,246,0.15)] text-[#a78bfa]',
    amber:   'bg-[rgba(245,158,11,0.12)] text-[#fbbf24]',
  };
  return (
    <div className="relative flex-shrink-0">
      <div className={`${sizes[size]} rounded-full ${colors[color]} font-medium flex items-center justify-center ring-[0.5px] ring-white/[0.06]`}>
        {initials}
      </div>
      <span className={`absolute bottom-0 right-0 ${dotSizes[size]} rounded-full border-[#0d1117] ${isOnline ? 'bg-emerald-400' : 'bg-[#2a3344]'}`} />
    </div>
  );
}

export { Avatar };

const AVATAR_COLORS: Array<'blue' | 'green' | 'purple' | 'amber'> = ['blue', 'green', 'purple', 'amber'];
function getColor(id: string): 'blue' | 'green' | 'purple' | 'amber' {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = id.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export default function Sidebar() {
  const dispatch = useAppDispatch();
  const { items, activeConversationId } = useAppSelector(s => s.conversations);
  const currentUser = useAppSelector(s => s.auth.currentUser);
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState('');
  const [convSearch, setConvSearch] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);

  const getOther = (conv: Conversation) =>
    conv.participants.find(p => p.id !== currentUser?.id) ?? conv.participants[0];

  const handleSearch = async (value: string) => {
    setSearch(value);
    if (!value.trim()) { setResults([]); return; }
    setSearching(true);
    try {
      const res = await fetch(
        `http://localhost:5000/api/users?search=${encodeURIComponent(value)}`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      const data = await res.json();
      setResults(data);
    } catch { setResults([]); }
    finally { setSearching(false); }
  };

  const handleStartConversation = async (recipientId: string) => {
    await dispatch(startConversation(recipientId));
    setShowModal(false);
    setSearch('');
    setResults([]);
  };

  const filtered = items.filter(conv => {
    if (!convSearch.trim()) return true;
    const other = getOther(conv);
    return other.name.toLowerCase().includes(convSearch.toLowerCase());
  });

  return (
    <>
      <aside className="w-64 min-w-64 h-screen flex flex-col bg-[#0d1117] border-r border-white/[0.05]">

        {/* Header */}
        <div className="flex items-center justify-between px-4 pt-4 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#2251cc] flex items-center justify-center">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            </div>
            <span className="text-[15px] font-semibold text-[#e8edf5] tracking-[-0.3px]">WaveChat</span>
          </div>
          <div className="flex items-center gap-0.5">
            <button
              onClick={() => setShowModal(true)}
              title="Nouvelle conversation"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#4a5568] hover:text-[#8b95a8] hover:bg-white/[0.05] transition-all"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            </button>
            <button
              onClick={() => dispatch(logout())}
              title="Déconnexion"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#4a5568] hover:text-[#8b95a8] hover:bg-white/[0.05] transition-all"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="px-3 pb-3">
          <div className="flex items-center gap-2 bg-white/[0.04] border border-white/[0.06] rounded-[9px] px-3 py-[7px] focus-within:border-[#2251cc]/40 transition-all">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#3e4a5c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input
              type="text"
              value={convSearch}
              onChange={e => setConvSearch(e.target.value)}
              placeholder="Rechercher…"
              className="flex-1 bg-transparent text-[13px] text-[#8b95a8] placeholder-[#3e4a5c] outline-none"
            />
            {convSearch && (
              <button onClick={() => setConvSearch('')} className="text-[#3e4a5c] hover:text-[#8b95a8]">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            )}
          </div>
        </div>

        {/* Section label */}
        <p className="px-4 pb-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#2e3a4a]">
          Messages
        </p>

        {/* Conversations */}
        <ul className="flex-1 overflow-y-auto px-2 space-y-[2px] pb-3 scrollbar-hide">
          {filtered.length === 0 && (
            <li className="text-center py-8 text-[12px] text-[#2e3a4a]">Aucune conversation</li>
          )}
          {filtered.map(conv => {
            const other = getOther(conv);
            const isActive = conv.id === activeConversationId;
            const color = getColor(other.id);
            return (
              <li key={conv.id}>
                <button
                  onClick={() => dispatch(setActiveConversation(conv.id))}
                  className={`w-full flex items-center gap-[10px] px-[10px] py-[9px] rounded-[10px] transition-all text-left border ${
                    isActive
                      ? 'bg-[rgba(34,81,204,0.12)] border-[rgba(34,81,204,0.22)]'
                      : 'hover:bg-white/[0.04] border-transparent'
                  }`}
                >
                  <Avatar initials={other.avatar} isOnline={other.isOnline} color={color} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between mb-[2px]">
                      <span className={`text-[13px] font-medium truncate ${isActive ? 'text-[#7da4f8]' : 'text-[#c8d0dc]'}`}>
                        {other.name}
                      </span>
                      {conv.lastMessage && (
                        <span className="text-[10px] text-[#2e3a4a] flex-shrink-0 ml-2">
                          {formatConvTime(conv.lastMessage.timestamp)}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <p className={`text-[12px] truncate ${conv.unreadCount > 0 ? 'text-[#8b95a8] font-medium' : 'text-[#3a4556]'}`}>
                        {conv.lastMessage?.content ?? 'Nouvelle conversation'}
                      </p>
                      {conv.unreadCount > 0 && (
                        <span className="flex-shrink-0 min-w-[18px] h-[18px] px-1.5 rounded-full bg-[#2251cc] text-white text-[10px] font-semibold flex items-center justify-center">
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>

        {/* Current user footer */}
        <div className="border-t border-white/[0.05] px-3 py-[10px] flex items-center gap-[9px]">
          <Avatar initials={currentUser?.avatar ?? '??'} isOnline={true} color="blue" />
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-medium text-[#c0c8d6] truncate">{currentUser?.name}</p>
            <p className="text-[11px] text-emerald-400">En ligne</p>
          </div>
          <button className="w-6 h-6 rounded-lg flex items-center justify-center text-[#3a4556] hover:text-[#8b95a8] hover:bg-white/[0.05] transition-all">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14"/></svg>
          </button>
        </div>
      </aside>

      {/* Modal nouvelle conversation */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
          onClick={e => { if (e.target === e.currentTarget) { setShowModal(false); setSearch(''); setResults([]); } }}
        >
          <div className="w-full max-w-sm bg-[#0d1117] border border-white/[0.08] rounded-2xl shadow-2xl shadow-black/60 p-5 mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[14px] font-semibold text-[#e8edf5]">Nouvelle conversation</h3>
              <button
                onClick={() => { setShowModal(false); setSearch(''); setResults([]); }}
                className="w-7 h-7 flex items-center justify-center rounded-lg text-[#4a5568] hover:text-[#8b95a8] hover:bg-white/[0.05] transition-all"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>

            <div className="flex items-center gap-2 bg-white/[0.04] border border-white/[0.06] rounded-[9px] px-3 py-[8px] focus-within:border-[#2251cc]/40 transition-all mb-3">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#3e4a5c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              <input
                autoFocus
                type="text"
                value={search}
                onChange={e => handleSearch(e.target.value)}
                placeholder="Rechercher un utilisateur…"
                className="flex-1 bg-transparent text-[13px] text-[#8b95a8] placeholder-[#3e4a5c] outline-none"
              />
            </div>

            <ul className="space-y-[2px] max-h-60 overflow-y-auto">
              {searching && (
                <li className="text-[12px] text-[#3a4556] text-center py-5">Recherche en cours…</li>
              )}
              {!searching && results.length === 0 && search && (
                <li className="text-[12px] text-[#3a4556] text-center py-5">Aucun utilisateur trouvé</li>
              )}
              {!searching && !search && (
                <li className="text-[12px] text-[#3a4556] text-center py-5">Tapez un nom pour rechercher</li>
              )}
              {results.map((user: any) => {
                const color = getColor(user._id);
                return (
                  <li key={user._id}>
                    <button
                      onClick={() => handleStartConversation(user._id)}
                      className="w-full flex items-center gap-3 px-3 py-[9px] rounded-[10px] hover:bg-white/[0.04] transition-all text-left"
                    >
                      <Avatar
                        initials={user.username?.slice(0, 2).toUpperCase() ?? '??'}
                        isOnline={user.isOnline ?? false}
                        color={color}
                      />
                      <div>
                        <p className="text-[13px] font-medium text-[#c8d0dc]">{user.username}</p>
                        <p className="text-[11px] mt-0.5" style={{ color: user.isOnline ? '#4ade80' : '#3a4556' }}>
                          {user.isOnline ? 'En ligne' : 'Hors ligne'}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}