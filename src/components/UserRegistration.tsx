import React, { useState, useEffect } from 'react';

interface UserRegistrationProps {
  onJoin: (userName: string, asSpectator: boolean) => void;
  existingUsers: string[];
  roomId?: string | null;
  disabled?: boolean;
}

const UserRegistration: React.FC<UserRegistrationProps> = ({
  onJoin,
  existingUsers,
  roomId,
  disabled = false,
}) => {
  const [userName, setUserName] = useState('');
  const [error, setError] = useState('');
  const [isJoining, setIsJoining] = useState(false);
  const [joiningAs, setJoiningAs] = useState<'player' | 'spectator' | null>(null);

  const MAX_PLAYERS = 11;

  useEffect(() => {
    const saved = localStorage.getItem('planning_poker_username');
    if (saved) setUserName(saved);
  }, []);

  const validate = () => {
    if (!userName.trim()) { setError('Please enter your name'); return false; }
    if (existingUsers.includes(userName.trim())) { setError('Name already taken'); return false; }
    return true;
  };

  const handleJoin = (asSpectator: boolean) => {
    if (disabled || isJoining) return;
    if (!validate()) return;
    if (!asSpectator && existingUsers.length >= MAX_PLAYERS) {
      setError(`Room is full (${MAX_PLAYERS} players max). You can join as spectator.`);
      return;
    }
    localStorage.setItem('planning_poker_username', userName.trim());
    setIsJoining(true);
    setJoiningAs(asSpectator ? 'spectator' : 'player');
    setTimeout(() => onJoin(userName.trim(), asSpectator), 400);
  };

  const busy = isJoining || disabled;

  return (
    <div className="w-full max-w-md mx-auto bg-gray-900/40 backdrop-blur-sm p-8 rounded-xl shadow-xl border border-indigo-900/50">
      <h2 className="text-2xl font-bold mb-6 text-center text-white">
        {roomId ? 'Join Planning Poker Room' : 'Create Planning Poker Room'}
      </h2>

      <div className="space-y-5">
        {/* Name input */}
        <div>
          <label className="text-indigo-200 mb-2 block text-sm font-medium">Your Name</label>
          <input
            type="text"
            value={userName}
            onChange={e => { setUserName(e.target.value); setError(''); }}
            onKeyDown={e => e.key === 'Enter' && handleJoin(false)}
            className={`w-full px-4 py-3 bg-gray-900/60 border border-indigo-800/70 rounded-lg
                       focus:outline-none focus:ring-2 focus:ring-indigo-400 text-white
                       placeholder-indigo-300/50 transition-all duration-200
                       ${busy ? 'opacity-60 cursor-not-allowed' : ''}`}
            placeholder="Enter your name"
            maxLength={12}
            disabled={busy}
          />
          {error && (
            <p className="text-red-300 text-sm mt-2 flex items-center gap-1">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              {error}
            </p>
          )}
        </div>

        {/* Join as Player */}
        <button
          onClick={() => handleJoin(false)}
          disabled={busy}
          className={`w-full bg-gradient-to-r from-indigo-600 to-violet-700 text-white py-3 px-4
                     rounded-lg font-semibold hover:from-indigo-500 hover:to-violet-600
                     transition-all duration-200 shadow-lg flex items-center justify-center gap-2
                     ${busy ? 'opacity-60 cursor-not-allowed' : ''}`}
        >
          {isJoining && joiningAs === 'player' ? (
            <>
              <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
              Joining...
            </>
          ) : (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd" />
              </svg>
              {roomId ? 'Join as Player' : 'Create Room'}
            </>
          )}
        </button>

        {/* Spectate button — only shown when joining an existing room */}
        {roomId && (
          <button
            onClick={() => handleJoin(true)}
            disabled={busy}
            className={`w-full bg-gray-800/60 text-indigo-200 py-3 px-4
                       rounded-lg font-semibold border border-indigo-700/40
                       hover:bg-indigo-900/50 hover:text-white hover:border-indigo-500/60
                       transition-all duration-200 flex items-center justify-center gap-2
                       ${busy ? 'opacity-60 cursor-not-allowed' : ''}`}
          >
            {isJoining && joiningAs === 'spectator' ? (
              <>
                <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                </svg>
                Joining...
              </>
            ) : (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M10 12a2 2 0 100-4 2 2 0 000 4z"/>
                  <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd"/>
                </svg>
                Watch as Spectator
              </>
            )}
          </button>
        )}
      </div>

      {/* Current players */}
      {existingUsers.length > 0 && (
        <div className="mt-6">
          <p className="text-sm text-indigo-300 mb-2">Current players ({existingUsers.length}/{MAX_PLAYERS}):</p>
          <div className="flex flex-wrap gap-2">
            {existingUsers.map((u, i) => (
              <span key={i} className="bg-indigo-900/50 text-indigo-100 px-3 py-1 rounded-lg text-xs border border-indigo-800/50">
                {u}
              </span>
            ))}
          </div>
        </div>
      )}

      {roomId && (
        <div className="mt-5 p-3 rounded-lg bg-indigo-900/20 border border-indigo-800/30">
          <p className="text-xs text-indigo-300 font-mono">Room: {roomId}</p>
        </div>
      )}
    </div>
  );
};

export default UserRegistration;