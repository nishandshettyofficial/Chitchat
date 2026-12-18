'use client';

import { useEffect, useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { decryptText, encryptText } from '@/lib/crypto';
import type { PollItem } from '@/lib/types';

interface PollsTabProps {
  polls: PollItem[];
  myId: string;
  e2ee: boolean;
  e2eeKey: string | null;
  onCreatePoll: (payload: {
    question: string;
    questionIv?: string;
    options: { text: string; iv?: string }[];
  }) => void;
  onVote: (pollId: string, optionIndex: number) => void;
}

export function PollsTab({ polls, myId, e2ee, e2eeKey, onCreatePoll, onVote }: PollsTabProps) {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [decrypted, setDecrypted] = useState<
    Record<string, { question: string; options: string[] }>
  >({});

  useEffect(() => {
    let active = true;
    async function decryptPolls() {
      const next: Record<string, { question: string; options: string[] }> = {};
      for (const poll of polls) {
        if (!e2ee || !poll.questionIv) {
          next[poll.id] = {
            question: poll.question,
            options: poll.options.map((o) => o.text),
          };
        } else if (!e2eeKey) {
          next[poll.id] = {
            question: '[Encrypted poll]',
            options: poll.options.map(() => '[Encrypted]'),
          };
        } else {
          try {
            const qText = await decryptText(poll.question, poll.questionIv, e2eeKey);
            const optTexts = await Promise.all(
              poll.options.map((o) =>
                o.iv ? decryptText(o.text, o.iv, e2eeKey) : Promise.resolve(o.text)
              )
            );
            next[poll.id] = { question: qText, options: optTexts };
          } catch {
            next[poll.id] = {
              question: '[Unable to decrypt poll]',
              options: poll.options.map(() => '[Encrypted]'),
            };
          }
        }
      }
      if (active) setDecrypted(next);
    }
    decryptPolls();
    return () => {
      active = false;
    };
  }, [polls, e2ee, e2eeKey]);

  const validOptions = options.map((o) => o.trim()).filter(Boolean);
  const canSubmit = Boolean(question.trim()) && validOptions.length >= 2 && !(e2ee && !e2eeKey);

  function updateOption(idx: number, val: string) {
    setOptions((prev) => prev.map((item, i) => (i === idx ? val : item)));
  }

  function addOption() {
    if (options.length < 5) {
      setOptions((prev) => [...prev, '']);
    }
  }

  function removeOption(idx: number) {
    if (options.length > 2) {
      setOptions((prev) => prev.filter((_, i) => i !== idx));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = question.trim();
    if (!q || validOptions.length < 2 || (e2ee && !e2eeKey)) return;

    setQuestion('');
    setOptions(['', '']);

    if (e2ee && e2eeKey) {
      const encQ = await encryptText(q, e2eeKey);
      const encOpts = await Promise.all(
        validOptions.map(async (text) => {
          const res = await encryptText(text, e2eeKey);
          return { text: res.ciphertext, iv: res.iv };
        })
      );
      onCreatePoll({ question: encQ.ciphertext, questionIv: encQ.iv, options: encOpts });
    } else {
      onCreatePoll({ question: q, options: validOptions.map((text) => ({ text })) });
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-y-auto px-4 py-5 sm:px-6">
      <div className="mx-auto w-full max-w-2xl space-y-6">
        {/* Create Poll Form */}
        <form onSubmit={handleSubmit} className="liquid-glass space-y-3 rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-secondary)]">New poll</span>
            {options.length < 5 && (
              <button
                type="button"
                onClick={addOption}
                className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add option
              </button>
            )}
          </div>

          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            disabled={e2ee && !e2eeKey}
            placeholder="Ask a question..."
            maxLength={300}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)] focus:outline-none sm:text-sm"
          />

          <div className="space-y-2">
            {options.map((opt, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={opt}
                  onChange={(e) => updateOption(idx, e.target.value)}
                  disabled={e2ee && !e2eeKey}
                  placeholder={`Option ${idx + 1}`}
                  maxLength={120}
                  className="min-w-0 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)] focus:outline-none sm:text-sm"
                />
                {options.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeOption(idx)}
                    aria-label={`Remove option ${idx + 1}`}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={!canSubmit}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--text-primary)] px-4 py-2 text-xs font-medium text-[var(--bg-ground)] transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            Create Poll
          </button>
        </form>

        {/* Active Polls */}
        <div className="divide-y divide-[var(--border-subtle)]">
          {polls.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-[var(--text-primary)]">No polls yet</p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Create a poll above to gather votes in real time.
              </p>
            </div>
          ) : (
            polls.map((poll) => {
              const totalVotes = poll.options.reduce((sum, opt) => sum + opt.voterIds.length, 0);
              const dec = decrypted[poll.id];
              return (
                <div key={poll.id} className="space-y-3 py-5 first:pt-2">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      {dec?.question ?? '...'}
                    </h3>
                    <span className="shrink-0 text-xs tabular-nums text-[var(--text-muted)]">
                      {totalVotes} {totalVotes === 1 ? 'vote' : 'votes'}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {poll.options.map((opt, idx) => {
                      const voted = opt.voterIds.includes(myId);
                      const pct =
                        totalVotes > 0 ? Math.round((opt.voterIds.length / totalVotes) * 100) : 0;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => onVote(poll.id, idx)}
                          className={`relative w-full overflow-hidden rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors ${
                            voted
                              ? 'border-[var(--text-primary)] bg-[var(--bg-elevated)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 hover:border-[var(--border-strong)]'
                          }`}
                        >
                          <div
                            className="absolute inset-y-0 left-0 bg-[var(--accent-dim)] transition-[width] duration-300 ease-out"
                            style={{ width: `${pct}%` }}
                          />
                          <div className="relative flex items-center justify-between gap-3">
                            <span className="flex items-center gap-2 font-medium text-[var(--text-primary)]">
                              {voted && <Check className="h-3.5 w-3.5 shrink-0" />}
                              {dec?.options[idx] ?? '...'}
                            </span>
                            <span className="tabular-nums text-[11px] text-[var(--text-secondary)]">
                              {opt.voterIds.length} ({pct}%)
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
