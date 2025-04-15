import React from 'react';

interface CardDeckProps {
  onSelectCard: (value: string) => void;
  disabled?: boolean;
  selectedCard: string | null;
}

const CardDeck: React.FC<CardDeckProps> = ({ onSelectCard, disabled = false, selectedCard }) => {
  const cardValues = ['0', '1', '2', '3', '5', '8', '13', '20', '40', '100', '?'];
  
  const handleCardClick = (value: string) => {
    if (disabled) return;
    onSelectCard(value);
  };
  
  return (
    <div className="mt-10 mb-6">
      <h3 className="text-center text-indigo-200 mb-6 font-medium text-lg">Select your estimate</h3>
      <div className="flex flex-wrap justify-center gap-4 p-3">
        {cardValues.map((value) => (
          <button
            key={value}
            className={`
              w-16 h-16 rounded-lg flex items-center justify-center font-bold
              transition-all duration-300 text-xl shadow-lg transform-gpu
              ${selectedCard === value 
                ? 'bg-gradient-to-br from-indigo-600 to-violet-700 text-white scale-110 border-2 border-indigo-400/50' 
                : 'bg-gradient-to-br from-gray-800 to-indigo-900 text-indigo-100 border border-indigo-700/50 hover:scale-105'}
              ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:shadow-indigo-500/20 cursor-pointer'}
            `}
            onClick={() => handleCardClick(value)}
            disabled={disabled}
          >
            {value}
          </button>
        ))}
      </div>
      <div className="text-center mt-6 text-indigo-200/90 text-sm h-6">
        {selectedCard ? `You selected: ${selectedCard}` : 'Click a card to vote'}
      </div>
    </div>
  );
};

export default CardDeck;