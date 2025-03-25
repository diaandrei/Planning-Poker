import React, { useState } from 'react';

interface UserRegistrationProps {
  onJoin: (userName: string) => void;
  existingUsers: string[];
}

const UserRegistration: React.FC<UserRegistrationProps> = ({ onJoin, existingUsers }) => {
  const [userName, setUserName] = useState('');
  const [error, setError] = useState('');
  
  const MAX_USERS = 14;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!userName.trim()) {
      setError('Please enter your name');
      return;
    }
    
    if (existingUsers.length >= MAX_USERS) {
      setError('Maximum number of users reached (14)');
      return;
    }
    
    if (existingUsers.includes(userName)) {
      setError('Name already taken');
      return;
    }
    
    onJoin(userName);
  };

  return (
    <div className="w-full max-w-md mx-auto bg-blue-800/40 backdrop-blur-sm p-8 rounded-xl shadow-xl border border-blue-700/50 relative overflow-hidden">
      {/* Background design elements */}
      <div className="absolute -top-10 -right-10 w-40 h-40 bg-blue-500/10 rounded-full blur-2xl"></div>
      <div className="absolute -bottom-8 -left-8 w-32 h-32 bg-indigo-500/10 rounded-full blur-xl"></div>
      
      <h2 className="text-2xl font-bold mb-6 text-center text-white drop-shadow-md">Join Planning Poker</h2>
      
      {existingUsers.length >= MAX_USERS ? (
        <div className="text-center text-red-300 mb-2">
          Maximum number of users reached (14)
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="text-blue-200 mb-2 block flex items-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
              </svg>
              Your Name
            </label>
            <div className="relative">
              <input
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                className="w-full px-4 py-3 bg-blue-900/50 border border-blue-700/70 rounded-lg focus:outline-none 
                          focus:ring-2 focus:ring-blue-400 text-white placeholder-blue-300/50 shadow-inner pl-10"
                placeholder="Enter your name"
                maxLength={12}
              />
              <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-blue-400">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
                </svg>
              </div>
            </div>
            {error && (
              <p className="text-red-300 text-sm mt-2 flex items-center bg-red-900/20 p-2 rounded-lg">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {error}
              </p>
            )}
          </div>
          
          <button
            type="submit"
            className="w-full bg-gradient-to-r from-blue-500 to-indigo-500 text-white py-3 px-4 
                      rounded-lg font-medium hover:from-blue-600 hover:to-indigo-600 
                      transition-all duration-200 shadow-lg hover:shadow-blue-500/20
                      transform hover:-translate-y-1 flex items-center justify-center
                      relative overflow-hidden group"
          >
            <div className="absolute inset-0 w-full h-full bg-white/20 transform -skew-x-12 -translate-x-full group-hover:translate-x-full transition-transform duration-700"></div>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 relative z-10" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd" />
            </svg>
            <span className="relative z-10 text-lg">Join Game</span>
          </button>
        </form>
      )}
      
      {existingUsers.length > 0 && (
        <div className="mt-8">
          <p className="text-sm text-blue-300 mb-2 flex items-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1" viewBox="0 0 20 20" fill="currentColor">
              <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
            </svg>
            Current players ({existingUsers.length}/{MAX_USERS})
          </p>
          <div className="flex flex-wrap gap-2 bg-blue-900/30 p-3 rounded-lg">
            {existingUsers.map((user, index) => {
              const colors = [
                'bg-blue-500', 'bg-purple-500', 'bg-green-500', 'bg-yellow-500',
                'bg-red-500', 'bg-pink-500', 'bg-indigo-500', 'bg-teal-500',
                'bg-orange-500', 'bg-cyan-500', 'bg-lime-500', 'bg-amber-500',
                'bg-emerald-500', 'bg-rose-500'
              ];
              const colorIndex = user.charCodeAt(0) % colors.length;
              const bgColor = colors[colorIndex];
              
              return (
                <div key={index} className="flex items-center">
                  <span className={`inline-flex items-center ${bgColor} text-white px-3 py-1 rounded-lg text-xs border border-white/20`}>
                    <span className="w-4 h-4 rounded-full bg-white/20 mr-1.5 flex items-center justify-center text-xs font-bold">
                      {user.charAt(0)}
                    </span>
                    {user}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default UserRegistration;