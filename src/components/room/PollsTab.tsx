'use client';

import { useEffect, useState } from 'react';
import { Dices, Plus } from 'lucide-react';
import { decryptText, encryptText } from '@/lib/crypto';
import type { PollItem } from '@/lib/types';

const ICEBREAKERS: { question: string; options: string[] }[] = [
  {
    question: 'Would you rather lose all your saved photos or all your contacts?',
    options: ['Lose all photos', 'Lose all contacts'],
  },
  {
    question: 'Best late-night food run?',
    options: ['Tacos', 'Ramen', 'Pizza', 'Fries & shake'],
  },
  {
    question: 'If you had to vanish for a year with zero devices, would you?',
    options: ['Yes, in a heartbeat', 'No way'],
  },
  {
    question: 'Hot take: Voice notes over 30 seconds should be...',
    options: ['Illegal', '1.5x speed mandatory', 'Totally fine'],
  },
];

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
  const [opt1, setOpt1] = useState('');
  const [opt2, setOpt2] = useState('');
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
            question: '[Encrypted poll — missing #k= key]',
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

  async function publishPoll(q: string, opts: string[]) {
    if (e2ee && !e2eeKey) return;
    if (e2ee && e2eeKey) {
      const encQ = await encryptText(q, e2eeKey);
      const encOpts = await Promise.all(
        opts.map(async (text) => {
          const res = await encryptText(text, e2eeKey);
          return { text: res.ciphertext, iv: res.iv };
        })
      );
      onCreatePoll({ question: encQ.ciphertext, questionIv: encQ.iv, options: encOpts });
    } else {
      onCreatePoll({ question: q, options: opts.map((text) => ({ text })) });
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = question.trim();
    const o1 = opt1.trim();
    const o2 = opt2.trim();
    if (!q || !o1 || !o2) return;
    setQuestion('');
    setOpt1('');
    setOpt2('');
    await publishPoll(q, [o1, o2]);
  }

  async function handleDropIcebreaker() {
    const pick = ICEBREAKERS[Math.floor(Math.random() * ICEBREAKERS.length)];
    await publishPoll(pick.question, pick.options);
  }

  return (
    <div className="space-y-6 px-4 py-5 sm:px-6">
      {/* Create poll + Icebreaker bar */}
      <form
        onSubmit={handleSubmit}
        className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            Create a live poll
          </span>
          <button
            type="button"
            onClick={handleDropIcebreaker}
            disabled={e2ee && !e2eeKey}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] disabled:opacity-40"
          >
            <Dices className="h-3.5 w-3.5 text-[var(--accent)]" />
            Drop Icebreaker
          </button>
        </div>

        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          disabled={e2ee && !e2eeKey}
          placeholder="Ask a poll question..."
          maxLength={300}
          className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-ground)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
        />

        <div className="grid gap-2 sm:grid-cols-2">
          <input
            type="text"
            value={opt1}
            onChange={(e) => setOpt1(e.target.value)}
            disabled={e2ee && !e2eeKey}
            placeholder="Option 1"
            maxLength={120}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-ground)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
          />
          <input
            type="text"
            value={opt2}
            onChange={(e) => setOpt2(e.target.value)}
            disabled={e2ee && !e2eeKey}
            placeholder="Option 2"
            maxLength={120}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-ground)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={!question.trim() || !opt1.trim() || !opt2.trim() || (e2ee && !e2eeKey)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-black hover:opacity-90 disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" />
          Launch Poll
        </button>
      </form>

      {/* Active polls */}
      <div className="space-y-4">
        {polls.length === 0 ? (
          <p className="py-8 text-center text-sm text-[var(--text-muted)]">
            No polls yet. Launch one above or drop a random icebreaker.
          </p>
        ) : (
          polls.map((poll) => {
            const totalVotes = poll.options.reduce((sum, opt) => sum + opt.voterIds.length, 0);
            const dec = decrypted[poll.id];
            return (
              <div
                key={poll.id}
                className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    {dec?.question ?? '...'}
                  </h3>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    {totalVotes} {totalVotes === 1 ? 'vote' : 'votes'}
                  </span>
                </div>

                <div className="space-y-2">
                  {poll.options.map((opt, idx) => {
                    const voted = opt.voterIds.includes(myId);
                    const pct = totalVotes > 0 ? Math.round((opt.voterIds.length / totalVotes) * 100) : 0;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => onVote(poll.id, idx)}
                        className={`relative w-full overflow-hidden rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                          voted
                            ? 'border-[var(--accent)] bg-[var(--bg-elevated)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-ground)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div
                          className="absolute inset-y-0 left-0 bg-[var(--accent-dim)] transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                        <div className="relative flex items-center justify-between">
                          <span className="font-medium text-[var(--text-primary)]">
                            {dec?.options[idx] ?? '...'}
                          </span>
                          <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                            {pct}%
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
  );
}
