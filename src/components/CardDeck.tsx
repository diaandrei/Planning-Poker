import React, { useState } from 'react';

interface CardDeckProps {
  onSelectCard: (value: string) => void;
  disabled?: boolean;
}

const CardDeck: React.FC<CardDeckProps> = ({ onSelectCard, disabled = false }) => {
  const [selectedCard, setSelectedCard] = useState<string | null>(null);
  
  // Standard Fibonacci sequence used in planning poker
  const cardValues = ['0', '1', '2', '3', '5', '8', '13', '20', '40', '?'];
  
  const handleCardClick = (value: string) => {
    if (disabled) return;
    
    setSelectedCard(value);
    onSelectCard(value);
  };
  
  return (
    <div className="mt-10 relative z-20">
      <h3 className="text-center text-blue-200 mb-4 font-medium text-lg">Select your estimate</h3>
      <div className="relative flex flex-wrap justify-center gap-3 p-2 max-w-3xl mx-auto deck-container">
        {/* Card spread effect */}
        <div className="absolute inset-0 bg-black/10 rounded-xl -z-10 shadow-inner"></div>
        
        {cardValues.map((value, index) => (
          <button
            key={value}
            className={`
              relative w-16 h-16 rounded-lg flex items-center justify-center font-bold
              transition-all duration-300 text-lg shadow-lg
              ${selectedCard === value 
                ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-blue-400/50 scale-110 border-2 border-blue-300/50 z-10' 
                : 'bg-gradient-to-r from-blue-700/80 to-indigo-800/80 text-blue-100 border border-blue-600/50 hover:scale-105 transform hover:-translate-y-1'}
              ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:shadow-blue-300/20 cursor-pointer'}
              group overflow-hidden
            `}
            onClick={() => handleCardClick(value)}
            disabled={disabled}
            style={{
              transform: `rotate(${(index - cardValues.length / 2) * 1.5}deg)`,
            }}
          >
            {/* Card shine effect */}
            <div className="absolute inset-0 opacity-0 group-hover:opacity-30 bg-gradient-to-tr from-transparent via-white to-transparent -translate-x-full group-hover:translate-x-full transition-all duration-700"></div>
            
            {/* Card value */}
            <span className="relative z-10 text-2xl drop-shadow-sm">{value}</span>
          </button>
        ))}
      </div>
      <div className="text-center mt-6 text-blue-200/80 text-sm bg-blue-800/30 py-2 px-4 rounded-xl inline-block mx-auto">
        {selectedCard ? (
          <span className="flex items-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1 text-green-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            You selected: <span className="font-bold ml-1">{selectedCard}</span>
          </span>
        ) : (
          <span>Select a card to vote</span>
        )}
      </div>
    </div>
  );
};

export default CardDeck;