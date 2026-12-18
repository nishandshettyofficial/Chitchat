import crypto from 'node:crypto';
import { Redis } from '@upstash/redis';
import type {
  ChatMessage,
  DoodleStroke,
  Participant,
  PollItem,
  RoomSnapshot,
  RoomTtlMinutes,
} from '@/lib/types';
import { assignPersona, AVATAR_IDS } from './personas';

const CODE_DIGITS = '0123456789';
const MAX_MESSAGES_PER_ROOM = 200;
const MAX_DOODLES_PER_ROOM = 300;
const MAX_TEXT_LENGTH = 4000;
const PARTICIPANT_TIMEOUT_MS = 120_000;
const TYPING_TIMEOUT_MS = 3_500;

export interface StoredParticipant extends Participant {
  lastSeen: number;
}

export interface StoredRoom {
  code: string;
  e2ee: boolean;
  createdAt: number;
  expiresAt: number;
  hostToken: string;
  burned?: boolean;
  participants: StoredParticipant[];
  messages: ChatMessage[];
  polls: PollItem[];
  doodles: DoodleStroke[];
  typing: Record<string, number>;
}

const globalForStore = globalThis as unknown as {
  __chitchatRooms?: Map<string, StoredRoom>;
};

function getMemoryMap(): Map<string, StoredRoom> {
  if (!globalForStore.__chitchatRooms) {
    globalForStore.__chitchatRooms = new Map<string, StoredRoom>();
  }
  return globalForStore.__chitchatRooms;
}

function getRedisClient(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

function normalizeCode(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  return digits.length === 6 ? `${digits.slice(0, 3)}-${digits.slice(3)}` : raw.trim();
}

function roomKey(code: string): string {
  return `chitchat:room:${code}`;
}

async function readRawRoom(code: string): Promise<StoredRoom | null> {
  const redis = getRedisClient();
  let room: StoredRoom | null = null;
  if (redis) {
    room = await redis.get<StoredRoom>(roomKey(code));
  } else {
    room = getMemoryMap().get(code) ?? null;
  }
  if (!room) return null;

  const now = Date.now();
  if (!room.burned && now >= room.expiresAt) {
    await deleteRawRoom(code);
    return null;
  }

  // Prune burned messages, stale participants, and expired typing states
  room.messages = room.messages.filter((m) => !m.expiresAt || m.expiresAt > now);
  room.participants = room.participants.filter((p) => now - p.lastSeen < PARTICIPANT_TIMEOUT_MS);
  const nextTyping: Record<string, number> = {};
  for (const [pid, ts] of Object.entries(room.typing ?? {})) {
    if (now - ts < TYPING_TIMEOUT_MS) nextTyping[pid] = ts;
  }
  room.typing = nextTyping;

  return room;
}

async function writeRawRoom(room: StoredRoom, ttlSeconds?: number): Promise<void> {
  const redis = getRedisClient();
  const remainingSec = ttlSeconds ?? Math.max(10, Math.ceil((room.expiresAt - Date.now()) / 1000));
  if (redis) {
    await redis.set(roomKey(room.code), room, { ex: remainingSec });
  } else {
    getMemoryMap().set(room.code, room);
  }
}

async function deleteRawRoom(code: string): Promise<void> {
  const redis = getRedisClient();
  if (redis) {
    await redis.del(roomKey(code));
  } else {
    getMemoryMap().delete(code);
  }
}

function toSnapshot(room: StoredRoom): RoomSnapshot & { typingIds: string[] } {
  return {
    code: room.code,
    e2ee: room.e2ee,
    createdAt: room.createdAt,
    expiresAt: room.expiresAt,
    participants: room.participants.map(({ lastSeen: _, ...p }) => p),
    messages: room.messages,
    qaItems: [],
    polls: room.polls,
    doodles: room.doodles,
    typingIds: Object.keys(room.typing ?? {}),
  };
}

export async function createServerlessRoom(ttlMinutes: RoomTtlMinutes): Promise<{
  code: string;
  hostToken: string;
  expiresAt: number;
}> {
  const validTtl: RoomTtlMinutes = ttlMinutes === 15 || ttlMinutes === 60 || ttlMinutes === 1440 ? ttlMinutes : 60;
  let code = '';
  for (let attempt = 0; attempt < 25; attempt++) {
    let raw = '';
    for (let i = 0; i < 6; i++) {
      raw += CODE_DIGITS[crypto.randomInt(0, CODE_DIGITS.length)];
    }
    const candidate = `${raw.slice(0, 3)}-${raw.slice(3)}`;
    const existing = await readRawRoom(candidate);
    if (!existing) {
      code = candidate;
      break;
    }
  }
  if (!code) throw new Error('Failed to generate unique room code');

  const createdAt = Date.now();
  const expiresAt = createdAt + validTtl * 60 * 1000;
  const hostToken = crypto.randomBytes(16).toString('hex');

  const room: StoredRoom = {
    code,
    e2ee: true,
    createdAt,
    expiresAt,
    hostToken,
    participants: [],
    messages: [],
    polls: [],
    doodles: [],
    typing: {},
  };

  await writeRawRoom(room);
  return { code, hostToken, expiresAt };
}

export async function joinServerlessRoom(
  rawCode: string,
  clientId: string,
  profile: {
    codename?: string;
    avatar?: string;
    hostToken?: string;
    roomMeta?: { expiresAt?: number; hostToken?: string };
  }
): Promise<
  | { ok: true; room: RoomSnapshot & { typingIds: string[] }; participant: Participant }
  | { ok: false; error: string; burned?: boolean }
> {
  const code = normalizeCode(rawCode);
  let room = await readRawRoom(code);

  // If no Redis is configured and a cold serverless container missed the in-memory room,
  // rehydrate it when the room creator presents valid roomMeta so they never lose their room.
  if (
    !room &&
    !getRedisClient() &&
    profile.roomMeta?.expiresAt &&
    profile.roomMeta.expiresAt > Date.now() &&
    profile.roomMeta.hostToken &&
    profile.roomMeta.hostToken === profile.hostToken
  ) {
    room = {
      code,
      e2ee: true,
      createdAt: Date.now(),
      expiresAt: profile.roomMeta.expiresAt,
      hostToken: profile.roomMeta.hostToken,
      participants: [],
      messages: [],
      polls: [],
      doodles: [],
      typing: {},
    };
    await writeRawRoom(room);
  }

  if (!room) return { ok: false, error: 'Room not found or expired' };
  if (room.burned) return { ok: false, error: 'This room was burned by the host.', burned: true };

  const now = Date.now();
  const existing = room.participants.find((p) => p.id === clientId);
  if (existing) {
    existing.lastSeen = now;
    if (profile.hostToken && profile.hostToken === room.hostToken) {
      existing.isHost = true;
    }
    await writeRawRoom(room);
    const { lastSeen: _, ...clean } = existing;
    return { ok: true, room: toSnapshot(room), participant: clean };
  }

  const usedNames = new Set(room.participants.map((p) => p.codename));
  const generated = assignPersona(usedNames);
  const customName = profile.codename?.trim().slice(0, 24);
  const customAvatar =
    profile.avatar && (AVATAR_IDS as readonly string[]).includes(profile.avatar)
      ? profile.avatar
      : undefined;

  const isHost = Boolean(profile.hostToken && profile.hostToken === room.hostToken);
  const participant: StoredParticipant = {
    id: clientId,
    codename: customName || generated.codename,
    avatar: customAvatar || generated.avatar,
    color: generated.color,
    isHost,
    lastSeen: now,
  };
  room.participants.push(participant);
  await writeRawRoom(room);

  const { lastSeen: _, ...clean } = participant;
  return { ok: true, room: toSnapshot(room), participant: clean };
}

export async function getServerlessSnapshot(
  rawCode: string,
  clientId?: string
): Promise<
  | { ok: true; room: RoomSnapshot & { typingIds: string[] } }
  | { ok: false; error: string; burned?: boolean }
> {
  const code = normalizeCode(rawCode);
  const room = await readRawRoom(code);
  if (!room) return { ok: false, error: 'Room not found or expired' };
  if (room.burned) return { ok: false, error: 'This room was burned by the host.', burned: true };

  if (clientId) {
    const p = room.participants.find((item) => item.id === clientId);
    if (p) {
      p.lastSeen = Date.now();
      await writeRawRoom(room);
    }
  }
  return { ok: true, room: toSnapshot(room) };
}

export async function handleServerlessAction(
  rawCode: string,
  clientId: string,
  body: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const code = normalizeCode(rawCode);
  const action = String(body.action ?? '');
  const room = await readRawRoom(code);

  if (!room) {
    if (action === 'burn') {
      return { ok: true, burned: true };
    }
    return { ok: false, error: 'Room not found or expired' };
  }
  if (room.burned) return { ok: false, error: 'This room was burned by the host.', burned: true };

  const sender = room.participants.find((p) => p.id === clientId);
  if (!sender) return { ok: false, error: 'Not in room' };
  sender.lastSeen = Date.now();

  if (action === 'message') {
    const ciphertext = typeof body.ciphertext === 'string' ? body.ciphertext.trim() : '';
    if (!ciphertext || ciphertext.length > MAX_TEXT_LENGTH) return { ok: false, error: 'Invalid message' };
    const rawBurn = typeof body.burnSeconds === 'number' ? body.burnSeconds : undefined;
    const burnSeconds = rawBurn && rawBurn > 0 && rawBurn <= 300 ? rawBurn : undefined;
    const now = Date.now();

    const msgId = typeof body.id === 'string' && body.id.length <= 64 ? body.id : crypto.randomUUID();
    if (room.messages.some((m) => m.id === msgId)) {
      return { ok: true, room: toSnapshot(room) };
    }

    const msg: ChatMessage = {
      id: msgId,
      senderId: sender.id,
      senderCodename: sender.codename,
      senderAvatar: sender.avatar,
      senderColor: sender.color,
      ciphertext,
      iv: typeof body.iv === 'string' ? body.iv : undefined,
      createdAt: now,
      burnSeconds,
      expiresAt: burnSeconds ? now + burnSeconds * 1000 : undefined,
      reactions: {},
    };
    room.messages.push(msg);
    if (room.messages.length > MAX_MESSAGES_PER_ROOM) room.messages.shift();
    delete room.typing[sender.id];
    await writeRawRoom(room);
    return { ok: true, room: toSnapshot(room) };
  }

  if (action === 'react') {
    const messageId = typeof body.messageId === 'string' ? body.messageId : '';
    const emoji = typeof body.emoji === 'string' ? body.emoji : '';
    const msg = room.messages.find((m) => m.id === messageId);
    if (!msg || !emoji || emoji.length > 8) return { ok: false };
    const current = msg.reactions[emoji] ?? [];
    if (current.includes(clientId)) {
      msg.reactions[emoji] = current.filter((id) => id !== clientId);
      if (msg.reactions[emoji].length === 0) delete msg.reactions[emoji];
    } else {
      msg.reactions[emoji] = [...current, clientId];
    }
    await writeRawRoom(room);
    return { ok: true, room: toSnapshot(room) };
  }

  if (action === 'typing') {
    if (body.isTyping) {
      room.typing[clientId] = Date.now();
    } else {
      delete room.typing[clientId];
    }
    await writeRawRoom(room);
    return { ok: true };
  }

  if (action === 'poll_create') {
    const question = typeof body.question === 'string' ? body.question.trim() : '';
    const rawOpts = Array.isArray(body.options) ? body.options : [];
    const cleanOpts = rawOpts
      .map((o: { text?: unknown; iv?: unknown }) => ({
        text: typeof o?.text === 'string' ? o.text.trim() : '',
        iv: typeof o?.iv === 'string' ? o.iv : undefined,
        voterIds: [] as string[],
      }))
      .filter((o) => o.text.length > 0 && o.text.length <= MAX_TEXT_LENGTH);

    if (!question || cleanOpts.length < 2 || cleanOpts.length > 6) {
      return { ok: false, error: 'Invalid poll' };
    }
    room.polls.unshift({
      id: crypto.randomUUID(),
      authorCodename: sender.codename,
      question,
      questionIv: typeof body.questionIv === 'string' ? body.questionIv : undefined,
      options: cleanOpts,
      createdAt: Date.now(),
    });
    await writeRawRoom(room);
    return { ok: true, room: toSnapshot(room) };
  }

  if (action === 'poll_vote') {
    const pollId = typeof body.pollId === 'string' ? body.pollId : '';
    const optionIndex = typeof body.optionIndex === 'number' ? body.optionIndex : -1;
    const poll = room.polls.find((p) => p.id === pollId);
    if (!poll || optionIndex < 0 || optionIndex >= poll.options.length) return { ok: false };
    for (const opt of poll.options) {
      opt.voterIds = opt.voterIds.filter((id) => id !== clientId);
    }
    poll.options[optionIndex].voterIds.push(clientId);
    await writeRawRoom(room);
    return { ok: true, room: toSnapshot(room) };
  }

  if (action === 'doodle_stroke') {
    const stroke = body.stroke as DoodleStroke | undefined;
    if (!stroke || !Array.isArray(stroke.points) || stroke.points.length < 2) return { ok: false };
    room.doodles.push(stroke);
    if (room.doodles.length > MAX_DOODLES_PER_ROOM) room.doodles.shift();
    await writeRawRoom(room);
    return { ok: true, room: toSnapshot(room) };
  }

  if (action === 'doodle_undo') {
    if (room.doodles.length > 0) room.doodles.pop();
    await writeRawRoom(room);
    return { ok: true, room: toSnapshot(room) };
  }

  if (action === 'doodle_clear') {
    room.doodles = [];
    await writeRawRoom(room);
    return { ok: true, room: toSnapshot(room) };
  }

  if (action === 'leave') {
    room.participants = room.participants.filter((p) => p.id !== clientId);
    delete room.typing[clientId];
    await writeRawRoom(room);
    return { ok: true, left: true };
  }

  if (action === 'burn') {
    const hostToken = typeof body.hostToken === 'string' ? body.hostToken : '';
    if (!sender.isHost && hostToken !== room.hostToken) {
      return { ok: false, error: 'Only the room creator can burn the room' };
    }
    room.burned = true;
    room.messages = [];
    room.polls = [];
    room.doodles = [];
    room.participants = [];
    room.typing = {};
    await writeRawRoom(room, 20);
    return { ok: true, burned: true };
  }

  return { ok: false, error: 'Unknown action' };
}
