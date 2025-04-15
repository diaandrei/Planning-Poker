import React, { useState, useEffect } from 'react';

interface UserRegistrationProps {
  onJoin: (userName: string) => void;
  existingUsers: string[];
  roomId?: string | null;
  disabled?: boolean;
}

const UserRegistration: React.FC<UserRegistrationProps> = ({ 
  onJoin, 
  existingUsers, 
  roomId,
  disabled = false 
}) => {
  const [userName, setUserName] = useState('');
  const [error, setError] = useState('');
  const [isJoining, setIsJoining] = useState(false);
  
  const MAX_USERS = 11;
  
  useEffect(() => {
    const savedUserName = localStorage.getItem('planning_poker_username');
    if (savedUserName) {
      setUserName(savedUserName);
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (disabled) return;
    
    if (!userName.trim()) {
      setError('Please enter your name');
      return;
    }
    
    if (existingUsers.length >= MAX_USERS) {
      setError('Maximum number of users reached (11)');
      return;
    }
    
    if (existingUsers.includes(userName)) {
      setError('Name already taken');
      return;
    }
    
    localStorage.setItem('planning_poker_username', userName);
    
    setIsJoining(true);
    
    setTimeout(() => {
      onJoin(userName);
    }, 600);
  };

  return (
    <div className="w-full max-w-md mx-auto bg-gray-900/40 backdrop-blur-sm p-8 rounded-xl shadow-xl border border-indigo-900/50 transform transition-all duration-300 hover:shadow-indigo-700/10">
      <h2 className="text-2xl font-bold mb-6 text-center text-white">
        {roomId ? 'Join Planning Poker Room' : 'Create Planning Poker Room'}
      </h2>
      
      {existingUsers.length >= MAX_USERS ? (
        <div className="text-center text-red-300 mb-2">
          Maximum number of users reached (11)
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="text-indigo-200 mb-2 block">Your Name</label>
            <input
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              className={`w-full px-4 py-3 bg-gray-900/60 border border-indigo-800/70 rounded-lg focus:outline-none 
                        focus:ring-2 focus:ring-indigo-400 text-white placeholder-indigo-300/50 shadow-inner
                        transition-all duration-300 ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
              placeholder="Enter your name"
              maxLength={12}
              disabled={isJoining || disabled}
            />
            {error && (
              <p className="text-red-300 text-sm mt-2 flex items-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {error}
              </p>
            )}
          </div>
          
          <button
            type="submit"
            disabled={isJoining || disabled}
            className={`w-full bg-gradient-to-r from-indigo-700 to-violet-800 text-white py-3 px-4 
                      rounded-lg font-medium hover:from-indigo-800 hover:to-violet-900 
                      transition-all duration-300 shadow-lg hover:shadow-indigo-500/20
                      transform hover:-translate-y-1 flex items-center justify-center
                      ${(isJoining || disabled) ? 'opacity-70 cursor-not-allowed' : ''}`}
          >
            {isJoining ? (
              <>
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Joining...
              </>
            ) : (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd" />
                </svg>
                {roomId ? 'Join Room' : 'Create Room'}
              </>
            )}
          </button>
        </form>
      )}
      
      {existingUsers.length > 0 && (
        <div className="mt-6">
          <p className="text-sm text-indigo-300 mb-2">Current players ({existingUsers.length}/11):</p>
          <div className="flex flex-wrap gap-2">
            {existingUsers.map((user, index) => (
              <span key={index} className="inline-block bg-indigo-900/50 text-indigo-100 px-3 py-1 rounded-lg text-xs border border-indigo-800/50 transition-all duration-300 hover:bg-indigo-800/50 transform hover:scale-105">
                {user}
              </span>
            ))}
          </div>
        </div>
      )}
      
      {roomId && (
        <div className="mt-6 p-4 rounded-lg bg-indigo-900/30 border border-indigo-800/30">
          <p className="text-sm text-indigo-200 flex items-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            You&apos;re joining an existing room
          </p>
          <p className="mt-2 text-sm text-indigo-100 font-mono">
            Room ID: {roomId}
          </p>
        </div>
      )}
    </div>
  );
};

export default UserRegistration;