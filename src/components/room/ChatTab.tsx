'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Theme } from 'emoji-picker-react';
import { Check, Copy, Flame, Lock, Send, Smile } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { AvatarBadge } from '@/components/ui/AvatarBadge';
import { useTheme } from '@/components/ui/ThemeToggle';
import { decryptText, encryptText } from '@/lib/crypto';
import type { ChatMessage } from '@/lib/types';

const EmojiPicker = dynamic(() => import('emoji-picker-react'), { ssr: false });

const QUICK_EMOJIS = ['👍', '🔥', '😂', '👀', '❤️'];

interface ChatTabProps {
  roomCode: string;
  shareUrl: string;
  messages: ChatMessage[];
  myId: string;
  e2ee: boolean;
  e2eeKey: string | null;
  typingNames: string[];
  onSendMessage: (payload: { id: string; ciphertext: string; iv?: string; burnSeconds?: number }) => void;
  onReact: (messageId: string, emoji: string) => void;
  onTyping: (isTyping: boolean) => void;
}

export function ChatTab({
  roomCode,
  shareUrl,
  messages,
  myId,
  e2ee,
  e2eeKey,
  typingNames,
  onSendMessage,
  onReact,
  onTyping,
}: ChatTabProps) {
  const { theme } = useTheme();
  const [draft, setDraft] = useState('');
  const [burnSeconds, setBurnSeconds] = useState<number | undefined>(undefined);
  const [decryptedMap, setDecryptedMap] = useState<Record<string, string>>({});
  const [now, setNow] = useState(() => Date.now());
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const emojiPickerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!showEmojiPicker) return;
    function onDocClick(e: MouseEvent) {
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(e.target as Node)) {
        setShowEmojiPicker(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setShowEmojiPicker(false);
    }
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [showEmojiPicker]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500);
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

    const id = crypto.randomUUID();
    setDraft('');
    setShowEmojiPicker(false);
    setDecryptedMap((prev) => ({ ...prev, [id]: text }));
    onTyping(false);

    if (e2ee && e2eeKey) {
      const encrypted = await encryptText(text, e2eeKey);
      onSendMessage({ id, ciphertext: encrypted.ciphertext, iv: encrypted.iv, burnSeconds });
    } else {
      onSendMessage({ id, ciphertext: text, burnSeconds });
    }
  }

  function handleDraftChange(val: string) {
    setDraft(val);
    onTyping(val.trim().length > 0);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => onTyping(false), 1800);
  }

  function cycleBurn() {
    setBurnSeconds((prev) => (prev === undefined ? 10 : prev === 10 ? 20 : undefined));
  }

  function insertEmoji(emoji: string) {
    const input = inputRef.current;
    if (input && typeof input.selectionStart === 'number' && typeof input.selectionEnd === 'number') {
      const start = input.selectionStart;
      const end = input.selectionEnd;
      const next = draft.slice(0, start) + emoji + draft.slice(end);
      handleDraftChange(next);
      requestAnimationFrame(() => {
        input.focus();
        input.setSelectionRange(start + emoji.length, start + emoji.length);
      });
    } else {
      handleDraftChange(draft + emoji);
      input?.focus();
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      {/* Message stream */}
      <div className="flex flex-1 flex-col overflow-y-auto px-4 py-5 sm:px-6">
        {messages.length === 0 ? (
          <div className="flex flex-1 items-center justify-center">
            <div className="liquid-glass flex w-full max-w-md flex-col items-center gap-5 rounded-2xl p-6 sm:flex-row sm:items-center sm:text-left">
              {shareUrl && (
                <div className="shrink-0 rounded-xl bg-white p-2.5">
                  <QRCodeSVG value={shareUrl} size={112} />
                </div>
              )}

              <div className="flex min-w-0 flex-1 flex-col items-center space-y-3 text-center sm:items-start sm:text-left">
                <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                  {e2ee && <Lock className="h-3.5 w-3.5" />}
                  <span>{e2ee ? 'Private room' : 'Temporary room'}</span>
                </div>

                <div>
                  <p className="text-2xl font-semibold tracking-tight tabular-nums text-[var(--text-primary)]">
                    {roomCode}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    Share this code or QR to invite others.
                  </p>
                </div>

                {shareUrl && (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(shareUrl);
                        setCopiedInvite(true);
                        setTimeout(() => setCopiedInvite(false), 1800);
                      } catch {}
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[var(--text-primary)] px-4 py-1.5 text-xs font-medium text-[var(--bg-ground)] transition-opacity hover:opacity-90"
                  >
                    {copiedInvite ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedInvite ? 'Invite link copied' : 'Copy invite link'}
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-auto flex flex-col">
            {/* Subtle session banner */}
            <div className="mb-6 flex items-center justify-center gap-2 text-[11px] text-[var(--text-muted)]">
              {e2ee && <Lock className="h-3 w-3" />}
              <span>
                {e2ee ? 'End-to-end encrypted' : 'In-memory session'} · Room {roomCode}
              </span>
            </div>

            {messages
              .filter((m) => !m.expiresAt || m.expiresAt > now)
              .map((msg, idx, visibleList) => {
              const prev = idx > 0 ? visibleList[idx - 1] : null;
              const next = idx < visibleList.length - 1 ? visibleList[idx + 1] : null;
              const sameSenderAsPrev = prev?.senderId === msg.senderId;
              const sameSenderAsNext = next?.senderId === msg.senderId;
              const isMine = msg.senderId === myId;
              const burnLeftMs = msg.expiresAt ? Math.max(0, msg.expiresAt - now) : null;
              const burnLeft = burnLeftMs !== null ? Math.ceil(burnLeftMs / 1000) : null;
              const fadeRatio =
                burnLeftMs !== null && burnLeftMs < 3500
                  ? Math.max(0.12, burnLeftMs / 3500)
                  : 1;
              const text = decryptedMap[msg.id] ?? '...';

              const bubbleShape = isMine
                ? sameSenderAsPrev && sameSenderAsNext
                  ? 'rounded-2xl rounded-r-md'
                  : sameSenderAsPrev
                  ? 'rounded-2xl rounded-tr-md'
                  : sameSenderAsNext
                  ? 'rounded-2xl rounded-br-md'
                  : 'rounded-2xl rounded-br-sm'
                : sameSenderAsPrev && sameSenderAsNext
                ? 'rounded-2xl rounded-l-md'
                : sameSenderAsPrev
                ? 'rounded-2xl rounded-tl-md'
                : sameSenderAsNext
                ? 'rounded-2xl rounded-bl-md'
                : 'rounded-2xl rounded-bl-sm';

              return (
                <div
                  key={msg.id}
                  className={`group flex items-end gap-2.5 ${
                    isMine ? 'flex-row-reverse' : 'flex-row'
                  } ${sameSenderAsPrev ? 'mt-1' : 'mt-4 first:mt-0'}`}
                >
                  {/* User DP badge on last message of a sender's group */}
                  <div className="w-6 shrink-0">
                    {!sameSenderAsNext && (
                      <AvatarBadge
                        avatar={msg.senderAvatar}
                        color={msg.senderColor}
                        size="sm"
                      />
                    )}
                  </div>

                  <div
                    className={`flex max-w-[78%] flex-col ${
                      isMine ? 'items-end' : 'items-start'
                    }`}
                  >
                    {/* Sender name & timestamp only on first message of group */}
                    {!sameSenderAsPrev && (
                      <div
                        className={`mb-1 flex items-center gap-2 px-1 text-[11px] text-[var(--text-muted)] ${
                          isMine ? 'flex-row-reverse' : ''
                        }`}
                      >
                        <span className="font-medium text-[var(--text-secondary)]">
                          {msg.senderCodename}
                          {isMine ? ' (you)' : ''}
                        </span>
                        <span>
                          {new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    )}

                    <div
                      className={`flex items-center gap-2 ${
                        isMine ? 'flex-row-reverse' : 'flex-row'
                      }`}
                    >
                      {/* Message Bubble */}
                      <div
                        style={
                          burnLeftMs !== null
                            ? {
                                opacity: fadeRatio,
                                filter: fadeRatio < 1 ? `blur(${((1 - fadeRatio) * 3).toFixed(1)}px)` : undefined,
                                transform: fadeRatio < 1 ? `scale(${(0.96 + fadeRatio * 0.04).toFixed(3)})` : undefined,
                              }
                            : undefined
                        }
                        className={`relative overflow-hidden px-4 py-2.5 text-sm leading-relaxed transition-[opacity,filter,transform] duration-300 ${bubbleShape} ${
                          isMine
                            ? 'reflective-card text-[var(--text-primary)]'
                            : 'liquid-glass text-[var(--text-primary)]'
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words">{text}</p>

                        {burnLeft !== null && burnLeftMs !== null && msg.burnSeconds && (
                          <div className="mt-1.5 flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 text-[10px] font-medium tabular-nums text-[var(--text-muted)]">
                              <Flame className="h-2.5 w-2.5" />
                              {burnLeft}s
                            </span>
                            <div className="h-0.5 flex-1 overflow-hidden rounded-full bg-[var(--border-subtle)]">
                              <div
                                className="h-full bg-[var(--text-primary)] transition-[width] duration-300 ease-linear"
                                style={{
                                  width: `${Math.min(100, (burnLeftMs / (msg.burnSeconds * 1000)) * 100)}%`,
                                }}
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Hover / touch reaction bar */}
                      <div className="liquid-glass flex items-center gap-0.5 rounded-full px-1.5 py-0.5 opacity-85 transition-opacity duration-150 sm:opacity-0 sm:group-hover:opacity-100">
                        {QUICK_EMOJIS.map((emoji) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => onReact(msg.id, emoji)}
                            className="rounded-full px-1 py-0.5 text-xs transition-transform duration-150 hover:scale-110"
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Active reactions */}
                    {Object.keys(msg.reactions).length > 0 && (
                      <div
                        className={`mt-1 flex flex-wrap gap-1 px-1 ${
                          isMine ? 'justify-end' : 'justify-start'
                        }`}
                      >
                        {Object.entries(msg.reactions).map(([emoji, users]) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => onReact(msg.id, emoji)}
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] transition-colors duration-150 ${
                              users.includes(myId)
                                ? 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                            }`}
                          >
                            <span>{emoji}</span>
                            <span>{users.length}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Named Typing Indicator */}
      {typingNames.length > 0 && (
        <div className="px-6 pb-1.5 text-xs font-medium text-[var(--text-secondary)]">
          {typingNames.length === 1
            ? `${typingNames[0]} is typing...`
            : typingNames.length === 2
            ? `${typingNames[0]} and ${typingNames[1]} are typing...`
            : `${typingNames[0]}, ${typingNames[1]} and ${typingNames.length - 2} more are typing...`}
        </div>
      )}

      {/* Liquid Glass Composer */}
      <form
        onSubmit={handleSubmit}
        className="relative border-t border-[var(--border-subtle)] px-4 py-3 sm:px-5"
      >
        <div ref={emojiPickerRef} className="relative">
          {showEmojiPicker && (
            <div className="absolute bottom-full left-0 z-40 mb-3 max-h-[52dvh] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-[var(--border-strong)] shadow-2xl">
              <EmojiPicker
                theme={theme === 'dark' ? Theme.DARK : Theme.LIGHT}
                onEmojiClick={(emojiData) => insertEmoji(emojiData.emoji)}
                searchPlaceholder="Search emoji"
                width={308}
                height={340}
                lazyLoadEmojis
              />
            </div>
          )}

          <div className="liquid-glass flex items-center gap-1.5 rounded-full px-2 py-1.5">
            <button
              type="button"
              onClick={cycleBurn}
              title="Cycle burn-after-read timer"
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors duration-150 ${
                burnSeconds
                  ? 'border-[var(--border-strong)] bg-[var(--bg-elevated)] font-medium text-[var(--text-primary)]'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{burnSeconds ? `Burn ${burnSeconds}s` : 'Burn off'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowEmojiPicker((v) => !v)}
              disabled={e2ee && !e2eeKey}
              aria-label="Open emoji picker"
              title="Emoji"
              className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors duration-150 ${
                showEmojiPicker
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              } disabled:opacity-40`}
            >
              <Smile className="h-4 w-4" />
            </button>

            <input
              ref={inputRef}
              type="text"
              value={draft}
              onChange={(e) => handleDraftChange(e.target.value)}
              disabled={e2ee && !e2eeKey}
              placeholder={
                e2ee && !e2eeKey
                  ? 'Cannot send without encryption key'
                  : 'Write a message...'
              }
              maxLength={4000}
              className="min-w-0 flex-1 bg-transparent px-2 py-1.5 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none disabled:opacity-50 sm:text-sm"
            />

            <button
              type="submit"
              disabled={!draft.trim() || (e2ee && !e2eeKey)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--text-primary)] px-4 py-1.5 text-xs font-medium text-[var(--bg-ground)] transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" />
              Send
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
