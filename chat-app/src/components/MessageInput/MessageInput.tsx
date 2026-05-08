import { useState, useRef, type KeyboardEvent } from 'react';
import { useAppSelector } from '../../hooks/redux';

const EMOJI_LIST = ['😊','😂','❤️','👍','🔥','🎉','😍','🙏','😭','💯','✨','😎','🤔','👀','💪','🥰','😅','🤣','😢','🎊','🫡','🤝','👏','🙌','🫶'];

interface Props {
  conversationId: string;
  onSendMessage: (conversationId: string, content: string) => void;
  onTypingStart?: () => void;
  onTypingStop?: () => void;
}

export default function MessageInput({ conversationId, onSendMessage, onTypingStart, onTypingStop }: Props) {
  const isSending = useAppSelector(s => s.messages.isSending);
  const [text, setText] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const typingRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef = useRef(false);

  const handleSend = () => {
    if (!text.trim() || isSending) return;
    onSendMessage(conversationId, text.trim());
    setText('');
    setShowEmoji(false);
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    if (isTypingRef.current) { onTypingStop?.(); isTypingRef.current = false; }
    if (typingRef.current) clearTimeout(typingRef.current);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
    // Shift+Enter => saut de ligne naturel (comportement par défaut du textarea)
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

  const insertEmoji = (emoji: string) => {
    const ta = textareaRef.current;
    if (ta) {
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const newText = text.slice(0, start) + emoji + text.slice(end);
      setText(newText);
      // Repositionner le curseur après l'emoji
      setTimeout(() => {
        ta.selectionStart = ta.selectionEnd = start + emoji.length;
        ta.focus();
      }, 0);
    } else {
      setText(prev => prev + emoji);
      textareaRef.current?.focus();
    }
  };

  const canSend = text.trim().length > 0 && !isSending;

  return (
    <div className="border-t border-white/[0.05] bg-[#0d1117]">

      {/* Emoji picker */}
      {showEmoji && (
        <div className="px-4 pt-3 pb-1">
          <div className="bg-[#141b28] border border-white/[0.06] rounded-xl p-3">
            <div className="flex flex-wrap gap-1">
              {EMOJI_LIST.map(e => (
                <button
                  key={e}
                  onClick={() => insertEmoji(e)}
                  className="w-9 h-9 flex items-center justify-center text-lg rounded-lg hover:bg-white/[0.07] transition-colors"
                >
                  {e}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex items-center gap-[2px] px-4 pt-3 pb-[6px]">
        {[
          { icon: <PaperclipIcon />, title: 'Joindre un fichier' },
          { icon: <ImageIcon />, title: 'Image' },
          { icon: <AtIcon />, title: 'Mention' },
        ].map(({ icon, title }) => (
          <button
            key={title}
            title={title}
            className="w-7 h-7 flex items-center justify-center rounded-lg text-[#3a4556] hover:text-[#6b7a8d] hover:bg-white/[0.05] transition-all"
          >
            {icon}
          </button>
        ))}
        <button
          onClick={() => setShowEmoji(v => !v)}
          title="Emojis"
          className={`w-7 h-7 flex items-center justify-center rounded-lg transition-all ${
            showEmoji
              ? 'text-amber-400 bg-amber-400/10'
              : 'text-[#3a4556] hover:text-[#6b7a8d] hover:bg-white/[0.05]'
          }`}
        >
          <SmileIcon />
        </button>
        <div className="flex-1" />
        <span className="text-[10px] text-[#2a3344]">Entrée pour envoyer · Maj+Entrée nouvelle ligne</span>
      </div>

      {/* Input row */}
      <div className="flex items-end gap-2 px-4 pb-4">
        <div className="flex-1 flex items-end bg-[#141b28] border border-white/[0.06] rounded-xl px-4 py-[9px] focus-within:border-[#2251cc]/40 focus-within:bg-[#161e2e] transition-all">
          <textarea
            ref={textareaRef}
            value={text}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder="Écrivez un message…"
            rows={1}
            className="flex-1 bg-transparent text-[13.5px] text-[#c8d0dc] placeholder-[#2e3a4a] outline-none resize-none leading-relaxed whitespace-pre-wrap"
            style={{ maxHeight: '120px' }}
          />
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <button
            className="w-[34px] h-[34px] flex items-center justify-center rounded-[9px] bg-white/[0.04] border border-white/[0.06] text-[#3a4556] hover:text-[#6b7a8d] hover:bg-white/[0.07] transition-all"
            title="Message vocal"
          >
            <MicIcon />
          </button>
          <button
            onClick={handleSend}
            disabled={!canSend}
            className={`w-[34px] h-[34px] flex items-center justify-center rounded-[9px] transition-all ${
              canSend
                ? 'bg-[#2251cc] text-white hover:bg-[#2d5fe0] active:scale-95 shadow-lg shadow-[#2251cc]/20'
                : 'bg-white/[0.04] text-[#2a3344] cursor-not-allowed border border-white/[0.05]'
            }`}
          >
            <SendIcon />
          </button>
        </div>
      </div>
    </div>
  );
}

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