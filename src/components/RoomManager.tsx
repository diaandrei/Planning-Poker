import React, { useState } from 'react';

interface RoomManagerProps {
  userName: string;
  onLeaveRoom: () => void;
}

const RoomManager: React.FC<RoomManagerProps> = ({ userName, onLeaveRoom }) => {
  const [roomId] = useState(`room-${Math.random().toString(36).substring(2, 8)}`);
  const [copied, setCopied] = useState(false);
  
  const copyRoomLink = () => {
    const link = `${window.location.origin}?room=${roomId}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    
    setTimeout(() => {
      setCopied(false);
    }, 2000);
  };
  
  return (
    <div className="bg-blue-800/40 backdrop-blur-sm rounded-xl p-4 shadow-lg border border-blue-700/50">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-semibold text-white flex items-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-blue-300" viewBox="0 0 20 20" fill="currentColor">
              <path d="M13 7H7v6h6V7z" />
              <path fillRule="evenodd" d="M7 2a1 1 0 012 0v1h2V2a1 1 0 112 0v1h2a2 2 0 012 2v2h1a1 1 0 110 2h-1v2h1a1 1 0 110 2h-1v2a2 2 0 01-2 2h-2v1a1 1 0 11-2 0v-1H9v1a1 1 0 11-2 0v-1H5a2 2 0 01-2-2v-2H2a1 1 0 110-2h1V9H2a1 1 0 010-2h1V5a2 2 0 012-2h2V2zM5 5h10v10H5V5z" clipRule="evenodd" />
            </svg>
            Room: <span className="ml-1 text-blue-200">{roomId}</span>
          </h3>
          <p className="text-sm text-blue-300 mt-1">
            Logged in as: <span className="font-medium text-blue-100">{userName}</span>
          </p>
        </div>
        
        <div className="flex gap-3">
          <button
            onClick={copyRoomLink}
            className="px-4 py-2 bg-blue-700/60 text-blue-100 rounded-lg border border-blue-600/50 
                      hover:bg-blue-600/80 transition-all duration-200 text-sm 
                      shadow-lg flex items-center"
          >
            {copied ? (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                Copied!
              </>
            ) : (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" />
                  <path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z" />
                </svg>
                Copy Invite Link
              </>
            )}
          </button>
          
          <button
            onClick={onLeaveRoom}
            className="px-4 py-2 bg-red-500/30 text-red-100 rounded-lg border border-red-500/30 
                      hover:bg-red-500/50 transition-all duration-200 text-sm shadow-lg
                      flex items-center"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M3 3a1 1 0 00-1 1v12a1 1 0 001 1h12a1 1 0 001-1V7.414L11.414 3H3zm7 2a1 1 0 10-2 0v4H4a1 1 0 100 2h4v4a1 1 0 102 0v-4h4a1 1 0 100-2h-4V5z" clipRule="evenodd" transform="rotate(45 10 10)" />
            </svg>
            Leave Room
          </button>
        </div>
      </div>
    </div>
  );
};

export default RoomManager;