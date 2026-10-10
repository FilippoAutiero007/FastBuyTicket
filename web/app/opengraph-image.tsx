import { ImageResponse } from 'next/og';

export const alt = 'FastBuyTicket - Acquisto Biglietti Rapido e Sicuro';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          background: 'linear-gradient(135deg, #0F172A 0%, #1E1B4B 50%, #312E81 100%)',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'sans-serif',
          color: 'white',
          position: 'relative',
          padding: '60px',
        }}
      >
        {/* Glow effect */}
        <div
          style={{
            position: 'absolute',
            width: '600px',
            height: '600px',
            background: 'radial-gradient(circle, rgba(99,102,241,0.25) 0%, rgba(99,102,241,0) 70%)',
            top: '-100px',
            right: '-100px',
          }}
        />

        {/* Brand Badge */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            background: 'rgba(255, 255, 255, 0.08)',
            border: '1px solid rgba(255, 255, 255, 0.15)',
            padding: '10px 24px',
            borderRadius: '9999px',
            marginBottom: '28px',
          }}
        >
          <span style={{ fontSize: '24px' }}>⚡</span>
          <span style={{ fontSize: '20px', fontWeight: 600, color: '#A5B4FC', letterSpacing: '1px' }}>
            FASTBUY TICKET
          </span>
        </div>

        {/* Main Headline */}
        <div
          style={{
            fontSize: '56px',
            fontWeight: 800,
            textAlign: 'center',
            lineHeight: 1.15,
            maxWidth: '900px',
            marginBottom: '20px',
            background: 'linear-gradient(to right, #FFFFFF, #E0E7FF)',
            backgroundClip: 'text',
            color: 'transparent',
          }}
        >
          Acquisto Biglietti Rapido, Sicuro e Diretto
        </div>

        {/* Subtitle */}
        <div
          style={{
            fontSize: '24px',
            color: '#94A3B8',
            textAlign: 'center',
            maxWidth: '750px',
            marginBottom: '40px',
            lineHeight: 1.4,
          }}
        >
          Checkout istantaneo in 3 step e ricezione immediata del QR pass per i tuoi eventi preferiti.
        </div>

        {/* Feature Pills */}
        <div
          style={{
            display: 'flex',
            gap: '16px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              background: 'rgba(99, 102, 241, 0.2)',
              border: '1px solid rgba(99, 102, 241, 0.4)',
              padding: '10px 20px',
              borderRadius: '12px',
              fontSize: '18px',
              fontWeight: 600,
              color: '#C7D2FE',
            }}
          >
            ⚡ Checkout in 3 Step
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              background: 'rgba(16, 185, 129, 0.2)',
              border: '1px solid rgba(16, 185, 129, 0.4)',
              padding: '10px 20px',
              borderRadius: '12px',
              fontSize: '18px',
              fontWeight: 600,
              color: '#A7F3D0',
            }}
          >
            🔒 Pagamenti Protetti
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              background: 'rgba(245, 158, 11, 0.2)',
              border: '1px solid rgba(245, 158, 11, 0.4)',
              padding: '10px 20px',
              borderRadius: '12px',
              fontSize: '18px',
              fontWeight: 600,
              color: '#FDE68A',
            }}
          >
            📱 QR Pass Immediato
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
