'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowUp, Send } from 'lucide-react';
import { decryptText, encryptText } from '@/lib/crypto';
import type { QaItem } from '@/lib/types';

interface QaTabProps {
  items: QaItem[];
  myId: string;
  e2ee: boolean;
  e2eeKey: string | null;
  onAdd: (payload: { ciphertext: string; iv?: string }) => void;
  onUpvote: (qaId: string) => void;
}

export function QaTab({ items, myId, e2ee, e2eeKey, onAdd, onUpvote }: QaTabProps) {
  const [draft, setDraft] = useState('');
  const [decryptedMap, setDecryptedMap] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    async function decryptAll() {
      const next: Record<string, string> = {};
      for (const item of items) {
        if (!e2ee || !item.iv) {
          next[item.id] = item.ciphertext;
        } else if (!e2eeKey) {
          next[item.id] = '[Encrypted — missing #k= key]';
        } else {
          try {
            next[item.id] = await decryptText(item.ciphertext, item.iv, e2eeKey);
          } catch {
            next[item.id] = '[Unable to decrypt]';
          }
        }
      }
      if (active) setDecryptedMap(next);
    }
    decryptAll();
    return () => {
      active = false;
    };
  }, [items, e2ee, e2eeKey]);

  const sorted = useMemo(
    () => [...items].sort((a, b) => b.upvoterIds.length - a.upvoterIds.length || b.createdAt - a.createdAt),
    [items]
  );

  async function handleSubmit(e: React.FormEvent) {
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

  return (
    <div className="flex h-[calc(100vh-140px)] flex-col">
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-5 sm:px-6">
        {sorted.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <p className="text-sm text-[var(--text-secondary)]">No questions or confessions yet.</p>
            <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">
              Drop an anonymous prompt below—top upvoted items rise to the top.
            </p>
          </div>
        ) : (
          sorted.map((item) => {
            const upvoted = item.upvoterIds.includes(myId);
            return (
              <div
                key={item.id}
                className="flex items-start justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
              >
                <div className="min-w-0 flex-1">
                  <span className="font-mono text-[11px]" style={{ color: item.authorColor }}>
                    {item.authorCodename}
                  </span>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm text-[var(--text-primary)]">
                    {decryptedMap[item.id] ?? '...'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onUpvote(item.id)}
                  className={`flex shrink-0 flex-col items-center rounded-lg border px-3 py-1.5 text-xs transition-colors ${
                    upvoted
                      ? 'border-[var(--accent)] bg-[var(--accent-dim)] text-[var(--accent)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-ground)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                  <span className="font-mono text-[11px] font-semibold">{item.upvoterIds.length}</span>
                </button>
              </div>
            );
          })
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 sm:px-6"
      >
        <div className="flex gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            disabled={e2ee && !e2eeKey}
            placeholder="Ask an anonymous question or share a confession..."
            maxLength={1000}
            className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-ground)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!draft.trim() || (e2ee && !e2eeKey)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-black hover:opacity-90 disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" />
            Post
          </button>
        </div>
      </form>
    </div>
  );
}
