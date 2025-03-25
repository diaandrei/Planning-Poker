import React, { useState, useEffect } from 'react';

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
  const [isFlipping, setIsFlipping] = useState(false);
  const [showFront, setShowFront] = useState(!isRevealed);
  
  // Handle the animation when cards are revealed
  useEffect(() => {
    if (animateReveal) {
      setIsFlipping(true);
      const timer = setTimeout(() => {
        setShowFront(false);
        setIsFlipping(false);
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [animateReveal]);
  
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
  const isFaceDown = value !== null && !isRevealed && showFront;
  
  const [shine, setShine] = useState({ x: 0, y: 0, opacity: 0 });
  
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isSelected) return;
    
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    
    setShine({ x, y, opacity: 0.15 });
  };
  
  const handleMouseLeave = () => {
    setShine({ ...shine, opacity: 0 });
  };
  
  return (
    <div 
      className={`
        w-24 h-36 rounded-xl
        flex flex-col items-center justify-center
        border-2 shadow-lg
        transition-all duration-500
        ${isSelected ? 'border-indigo-400 shadow-indigo-400/20' : 'border-indigo-800/50 shadow-indigo-900/10'}
        ${onClick ? 'cursor-pointer hover:shadow-xl hover:-translate-y-1' : ''}
        ${isFaceDown ? 'bg-gradient-to-br from-indigo-600 to-violet-800' : 'bg-gradient-to-br from-gray-800 to-indigo-900 backdrop-blur-sm'}
        ${value === null ? 'border-dashed opacity-70' : 'border-solid'}
        ${isFlipping ? 'rotate-y-180' : ''}
        transform-gpu perspective-1000 backface-hidden
        relative overflow-hidden
      `}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ 
        perspective: '1000px',
        transformStyle: 'preserve-3d',
        backfaceVisibility: 'hidden',
      }}
    >
      {/* Card shine effect */}
      <div 
        className="absolute inset-0 bg-gradient-to-br from-white to-transparent rounded-xl transition-opacity duration-200 pointer-events-none"
        style={{
          opacity: shine.opacity,
          background: `radial-gradient(circle at ${shine.x}% ${shine.y}%, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0) 60%)`,
        }}
      ></div>
      
      {value === null ? (
        <div className="text-indigo-200/80 text-sm">Waiting...</div>
      ) : isFaceDown ? (
        <div className="text-white text-center">
          <div className="font-bold text-xl">{initials}</div>
          <div className="text-xs mt-1 text-indigo-200/80">Card Selected</div>
        </div>
      ) : (
        <>
          <div className="text-indigo-200/80 text-xs mb-1">{initials}</div>
          <div className="font-bold text-4xl text-white">{value}</div>
          {/* Card decorations */}
          <div className="absolute top-1 left-1 text-xs text-indigo-300/60">{value}</div>
          <div className="absolute bottom-1 right-1 text-xs text-indigo-300/60 rotate-180">{value}</div>
        </>
      )}
      
      {/* Selected indicator */}
      {isSelected && !isFaceDown && (
        <div className="absolute bottom-1 left-1/2 transform -translate-x-1/2 w-4 h-1 bg-indigo-400 rounded-full"></div>
      )}
    </div>
  );
};

export default Card;