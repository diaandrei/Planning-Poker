import React, { useEffect, useRef } from 'react';

interface CelebrationProps {
  active: boolean;
  value: string; // the agreed-upon value
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  color: string;
  size: number;
  gravity: number;
  decay: number;
  shape: 'circle' | 'star';
}

const COLORS = [
  '#818cf8', // indigo
  '#34d399', // emerald
  '#f472b6', // pink
  '#fbbf24', // amber
  '#60a5fa', // blue
  '#a78bfa', // violet
  '#fff',    // white
];

function createBurst(cx: number, cy: number, count: number): Particle[] {
  return Array.from({ length: count }, () => {
    const angle  = Math.random() * Math.PI * 2;
    const speed  = 3 + Math.random() * 7;
    return {
      x: cx, y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2,
      alpha: 1,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      size: 3 + Math.random() * 5,
      gravity: 0.12 + Math.random() * 0.08,
      decay: 0.012 + Math.random() * 0.01,
      shape: Math.random() > 0.4 ? 'circle' : 'star',
    };
  });
}

function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a  = (i * 4 * Math.PI) / 5 - Math.PI / 2;
    const ai = ((i * 4 + 2) * Math.PI) / 5 - Math.PI / 2;
    if (i === 0) ctx.moveTo(x + r * Math.cos(a), y + r * Math.sin(a));
    else ctx.lineTo(x + r * Math.cos(a), y + r * Math.sin(a));
    ctx.lineTo(x + (r * 0.4) * Math.cos(ai), y + (r * 0.4) * Math.sin(ai));
  }
  ctx.closePath();
  ctx.fill();
}

const Celebration: React.FC<CelebrationProps> = ({ active, value }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef    = useRef<number>(0);
  const particles = useRef<Particle[]>([]);

  useEffect(() => {
    if (!active) {
      cancelAnimationFrame(rafRef.current);
      particles.current = [];
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
    const ctx = canvas.getContext('2d')!;

    // Launch 6 bursts across the screen
    const bursts = [
      { cx: canvas.width * 0.2,  cy: canvas.height * 0.3 },
      { cx: canvas.width * 0.5,  cy: canvas.height * 0.2 },
      { cx: canvas.width * 0.8,  cy: canvas.height * 0.3 },
      { cx: canvas.width * 0.35, cy: canvas.height * 0.5 },
      { cx: canvas.width * 0.65, cy: canvas.height * 0.45 },
      { cx: canvas.width * 0.5,  cy: canvas.height * 0.35 },
    ];

    // Stagger burst launches
    bursts.forEach((b, i) => {
      setTimeout(() => {
        particles.current.push(...createBurst(b.cx, b.cy, 60));
      }, i * 120);
    });

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      particles.current = particles.current.filter(p => p.alpha > 0.02);

      particles.current.forEach(p => {
        p.x   += p.vx;
        p.y   += p.vy;
        p.vy  += p.gravity;
        p.vx  *= 0.99;
        p.alpha -= p.decay;

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle   = p.color;

        if (p.shape === 'star') {
          drawStar(ctx, p.x, p.y, p.size);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      if (particles.current.length > 0) {
        rafRef.current = requestAnimationFrame(animate);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    rafRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafRef.current);
    };
  }, [active]);

  if (!active) return null;

  return (
    <>
      {/* Canvas for particles */}
      <canvas
        ref={canvasRef}
        className="fixed inset-0 pointer-events-none z-40"
        style={{ width: '100vw', height: '100vh' }}
      />

      {/* Agreement banner */}
      <div className="fixed inset-0 pointer-events-none z-40 flex items-center justify-center">
        <div
          className="flex flex-col items-center gap-2 px-10 py-6 rounded-2xl border border-indigo-400/40 shadow-2xl"
          style={{
            background: 'rgba(15, 12, 50, 0.85)',
            backdropFilter: 'blur(12px)',
            boxShadow: '0 0 60px rgba(99,102,241,0.35), 0 20px 60px rgba(0,0,0,0.6)',
            animation: 'celebrationPop 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards',
          }}
        >
          <div style={{ fontSize: 48 }}>🎉</div>
          <p className="text-white font-black text-2xl tracking-wide">Consensus!</p>
          <div
            className="flex items-center justify-center font-black text-white rounded-xl border-2 border-indigo-400/60"
            style={{
              width: 72, height: 100, fontSize: 36,
              background: 'linear-gradient(150deg, #4338ca 0%, #5b21b6 100%)',
              boxShadow: '0 0 30px rgba(99,102,241,0.7)',
            }}
          >
            {value}
          </div>
          <p className="text-indigo-300 text-sm">Everyone agreed!</p>
        </div>
      </div>

      <style>{`
        @keyframes celebrationPop {
          0%   { transform: scale(0.5); opacity: 0; }
          100% { transform: scale(1);   opacity: 1; }
        }
      `}</style>
    </>
  );
};

export default Celebration;