import React from 'react';
import Card from './Card';

interface User {
  name: string;
  vote: string | null;
}

interface PokerTableProps {
  users: User[];
  currentUser: string;
  isRevealed: boolean;
  animateReveal?: boolean;
  onReveal?: () => void;
}

const PokerTable: React.FC<PokerTableProps> = ({ 
  users, 
  currentUser,
  isRevealed,
  animateReveal = false,
  onReveal
}) => {
  const calculateAverage = () => {
    if (!isRevealed) return null;
    
    const numericVotes = users
      .filter(user => user.vote !== null && user.vote !== '?' && !isNaN(Number(user.vote)))
      .map(user => Number(user.vote));
    
    if (numericVotes.length === 0) return 'N/A';
    
    const sum = numericVotes.reduce((acc, val) => acc + val, 0);
    return (sum / numericVotes.length).toFixed(1);
  };
  
  const allVoted = users.every(user => user.vote !== null);
  const average = calculateAverage();
  
  return (
    <div className="rounded-xl overflow-hidden">
      <div className="mb-6 flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white">Planning Poker</h2>
        
        <div className="flex items-center gap-4">
          {isRevealed && average !== null && (
            <div className="text-lg">
              <span className="text-blue-200">Average:</span> 
              <span className="font-bold ml-1 text-white">{average}</span>
            </div>
          )}
          
          {allVoted && !isRevealed && (
            <div className="flex items-center text-blue-200 animate-pulse">
              <span>All votes are in!</span>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 ml-2" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            </div>
          )}
        </div>
      </div>
      
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6 justify-items-center">
        {users.map((user, index) => (
          <div key={index} className="flex flex-col items-center transition-all duration-300 hover:scale-105">
            <Card 
              value={user.vote} 
              userName={user.name}
              isRevealed={isRevealed}
              isSelected={user.name === currentUser}
              animateReveal={animateReveal}
            />
            <div className="mt-3 text-center">
              <div className="font-medium text-blue-100 truncate w-24">{user.name}</div>
              {user.name === currentUser && (
                <span className="text-xs text-blue-300">(You)</span>
              )}
            </div>
            
            {!isRevealed && user.vote !== null && user.name === currentUser && onReveal && (
              <button
                onClick={onReveal}
                className="mt-2 px-3 py-1 bg-green-500 text-white text-xs rounded-lg 
                          hover:bg-green-600 transition-all duration-200 flex items-center space-x-1"
              >
                <span>Reveal</span>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                  <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                </svg>
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default PokerTable;