import React from 'react';

interface CardDeckProps {
  onSelectCard: (value: string) => void;
  disabled?: boolean;
  selectedCard: string | null;
}

const CARD_VALUES = ['1', '2', '3', '5', '8', '13', '20', '?', '☕'];
const CARD_W = 72;
const CARD_H = 100;

const CardDeck: React.FC<CardDeckProps> = ({ onSelectCard, disabled = false, selectedCard }) => {
  return (
    // Fixed total height — label + cards + status = always the same pixels
    <div className="flex-shrink-0" style={{ height: 168 }}>
      {/* Label — fixed height */}
      <div className="flex justify-center items-center mb-3" style={{ height: 24 }}>
        {selectedCard ? (
          <span className="text-sm font-medium text-indigo-200">
            Selected: <strong className="text-white text-base">{selectedCard}</strong>
            <span className="text-emerald-400 ml-2">✓</span>
          </span>
        ) : (
          <span className="text-xs text-indigo-400/60 font-medium tracking-widest uppercase">
            Pick your estimate
          </span>
        )}
      </div>

      {/* Cards row — fixed height */}
      <div className="flex flex-wrap justify-center gap-2.5" style={{ height: CARD_H }}>
        {CARD_VALUES.map((value) => {
          const isSelected = selectedCard === value;
          const isEmoji = value === '☕';

          return (
            <button
              key={value}
              onClick={() => !disabled && onSelectCard(value)}
              disabled={disabled}
              aria-pressed={isSelected}
              className="relative flex-shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
              style={{
                width: CARD_W,
                height: CARD_H,
                borderRadius: 12,
                border: isSelected
                  ? '2.5px solid rgba(129,140,248,0.95)'
                  : '1.5px solid rgba(99,102,241,0.3)',
                background: isSelected
                  ? 'linear-gradient(150deg, #4338ca 0%, #5b21b6 100%)'
                  : 'linear-gradient(150deg, rgba(22,20,60,0.95) 0%, rgba(45,40,110,0.75) 100%)',
                boxShadow: isSelected
                  ? '0 0 24px rgba(99,102,241,0.6), 0 8px 20px rgba(0,0,0,0.5)'
                  : '0 3px 12px rgba(0,0,0,0.4)',
                color: isSelected ? '#fff' : 'rgba(199,210,254,0.85)',
                fontSize: isEmoji ? 26 : (value.length > 2 ? 20 : 28),
                fontWeight: 800,
                cursor: disabled ? 'not-allowed' : 'pointer',
                opacity: disabled && !isSelected ? 0.4 : 1,
                // NO transform — zero layout shift
                transition: 'border-color 0.15s, background 0.15s, box-shadow 0.15s, opacity 0.15s',
              }}
            >
              {!isEmoji && (
                <>
                  <span style={{
                    position: 'absolute', top: 6, left: 8,
                    fontSize: 10, fontWeight: 700, lineHeight: 1,
                    color: isSelected ? 'rgba(255,255,255,0.45)' : 'rgba(99,102,241,0.38)',
                  }}>{value}</span>
                  <span style={{
                    position: 'absolute', bottom: 6, right: 8,
                    fontSize: 10, fontWeight: 700, lineHeight: 1,
                    color: isSelected ? 'rgba(255,255,255,0.45)' : 'rgba(99,102,241,0.38)',
                    transform: 'rotate(180deg)', display: 'block',
                  }}>{value}</span>
                </>
              )}

              {value}

              {isSelected && (
                <span style={{
                  position: 'absolute', top: -6, right: -6,
                  width: 16, height: 16, borderRadius: '50%',
                  background: '#818cf8',
                  border: '2.5px solid #0a0918',
                  boxShadow: '0 0 12px rgba(129,140,248,0.95)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 9, color: '#fff', fontWeight: 800,
                }}>✓</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Bottom spacer — keeps total height constant */}
      <div style={{ height: 20 }} />
    </div>
  );
};

export default CardDeck;