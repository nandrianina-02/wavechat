import { useState, useRef, useEffect, type KeyboardEvent } from 'react';
import { useAppSelector } from '../../hooks/redux';

// ─── Types EmojiHub API ───────────────────────────────────────────────────────
// Format réel : { name, category, group, htmlCode: string[], unicode: string[] }
interface EmojiEntry {
  name: string;
  category: string;
  group: string;
  htmlCode: string[];  // ex: ["&#128512;"]
  unicode: string[];
}

// Slugs exacts supportés par https://emojihub.yurace.pro/api/all/category/{slug}
const EMOJI_CATEGORIES = [
  { label: '😊', slug: 'smileys-and-people', title: 'Smileys' },
  { label: '🐶', slug: 'animals-and-nature', title: 'Animaux' },
  { label: '🍕', slug: 'food-and-drink',     title: 'Nourriture' },
  { label: '✈️', slug: 'travel-and-places',  title: 'Voyages' },
  { label: '⚽', slug: 'activities',         title: 'Activités' },
  { label: '💡', slug: 'objects',            title: 'Objets' },
  { label: '❤️', slug: 'symbols',            title: 'Symboles' },
  { label: '🚩', slug: 'flags',              title: 'Drapeaux' },
];

// Cache en mémoire — évite les re-fetch
const emojiCache: Record<string, EmojiEntry[]> = {};

interface Props {
  conversationId: string;
  onSendMessage: (conversationId: string, content: string) => void;
  onTypingStart?: () => void;
  onTypingStop?: () => void;
}

export default function MessageInput({
  conversationId,
  onSendMessage,
  onTypingStart,
  onTypingStop,
}: Props) {
  const isSending = useAppSelector(s => s.messages.isSending);
  const [text, setText] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [activeCategory, setActiveCategory] = useState('smileys-and-people');
  const [emojis, setEmojis] = useState<EmojiEntry[]>([]);
  const [emojiLoading, setEmojiLoading] = useState(false);
  const [emojiSearch, setEmojiSearch] = useState('');

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const typingRef   = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef = useRef(false);
  const pickerRef   = useRef<HTMLDivElement>(null);

  // ── Fetch emojis par catégorie ──────────────────────────────────────────────
  useEffect(() => {
    if (!showEmoji) return;
    if (emojiCache[activeCategory]) {
      setEmojis(emojiCache[activeCategory]);
      return;
    }
    setEmojiLoading(true);
    fetch(`https://emojihub.yurace.pro/api/all/category/${activeCategory}`)
      .then(r => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data: unknown) => {
        const arr = Array.isArray(data) ? (data as EmojiEntry[]) : [];
        emojiCache[activeCategory] = arr;
        setEmojis(arr);
      })
      .catch(() => setEmojis([]))
      .finally(() => setEmojiLoading(false));
  }, [activeCategory, showEmoji]);

  // ── Fermer le picker au clic extérieur ─────────────────────────────────────
  useEffect(() => {
    if (!showEmoji) return;
    const handler = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setShowEmoji(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showEmoji]);

  // ── Logique envoi ───────────────────────────────────────────────────────────
  const handleSend = () => {
    if (!text.trim() || isSending) return;
    onSendMessage(conversationId, text.trim());
    setText('');
    setShowEmoji(false);
    setEmojiSearch('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    if (isTypingRef.current) { onTypingStop?.(); isTypingRef.current = false; }
    if (typingRef.current) clearTimeout(typingRef.current);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
    const ta = e.target;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight, 120)}px`;
    if (!isTypingRef.current) { onTypingStart?.(); isTypingRef.current = true; }
    if (typingRef.current) clearTimeout(typingRef.current);
    typingRef.current = setTimeout(() => {
      onTypingStop?.();
      isTypingRef.current = false;
    }, 2000);
  };

  // Insère l'emoji depuis son htmlCode (ex: "&#128512;") dans le textarea
  const insertEmoji = (htmlCode: string) => {
    const el = document.createElement('span');
    el.innerHTML = htmlCode;
    const char = el.textContent ?? '';
    const ta = textareaRef.current;
    if (ta) {
      const start = ta.selectionStart;
      const end   = ta.selectionEnd;
      setText(text.slice(0, start) + char + text.slice(end));
      setTimeout(() => {
        ta.selectionStart = ta.selectionEnd = start + char.length;
        ta.focus();
      }, 0);
    } else {
      setText(prev => prev + char);
    }
  };

  // ── Filtrage par recherche ──────────────────────────────────────────────────
  const filteredEmojis = emojiSearch.trim()
    ? emojis.filter(e => e.name.toLowerCase().includes(emojiSearch.toLowerCase()))
    : emojis;

  const canSend = text.trim().length > 0 && !isSending;

  return (
    <div className="relative border-t border-white/[0.06] bg-[#0b1018]">

      {/* ── Emoji Picker ───────────────────────────────────────────────────── */}
      {showEmoji && (
        <div
          ref={pickerRef}
          className="absolute bottom-full left-4 mb-2 z-50 w-[340px] rounded-2xl overflow-hidden"
          style={{
            background: '#111827',
            border: '1px solid rgba(255,255,255,0.08)',
            boxShadow: '0 24px 48px rgba(0,0,0,0.6), 0 0 0 0.5px rgba(255,255,255,0.06)',
          }}
        >
          {/* Recherche */}
          <div className="px-3 pt-3 pb-2">
            <div className="flex items-center gap-2 bg-[#1a2235] border border-white/[0.08] rounded-xl px-3 py-2">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#556070" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              <input
                type="text"
                value={emojiSearch}
                onChange={e => setEmojiSearch(e.target.value)}
                placeholder="Rechercher un emoji…"
                className="flex-1 bg-transparent text-[12px] text-[#d4dce8] placeholder-[#4a5a70] outline-none"
                autoFocus
              />
              {emojiSearch && (
                <button onClick={() => setEmojiSearch('')} className="text-[#4a5a70] hover:text-[#7b8fa6]">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                </button>
              )}
            </div>
          </div>

          {/* Tabs catégories */}
          {!emojiSearch && (
            <div className="flex items-center gap-0.5 px-3 pb-2 overflow-x-auto scrollbar-hide">
              {EMOJI_CATEGORIES.map(cat => (
                <button
                  key={cat.slug}
                  onClick={() => setActiveCategory(cat.slug)}
                  title={cat.title}
                  className={`flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-lg text-base transition-all ${
                    activeCategory === cat.slug
                      ? 'bg-[#2251cc]/20 ring-1 ring-[#2251cc]/40'
                      : 'hover:bg-white/[0.06]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          )}

          {/* Label catégorie */}
          {!emojiSearch && (
            <div className="px-4 pb-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#4a5a70]">
                {EMOJI_CATEGORIES.find(c => c.slug === activeCategory)?.title}
              </span>
            </div>
          )}

          {/* Grille emojis — dangerouslySetInnerHTML pour décoder les html entities */}
          <div className="px-2 pb-3 h-[180px] overflow-y-auto scrollbar-hide">
            {emojiLoading ? (
              <div className="flex items-center justify-center h-full gap-2">
                <div className="w-4 h-4 border-2 border-[#2251cc] border-t-transparent rounded-full animate-spin" />
                <span className="text-[12px] text-[#4a5a70]">Chargement…</span>
              </div>
            ) : filteredEmojis.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-1">
                <span className="text-2xl">🔍</span>
                <span className="text-[12px] text-[#4a5a70]">Aucun résultat</span>
              </div>
            ) : (
              <div className="grid grid-cols-8 gap-0.5">
                {filteredEmojis.slice(0, 96).map((e, i) => (
                  <button
                    key={`${e.name}-${i}`}
                    onClick={() => insertEmoji(e.htmlCode[0])}
                    title={e.name}
                    className="w-9 h-9 flex items-center justify-center text-xl rounded-lg hover:bg-white/[0.07] transition-colors"
                    dangerouslySetInnerHTML={{ __html: e.htmlCode[0] }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Toolbar ────────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-0.5 px-4 pt-3 pb-2">
        {[
          { icon: <PaperclipIcon />, title: 'Joindre un fichier' },
          { icon: <ImageIcon />,     title: 'Image' },
          { icon: <AtIcon />,        title: 'Mention' },
        ].map(({ icon, title }) => (
          <button
            key={title}
            title={title}
            className="w-7 h-7 flex items-center justify-center rounded-lg text-[#556070] hover:text-[#7b8fa6] hover:bg-white/[0.06] transition-all duration-150"
          >
            {icon}
          </button>
        ))}

        <button
          onClick={() => { setShowEmoji(v => !v); setEmojiSearch(''); }}
          title="Emojis"
          className={`w-7 h-7 flex items-center justify-center rounded-lg transition-all duration-150 ${
            showEmoji
              ? 'text-amber-400 bg-amber-400/10 ring-1 ring-amber-400/20'
              : 'text-[#556070] hover:text-[#7b8fa6] hover:bg-white/[0.06]'
          }`}
        >
          <SmileIcon />
        </button>

        <div className="flex-1" />
        <span className="text-[10px] text-[#364150] select-none hidden sm:block">
          ↵ envoyer · ⇧↵ nouvelle ligne
        </span>
      </div>

      {/* ── Zone de saisie ─────────────────────────────────────────────────── */}
      <div className="flex items-end gap-2 px-4 pb-4">
        <div
          className="flex-1 flex items-end rounded-xl px-4 py-2.5 transition-all duration-200"
          style={{ background: '#1a2235', border: '1px solid rgba(255,255,255,0.08)' }}
          onFocusCapture={e => {
            (e.currentTarget as HTMLElement).style.borderColor = 'rgba(34,81,204,0.45)';
            (e.currentTarget as HTMLElement).style.background  = '#1c2540';
          }}
          onBlurCapture={e => {
            (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.08)';
            (e.currentTarget as HTMLElement).style.background  = '#1a2235';
          }}
        >
          <textarea
            ref={textareaRef}
            value={text}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder="Écrivez un message…"
            rows={1}
            className="flex-1 bg-transparent text-[13.5px] text-[#d4dce8] placeholder-[#4a5a70] outline-none resize-none leading-relaxed"
            style={{ maxHeight: '120px' }}
          />
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          <button
            title="Message vocal"
            className="w-[34px] h-[34px] flex items-center justify-center rounded-[10px] text-[#556070] hover:text-[#7b8fa6] transition-all duration-150"
            style={{ background: '#1a2235', border: '1px solid rgba(255,255,255,0.08)' }}
          >
            <MicIcon />
          </button>

          <button
            onClick={handleSend}
            disabled={!canSend}
            className={`w-[34px] h-[34px] flex items-center justify-center rounded-[10px] transition-all duration-150 ${canSend ? 'active:scale-95' : 'cursor-not-allowed'}`}
            style={canSend ? {
              background: '#2251cc',
              color: '#fff',
              boxShadow: '0 4px 16px rgba(34,81,204,0.4)',
            } : {
              background: '#1a2235',
              color: '#4a5a70',
              border: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            <SendIcon />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Icônes ──────────────────────────────────────────────────────────────────

function PaperclipIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>;
}
function ImageIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>;
}
function AtIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.92 7.94"/></svg>;
}
function SmileIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 13s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>;
}
function MicIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>;
}
function SendIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>;
}