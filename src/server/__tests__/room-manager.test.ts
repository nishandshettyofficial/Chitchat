import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { RoomManager } from '../room-manager';

describe('RoomManager', () => {
  let manager: RoomManager;

  beforeEach(() => {
    vi.useFakeTimers();
    manager = new RoomManager();
  });

  afterEach(() => {
    manager.disposeAll();
    vi.useRealTimers();
  });

  it('creates a room with a 6-digit numeric code formatted XXX-XXX', () => {
    const room = manager.createRoom({ ttlMinutes: 15, e2ee: true });
    expect(room.code).toMatch(/^\d{3}-\d{3}$/);
    expect(room.e2ee).toBe(true);
    expect(room.expiresAt - room.createdAt).toBe(15 * 60 * 1000);
  });

  it('rejects joining an unknown or expired room', () => {
    const unknown = manager.joinRoom('999-999', 'sock-1');
    expect(unknown).toEqual({ ok: false, error: 'Room not found or expired' });

    const created = manager.createRoom({ ttlMinutes: 15, e2ee: false });
    vi.advanceTimersByTime(15 * 60 * 1000 + 1);
    const expired = manager.joinRoom(created.code, 'sock-1');
    expect(expired).toEqual({ ok: false, error: 'Room not found or expired' });
  });

  it('assigns host to first participant and unique personas to joiners', () => {
    const created = manager.createRoom({ ttlMinutes: 60, e2ee: false });
    const first = manager.joinRoom(created.code, 'sock-1');
    const second = manager.joinRoom(created.code, 'sock-2');

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    if (first.ok && second.ok) {
      expect(first.participant.isHost).toBe(true);
      expect(second.participant.isHost).toBe(false);
      expect(first.participant.codename).not.toBe(second.participant.codename);
    }
  });

  it('auto-expires burn-after-read messages after burnSeconds', () => {
    const onMessageBurned = vi.fn();
    manager = new RoomManager({ onMessageBurned });
    const created = manager.createRoom({ ttlMinutes: 15, e2ee: false });
    manager.joinRoom(created.code, 'sock-1');

    const msg = manager.addMessage(created.code, 'sock-1', {
      ciphertext: 'secret drop',
      burnSeconds: 10,
    });
    expect(msg).not.toBeNull();
    expect(manager.getRoomSnapshot(created.code)?.messages).toHaveLength(1);

    vi.advanceTimersByTime(10_000);
    expect(manager.getRoomSnapshot(created.code)?.messages).toHaveLength(0);
    expect(onMessageBurned).toHaveBeenCalledWith(created.code, msg!.id);
  });

  it('allows only host to nuke a room and clears it from RAM', () => {
    const created = manager.createRoom({ ttlMinutes: 15, e2ee: false });
    manager.joinRoom(created.code, 'host-sock');
    manager.joinRoom(created.code, 'guest-sock');

    expect(manager.nukeRoom(created.code, 'guest-sock')).toBe(false);
    expect(manager.getRoomSnapshot(created.code)).not.toBeNull();

    expect(manager.nukeRoom(created.code, 'host-sock')).toBe(true);
    expect(manager.getRoomSnapshot(created.code)).toBeNull();
  });

  it('supports Q&A upvoting and poll voting validation', () => {
    const created = manager.createRoom({ ttlMinutes: 15, e2ee: false });
    manager.joinRoom(created.code, 'sock-1');
    manager.joinRoom(created.code, 'sock-2');

    const qa = manager.addQaItem(created.code, 'sock-1', { ciphertext: 'Favorite city?' });
    expect(qa).not.toBeNull();
    const upvoted = manager.toggleQaUpvote(created.code, 'sock-2', qa!.id);
    expect(upvoted?.upvoterIds).toEqual(['sock-2']);
    const unvoted = manager.toggleQaUpvote(created.code, 'sock-2', qa!.id);
    expect(unvoted?.upvoterIds).toEqual([]);

    const answered = manager.answerQaItem(created.code, 'sock-2', {
      qaId: qa!.id,
      ciphertext: 'Tokyo!',
    });
    expect(answered?.answers).toHaveLength(1);
    expect(answered?.answers[0].ciphertext).toBe('Tokyo!');

    manager.addDoodleStroke(created.code, 'sock-1', {
      id: 's1',
      points: [0, 0, 10, 10],
      color: '#f8fafc',
      width: 4,
    });
    expect(manager.getRoomSnapshot(created.code)?.doodles).toHaveLength(1);
    const afterUndo = manager.undoDoodleStroke(created.code, 'sock-1');
    expect(afterUndo).toHaveLength(0);

    const poll = manager.createPoll(created.code, 'sock-1', {
      question: 'Pizza or Tacos?',
      options: [{ text: 'Pizza' }, { text: 'Tacos' }],
    });
    expect(poll).not.toBeNull();
    expect(manager.votePoll(created.code, 'sock-1', poll!.id, 99)).toBeNull();
    const voted = manager.votePoll(created.code, 'sock-1', poll!.id, 1);
    expect(voted?.options[1].voterIds).toEqual(['sock-1']);
  });

  it('respects custom codename and avatar DP when joining', () => {
    const created = manager.createRoom({ ttlMinutes: 15, e2ee: false });
    const res = manager.joinRoom(created.code, 'sock-custom', {
      codename: '🦊 Pixel Fox',
      avatar: 'fox',
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.participant.codename).toBe('🦊 Pixel Fox');
      expect(res.participant.avatar).toBe('fox');
    }
  });

  it('restricts host status and burn permission strictly to the room creator via hostToken', () => {
    const created = manager.createRoom({ ttlMinutes: 15, e2ee: true, requireHostToken: true });

    // Guest joins first without hostToken
    const guest = manager.joinRoom(created.code, 'sock-guest', { codename: 'Guest' });
    expect(guest.ok).toBe(true);
    if (guest.ok) {
      expect(guest.participant.isHost).toBe(false);
    }
    expect(manager.nukeRoom(created.code, 'sock-guest')).toBe(false);

    // Creator joins with hostToken
    const host = manager.joinRoom(created.code, 'sock-host', {
      codename: 'Creator',
      hostToken: created.hostToken,
    });
    expect(host.ok).toBe(true);
    if (host.ok) {
      expect(host.participant.isHost).toBe(true);
    }
    expect(manager.nukeRoom(created.code, 'sock-host')).toBe(true);
  });
});
