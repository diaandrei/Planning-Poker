import React from 'react';

interface CardProps {
  value: string | null;
  userName: string;
  isRevealed: boolean;
  isSelected?: boolean;
  animateReveal?: boolean;
  onClick?: () => void;
}

const Card: React.FC<CardProps> = ({ 
  value, 
  userName, 
  isRevealed, 
  isSelected = false,
  animateReveal = false,
  onClick 
}) => {
  // Get user's initials
  const getInitials = (name: string) => {
    if (!name) return '';
    
    const parts = name.trim().split(' ');
    if (parts.length === 1) {
      return parts[0].substring(0, 2).toUpperCase();
    }
    
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const initials = getInitials(userName);
  
  // Card is face down unless revealed
  const isFaceDown = value !== null && !isRevealed;
  
  return (
    <div 
      className={`
        w-24 h-36 rounded-xl
        flex flex-col items-center justify-center
        transition-all duration-500
        ${isSelected 
          ? 'border-4 border-blue-400 shadow-blue-400/30 shadow-xl' 
          : 'border-2 border-blue-800/70 shadow-lg'
        }
        ${onClick ? 'cursor-pointer hover:shadow-xl hover:-translate-y-1' : ''}
        ${isFaceDown 
          ? 'bg-gradient-to-br from-indigo-600 to-blue-800 shadow-indigo-500/20' 
          : value === null 
            ? 'bg-gradient-to-br from-blue-900/70 to-indigo-900/70 backdrop-blur-sm border-dashed opacity-70' 
            : 'bg-gradient-to-br from-blue-700 to-indigo-900 backdrop-blur-sm'
        }
        ${animateReveal ? 'animate-flip-card' : ''}
        transform perspective-1000 backface-hidden
        before:absolute before:inset-1 before:rounded-lg before:content-[""] before:bg-gradient-to-br 
        ${isFaceDown 
          ? 'before:from-blue-500/10 before:to-indigo-500/5' 
          : 'before:from-white/10 before:to-transparent'
        }
      `}
      onClick={onClick}
      style={{ 
        transformStyle: 'preserve-3d',
        backfaceVisibility: 'hidden'
      }}
    >
      {/* Card design elements */}
      <div className="absolute inset-0 rounded-xl overflow-hidden p-2">
        <div className={`absolute top-1 left-1 rounded-md text-xs p-1 
            ${isFaceDown ? 'text-blue-300/70' : 'text-blue-300/80'}`}>
          {isFaceDown ? '?' : value || '?'}
        </div>
        <div className={`absolute bottom-1 right-1 rounded-md text-xs p-1 rotate-180 
            ${isFaceDown ? 'text-blue-300/70' : 'text-blue-300/80'}`}>
          {isFaceDown ? '?' : value || '?'}
        </div>
        
        {!isFaceDown && value !== null && (
          <div className="absolute -inset-1 bg-white/5 rounded-xl clip-design"></div>
        )}
      </div>
      
      {/* Card content */}
      <div className="relative flex flex-col items-center justify-center w-full h-full z-10">
        {value === null ? (
          <div className="text-blue-200/80 text-sm">Waiting...</div>
        ) : isFaceDown ? (
          <div className="text-white text-center">
            <div className="font-bold text-xl">{initials}</div>
            <div className="text-xs mt-1 text-blue-200/80">Card Selected</div>
          </div>
        ) : (
          <>
            <div className="text-blue-200/80 text-xs mb-1">{initials}</div>
            <div className="font-bold text-4xl text-white drop-shadow-glow">{value}</div>
          </>
        )}
      </div>
    </div>
  );
};

export default Card;