'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AlertTriangle, BarChart3, HelpCircle, MessageSquare, PenTool } from 'lucide-react';
import { ChatTab } from '@/components/room/ChatTab';
import { DoodleTab } from '@/components/room/DoodleTab';
import { PollsTab } from '@/components/room/PollsTab';
import { QaTab } from '@/components/room/QaTab';
import { RoomHeader } from '@/components/room/RoomHeader';
import { getSocket } from '@/lib/socket';
import type { ChatMessage, DoodleStroke, Participant, PollItem, QaItem, RoomSnapshot } from '@/lib/types';

type TabKey = 'chat' | 'qa' | 'polls' | 'doodle';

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

  useEffect(() => {
    const hash = window.location.hash;
    const match = hash.match(/k=([^&]+)/);
    setE2eeKey(match ? match[1] : null);
  }, []);

  useEffect(() => {
    function handleVisibility() {
      if (document.hidden) {
        setPrivacyBlur(true);
      }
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
        const updated = participants.find((p) => p.id === prevMe.id);
        return updated ?? prevMe;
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

  if (closedReason) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <div className="max-w-md space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-center">
          <AlertTriangle className="mx-auto h-8 w-8 text-amber-400" />
          <h1 className="text-lg font-semibold">Room Unavailable</h1>
          <p className="text-sm text-[var(--text-secondary)]">{closedReason}</p>
          <button
            type="button"
            onClick={() => router.push('/')}
            className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-black hover:opacity-90"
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
        <p className="font-mono text-sm text-[var(--text-muted)]">Connecting to {roomCode}...</p>
      </main>
    );
  }

  const socket = getSocket();

  return (
    <div className="flex min-h-screen flex-col">
      <RoomHeader
        code={room.code}
        e2ee={room.e2ee}
        expiresAt={room.expiresAt}
        me={me}
        participantsCount={room.participants.length}
        privacyBlur={privacyBlur}
        onToggleBlur={() => setPrivacyBlur((prev) => !prev)}
        onNuke={() => socket.emit('nuke_room')}
      />

      {room.e2ee && !e2eeKey && (
        <div className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-center text-xs text-amber-300">
          Missing <code className="font-mono">#k=...</code> encryption key in the URL. Ask the host for the full invite link.
        </div>
      )}

      {/* Mode tabs */}
      <nav className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 sm:px-6">
        <div className="mx-auto flex max-w-5xl items-center gap-6">
          {(
            [
              { id: 'chat', label: 'Chat', count: room.messages.length, icon: MessageSquare },
              { id: 'qa', label: 'Q&A', count: room.qaItems.length, icon: HelpCircle },
              { id: 'polls', label: 'Polls', count: room.polls.length, icon: BarChart3 },
              { id: 'doodle', label: 'Doodle', count: 0, icon: PenTool },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 border-b-2 py-2.5 text-xs font-medium transition-colors duration-150 ${
                  active
                    ? 'border-[var(--accent)] text-[var(--text-primary)]'
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
                {tab.count > 0 && (
                  <span className="font-mono text-[10px] text-[var(--text-muted)]">
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main workspace with optional Privacy Blur */}
      <main className="relative mx-auto w-full max-w-5xl flex-1">
        <div className={privacyBlur ? 'pointer-events-none select-none blur-md transition-[filter] duration-200' : 'transition-[filter] duration-200'}>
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
            <PollsTab
              polls={room.polls}
              myId={me.id}
              e2ee={room.e2ee}
              e2eeKey={e2eeKey}
              onCreatePoll={(payload) => socket.emit('poll_create', payload)}
              onVote={(pollId, optionIndex) => socket.emit('poll_vote', { pollId, optionIndex })}
            />
          )}

          {activeTab === 'doodle' && (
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
          )}
        </div>

        {privacyBlur && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-black/40 backdrop-blur-sm">
            <p className="text-sm font-medium text-[var(--text-primary)]">Privacy Blur Active</p>
            <button
              type="button"
              onClick={() => setPrivacyBlur(false)}
              className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-black"
            >
              Reveal Room
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
