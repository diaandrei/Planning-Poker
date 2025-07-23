import React from 'react';
import Card from './Card';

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

const PokerTable: React.FC<PokerTableProps> = ({ 
  users, 
  currentUser,
  isRevealed,
  animateReveal = false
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

  const getOvalPositions = (userCount: number) => {
    return Array.from({ length: userCount }).map((_, index) => {
      const angle = (index / userCount) * Math.PI * 2;
      
      const a = window.innerWidth < 768 ? 180 : window.innerWidth < 1200 ? 210 : 260; 
      const b = window.innerWidth < 768 ? 115 : window.innerWidth < 1200 ? 135 : 160; 
      
      const x = Math.sin(angle) * a;
      const y = Math.cos(angle) * b;
      
      return { x, y };
    });
  };
  
  const positions = getOvalPositions(users.length);

  const getTableDimensions = () => {
    if (window.innerWidth < 768) {
      return { width: '400px', height: '260px' };
    } else if (window.innerWidth < 1200) {
      return { width: '480px', height: '300px' };
    } else {
      return { width: '560px', height: '360px' };
    }
  };
  
  const { width: tableWidth, height: tableHeight } = getTableDimensions();
  
  const getMinHeight = () => {
    if (window.innerWidth < 768) {
      return '350px'; 
    } else if (window.innerWidth < 1200) {
      return '370px';
    } else {
      return '420px';
    }
  };
  
  return (
    <div className="rounded-xl overflow-visible flex-1 flex flex-col">
      <div className="mb-3 sm:mb-4 lg:mb-6 flex flex-col sm:flex-row justify-between items-center gap-2 flex-shrink-0">
        <h2 className="text-xl sm:text-2xl font-bold text-white">Planning Poker</h2>
        
        <div className="flex items-center gap-4">
          {isRevealed && average !== null && (
            <div className="text-sm sm:text-lg">
              <span className="text-indigo-200">Average:</span> 
              <span className="font-bold ml-1 text-white">{average}</span>
            </div>
          )}
          
          {allVoted && !isRevealed && (
            <div className="flex items-center text-indigo-200 text-sm sm:text-base">
              <span>All votes are in!</span>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5 ml-2" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            </div>
          )}
        </div>
      </div>
      
      <div 
        className="relative mx-auto flex-1 flex items-center justify-center px-4 py-2" 
        style={{ minHeight: users.length > 0 ? getMinHeight() : '180px' }}
      >
        <div 
          className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-indigo-800/50"
          style={{ 
            width: tableWidth,
            height: tableHeight,
            background: 'radial-gradient(ellipse, rgba(49, 46, 129, 0.3) 0%, rgba(67, 56, 202, 0.2) 70%, rgba(79, 70, 229, 0.1) 100%)',
            boxShadow: '0 0 40px rgba(67, 56, 202, 0.15)',
            borderRadius: '50%'
          }}
        />
        
        {users.map((user, index) => {
          const position = positions[index];
          
          return (
            <div
              key={user.id}
              className="absolute transform -translate-x-1/2 -translate-y-1/2 transition-all duration-500"
              style={{
                top: `calc(50% + ${position.y}px)`,
                left: `calc(50% + ${position.x}px)`,
                zIndex: user.id === currentUser ? 10 : 1
              }}
            >
              <div className="flex flex-col items-center">
                <Card 
                  value={user.vote} 
                  userName={user.name}
                  isRevealed={isRevealed}
                  isSelected={user.id === currentUser}
                  animateReveal={animateReveal}
                />
                <div className="mt-2 text-center min-h-[3rem]">
                  <div className="font-medium text-indigo-100 truncate w-24">{user.name}</div>
                  {user.id === currentUser && (
                    <div className="text-xs text-indigo-300 h-5">(You)</div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        
        {users.length === 0 && (
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center text-indigo-200">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto mb-4 opacity-70" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            <p>No players have joined yet.</p>
            <p className="mt-2">Share the link to invite others to this room!</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default PokerTable;