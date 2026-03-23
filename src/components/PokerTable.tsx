import React, { useState, useEffect, useRef, useCallback } from 'react';

interface User {
  id: string;
  name: string;
  vote: string | null;
  isSpectator?: boolean;
  joinedAt: number;
}

interface ActiveEmote {
  id: string;
  emote: string;
  expiresAt: number;
}

interface PokerTableProps {
  users: User[];
  currentUser: string;
  isRevealed: boolean;
  animateReveal?: boolean;
  activeEmotes?: Record<string, ActiveEmote[]>;
}

const CARD_W   = 80;
const CARD_H   = 112;
const NAME_H   = 40;
const SLOT_H   = CARD_H + NAME_H;
const TABLE_W  = 620;
const TABLE_H  = 260;
const RX       = TABLE_W / 2 + CARD_W * 0.72;
const RY       = TABLE_H / 2 + CARD_H * 1.1;
const CANVAS_H = TABLE_H + SLOT_H * 2 + 160;
const CY       = CANVAS_H / 2;

// The designed height including the status pill above the canvas
const DESIGNED_TOTAL_H = 44 + 16 + CANVAS_H; // pill height + margin + canvas

const PokerTable: React.FC<PokerTableProps> = ({
  users, currentUser, isRevealed, animateReveal = false, activeEmotes = {},
}) => {
  const players    = users.filter(u => !u.isSpectator);
  const votedCount = players.filter(u => u.vote !== null).length;
  const allVoted   = players.length > 0 && votedCount === players.length;

  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  const updateScale = useCallback(() => {
    if (!containerRef.current) return;
    const parent = containerRef.current.parentElement;
    if (!parent) return;
    const availableH = parent.clientHeight;
    const needed = DESIGNED_TOTAL_H;
    // Only scale down, never up — so 1440p stays exactly the same
    const s = availableH < needed ? availableH / needed : 1;
    setScale(s);
  }, []);

  useEffect(() => {
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [updateScale]);

  // Also recalculate when players change (layout might shift)
  useEffect(() => { updateScale(); }, [players.length, updateScale]);

  const average = (() => {
    if (!isRevealed) return null;
    const nums = players
      .filter(u => u.vote !== null && u.vote !== '?' && u.vote !== '☕' && !isNaN(Number(u.vote)))
      .map(u => Number(u.vote));
    if (!nums.length) return 'N/A';
    return (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1);
  })();

  const positions = players.map((_, i) => {
    const angle = (i / players.length) * Math.PI * 2 - Math.PI / 2;
    return { x: Math.cos(angle) * RX, y: CY + Math.sin(angle) * RY };
  });

  return (
    <div
      ref={containerRef}
      className="w-full flex flex-col items-center"
      style={{
        height: DESIGNED_TOTAL_H,
        transform: `scale(${scale})`,
        transformOrigin: 'top center',
        // Reserve the scaled-down space in the parent so nothing overlaps
        marginBottom: scale < 1 ? -(DESIGNED_TOTAL_H * (1 - scale)) : 0,
      }}
    >
      {/* Status pill */}
      <div className="flex justify-center mb-4 flex-shrink-0" style={{ height: 44 }}>
        <div className={`
          inline-flex items-center gap-2.5 px-6 py-2 rounded-full font-semibold border transition-colors duration-300
          ${allVoted && !isRevealed
            ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300 shadow-lg'
            : isRevealed
              ? 'bg-indigo-950/80 border-indigo-500/50 text-indigo-200'
              : 'bg-gray-900/60 border-gray-700/40 text-gray-400'
          }
        `}>
          {isRevealed ? (
            <><span className="text-indigo-400">✦</span> Average:&nbsp;<strong className="text-white text-xl">{average ?? 'N/A'}</strong></>
          ) : allVoted ? (
            <><span className="text-emerald-400">✓</span> All voted — ready to reveal!</>
          ) : (
            <>
              <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${votedCount > 0 ? 'bg-indigo-400' : 'bg-gray-600'}`} />
              {players.length === 0 ? 'Waiting for players' : `${votedCount} / ${players.length} voted`}
            </>
          )}
        </div>
      </div>

      {/* Canvas — fixed height */}
      <div className="relative w-full flex-shrink-0 overflow-visible" style={{ height: CANVAS_H }}>
        {/* Glow */}
        <div className="absolute pointer-events-none" style={{
          left: '50%', top: CY, transform: 'translate(-50%, -50%)',
          width: TABLE_W + 240, height: TABLE_H + 160,
          background: 'radial-gradient(ellipse, rgba(79,70,229,0.18) 0%, transparent 65%)',
          borderRadius: '50%',
        }} />

        {/* Table felt */}
        <div className="absolute" style={{
          left: '50%', top: CY, transform: 'translate(-50%, -50%)',
          width: TABLE_W, height: TABLE_H, borderRadius: '50%',
          background: 'radial-gradient(ellipse at 40% 35%, rgba(79,70,229,0.3) 0%, rgba(49,46,129,0.24) 55%, rgba(17,14,55,0.4) 100%)',
          border: '2px solid rgba(99,102,241,0.3)',
          boxShadow: 'inset 0 0 50px rgba(79,70,229,0.12), inset 0 -6px 24px rgba(0,0,0,0.28), 0 16px 48px rgba(0,0,0,0.55)',
        }}>
          <div style={{ position: 'absolute', inset: '8%', borderRadius: '50%', border: '1px solid rgba(99,102,241,0.12)', pointerEvents: 'none' }} />
          <div className="absolute inset-0 flex flex-col items-center justify-center select-none gap-1">
            {users.length === 0 ? (
              <><div className="text-4xl opacity-20">🃏</div><p className="text-indigo-500/40 text-sm mt-1">Share link to invite</p></>
            ) : isRevealed ? (
              <><p className="text-indigo-400/60 text-xs tracking-widest uppercase font-medium">Average</p>
                <p className="text-white font-black leading-none text-5xl">{average}</p></>
            ) : (
              <><p className="text-white font-black leading-none text-5xl">
                  {votedCount}<span className="text-indigo-500/50 text-3xl">/{players.length}</span>
                </p>
                <p className="text-indigo-400/40 text-xs tracking-widest uppercase font-medium mt-1">voted</p></>
            )}
          </div>
        </div>

        {/* Player slots */}
        {players.map((user, i) => {
          const pos    = positions[i];
          const isMe   = user.id === currentUser;
          const emotes = activeEmotes[user.id] ?? [];

          return (
            <div key={user.id} className="absolute flex flex-col items-center"
              style={{ left: '50%', top: pos.y, transform: `translate(calc(-50% + ${pos.x}px), -50%)`, zIndex: isMe ? 10 : 5 }}
            >
              {/* Emote bubble area — fixed 48px height so card never shifts */}
              <div className="relative flex items-end justify-center" style={{ height: 48, width: CARD_W + 20, marginBottom: 4 }}>
                {emotes.map(ae => (
                  <EmoteBubble key={ae.id} emote={ae.emote} expiresAt={ae.expiresAt} />
                ))}
              </div>

              <TableCard value={user.vote} isRevealed={isRevealed} isMe={isMe} animateReveal={animateReveal} userName={user.name} />

              <div className="mt-1.5 text-center" style={{ width: CARD_W + 20 }}>
                <p className={`text-xs font-semibold truncate leading-tight px-1.5 py-0.5 rounded-md inline-block ${isMe ? 'text-white bg-indigo-900/60' : 'text-indigo-300/80'}`}>{user.name}</p>
                {isMe && <p className="text-indigo-400 text-xs leading-none mt-0.5 font-medium">(you)</p>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// Emote bubble — floats up and fades out
const EmoteBubble: React.FC<{ emote: string; expiresAt: number }> = ({ emote, expiresAt }) => {
  const [style, setStyle] = useState<React.CSSProperties>({ opacity: 1, transform: 'translateY(0px) scale(1)' });

  useEffect(() => {
    const total   = expiresAt - Date.now();
    const start   = Date.now();
    let raf: number;

    const tick = () => {
      const elapsed  = Date.now() - start;
      const progress = Math.min(elapsed / total, 1);
      const y        = -(progress * 44);
      const scale    = progress < 0.15 ? 1 + progress * 2 : 1.3 - (progress - 0.15) * 0.3; // pop then settle
      const opacity  = progress > 0.55 ? Math.max(0, 1 - (progress - 0.55) / 0.45) : 1;

      setStyle({ opacity, transform: `translateY(${y}px) scale(${scale.toFixed(2)})` });
      if (progress < 1) raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [expiresAt]);

  return (
    <span className="absolute bottom-0 pointer-events-none select-none" style={{
      ...style,
      fontSize: 28,
      filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.6))',
      lineHeight: 1,
    }}>
      {emote}
    </span>
  );
};

// Table card
const TableCard: React.FC<{
  value: string | null; isRevealed: boolean; isMe: boolean;
  animateReveal: boolean; userName: string;
}> = ({ value, isRevealed, isMe, animateReveal, userName }) => {
  const [flipped, setFlipped] = useState(isRevealed && value !== null);

  useEffect(() => {
    if (animateReveal && value !== null) {
      const t = setTimeout(() => setFlipped(true), Math.random() * 280);
      return () => clearTimeout(t);
    }
  }, [animateReveal, value]);

  useEffect(() => { setFlipped(isRevealed && value !== null); }, [isRevealed, value]);

  const initials = (() => {
    if (!userName) return '?';
    const p = userName.trim().split(' ');
    return p.length > 1 ? (p[0][0] + p[p.length-1][0]).toUpperCase() : userName.trim().substring(0, 2).toUpperCase();
  })();

  const base: React.CSSProperties = {
    width: CARD_W, height: CARD_H, borderRadius: 12, flexShrink: 0,
    position: 'relative', display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center',
  };

  if (value === null) return (
    <div style={{ ...base, background: 'rgba(30,27,75,0.2)', border: `1.5px dashed rgba(99,102,241,${isMe ? '0.4' : '0.2'})` }}>
      <div style={{ width: 10, height: 10, borderRadius: '50%', background: `rgba(99,102,241,${isMe ? '0.4' : '0.18'})` }} />
    </div>
  );

  if (!flipped) return (
    <div style={{ ...base, background: 'linear-gradient(150deg, #4338ca 0%, #5b21b6 100%)',
      border: `2px solid ${isMe ? 'rgba(165,180,252,0.85)' : 'rgba(99,102,241,0.55)'}`,
      boxShadow: isMe ? '0 0 28px rgba(99,102,241,0.65), 0 8px 24px rgba(0,0,0,0.45)' : '0 5px 18px rgba(0,0,0,0.45)' }}>
      <div style={{ position: 'absolute', inset: 6, borderRadius: 8, border: '1px solid rgba(255,255,255,0.08)', background: 'repeating-linear-gradient(45deg, transparent, transparent 6px, rgba(255,255,255,0.025) 6px, rgba(255,255,255,0.025) 12px)' }} />
      <span style={{ fontSize: 20, fontWeight: 800, color: 'rgba(255,255,255,0.92)', zIndex: 1 }}>{initials}</span>
      <span style={{ position: 'absolute', bottom: 8, fontSize: 12, color: 'rgba(165,180,252,0.55)', zIndex: 1 }}>✓</span>
    </div>
  );

  return (
    <div style={{ ...base, background: 'linear-gradient(150deg, #1e1b4b 0%, #312e81 100%)',
      border: '2px solid rgba(129,140,248,0.7)',
      boxShadow: '0 0 32px rgba(99,102,241,0.5), 0 10px 28px rgba(0,0,0,0.55)' }}>
      <span style={{ position: 'absolute', top: 7, left: 9, fontSize: 11, color: 'rgba(165,180,252,0.45)', fontWeight: 700 }}>{value}</span>
      <span style={{ fontSize: CARD_W * 0.42, fontWeight: 900, color: '#fff', lineHeight: 1 }}>{value}</span>
      <span style={{ position: 'absolute', bottom: 7, right: 9, fontSize: 11, color: 'rgba(165,180,252,0.45)', fontWeight: 700, transform: 'rotate(180deg)', display: 'block' }}>{value}</span>
    </div>
  );
};

export default PokerTable;