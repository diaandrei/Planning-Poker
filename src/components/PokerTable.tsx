import React, { useRef, useEffect, useState } from 'react';

interface User {
  id: string;
  name: string;
  vote: string | null;
  joinedAt: number;
}

interface PokerTableProps {
  users: User[];
  currentUser: string;
  isRevealed: boolean;
  animateReveal?: boolean;
}

// All layout constants are fixed — nothing changes at runtime
const CARD_W = 80;
const CARD_H = 112;
const NAME_H = 40;
const SLOT_H = CARD_H + NAME_H; // 152

// Table ellipse
const TABLE_W = 620;
const TABLE_H = 260;

// Orbit: cards sit just outside the table rim
const RX = TABLE_W / 2 + CARD_W * 0.72; // ~368
const RY = TABLE_H / 2 + CARD_H * 0.72; // ~211

// Canvas: enough room for cards above + below + a bit of breathing room
const CANVAS_H = TABLE_H + SLOT_H * 2 + 40; // 604
const CX = 0; // we'll use % positioning via transform
const CY = CANVAS_H / 2;

const PokerTable: React.FC<PokerTableProps> = ({
  users,
  currentUser,
  isRevealed,
  animateReveal = false,
}) => {
  const calculateAverage = () => {
    if (!isRevealed) return null;
    const numeric = users
      .filter(u => u.vote !== null && u.vote !== '?' && u.vote !== '☕' && !isNaN(Number(u.vote)))
      .map(u => Number(u.vote));
    if (numeric.length === 0) return 'N/A';
    return (numeric.reduce((a, b) => a + b, 0) / numeric.length).toFixed(1);
  };

  const average = calculateAverage();
  const votedCount = users.filter(u => u.vote !== null).length;
  const allVoted = users.length > 0 && votedCount === users.length;

  // Positions relative to canvas center (50%, CY)
  const positions = Array.from({ length: users.length }).map((_, i) => {
    const angle = (i / users.length) * Math.PI * 2 - Math.PI / 2;
    return {
      x: Math.cos(angle) * RX,
      y: CY + Math.sin(angle) * RY,
    };
  });

  return (
    <div className="w-full flex flex-col">
      {/* Status pill — fixed height, flex-shrink-0 */}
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
            <>
              <span className="text-indigo-400">✦</span>
              Average:&nbsp;<strong className="text-white text-xl">{average ?? 'N/A'}</strong>
            </>
          ) : allVoted ? (
            <><span className="text-emerald-400">✓</span> All voted — ready to reveal!</>
          ) : (
            <>
              <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${votedCount > 0 ? 'bg-indigo-400' : 'bg-gray-600'}`} />
              {users.length === 0 ? 'Waiting for players' : `${votedCount} / ${users.length} voted`}
            </>
          )}
        </div>
      </div>

      {/* Canvas — FIXED height always, never changes */}
      <div
        className="relative w-full flex-shrink-0 overflow-visible"
        style={{ height: CANVAS_H }}
      >
        {/* Glow */}
        <div className="absolute pointer-events-none" style={{
          left: '50%',
          top: CY,
          transform: 'translate(-50%, -50%)',
          width: TABLE_W + 240,
          height: TABLE_H + 160,
          background: 'radial-gradient(ellipse, rgba(79,70,229,0.18) 0%, transparent 65%)',
          borderRadius: '50%',
        }} />

        {/* Table felt */}
        <div className="absolute" style={{
          left: '50%',
          top: CY,
          transform: 'translate(-50%, -50%)',
          width: TABLE_W,
          height: TABLE_H,
          borderRadius: '50%',
          background: 'radial-gradient(ellipse at 40% 35%, rgba(79,70,229,0.3) 0%, rgba(49,46,129,0.24) 55%, rgba(17,14,55,0.4) 100%)',
          border: '2px solid rgba(99,102,241,0.3)',
          boxShadow: [
            'inset 0 0 50px rgba(79,70,229,0.12)',
            'inset 0 -6px 24px rgba(0,0,0,0.28)',
            '0 0 100px rgba(67,56,202,0.14)',
            '0 16px 48px rgba(0,0,0,0.55)',
          ].join(', '),
        }}>
          {/* Inner ring */}
          <div style={{
            position: 'absolute', inset: '8%', borderRadius: '50%',
            border: '1px solid rgba(99,102,241,0.12)',
            pointerEvents: 'none',
          }} />

          {/* Center content */}
          <div className="absolute inset-0 flex flex-col items-center justify-center select-none gap-1">
            {users.length === 0 ? (
              <>
                <div className="text-4xl opacity-20">🃏</div>
                <p className="text-indigo-500/40 text-sm tracking-wide mt-1">Share link to invite</p>
              </>
            ) : isRevealed ? (
              <>
                <p className="text-indigo-400/60 text-xs tracking-widest uppercase font-medium">Average</p>
                <p className="text-white font-black leading-none text-5xl">{average}</p>
              </>
            ) : (
              <>
                <p className="text-white font-black leading-none text-5xl">
                  {votedCount}
                  <span className="text-indigo-500/50 text-3xl">/{users.length}</span>
                </p>
                <p className="text-indigo-400/40 text-xs tracking-widest uppercase font-medium mt-1">voted</p>
              </>
            )}
          </div>
        </div>

        {/* Player cards — positioned relative to canvas center */}
        {users.map((user, index) => {
          const pos = positions[index];
          const isMe = user.id === currentUser;

          return (
            <div
              key={user.id}
              className="absolute flex flex-col items-center"
              style={{
                left: '50%',
                top: pos.y,
                transform: `translate(calc(-50% + ${pos.x}px), -50%)`,
                zIndex: isMe ? 10 : 5,
              }}
            >
              <TableCard
                value={user.vote}
                isRevealed={isRevealed}
                isMe={isMe}
                animateReveal={animateReveal}
                userName={user.name}
              />
              <div className="mt-1.5 text-center" style={{ width: CARD_W + 20 }}>
                <p className={`text-sm font-semibold truncate leading-tight ${isMe ? 'text-white' : 'text-indigo-300/80'}`}>
                  {user.name}
                </p>
                {isMe && <p className="text-indigo-500/60 text-xs leading-none mt-0.5">you</p>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface TableCardProps {
  value: string | null;
  isRevealed: boolean;
  isMe: boolean;
  animateReveal: boolean;
  userName: string;
}

const TableCard: React.FC<TableCardProps> = ({
  value, isRevealed, isMe, animateReveal, userName,
}) => {
  const [flipped, setFlipped] = useState(isRevealed && value !== null);

  useEffect(() => {
    if (animateReveal && value !== null) {
      const t = setTimeout(() => setFlipped(true), Math.random() * 280);
      return () => clearTimeout(t);
    }
  }, [animateReveal, value]);

  useEffect(() => {
    setFlipped(isRevealed && value !== null);
  }, [isRevealed, value]);

  const initials = (() => {
    if (!userName) return '?';
    const parts = userName.trim().split(' ');
    return parts.length > 1
      ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
      : userName.trim().substring(0, 2).toUpperCase();
  })();

  const base: React.CSSProperties = {
    width: CARD_W,
    height: CARD_H,
    borderRadius: 12,
    flexShrink: 0,
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  };

  if (value === null) {
    return (
      <div style={{
        ...base,
        background: 'rgba(30,27,75,0.2)',
        border: `1.5px dashed rgba(99,102,241,${isMe ? '0.4' : '0.2'})`,
      }}>
        <div style={{
          width: 10, height: 10, borderRadius: '50%',
          background: `rgba(99,102,241,${isMe ? '0.4' : '0.18'})`,
        }} />
      </div>
    );
  }

  if (!flipped) {
    return (
      <div style={{
        ...base,
        background: 'linear-gradient(150deg, #4338ca 0%, #5b21b6 100%)',
        border: `2px solid ${isMe ? 'rgba(165,180,252,0.85)' : 'rgba(99,102,241,0.55)'}`,
        boxShadow: isMe
          ? '0 0 28px rgba(99,102,241,0.65), 0 8px 24px rgba(0,0,0,0.45)'
          : '0 5px 18px rgba(0,0,0,0.45)',
      }}>
        <div style={{
          position: 'absolute', inset: 6, borderRadius: 8,
          border: '1px solid rgba(255,255,255,0.08)',
          background: 'repeating-linear-gradient(45deg, transparent, transparent 6px, rgba(255,255,255,0.025) 6px, rgba(255,255,255,0.025) 12px)',
        }} />
        <span style={{ fontSize: 20, fontWeight: 800, color: 'rgba(255,255,255,0.92)', zIndex: 1 }}>
          {initials}
        </span>
        <span style={{ position: 'absolute', bottom: 8, fontSize: 12, color: 'rgba(165,180,252,0.55)', zIndex: 1 }}>✓</span>
      </div>
    );
  }

  return (
    <div style={{
      ...base,
      background: 'linear-gradient(150deg, #1e1b4b 0%, #312e81 100%)',
      border: '2px solid rgba(129,140,248,0.7)',
      boxShadow: '0 0 32px rgba(99,102,241,0.5), 0 10px 28px rgba(0,0,0,0.55)',
    }}>
      <span style={{ position: 'absolute', top: 7, left: 9, fontSize: 11, color: 'rgba(165,180,252,0.45)', fontWeight: 700 }}>{value}</span>
      <span style={{ fontSize: CARD_W * 0.42, fontWeight: 900, color: '#fff', lineHeight: 1 }}>{value}</span>
      <span style={{ position: 'absolute', bottom: 7, right: 9, fontSize: 11, color: 'rgba(165,180,252,0.45)', fontWeight: 700, transform: 'rotate(180deg)', display: 'block' }}>{value}</span>
    </div>
  );
};

export default PokerTable;