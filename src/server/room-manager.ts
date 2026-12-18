import crypto from 'node:crypto';
import type {
  ChatMessage,
  DoodleStroke,
  Participant,
  PollItem,
  QaAnswer,
  QaItem,
  RoomInfo,
  RoomSnapshot,
  RoomTtlMinutes,
} from '@/lib/types';
import { assignPersona, AVATAR_IDS } from './personas';

const CODE_DIGITS = '0123456789';
const MAX_MESSAGES_PER_ROOM = 200;
const MAX_DOODLES_PER_ROOM = 300;
const MAX_TEXT_LENGTH = 4000;

interface InternalRoom extends RoomInfo {
  hostToken: string;
  requireHostToken: boolean;
  participants: Map<string, Participant>;
  messages: ChatMessage[];
  qaItems: QaItem[];
  polls: PollItem[];
  doodles: DoodleStroke[];
  roomTimer: ReturnType<typeof setTimeout>;
  burnTimers: Map<string, ReturnType<typeof setTimeout>>;
}

export interface RoomManagerHooks {
  onRoomExpired?: (code: string) => void;
  onMessageBurned?: (code: string, messageId: string) => void;
}

export class RoomManager {
  private rooms = new Map<string, InternalRoom>();
  private hooks: RoomManagerHooks;

  constructor(hooks: RoomManagerHooks = {}) {
    this.hooks = hooks;
  }

  private generateCode(): string {
    for (let attempt = 0; attempt < 25; attempt++) {
      let raw = '';
      for (let i = 0; i < 6; i++) {
        raw += CODE_DIGITS[crypto.randomInt(0, CODE_DIGITS.length)];
      }
      const code = `${raw.slice(0, 3)}-${raw.slice(3)}`;
      if (!this.rooms.has(code)) return code;
    }
    throw new Error('Failed to generate unique room code');
  }

  private normalizeCode(code: string): string {
    const digits = code.replace(/\D/g, '');
    return digits.length === 6 ? `${digits.slice(0, 3)}-${digits.slice(3)}` : code.trim();
  }

  private deleteRoomInternal(code: string): void {
    const room = this.rooms.get(code);
    if (!room) return;
    clearTimeout(room.roomTimer);
    for (const timer of room.burnTimers.values()) {
      clearTimeout(timer);
    }
    room.burnTimers.clear();
    this.rooms.delete(code);
  }

  createRoom(options: {
    ttlMinutes: RoomTtlMinutes;
    e2ee: boolean;
    requireHostToken?: boolean;
  }): RoomInfo & { hostToken: string } {
    const code = this.generateCode();
    const createdAt = Date.now();
    const ttlMs = options.ttlMinutes * 60 * 1000;
    const expiresAt = createdAt + ttlMs;
    const hostToken = crypto.randomBytes(16).toString('hex');

    const roomTimer = setTimeout(() => {
      this.deleteRoomInternal(code);
      this.hooks.onRoomExpired?.(code);
    }, ttlMs);

    const room: InternalRoom = {
      code,
      e2ee: options.e2ee,
      createdAt,
      expiresAt,
      hostToken,
      requireHostToken: Boolean(options.requireHostToken),
      participants: new Map(),
      messages: [],
      qaItems: [],
      polls: [],
      doodles: [],
      roomTimer,
      burnTimers: new Map(),
    };

    this.rooms.set(code, room);
    return { code, e2ee: room.e2ee, createdAt, expiresAt, hostToken };
  }

  getRoomSnapshot(code: string): RoomSnapshot | null {
    const room = this.rooms.get(this.normalizeCode(code));
    if (!room) return null;
    if (Date.now() >= room.expiresAt) {
      this.deleteRoomInternal(room.code);
      return null;
    }
    return {
      code: room.code,
      e2ee: room.e2ee,
      createdAt: room.createdAt,
      expiresAt: room.expiresAt,
      participants: Array.from(room.participants.values()),
      messages: [...room.messages],
      qaItems: [...room.qaItems],
      polls: [...room.polls],
      doodles: [...room.doodles],
    };
  }

  joinRoom(
    rawCode: string,
    socketId: string,
    profile?: { codename?: string; avatar?: string; hostToken?: string }
  ): { ok: true; room: RoomSnapshot; participant: Participant } | { ok: false; error: string } {
    const code = this.normalizeCode(rawCode);
    const room = this.rooms.get(code);
    if (!room || Date.now() >= room.expiresAt) {
      if (room) this.deleteRoomInternal(code);
      return { ok: false, error: 'Room not found or expired' };
    }

    const existing = room.participants.get(socketId);
    if (existing) {
      const snapshot = this.getRoomSnapshot(code);
      if (!snapshot) return { ok: false, error: 'Room not found or expired' };
      return { ok: true, room: snapshot, participant: existing };
    }

    const usedNames = new Set(Array.from(room.participants.values()).map((p) => p.codename));
    const generated = assignPersona(usedNames);
    const customName = profile?.codename?.trim().slice(0, 24);
    const customAvatar =
      profile?.avatar && (AVATAR_IDS as readonly string[]).includes(profile.avatar)
        ? profile.avatar
        : undefined;

    const isHost = room.requireHostToken
      ? Boolean(profile?.hostToken && profile.hostToken === room.hostToken)
      : room.participants.size === 0;
    const participant: Participant = {
      id: socketId,
      codename: customName || generated.codename,
      avatar: customAvatar || generated.avatar,
      color: generated.color,
      isHost,
    };
    room.participants.set(socketId, participant);

    const snapshot = this.getRoomSnapshot(code);
    if (!snapshot) return { ok: false, error: 'Room not found or expired' };
    return { ok: true, room: snapshot, participant };
  }

  leaveRoom(rawCode: string, socketId: string): { participants: Participant[] } | null {
    const code = this.normalizeCode(rawCode);
    const room = this.rooms.get(code);
    if (!room) return null;

    const leaving = room.participants.get(socketId);
    room.participants.delete(socketId);

    if (!room.requireHostToken && leaving?.isHost && room.participants.size > 0) {
      const nextHost = room.participants.values().next().value;
      if (nextHost) nextHost.isHost = true;
    }

    return { participants: Array.from(room.participants.values()) };
  }

  addMessage(
    rawCode: string,
    socketId: string,
    payload: { ciphertext: string; iv?: string; burnSeconds?: number }
  ): ChatMessage | null {
    const code = this.normalizeCode(rawCode);
    const room = this.rooms.get(code);
    const sender = room?.participants.get(socketId);
    if (!room || !sender) return null;

    const text = payload.ciphertext.trim();
    if (!text || text.length > MAX_TEXT_LENGTH) return null;

    const now = Date.now();
    const burnSeconds =
      payload.burnSeconds && payload.burnSeconds > 0 && payload.burnSeconds <= 300
        ? payload.burnSeconds
        : undefined;

    const message: ChatMessage = {
      id: crypto.randomUUID(),
      senderId: sender.id,
      senderCodename: sender.codename,
      senderAvatar: sender.avatar,
      senderColor: sender.color,
      ciphertext: text,
      iv: payload.iv,
      createdAt: now,
      burnSeconds,
      expiresAt: burnSeconds ? now + burnSeconds * 1000 : undefined,
      reactions: {},
    };

    room.messages.push(message);
    if (room.messages.length > MAX_MESSAGES_PER_ROOM) {
      const removed = room.messages.shift();
      if (removed) {
        const timer = room.burnTimers.get(removed.id);
        if (timer) {
          clearTimeout(timer);
          room.burnTimers.delete(removed.id);
        }
      }
    }

    if (burnSeconds) {
      const timer = setTimeout(() => {
        const activeRoom = this.rooms.get(code);
        if (!activeRoom) return;
        activeRoom.messages = activeRoom.messages.filter((m) => m.id !== message.id);
        activeRoom.burnTimers.delete(message.id);
        this.hooks.onMessageBurned?.(code, message.id);
      }, burnSeconds * 1000);
      room.burnTimers.set(message.id, timer);
    }

    return message;
  }

  toggleReaction(rawCode: string, socketId: string, messageId: string, emoji: string): ChatMessage | null {
    const code = this.normalizeCode(rawCode);
    const room = this.rooms.get(code);
    if (!room || !room.participants.has(socketId)) return null;
    if (!emoji || emoji.length > 8) return null;

    const msg = room.messages.find((m) => m.id === messageId);
    if (!msg) return null;

    const current = msg.reactions[emoji] ?? [];
    if (current.includes(socketId)) {
      msg.reactions[emoji] = current.filter((id) => id !== socketId);
      if (msg.reactions[emoji].length === 0) delete msg.reactions[emoji];
    } else {
      msg.reactions[emoji] = [...current, socketId];
    }
    return msg;
  }

  nukeRoom(rawCode: string, socketId: string): boolean {
    const code = this.normalizeCode(rawCode);
    const room = this.rooms.get(code);
    if (!room) return false;
    const participant = room.participants.get(socketId);
    if (!participant?.isHost) return false;
    this.deleteRoomInternal(code);
    return true;
  }

  addQaItem(
    rawCode: string,
    socketId: string,
    payload: { ciphertext: string; iv?: string }
  ): QaItem | null {
    const code = this.normalizeCode(rawCode);
    const room = this.rooms.get(code);
    const author = room?.participants.get(socketId);
    if (!room || !author) return null;

    const text = payload.ciphertext.trim();
    if (!text || text.length > MAX_TEXT_LENGTH) return null;

    const item: QaItem = {
      id: crypto.randomUUID(),
      authorCodename: author.codename,
      authorAvatar: author.avatar,
      authorColor: author.color,
      ciphertext: text,
      iv: payload.iv,
      createdAt: Date.now(),
      upvoterIds: [],
      answers: [],
    };
    room.qaItems.push(item);
    return item;
  }

  answerQaItem(
    rawCode: string,
    socketId: string,
    payload: { qaId: string; ciphertext: string; iv?: string }
  ): QaItem | null {
    const code = this.normalizeCode(rawCode);
    const room = this.rooms.get(code);
    const author = room?.participants.get(socketId);
    if (!room || !author) return null;

    const item = room.qaItems.find((q) => q.id === payload.qaId);
    if (!item) return null;

    const text = payload.ciphertext.trim();
    if (!text || text.length > MAX_TEXT_LENGTH) return null;

    const answer: QaAnswer = {
      id: crypto.randomUUID(),
      authorCodename: author.codename,
      authorAvatar: author.avatar,
      authorColor: author.color,
      ciphertext: text,
      iv: payload.iv,
      createdAt: Date.now(),
    };
    item.answers.push(answer);
    return item;
  }

  toggleQaUpvote(rawCode: string, socketId: string, qaId: string): QaItem | null {
    const code = this.normalizeCode(rawCode);
    const room = this.rooms.get(code);
    if (!room || !room.participants.has(socketId)) return null;

    const item = room.qaItems.find((q) => q.id === qaId);
    if (!item) return null;

    if (item.upvoterIds.includes(socketId)) {
      item.upvoterIds = item.upvoterIds.filter((id) => id !== socketId);
    } else {
      item.upvoterIds = [...item.upvoterIds, socketId];
    }
    return item;
  }

  createPoll(
    rawCode: string,
    socketId: string,
    payload: { question: string; questionIv?: string; options: { text: string; iv?: string }[] }
  ): PollItem | null {
    const code = this.normalizeCode(rawCode);
    const room = this.rooms.get(code);
    const author = room?.participants.get(socketId);
    if (!room || !author) return null;

    const question = payload.question.trim();
    if (!question || question.length > MAX_TEXT_LENGTH) return null;
    if (payload.options.length < 2 || payload.options.length > 6) return null;

    const cleanOptions = payload.options
      .map((opt) => ({ text: opt.text.trim(), iv: opt.iv, voterIds: [] as string[] }))
      .filter((opt) => opt.text.length > 0 && opt.text.length <= MAX_TEXT_LENGTH);

    if (cleanOptions.length < 2) return null;

    const poll: PollItem = {
      id: crypto.randomUUID(),
      authorCodename: author.codename,
      question,
      questionIv: payload.questionIv,
      options: cleanOptions,
      createdAt: Date.now(),
    };
    room.polls.unshift(poll);
    return poll;
  }

  votePoll(rawCode: string, socketId: string, pollId: string, optionIndex: number): PollItem | null {
    const code = this.normalizeCode(rawCode);
    const room = this.rooms.get(code);
    if (!room || !room.participants.has(socketId)) return null;

    const poll = room.polls.find((p) => p.id === pollId);
    if (!poll || optionIndex < 0 || optionIndex >= poll.options.length) return null;

    for (const opt of poll.options) {
      opt.voterIds = opt.voterIds.filter((id) => id !== socketId);
    }
    poll.options[optionIndex].voterIds.push(socketId);
    return poll;
  }

  addDoodleStroke(rawCode: string, socketId: string, stroke: DoodleStroke): DoodleStroke | null {
    const code = this.normalizeCode(rawCode);
    const room = this.rooms.get(code);
    if (!room || !room.participants.has(socketId)) return null;
    if (!stroke.points || stroke.points.length < 2 || stroke.points.length > 2000) return null;

    room.doodles.push(stroke);
    if (room.doodles.length > MAX_DOODLES_PER_ROOM) {
      room.doodles.shift();
    }
    return stroke;
  }

  clearDoodles(rawCode: string, socketId: string): boolean {
    const code = this.normalizeCode(rawCode);
    const room = this.rooms.get(code);
    if (!room || !room.participants.has(socketId)) return false;
    room.doodles = [];
    return true;
  }

  undoDoodleStroke(rawCode: string, socketId: string): DoodleStroke[] | null {
    const code = this.normalizeCode(rawCode);
    const room = this.rooms.get(code);
    if (!room || !room.participants.has(socketId)) return null;
    if (room.doodles.length > 0) {
      room.doodles.pop();
    }
    return room.doodles;
  }

  disposeAll(): void {
    for (const code of Array.from(this.rooms.keys())) {
      this.deleteRoomInternal(code);
    }
  }
}
