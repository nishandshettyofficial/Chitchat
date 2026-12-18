import { NextResponse } from 'next/server';
import { createServerlessRoom } from '@/server/room-store';
import type { RoomTtlMinutes } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as { ttlMinutes?: RoomTtlMinutes };
    const ttl = body.ttlMinutes;
    const validTtl: RoomTtlMinutes = ttl === 15 || ttl === 60 || ttl === 1440 ? ttl : 60;
    const created = await createServerlessRoom(validTtl);
    return NextResponse.json({ ok: true, ...created });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Could not create room' },
      { status: 500 }
    );
  }
}
