import React, { useState, useEffect } from 'react';
import CardDeck from './CardDeck';
import PokerTable from './PokerTable';
import RoomManager from './RoomManager';
import UserRegistration from './UserRegistration';

interface User {
  name: string;
  vote: string | null;
}

const PlanningPokerApp: React.FC = () => {
  // User states
  const [currentUser, setCurrentUser] = useState<string | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  
  // Game states
  const [isRevealed, setIsRevealed] = useState(false);
  const [animateReveal, setAnimateReveal] = useState(false);
  
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomId = params.get('room');
    
    if (roomId) {
    }
  }, []);
  
  // Handle user joining
  const handleJoin = (userName: string) => {
    setCurrentUser(userName);
    setUsers(prevUsers => [...prevUsers, { name: userName, vote: null }]);
  };
  
  // Handle user leaving
  const handleLeaveRoom = () => {
    if (!currentUser) return;
    
    setUsers(prevUsers => prevUsers.filter(user => user.name !== currentUser));
    setCurrentUser(null);
  };
  
  // Handle card selection
  const handleSelectCard = (value: string) => {
    if (!currentUser) return;
    
    setUsers(prevUsers => 
      prevUsers.map(user => 
        user.name === currentUser ? { ...user, vote: value } : user
      )
    );
  };
  
  const handleReveal = () => {
    setAnimateReveal(true);
    setTimeout(() => {
      setIsRevealed(true);
      setAnimateReveal(false);
    }, 500);
    
    const numericVotes = users
      .filter(user => user.vote !== null && user.vote !== '?' && !isNaN(Number(user.vote?.replace('½', '0.5'))))
      .map(user => Number(user.vote?.replace('½', '0.5')));
    
    if (numericVotes.length > 0) {
      const sum = numericVotes.reduce((acc, val) => acc + val, 0);
      const average = (sum / numericVotes.length).toFixed(1);
      
      console.log(`Estimated at ${average} points`);
    }
  };
  
  // Handle new round
  const handleNewRound = () => {
    setIsRevealed(false);
    setUsers(prevUsers => 
      prevUsers.map(user => ({ ...user, vote: null }))
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 to-indigo-900 py-8 text-white">
      <div className="container mx-auto px-4">
        {!currentUser ? (
          <div className="max-w-md mx-auto">
            <h1 className="text-4xl font-bold text-center mb-12 text-white drop-shadow-lg">
              Planning Poker
            </h1>
            <UserRegistration 
              onJoin={handleJoin} 
              existingUsers={users.map(u => u.name)} 
            />
          </div>
        ) : (
          <div className="space-y-8">
            <RoomManager 
              userName={currentUser} 
              onLeaveRoom={handleLeaveRoom} 
            />
            
            <div className="bg-blue-800/40 backdrop-blur-sm p-6 rounded-xl border border-blue-700/50 shadow-xl">
              <PokerTable 
                users={users} 
                currentUser={currentUser}
                isRevealed={isRevealed}
                animateReveal={animateReveal}
                onReveal={handleReveal}
              />
              
              {!isRevealed && (
                <CardDeck 
                  onSelectCard={handleSelectCard} 
                  disabled={isRevealed}
                />
              )}
              
              <div className="mt-8 flex justify-center">
                {!isRevealed && users.every(user => user.vote !== null) && users.length > 0 && (
                  <button
                    onClick={handleReveal}
                    className="px-8 py-3 bg-green-500 text-white rounded-lg font-bold shadow-lg 
                              hover:bg-green-600 hover:shadow-xl transform hover:-translate-y-1 
                              transition-all duration-200 flex items-center space-x-2"
                  >
                    <span>Reveal All Cards</span>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                      <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                    </svg>
                  </button>
                )}
                
                {isRevealed && (
                  <button
                    onClick={handleNewRound}
                    className="px-8 py-3 bg-blue-500 text-white rounded-lg font-bold shadow-lg 
                              hover:bg-blue-600 hover:shadow-xl transform hover:-translate-y-1 
                              transition-all duration-200 flex items-center space-x-2"
                  >
                    <span>New Round</span>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
                    </svg>
                  </button>
                )}
              </div>
              
              {isRevealed && users.length > 0 && (
                <div className="mt-8 bg-blue-700/50 backdrop-blur-sm rounded-lg p-6 shadow-lg border border-blue-600/50">
                  <h3 className="text-xl font-bold mb-4">Results Summary</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-blue-600/50 p-4 rounded-lg border border-blue-500/50">
                      <div className="text-sm text-blue-200">Average</div>
                      <div className="text-2xl font-bold">
                        {
                          (() => {
                            const numericVotes = users
                              .filter(user => user.vote !== null && user.vote !== '?' && !isNaN(Number(user.vote)))
                              .map(user => Number(user.vote));
                            
                            if (numericVotes.length === 0) return 'N/A';
                            
                            const sum = numericVotes.reduce((acc, val) => acc + val, 0);
                            return (sum / numericVotes.length).toFixed(1);
                          })()
                        }
                      </div>
                    </div>
                    
                    <div className="bg-blue-600/50 p-4 rounded-lg border border-blue-500/50">
                      <div className="text-sm text-blue-200">Mode</div>
                      <div className="text-2xl font-bold">
                        {
                          (() => {
                            const votes = users
                              .filter(user => user.vote !== null && user.vote !== '?')
                              .map(user => user.vote);
                            
                            if (votes.length === 0) return 'N/A';
                            
                            const voteCount: Record<string, number> = {};
                            let maxVote = votes[0];
                            let maxCount = 1;
                            
                            votes.forEach(vote => {
                              if (vote === null) return;
                              voteCount[vote] = (voteCount[vote] || 0) + 1;
                              if (voteCount[vote] > maxCount) {
                                maxVote = vote;
                                maxCount = voteCount[vote];
                              }
                            });
                            
                            return maxVote;
                          })()
                        }
                      </div>
                    </div>
                    
                    <div className="bg-blue-600/50 p-4 rounded-lg border border-blue-500/50">
                      <div className="text-sm text-blue-200">Low</div>
                      <div className="text-2xl font-bold">
                        {
                          (() => {
                            const numericVotes = users
                              .filter(user => user.vote !== null && user.vote !== '?' && !isNaN(Number(user.vote)))
                              .map(user => Number(user.vote));
                            
                            if (numericVotes.length === 0) return 'N/A';
                            
                            return Math.min(...numericVotes).toString();
                          })()
                        }
                      </div>
                    </div>
                    
                    <div className="bg-blue-600/50 p-4 rounded-lg border border-blue-500/50">
                      <div className="text-sm text-blue-200">High</div>
                      <div className="text-2xl font-bold">
                        {
                          (() => {
                            const numericVotes = users
                              .filter(user => user.vote !== null && user.vote !== '?' && !isNaN(Number(user.vote)))
                              .map(user => Number(user.vote));
                            
                            if (numericVotes.length === 0) return 'N/A';
                            
                            return Math.max(...numericVotes).toString();
                          })()
                        }
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PlanningPokerApp;