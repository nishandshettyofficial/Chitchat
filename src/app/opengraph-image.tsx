import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'Chitzi — Anonymous Temporary Chat Rooms';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px 84px',
          background: 'radial-gradient(circle at 88% 12%, #242936 0%, #090a0d 48%, #000000 100%)',
          color: '#f8fafc',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            fontSize: '28px',
            fontWeight: 600,
            letterSpacing: '-0.02em',
          }}
        >
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              border: '1px solid rgba(255,255,255,0.2)',
              background: '#111318',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '24px',
            }}
          >
            C
          </div>
          <span>Chitzi</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '880px' }}>
          <div
            style={{
              fontSize: '64px',
              fontWeight: 700,
              lineHeight: 1.08,
              letterSpacing: '-0.03em',
            }}
          >
            Anonymous chat rooms without sign up.
          </div>
          <div style={{ fontSize: '28px', color: '#94a3b8', lineHeight: 1.4 }}>
            Create a temporary 6-digit room, share the code or QR, and talk privately with browser-side encryption.
          </div>
        </div>

        <div style={{ display: 'flex', gap: '28px', fontSize: '20px', color: '#cbd5e1' }}>
          <span>No accounts</span>
          <span>·</span>
          <span>End-to-end encrypted</span>
          <span>·</span>
          <span>Auto-expiring rooms</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
