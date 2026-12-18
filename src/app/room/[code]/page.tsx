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
import { SideRays } from '@/components/ui/SideRays';
import { useTheme } from '@/components/ui/ThemeToggle';
import { getSocket } from '@/lib/socket';
import type { ChatMessage, DoodleStroke, Participant, PollItem, QaItem, RoomSnapshot } from '@/lib/types';

type TabKey = 'chat' | 'qa' | 'polls' | 'doodle';

const CHANNELS: { id: TabKey; slug: string; label: string; icon: typeof MessageSquare }[] = [
  { id: 'chat', slug: 'general', label: 'Chat', icon: MessageSquare },
  { id: 'qa', slug: 'anon-qa', label: 'Q&A', icon: HelpCircle },
  { id: 'polls', slug: 'live-polls', label: 'Polls', icon: BarChart3 },
  { id: 'doodle', slug: 'doodle-board', label: 'Doodle', icon: PenTool },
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
  const { theme, toggleTheme } = useTheme();
  const roomCode = useMemo(() => String(params?.code ?? '').toUpperCase(), [params?.code]);

  const [room, setRoom] = useState<RoomSnapshot | null>(null);
  const [me, setMe] = useState<Participant | null>(null);
  const [e2eeKey, setE2eeKey] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('chat');
  const [privacyBlur, setPrivacyBlur] = useState(false);
  const [typingPeers, setTypingPeers] = useState<Set<string>>(new Set());
  const [closedReason, setClosedReason] = useState<string | null>(null);
  const [remaining, setRemaining] = useState('--:--');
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
    setRemaining(formatRemaining(room.expiresAt - Date.now()));
    const timer = setInterval(() => {
      setRemaining(formatRemaining(room.expiresAt - Date.now()));
    }, 1000);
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
      <main className="flex min-h-screen items-center justify-center px-6">
        <div className="apple-glass-elevated max-w-md space-y-4 rounded-2xl p-6 text-center">
          <AlertTriangle className="mx-auto h-8 w-8 text-[var(--danger)]" />
          <h1 className="text-lg font-semibold">Room Unavailable</h1>
          <p className="text-sm text-[var(--text-secondary)]">{closedReason}</p>
          <button
            type="button"
            onClick={() => router.push('/')}
            className="rounded-lg bg-[var(--text-primary)] px-4 py-2 text-sm font-medium text-[var(--bg-ground)] hover:opacity-90"
          >
            Back to Home
          </button>
        </div>
      </main>
    );
  }

  if (!room || !me) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <p className="text-sm text-[var(--text-muted)]">Connecting to {roomCode}...</p>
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
    <div className="relative mx-auto flex h-screen max-w-7xl flex-col gap-3 p-3 sm:p-4 md:flex-row">
      {theme === 'dark' && <SideRays opacity={0.45} />}

      {/* Mobile Header + Channel Pills */}
      <div className="liquid-glass relative z-10 flex flex-col gap-2 rounded-2xl p-3 md:hidden">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="bg-transparent p-0 text-xs font-semibold tracking-tight text-[var(--text-primary)] focus:outline-none"
            >
              ChitChat
            </button>
            <span className="font-mono text-xs font-semibold tracking-wider text-[var(--text-secondary)]">
              {room.code}
            </span>
            {room.e2ee && <Lock className="h-3.5 w-3.5 text-[var(--text-secondary)]" />}
            <span className="text-xs text-[var(--text-muted)]">{remaining}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopy}
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-xs text-[var(--text-secondary)]"
            >
              {copied ? 'Copied' : 'Invite'}
            </button>
            <button
              type="button"
              onClick={() => setPrivacyBlur((prev) => !prev)}
              aria-label="Toggle privacy blur"
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-secondary)]"
            >
              {privacyBlur ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
            {me.isHost && (
              <button
                type="button"
                onClick={() => (confirmNuke ? socket.emit('nuke_room') : setConfirmNuke(true))}
                className="rounded bg-[var(--danger)]/15 px-2 py-1 text-xs font-medium text-[var(--danger)]"
              >
                {confirmNuke ? 'Confirm' : 'Nuke'}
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
              className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                activeTab === ch.id
                  ? 'bg-white/15 text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              <Hash className="h-3 w-3" />
              {ch.slug}
            </button>
          ))}
        </div>
      </div>

      {/* Left Liquid Glass Channel Rail (Desktop) */}
      <aside className="liquid-glass relative z-10 hidden w-60 shrink-0 flex-col justify-between rounded-2xl p-3 md:flex">
        <div className="space-y-4">
          {/* Room identity header */}
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label="Toggle color theme"
                  className="bg-transparent p-0 font-mono text-sm font-semibold tracking-wider text-[var(--text-primary)] focus:outline-none"
                >
                  {room.code}
                </button>
                {room.e2ee && (
                  <Lock className="h-3 w-3 text-[var(--text-secondary)]" aria-label="End-to-end encrypted" />
                )}
              </div>
              <span className="text-[11px] text-[var(--text-muted)]">
                Expires in {remaining}
              </span>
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

          {showQr && shareUrl && (
            <div className="apple-glass-elevated absolute top-16 left-3 z-30 rounded-xl p-3">
              <div className="rounded-lg bg-white p-2">
                <QRCodeSVG value={shareUrl} size={140} />
              </div>
              <p className="mt-2 text-center text-[11px] text-[var(--text-muted)]">
                Scan to join {room.code}
              </p>
            </div>
          )}

          {/* Channels */}
          <div className="space-y-1">
            <p className="px-2 text-[11px] font-semibold text-[var(--text-muted)]">
              Channels
            </p>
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
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]/60 hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Hash className={`h-3.5 w-3.5 ${active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}`} />
                    {ch.slug}
                  </span>
                  {count > 0 && (
                    <span className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[11px] text-[var(--text-secondary)]">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Discord-style bottom Persona + Privacy Dock */}
        <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
          <div className="flex items-center justify-between rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: me.color }}
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                  {me.codename}
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {me.isHost ? 'Host' : 'Anonymous'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPrivacyBlur((prev) => !prev)}
              title="Toggle Privacy Blur"
              className={`rounded-lg p-1.5 transition-colors duration-150 ${
                privacyBlur
                  ? 'bg-[var(--accent-dim)] text-[var(--accent)]'
                  : 'text-[var(--text-muted)] hover:bg-white/10 hover:text-[var(--text-primary)]'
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
                  className="flex-1 rounded-lg bg-[var(--danger)] py-1.5 text-xs font-semibold text-white hover:opacity-90"
                >
                  Confirm Nuke
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmNuke(false)}
                  className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmNuke(true)}
                className="flex w-full items-center justify-center gap-1.5 rounded border border-[var(--danger)]/35 bg-[var(--danger)]/10 py-1.5 text-xs font-medium text-[var(--danger)] transition-colors duration-150 hover:bg-[var(--danger)]/20"
              >
                <Bomb className="h-3.5 w-3.5" />
                Nuke Room
              </button>
            )
          )}
        </div>
      </aside>

      {/* Center Apple Glass Workspace */}
      <main className="apple-glass-elevated relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2">
            <Hash className="h-4 w-4 text-[var(--text-muted)]" />
            <span className="text-sm font-semibold text-[var(--text-primary)]">
              {activeChannel.slug}
            </span>
          </div>
          <div className="flex items-center gap-3">
            {room.e2ee && !e2eeKey && (
              <span className="text-xs font-medium text-[var(--danger)]">
                Missing #k= key in URL
              </span>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="hidden cursor-pointer bg-transparent p-0 text-xs font-semibold tracking-tight text-[var(--text-muted)] hover:text-[var(--text-primary)] focus:outline-none md:block"
            >
              ChitChat
            </button>
          </div>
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
            <p className="text-sm font-medium text-[var(--text-primary)]">Privacy Blur Active</p>
            <button
              type="button"
              onClick={() => setPrivacyBlur(false)}
              className="rounded-lg bg-[var(--text-primary)] px-4 py-2 text-xs font-medium text-[var(--bg-ground)]"
            >
              Reveal Room
            </button>
          </div>
        )}
      </main>

      {/* Right Liquid Glass Online Personas Rail */}
      <aside className="liquid-glass relative z-10 hidden w-52 shrink-0 flex-col rounded-2xl p-3 lg:flex">
        <div className="mb-3 flex items-center justify-between px-1">
          <span className="text-[11px] font-semibold text-[var(--text-muted)]">
            Online — {room.participants.length}
          </span>
          <Users className="h-3.5 w-3.5 text-[var(--text-muted)]" />
        </div>
        <div className="space-y-1.5 overflow-y-auto">
          {room.participants.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between rounded-lg px-2 py-1.5 text-xs hover:bg-white/[0.04]"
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
                <span className="text-[11px] font-medium text-[var(--accent)]">Host</span>
              )}
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}
