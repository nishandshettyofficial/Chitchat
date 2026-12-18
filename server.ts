import { createServer } from 'node:http';
import next from 'next';
import { Server } from 'socket.io';
import type { DoodleStroke, RoomTtlMinutes } from './src/lib/types';
import { RoomManager } from './src/server/room-manager';

const dev = process.env.NODE_ENV !== 'production';
const hostname = process.env.HOSTNAME ?? '0.0.0.0';
const port = Number.parseInt(process.env.PORT ?? '3000', 10);

const app = next({ dev, hostname, port });
const handler = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer(handler);
  const io = new Server(httpServer, {
    cors: { origin: false },
  });

  const roomManager = new RoomManager({
    onRoomExpired: (code) => {
      io.to(code).emit('room_expired', { code });
      io.in(code).socketsLeave(code);
    },
    onMessageBurned: (code, messageId) => {
      io.to(code).emit('message_burned', { messageId });
    },
  });

  io.on('connection', (socket) => {
    let activeRoomCode: string | null = null;

    socket.on(
      'create_room',
      (
        payload: { ttlMinutes?: RoomTtlMinutes; e2ee?: boolean },
        ack?: (res: { ok: boolean; code?: string; hostToken?: string; error?: string }) => void
      ) => {
        const ttl = payload?.ttlMinutes;
        const validTtl: RoomTtlMinutes = ttl === 15 || ttl === 60 || ttl === 1440 ? ttl : 60;
        const room = roomManager.createRoom({
          ttlMinutes: validTtl,
          e2ee: Boolean(payload?.e2ee),
          requireHostToken: true,
        });
        ack?.({ ok: true, code: room.code, hostToken: room.hostToken });
      }
    );

    socket.on(
      'join_room',
      (
        payload: { code: string; codename?: string; avatar?: string; hostToken?: string },
        ack?: (res: ReturnType<RoomManager['joinRoom']>) => void
      ) => {
        if (!payload?.code || typeof payload.code !== 'string') {
          ack?.({ ok: false, error: 'Room code is required' });
          return;
        }
        const result = roomManager.joinRoom(payload.code, socket.id, {
          codename: typeof payload.codename === 'string' ? payload.codename : undefined,
          avatar: typeof payload.avatar === 'string' ? payload.avatar : undefined,
          hostToken: typeof payload.hostToken === 'string' ? payload.hostToken : undefined,
        });
        if (!result.ok) {
          ack?.(result);
          return;
        }

        if (activeRoomCode && activeRoomCode !== result.room.code) {
          const prev = roomManager.leaveRoom(activeRoomCode, socket.id);
          socket.leave(activeRoomCode);
          if (prev) {
            io.to(activeRoomCode).emit('participants_updated', prev);
          }
        }

        activeRoomCode = result.room.code;
        socket.join(activeRoomCode);
        ack?.(result);
        socket.to(activeRoomCode).emit('participants_updated', {
          participants: result.room.participants,
        });
      }
    );

    socket.on('send_message', (payload: { ciphertext: string; iv?: string; burnSeconds?: number }) => {
      if (!activeRoomCode || !payload?.ciphertext) return;
      const msg = roomManager.addMessage(activeRoomCode, socket.id, payload);
      if (msg) {
        io.to(activeRoomCode).emit('new_message', msg);
      }
    });

    socket.on('react_message', (payload: { messageId: string; emoji: string }) => {
      if (!activeRoomCode || !payload?.messageId || !payload?.emoji) return;
      const updated = roomManager.toggleReaction(activeRoomCode, socket.id, payload.messageId, payload.emoji);
      if (updated) {
        io.to(activeRoomCode).emit('message_updated', updated);
      }
    });

    socket.on('typing', (payload: { isTyping: boolean }) => {
      if (!activeRoomCode) return;
      socket.to(activeRoomCode).emit('peer_typing', {
        socketId: socket.id,
        isTyping: Boolean(payload?.isTyping),
      });
    });

    socket.on('nuke_room', (ack?: (res: { ok: boolean }) => void) => {
      if (!activeRoomCode) {
        ack?.({ ok: false });
        return;
      }
      const code = activeRoomCode;
      const nuked = roomManager.nukeRoom(code, socket.id);
      ack?.({ ok: nuked });
      if (nuked) {
        io.to(code).emit('room_nuked', { code });
        io.in(code).socketsLeave(code);
        activeRoomCode = null;
      }
    });

    socket.on('qa_add', (payload: { ciphertext: string; iv?: string }) => {
      if (!activeRoomCode || !payload?.ciphertext) return;
      const item = roomManager.addQaItem(activeRoomCode, socket.id, payload);
      if (item) {
        io.to(activeRoomCode).emit('qa_added', item);
      }
    });

    socket.on('qa_upvote', (payload: { qaId: string }) => {
      if (!activeRoomCode || !payload?.qaId) return;
      const updated = roomManager.toggleQaUpvote(activeRoomCode, socket.id, payload.qaId);
      if (updated) {
        io.to(activeRoomCode).emit('qa_updated', updated);
      }
    });

    socket.on('qa_answer', (payload: { qaId: string; ciphertext: string; iv?: string }) => {
      if (!activeRoomCode || !payload?.qaId || !payload?.ciphertext) return;
      const updated = roomManager.answerQaItem(activeRoomCode, socket.id, payload);
      if (updated) {
        io.to(activeRoomCode).emit('qa_updated', updated);
      }
    });

    socket.on(
      'poll_create',
      (payload: { question: string; questionIv?: string; options: { text: string; iv?: string }[] }) => {
        if (!activeRoomCode || !payload?.question || !Array.isArray(payload.options)) return;
        const poll = roomManager.createPoll(activeRoomCode, socket.id, payload);
        if (poll) {
          io.to(activeRoomCode).emit('poll_created', poll);
        }
      }
    );

    socket.on('poll_vote', (payload: { pollId: string; optionIndex: number }) => {
      if (!activeRoomCode || !payload?.pollId || typeof payload.optionIndex !== 'number') return;
      const updated = roomManager.votePoll(activeRoomCode, socket.id, payload.pollId, payload.optionIndex);
      if (updated) {
        io.to(activeRoomCode).emit('poll_updated', updated);
      }
    });

    socket.on('doodle_stroke', (stroke: DoodleStroke) => {
      if (!activeRoomCode || !stroke) return;
      const saved = roomManager.addDoodleStroke(activeRoomCode, socket.id, stroke);
      if (saved) {
        socket.to(activeRoomCode).emit('doodle_stroke', saved);
      }
    });

    socket.on('doodle_clear', () => {
      if (!activeRoomCode) return;
      if (roomManager.clearDoodles(activeRoomCode, socket.id)) {
        io.to(activeRoomCode).emit('doodle_cleared');
      }
    });

    socket.on('doodle_undo', () => {
      if (!activeRoomCode) return;
      const doodles = roomManager.undoDoodleStroke(activeRoomCode, socket.id);
      if (doodles) {
        io.to(activeRoomCode).emit('doodle_replaced', { doodles });
      }
    });

    socket.on('disconnect', () => {
      if (!activeRoomCode) return;
      const left = roomManager.leaveRoom(activeRoomCode, socket.id);
      if (left) {
        io.to(activeRoomCode).emit('participants_updated', left);
      }
      activeRoomCode = null;
    });
  });

  httpServer.listen(port, hostname, () => {
    console.log(`> ChitChat ready on http://${hostname}:${port}`);
  });
});
