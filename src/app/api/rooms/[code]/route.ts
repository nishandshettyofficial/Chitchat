import { NextResponse } from 'next/server';
import {
  getServerlessSnapshot,
  handleServerlessAction,
  joinServerlessRoom,
} from '@/server/room-store';

export const dynamic = 'force-dynamic';

export async function GET(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const { searchParams } = new URL(req.url);
  const clientId = searchParams.get('clientId') ?? undefined;
  const res = await getServerlessSnapshot(code, clientId);
  return NextResponse.json(res);
}

export async function POST(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const clientId = typeof body.clientId === 'string' ? body.clientId : '';
  if (!clientId) {
    return NextResponse.json({ ok: false, error: 'Missing clientId' }, { status: 400 });
  }

  if (body.action === 'join') {
    const res = await joinServerlessRoom(code, clientId, {
      codename: typeof body.codename === 'string' ? body.codename : undefined,
      avatar: typeof body.avatar === 'string' ? body.avatar : undefined,
      hostToken: typeof body.hostToken === 'string' ? body.hostToken : undefined,
      roomMeta:
        body.roomMeta && typeof body.roomMeta === 'object'
          ? (body.roomMeta as { expiresAt?: number; hostToken?: string })
          : undefined,
    });
    return NextResponse.json(res);
  }

  const res = await handleServerlessAction(code, clientId, body);
  return NextResponse.json(res);
}
