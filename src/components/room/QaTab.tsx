'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowUp, MessageCircle, Send } from 'lucide-react';
import { AvatarBadge } from '@/components/ui/AvatarBadge';
import { decryptText, encryptText } from '@/lib/crypto';
import type { QaItem } from '@/lib/types';

type QaFilter = 'top' | 'unanswered' | 'newest';

interface QaTabProps {
  items: QaItem[];
  myId: string;
  e2ee: boolean;
  e2eeKey: string | null;
  onAdd: (payload: { ciphertext: string; iv?: string }) => void;
  onUpvote: (qaId: string) => void;
  onAnswer: (qaId: string, payload: { ciphertext: string; iv?: string }) => void;
}

export function QaTab({ items, myId, e2ee, e2eeKey, onAdd, onUpvote, onAnswer }: QaTabProps) {
  const [draft, setDraft] = useState('');
  const [filter, setFilter] = useState<QaFilter>('top');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [decryptedMap, setDecryptedMap] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    async function decryptAll() {
      const next: Record<string, string> = {};

      async function resolveText(ciphertext: string, iv?: string): Promise<string> {
        if (!e2ee || !iv) return ciphertext;
        if (!e2eeKey) return '[Encrypted]';
        try {
          return await decryptText(ciphertext, iv, e2eeKey);
        } catch {
          return '[Unable to decrypt]';
        }
      }

      for (const item of items) {
        next[item.id] = await resolveText(item.ciphertext, item.iv);
        for (const ans of item.answers ?? []) {
          next[ans.id] = await resolveText(ans.ciphertext, ans.iv);
        }
      }
      if (active) setDecryptedMap(next);
    }
    decryptAll();
    return () => {
      active = false;
    };
  }, [items, e2ee, e2eeKey]);

  const filtered = useMemo(() => {
    const base =
      filter === 'unanswered'
        ? items.filter((i) => (i.answers?.length ?? 0) === 0)
        : [...items];

    if (filter === 'newest') {
      return base.sort((a, b) => b.createdAt - a.createdAt);
    }
    return base.sort(
      (a, b) => b.upvoterIds.length - a.upvoterIds.length || b.createdAt - a.createdAt
    );
  }, [items, filter]);

  async function handleSubmitQuestion(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || (e2ee && !e2eeKey)) return;
    setDraft('');

    if (e2ee && e2eeKey) {
      const encrypted = await encryptText(text, e2eeKey);
      onAdd({ ciphertext: encrypted.ciphertext, iv: encrypted.iv });
    } else {
      onAdd({ ciphertext: text });
    }
  }

  async function handleSubmitAnswer(e: React.FormEvent, qaId: string) {
    e.preventDefault();
    const text = (replyDrafts[qaId] ?? '').trim();
    if (!text || (e2ee && !e2eeKey)) return;

    setReplyDrafts((prev) => ({ ...prev, [qaId]: '' }));
    setReplyingTo(null);

    if (e2ee && e2eeKey) {
      const encrypted = await encryptText(text, e2eeKey);
      onAnswer(qaId, { ciphertext: encrypted.ciphertext, iv: encrypted.iv });
    } else {
      onAnswer(qaId, { ciphertext: text });
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      {/* Filter Bar */}
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-2.5 sm:px-6">
        <span className="text-xs font-medium text-[var(--text-secondary)]">
          Questions &amp; Answers
        </span>
        <div className="flex items-center gap-1">
          {(['top', 'unanswered', 'newest'] as QaFilter[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-full px-2.5 py-1 text-xs capitalize transition-colors ${
                filter === key
                  ? 'bg-[var(--bg-elevated)] font-medium text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {key}
            </button>
          ))}
        </div>
      </div>

      {/* Question List */}
      <div className="flex-1 divide-y divide-[var(--border-subtle)] overflow-y-auto px-4 py-2 sm:px-6">
        {filtered.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              {filter === 'unanswered' ? 'All questions have been answered' : 'No questions yet'}
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Ask a question below so anyone in the room can answer.
            </p>
          </div>
        ) : (
          filtered.map((item) => {
            const upvoted = item.upvoterIds.includes(myId);
            const answers = item.answers ?? [];
            const isReplying = replyingTo === item.id;
            const time = new Date(item.createdAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <div key={item.id} className="space-y-3 py-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <AvatarBadge avatar={item.authorAvatar} color={item.authorColor} size="sm" />
                      <span className="text-xs font-medium text-[var(--text-primary)]">
                        {item.authorCodename}
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)]">{time}</span>
                    </div>

                    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-[var(--text-primary)]">
                      {decryptedMap[item.id] ?? '...'}
                    </p>

                    <div className="flex items-center gap-3 pt-0.5">
                      <button
                        type="button"
                        onClick={() => setReplyingTo(isReplying ? null : item.id)}
                        className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>
                          {answers.length === 0
                            ? 'Answer'
                            : `${answers.length} ${answers.length === 1 ? 'answer' : 'answers'}`}
                        </span>
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onUpvote(item.id)}
                    aria-label="Upvote question"
                    className={`flex shrink-0 flex-col items-center rounded-xl border px-3 py-1.5 text-xs transition-colors ${
                      upvoted
                        ? 'border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-ground)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                    <span className="text-[11px] font-semibold tabular-nums">
                      {item.upvoterIds.length}
                    </span>
                  </button>
                </div>

                {/* Threaded Answers */}
                {answers.length > 0 && (
                  <div className="ml-3 space-y-2.5 border-l border-[var(--border-subtle)] pl-4">
                    {answers.map((ans) => {
                      const ansTime = new Date(ans.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      });
                      return (
                        <div key={ans.id} className="space-y-1">
                          <div className="flex items-center gap-2">
                            <AvatarBadge
                              avatar={ans.authorAvatar}
                              color={ans.authorColor}
                              size="sm"
                            />
                            <span className="text-xs font-medium text-[var(--text-primary)]">
                              {ans.authorCodename}
                            </span>
                            <span className="text-[11px] text-[var(--text-muted)]">{ansTime}</span>
                          </div>
                          <p className="whitespace-pre-wrap break-words text-sm text-[var(--text-secondary)]">
                            {decryptedMap[ans.id] ?? '...'}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Answer Composer */}
                {isReplying && (
                  <form
                    onSubmit={(e) => handleSubmitAnswer(e, item.id)}
                    className="ml-3 flex items-center gap-2 border-l border-[var(--border-subtle)] pl-4"
                  >
                    <input
                      type="text"
                      value={replyDrafts[item.id] ?? ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      placeholder="Write your answer..."
                      maxLength={1000}
                      autoFocus
                      className="min-w-0 flex-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!(replyDrafts[item.id] ?? '').trim() || (e2ee && !e2eeKey)}
                      className="rounded-full bg-[var(--text-primary)] px-3.5 py-1.5 text-xs font-medium text-[var(--bg-ground)] hover:opacity-90 disabled:opacity-40"
                    >
                      Reply
                    </button>
                  </form>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Ask Question Bar */}
      <form
        onSubmit={handleSubmitQuestion}
        className="border-t border-[var(--border-subtle)] px-4 py-3 sm:px-5"
      >
        <div className="liquid-glass flex items-center gap-2 rounded-full px-3 py-1.5">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            disabled={e2ee && !e2eeKey}
            placeholder="Ask a question..."
            maxLength={1000}
            className="flex-1 bg-transparent px-2 py-1.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!draft.trim() || (e2ee && !e2eeKey)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--text-primary)] px-4 py-1.5 text-xs font-medium text-[var(--bg-ground)] hover:opacity-90 disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" />
            Ask
          </button>
        </div>
      </form>
    </div>
  );
}
