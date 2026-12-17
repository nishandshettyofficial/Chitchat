'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  AlertTriangle,
  BarChart3,
  Bomb,
  Check,
  Copy,
  Eye,
  EyeOff,
  Hash,
  HelpCircle,
  Lock,
  MessageSquare,
  PenTool,
  QrCode,
  Users,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { ChatTab } from '@/components/room/ChatTab';
import { DoodleTab } from '@/components/room/DoodleTab';
import { PollsTab } from '@/components/room/PollsTab';
import { QaTab } from '@/components/room/QaTab';
import { getSocket } from '@/lib/socket';
import type { ChatMessage, DoodleStroke, Participant, PollItem, QaItem, RoomSnapshot } from '@/lib/types';

type TabKey = 'chat' | 'qa' | 'polls' | 'doodle';

const CHANNELS: { id: TabKey; num: string; slug: string; icon: typeof MessageSquare }[] = [
  { id: 'chat', num: '01', slug: 'general', icon: MessageSquare },
  { id: 'qa', num: '02', slug: 'anon-qa', icon: HelpCircle },
  { id: 'polls', num: '03', slug: 'live-polls', icon: BarChart3 },
  { id: 'doodle', num: '04', slug: 'doodle-board', icon: PenTool },
];

function formatRemaining(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hours > 0 ? `${hours}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export default function RoomPage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const roomCode = useMemo(() => String(params?.code ?? '').toUpperCase(), [params?.code]);

  const [room, setRoom] = useState<RoomSnapshot | null>(null);
  const [me, setMe] = useState<Participant | null>(null);
  const [e2eeKey, setE2eeKey] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('chat');
  const [privacyBlur, setPrivacyBlur] = useState(false);
  const [typingPeers, setTypingPeers] = useState<Set<string>>(new Set());
  const [closedReason, setClosedReason] = useState<string | null>(null);
  const [remaining, setRemaining] = useState('--:--');
  const [lifePct, setLifePct] = useState(100);
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [confirmNuke, setConfirmNuke] = useState(false);
  const [shareUrl, setShareUrl] = useState('');

  useEffect(() => {
    setShareUrl(window.location.href);
    const match = window.location.hash.match(/k=([^&]+)/);
    setE2eeKey(match ? match[1] : null);
  }, []);

  useEffect(() => {
    if (!room) return;
    const total = Math.max(1, room.expiresAt - room.createdAt);
    const tick = () => {
      const left = Math.max(0, room.expiresAt - Date.now());
      setRemaining(formatRemaining(left));
      setLifePct(Math.min(100, Math.max(0, (left / total) * 100)));
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [room]);

  useEffect(() => {
    function handleVisibility() {
      if (document.hidden) setPrivacyBlur(true);
    }
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  useEffect(() => {
    if (!roomCode) return;
    const socket = getSocket();

    socket.emit(
      'join_room',
      { code: roomCode },
      (res: { ok: true; room: RoomSnapshot; participant: Participant } | { ok: false; error: string }) => {
        if (!res.ok) {
          setClosedReason(res.error);
          return;
        }
        setRoom(res.room);
        setMe(res.participant);
      }
    );

    const onParticipantsUpdated = ({ participants }: { participants: Participant[] }) => {
      setRoom((prev) => (prev ? { ...prev, participants } : prev));
      setMe((prevMe) => {
        if (!prevMe) return prevMe;
        return participants.find((p) => p.id === prevMe.id) ?? prevMe;
      });
    };

    const onNewMessage = (msg: ChatMessage) => {
      setRoom((prev) => (prev ? { ...prev, messages: [...prev.messages, msg] } : prev));
    };

    const onMessageUpdated = (updated: ChatMessage) => {
      setRoom((prev) =>
        prev
          ? { ...prev, messages: prev.messages.map((m) => (m.id === updated.id ? updated : m)) }
          : prev
      );
    };

    const onMessageBurned = ({ messageId }: { messageId: string }) => {
      setRoom((prev) =>
        prev ? { ...prev, messages: prev.messages.filter((m) => m.id !== messageId) } : prev
      );
    };

    const onPeerTyping = ({ socketId, isTyping }: { socketId: string; isTyping: boolean }) => {
      setTypingPeers((prev) => {
        const next = new Set(prev);
        if (isTyping) next.add(socketId);
        else next.delete(socketId);
        return next;
      });
    };

    const onQaAdded = (item: QaItem) => {
      setRoom((prev) => (prev ? { ...prev, qaItems: [...prev.qaItems, item] } : prev));
    };

    const onQaUpdated = (item: QaItem) => {
      setRoom((prev) =>
        prev ? { ...prev, qaItems: prev.qaItems.map((q) => (q.id === item.id ? item : q)) } : prev
      );
    };

    const onPollCreated = (poll: PollItem) => {
      setRoom((prev) => (prev ? { ...prev, polls: [poll, ...prev.polls] } : prev));
    };

    const onPollUpdated = (poll: PollItem) => {
      setRoom((prev) =>
        prev ? { ...prev, polls: prev.polls.map((p) => (p.id === poll.id ? poll : p)) } : prev
      );
    };

    const onDoodleStroke = (stroke: DoodleStroke) => {
      setRoom((prev) => (prev ? { ...prev, doodles: [...prev.doodles, stroke] } : prev));
    };

    const onDoodleCleared = () => {
      setRoom((prev) => (prev ? { ...prev, doodles: [] } : prev));
    };

    const onRoomNuked = () => {
      setClosedReason('This room was nuked by the host. Everything has been wiped from memory.');
    };

    const onRoomExpired = () => {
      setClosedReason('This room reached its time limit and expired.');
    };

    socket.on('participants_updated', onParticipantsUpdated);
    socket.on('new_message', onNewMessage);
    socket.on('message_updated', onMessageUpdated);
    socket.on('message_burned', onMessageBurned);
    socket.on('peer_typing', onPeerTyping);
    socket.on('qa_added', onQaAdded);
    socket.on('qa_updated', onQaUpdated);
    socket.on('poll_created', onPollCreated);
    socket.on('poll_updated', onPollUpdated);
    socket.on('doodle_stroke', onDoodleStroke);
    socket.on('doodle_cleared', onDoodleCleared);
    socket.on('room_nuked', onRoomNuked);
    socket.on('room_expired', onRoomExpired);

    return () => {
      socket.off('participants_updated', onParticipantsUpdated);
      socket.off('new_message', onNewMessage);
      socket.off('message_updated', onMessageUpdated);
      socket.off('message_burned', onMessageBurned);
      socket.off('peer_typing', onPeerTyping);
      socket.off('qa_added', onQaAdded);
      socket.off('qa_updated', onQaUpdated);
      socket.off('poll_created', onPollCreated);
      socket.off('poll_updated', onPollUpdated);
      socket.off('doodle_stroke', onDoodleStroke);
      socket.off('doodle_cleared', onDoodleCleared);
      socket.off('room_nuked', onRoomNuked);
      socket.off('room_expired', onRoomExpired);
    };
  }, [roomCode]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  }

  if (closedReason) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--bg-ground)] px-6">
        <div className="max-w-md space-y-4 border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-center">
          <AlertTriangle className="mx-auto h-7 w-7 text-[var(--accent)]" />
          <h1 className="text-lg font-medium tracking-tight">Room Unavailable</h1>
          <p className="text-sm text-[var(--text-secondary)]">{closedReason}</p>
          <button
            type="button"
            onClick={() => router.push('/')}
            className="rounded bg-[#111111] px-4 py-2 text-sm font-medium text-white hover:opacity-90"
          >
            Back to Dispatch
          </button>
        </div>
      </main>
    );
  }

  if (!room || !me) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--bg-ground)] px-6">
        <p className="font-mono text-xs tracking-wider text-[var(--text-muted)] uppercase">
          Connecting to {roomCode}...
        </p>
      </main>
    );
  }

  const socket = getSocket();
  const activeChannel = CHANNELS.find((c) => c.id === activeTab) ?? CHANNELS[0];
  const counts: Record<TabKey, number> = {
    chat: room.messages.length,
    qa: room.qaItems.length,
    polls: room.polls.length,
    doodle: 0,
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[var(--bg-ground)] md:flex-row">
      {/* Mobile Architectural Header */}
      <div className="flex flex-col gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-ground)] p-3 md:hidden">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-mono text-sm font-semibold tracking-wider">{room.code}</span>
            {room.e2ee && <Lock className="h-3.5 w-3.5 text-[var(--accent)]" />}
            <span className="font-mono text-xs text-[var(--text-muted)]">{remaining}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopy}
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono text-[11px]"
            >
              {copied ? 'COPIED' : 'INVITE'}
            </button>
            <button
              type="button"
              onClick={() => setPrivacyBlur((prev) => !prev)}
              aria-label="Toggle privacy blur"
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5"
            >
              {privacyBlur ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
            {me.isHost && (
              <button
                type="button"
                onClick={() => (confirmNuke ? socket.emit('nuke_room') : setConfirmNuke(true))}
                className="rounded bg-[var(--danger)] px-2 py-1 font-mono text-[11px] font-medium text-white"
              >
                {confirmNuke ? 'CONFIRM' : 'NUKE'}
              </button>
            )}
          </div>
        </div>
        <div className="flex gap-1 overflow-x-auto">
          {CHANNELS.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => setActiveTab(ch.id)}
              className={`inline-flex shrink-0 items-center gap-1 rounded px-2.5 py-1 font-mono text-xs ${
                activeTab === ch.id
                  ? 'bg-[#111111] text-white'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              {ch.num} {ch.slug}
            </button>
          ))}
        </div>
      </div>

      {/* Left Full-Bleed Architectural Rail (Desktop) */}
      <aside className="relative hidden w-64 shrink-0 flex-col justify-between border-r border-[var(--border-subtle)] bg-[var(--bg-ground)] md:flex">
        <div>
          {/* Room Ticket + Lifespan Progress Bar */}
          <div className="border-b border-[var(--border-subtle)] p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-sm font-semibold tracking-wider text-[var(--text-primary)]">
                  {room.code}
                </span>
                {room.e2ee && <Lock className="h-3 w-3 text-[var(--accent)]" />}
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleCopy}
                  title="Copy invite link"
                  className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-secondary)] transition-colors duration-150 hover:text-[var(--text-primary)]"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-[var(--accent)]" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setShowQr((prev) => !prev)}
                  title="Show QR code"
                  className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-secondary)] transition-colors duration-150 hover:text-[var(--text-primary)]"
                >
                  <QrCode className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between font-mono text-[11px] text-[var(--text-muted)]">
              <span>TTL</span>
              <span>{remaining}</span>
            </div>
            <div className="mt-1.5 h-0.5 w-full bg-[var(--border-subtle)]">
              <div
                className="h-full bg-[var(--accent)] transition-[width] duration-1000 ease-linear"
                style={{ width: `${lifePct}%` }}
              />
            </div>
          </div>

          {showQr && shareUrl && (
            <div className="apple-glass-elevated absolute top-24 left-4 z-30 rounded p-3">
              <div className="bg-white p-2">
                <QRCodeSVG value={shareUrl} size={140} />
              </div>
              <p className="mt-2 text-center font-mono text-[10px] text-[var(--text-muted)]">
                SCAN TO JOIN {room.code}
              </p>
            </div>
          )}

          {/* Channels */}
          <div className="p-3">
            <p className="mb-2 px-2 font-mono text-[10px] font-semibold tracking-[0.14em] text-[var(--text-muted)] uppercase">
              Channels
            </p>
            <div className="space-y-0.5">
              {CHANNELS.map((ch) => {
                const active = activeTab === ch.id;
                const count = counts[ch.id];
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setActiveTab(ch.id)}
                    className={`flex w-full items-center justify-between rounded px-2.5 py-2 text-xs font-medium transition-colors duration-150 ${
                      active
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <span className={`font-mono text-[10px] ${active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}`}>
                        {ch.num}
                      </span>
                      <span>{ch.slug}</span>
                    </span>
                    {count > 0 && (
                      <span className="font-mono text-[10px] text-[var(--text-muted)]">
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Persona + Guarded Nuke Switch */}
        <div className="space-y-2 border-t border-[var(--border-subtle)] p-3">
          <div className="flex items-center justify-between rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: me.color }}
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                  {me.codename}
                </p>
                <p className="font-mono text-[10px] text-[var(--text-muted)]">
                  {me.isHost ? 'HOST' : 'GUEST'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPrivacyBlur((prev) => !prev)}
              title="Toggle Privacy Blur"
              className={`rounded p-1.5 transition-colors duration-150 ${
                privacyBlur
                  ? 'bg-[var(--accent-dim)] text-[var(--accent)]'
                  : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              {privacyBlur ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
          </div>

          {me.isHost && (
            confirmNuke ? (
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => socket.emit('nuke_room')}
                  className="flex-1 rounded bg-[var(--danger)] py-1.5 font-mono text-[11px] font-semibold text-white hover:opacity-90"
                >
                  CONFIRM NUKE
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmNuke(false)}
                  className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  ESC
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmNuke(true)}
                className="flex w-full items-center justify-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-1.5 font-mono text-[11px] font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:border-red-300 hover:bg-red-50 hover:text-red-700"
              >
                <Bomb className="h-3 w-3" />
                ARM NUKE
              </button>
            )
          )}
        </div>
      </aside>

      {/* Center Stark-White Workspace */}
      <main className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--bg-surface)]">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3">
          <div className="flex items-center gap-2">
            <Hash className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              {activeChannel.slug}
            </span>
          </div>
          {room.e2ee && !e2eeKey && (
            <span className="font-mono text-[11px] text-[var(--accent)]">
              MISSING #k= KEY IN URL
            </span>
          )}
        </div>

        <div
          className={`flex min-h-0 flex-1 flex-col transition-[filter] duration-200 ${
            privacyBlur ? 'pointer-events-none select-none blur-md' : ''
          }`}
        >
          {activeTab === 'chat' && (
            <ChatTab
              messages={room.messages}
              myId={me.id}
              e2ee={room.e2ee}
              e2eeKey={e2eeKey}
              peerTypingCount={typingPeers.size}
              onSendMessage={(payload) => socket.emit('send_message', payload)}
              onReact={(messageId, emoji) => socket.emit('react_message', { messageId, emoji })}
              onTyping={(isTyping) => socket.emit('typing', { isTyping })}
            />
          )}

          {activeTab === 'qa' && (
            <QaTab
              items={room.qaItems}
              myId={me.id}
              e2ee={room.e2ee}
              e2eeKey={e2eeKey}
              onAdd={(payload) => socket.emit('qa_add', payload)}
              onUpvote={(qaId) => socket.emit('qa_upvote', { qaId })}
            />
          )}

          {activeTab === 'polls' && (
            <div className="min-h-0 flex-1 overflow-y-auto">
              <PollsTab
                polls={room.polls}
                myId={me.id}
                e2ee={room.e2ee}
                e2eeKey={e2eeKey}
                onCreatePoll={(payload) => socket.emit('poll_create', payload)}
                onVote={(pollId, optionIndex) => socket.emit('poll_vote', { pollId, optionIndex })}
              />
            </div>
          )}

          {activeTab === 'doodle' && (
            <div className="min-h-0 flex-1 overflow-y-auto">
              <DoodleTab
                strokes={room.doodles}
                onStroke={(stroke) => {
                  setRoom((prev) => (prev ? { ...prev, doodles: [...prev.doodles, stroke] } : prev));
                  socket.emit('doodle_stroke', stroke);
                }}
                onClear={() => {
                  setRoom((prev) => (prev ? { ...prev, doodles: [] } : prev));
                  socket.emit('doodle_clear');
                }}
              />
            </div>
          )}
        </div>

        {privacyBlur && (
          <div className="apple-glass absolute inset-0 z-20 flex flex-col items-center justify-center gap-3">
            <p className="font-mono text-xs tracking-wider text-[var(--text-primary)] uppercase">
              Privacy Shield Active
            </p>
            <button
              type="button"
              onClick={() => setPrivacyBlur(false)}
              className="rounded bg-[#111111] px-4 py-2 text-xs font-medium text-white"
            >
              Reveal Room
            </button>
          </div>
        )}
      </main>

      {/* Right Full-Bleed Online Rail */}
      <aside className="hidden w-52 shrink-0 flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-ground)] p-4 lg:flex">
        <div className="mb-3 flex items-center justify-between">
          <span className="font-mono text-[10px] font-semibold tracking-[0.14em] text-[var(--text-muted)] uppercase">
            Online — {room.participants.length}
          </span>
          <Users className="h-3.5 w-3.5 text-[var(--text-muted)]" />
        </div>
        <div className="space-y-1 overflow-y-auto">
          {room.participants.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between rounded px-2 py-1.5 text-xs"
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: p.color }}
                />
                <span className="truncate text-[var(--text-secondary)]">
                  {p.codename}
                  {p.id === me.id ? ' (you)' : ''}
                </span>
              </span>
              {p.isHost && (
                <span className="font-mono text-[10px] text-[var(--accent)]">HOST</span>
              )}
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}
