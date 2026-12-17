'use client';

import { useEffect, useRef, useState } from 'react';
import { Flame, Send } from 'lucide-react';
import { decryptText, encryptText } from '@/lib/crypto';
import type { ChatMessage } from '@/lib/types';

const QUICK_EMOJIS = ['👍', '🔥', '😂', '👀', '❤️'];

interface ChatTabProps {
  messages: ChatMessage[];
  myId: string;
  e2ee: boolean;
  e2eeKey: string | null;
  peerTypingCount: number;
  onSendMessage: (payload: { ciphertext: string; iv?: string; burnSeconds?: number }) => void;
  onReact: (messageId: string, emoji: string) => void;
  onTyping: (isTyping: boolean) => void;
}

export function ChatTab({
  messages,
  myId,
  e2ee,
  e2eeKey,
  peerTypingCount,
  onSendMessage,
  onReact,
  onTyping,
}: ChatTabProps) {
  const [draft, setDraft] = useState('');
  const [burnSeconds, setBurnSeconds] = useState<number | undefined>(undefined);
  const [decryptedMap, setDecryptedMap] = useState<Record<string, string>>({});
  const [now, setNow] = useState(() => Date.now());
  const bottomRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500);
    function cycleBurn() {
    setBurnSeconds((prev) => (prev === undefined ? 10 : prev === 10 ? 30 : undefined));
  }

  return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    async function decryptAll() {
      const next: Record<string, string> = {};
      for (const msg of messages) {
        if (!e2ee || !msg.iv) {
          next[msg.id] = msg.ciphertext;
        } else if (!e2eeKey) {
          next[msg.id] = '[Encrypted — missing #k= key in URL]';
        } else {
          try {
            next[msg.id] = await decryptText(msg.ciphertext, msg.iv, e2eeKey);
          } catch {
            next[msg.id] = '[Unable to decrypt with this key]';
          }
        }
      }
      if (active) setDecryptedMap(next);
    }
    decryptAll();
    function cycleBurn() {
    setBurnSeconds((prev) => (prev === undefined ? 10 : prev === 10 ? 30 : undefined));
  }

  return () => {
      active = false;
    };
  }, [messages, e2ee, e2eeKey]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    if (e2ee && !e2eeKey) return;

    setDraft('');
    onTyping(false);

    if (e2ee && e2eeKey) {
      const encrypted = await encryptText(text, e2eeKey);
      onSendMessage({ ciphertext: encrypted.ciphertext, iv: encrypted.iv, burnSeconds });
    } else {
      onSendMessage({ ciphertext: text, burnSeconds });
    }
  }

  function handleDraftChange(val: string) {
    setDraft(val);
    onTyping(val.trim().length > 0);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => onTyping(false), 1800);
  }

  function cycleBurn() {
    setBurnSeconds((prev) => (prev === undefined ? 10 : prev === 10 ? 30 : undefined));
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      {/* Message stream */}
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <p className="text-sm text-[var(--text-secondary)]">
              Room is live and empty.
            </p>
            <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">
              {e2ee ? 'Messages are encrypted in your browser before sending.' : 'Messages live in RAM only.'}
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = msg.senderId === myId;
            const burnLeft = msg.expiresAt ? Math.max(0, Math.ceil((msg.expiresAt - now) / 1000)) : null;
            const text = decryptedMap[msg.id] ?? '...';

            function cycleBurn() {
    setBurnSeconds((prev) => (prev === undefined ? 10 : prev === 10 ? 30 : undefined));
  }

  return (
              <div key={msg.id} className={`group flex items-start gap-3 ${isMine ? 'flex-row-reverse text-right' : ''}`}>
                <div
                  className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold text-white"
                  style={{ backgroundColor: msg.senderColor }}
                >
                  {msg.senderCodename[0]}
                </div>
                <div className={`min-w-0 max-w-[78%] ${isMine ? 'items-end' : ''}`}>
                  <div className={`flex flex-wrap items-center gap-2 ${isMine ? 'justify-end' : ''}`}>
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      {msg.senderCodename}
                      {isMine ? ' (you)' : ''}
                    </span>
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">
                      {new Date(msg.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    {burnLeft !== null && (
                      <span className="inline-flex items-center gap-1 rounded bg-[var(--accent-dim)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--accent)]">
                        <Flame className="h-2.5 w-2.5" />
                        {burnLeft}s
                      </span>
                    )}
                  </div>

                  <div
                    className={`mt-1 inline-block overflow-hidden rounded text-left ${
                      isMine
                        ? 'bg-[#111111] text-white'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words px-3.5 py-2 text-sm leading-relaxed">
                      {text}
                    </p>
                    {burnLeft !== null && msg.burnSeconds && (
                      <div className="h-0.5 w-full bg-black/15">
                        <div
                          className="h-full bg-[var(--accent)] transition-[width] duration-500 ease-linear"
                          style={{ width: `${Math.min(100, (burnLeft / msg.burnSeconds) * 100)}%` }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Reactions row */}
                  <div className={`mt-1.5 flex flex-wrap items-center gap-1.5 ${isMine ? 'justify-end' : ''}`}>
                    {Object.entries(msg.reactions).map(([emoji, users]) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => onReact(msg.id, emoji)}
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs transition-colors ${
                          users.includes(myId)
                            ? 'border-[var(--accent)] bg-[var(--accent-dim)] text-[var(--text-primary)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <span>{emoji}</span>
                        <span className="font-mono text-[11px]">{users.length}</span>
                      </button>
                    ))}

                    <div className="hidden items-center gap-0.5 group-hover:inline-flex">
                      {QUICK_EMOJIS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => onReact(msg.id, emoji)}
                          className="rounded px-1 py-0.5 text-xs opacity-60 transition-opacity hover:bg-[var(--bg-elevated)] hover:opacity-100"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Typing indicator */}
      {peerTypingCount > 0 && (
        <div className="px-4 pb-1 font-mono text-[11px] text-[var(--text-muted)] sm:px-6">
          {peerTypingCount === 1 ? 'Someone is typing...' : `${peerTypingCount} people are typing...`}
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 sm:px-6"
      >
        <div className="flex items-center gap-2">
          {/* Compact burn-after-read cycle pill */}
          <button
            type="button"
            onClick={cycleBurn}
            title="Cycle burn-after-read timer"
            className={`inline-flex shrink-0 items-center gap-1 rounded border px-2.5 py-2 font-mono text-xs transition-colors duration-150 ${
              burnSeconds
                ? 'border-[var(--accent)] bg-[var(--accent-dim)] text-[var(--accent)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            {burnSeconds ? `${burnSeconds}s` : 'Off'}
          </button>

          <input
            type="text"
            value={draft}
            onChange={(e) => handleDraftChange(e.target.value)}
            disabled={e2ee && !e2eeKey}
            placeholder={
              e2ee && !e2eeKey
                ? 'Cannot send without #k= encryption key in URL'
                : 'Write an anonymous message...'
            }
            maxLength={4000}
            className="min-w-[200px] flex-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--text-primary)] focus:outline-none disabled:opacity-50"
          />

          <button
            type="submit"
            disabled={!draft.trim() || (e2ee && !e2eeKey)}
            className="inline-flex items-center gap-1.5 rounded bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" />
            Send
          </button>
        </div>
      </form>
    </div>
  );
}
