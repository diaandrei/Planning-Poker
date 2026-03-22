import React from 'react';

interface RoomManagerProps {
  userName: string;
  roomId: string;
  onLeaveRoom: () => void;
  onCopyLink: () => void;
  copied: boolean;
  isSpectator?: boolean;
  onToggleRole?: () => void;
  isTogglingRole?: boolean;
}

const RoomManager: React.FC<RoomManagerProps> = ({
  userName,
  roomId,
  onLeaveRoom,
  onCopyLink,
  copied,
  isSpectator = false,
  onToggleRole,
  isTogglingRole = false,
}) => {
  return (
    <div className="bg-gray-900/40 backdrop-blur-sm rounded-xl p-4 shadow-lg border border-indigo-900/50">
      <div className="flex justify-between items-center">
        {/* Left: room info */}
        <div>
          <h3 className="text-lg font-semibold text-white flex items-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-indigo-300" viewBox="0 0 20 20" fill="currentColor">
              <path d="M13 7H7v6h6V7z" />
              <path fillRule="evenodd" d="M7 2a1 1 0 012 0v1h2V2a1 1 0 112 0v1h2a2 2 0 012 2v2h1a1 1 0 110 2h-1v2h1a1 1 0 110 2h-1v2a2 2 0 01-2 2h-2v1a1 1 0 11-2 0v-1H9v1a1 1 0 11-2 0v-1H5a2 2 0 01-2-2v-2H2a1 1 0 110-2h1V9H2a1 1 0 010-2h1V5a2 2 0 012-2h2V2zM5 5h10v10H5V5z" clipRule="evenodd" />
            </svg>
            Room: <span className="ml-1 text-indigo-200 font-mono">{roomId.substring(0, 8)}</span>
          </h3>
          <p className="text-sm text-indigo-300 mt-1 flex items-center gap-2">
            Logged in as: <span className="font-medium text-indigo-100">{userName}</span>
            {isSpectator && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-900/60 border border-indigo-700/50 text-indigo-300 text-xs">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M10 12a2 2 0 100-4 2 2 0 000 4z"/>
                  <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd"/>
                </svg>
                Spectator
              </span>
            )}
          </p>
        </div>

        {/* Right: action buttons */}
        <div className="flex gap-3 items-center">

          {/* Spectate / Join as Player toggle — left of Support */}
          {onToggleRole && (
            <button
              onClick={onToggleRole}
              disabled={isTogglingRole}
              className={`
                px-4 py-2 rounded-lg border text-sm shadow-lg flex items-center gap-1.5
                transition-all duration-200 transform hover:scale-105
                disabled:opacity-50 disabled:cursor-not-allowed
                ${isSpectator
                  ? 'bg-indigo-700/70 text-indigo-100 border-indigo-600/60 hover:bg-indigo-600/80'
                  : 'bg-gray-800/50 text-indigo-300 border-indigo-800/40 hover:bg-indigo-900/60 hover:text-indigo-100'
                }
              `}
            >
              {isSpectator ? (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd" />
                  </svg>
                  Join as Player
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M10 12a2 2 0 100-4 2 2 0 000 4z"/>
                    <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd"/>
                  </svg>
                  Spectate
                </>
              )}
            </button>
          )}

          {/* Support */}
          <a
            href="https://buymeacoffee.com/andreid"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 bg-purple-900/60 text-purple-100 rounded-lg border border-purple-800/50
                      hover:bg-purple-800/80 transition-all duration-200 text-sm
                      shadow-lg flex items-center transform hover:scale-105 group"
            title="Support the Developer"
          >
            <svg className="h-4 w-4 mr-1 group-hover:animate-bounce" viewBox="0 0 24 24" fill="currentColor">
              <path d="M20.216 6.415l-.132-.666c-.119-.598-.388-1.163-.766-1.68a4.178 4.178 0 0 0-1.348-1.166c-.538-.288-1.122-.461-1.732-.461-.92 0-1.797.353-2.437 1.051-.64-.698-1.517-1.051-2.437-1.051-.61 0-1.194.173-1.732.461a4.178 4.178 0 0 0-1.348 1.166 4.6 4.6 0 0 0-.766 1.68l-.132.666a75.88 75.88 0 0 0 0 11.17l.132.666c.119.598.388 1.163.766 1.68.347.517.798.95 1.348 1.166.538.288 1.122.461 1.732.461.92 0 1.797-.353 2.437-1.051.64.698 1.517 1.051 2.437 1.051.61 0 1.194-.173 1.732-.461a4.178 4.178 0 0 0 1.348-1.166c.378-.517.647-1.082.766-1.68l.132-.666a75.88 75.88 0 0 0 0-11.17zM12 18.318c-.949-.318-1.944-.71-2.982-1.234-1.038-.524-2.07-1.15-3.096-1.896a15.51 15.51 0 0 1-2.982-2.727A8.918 8.918 0 0 1 1.7 9.5c0-.9.2-1.764.589-2.539a6.505 6.505 0 0 1 1.651-2.022c.7-.582 1.545-.964 2.46-1.11a6.257 6.257 0 0 1 2.7.164c.9.246 1.738.7 2.438 1.32a6.257 6.257 0 0 1 2.438-1.32 6.257 6.257 0 0 1 2.7-.164c.915.146 1.76.528 2.46 1.11a6.505 6.505 0 0 1 1.651 2.022c.389.775.589 1.639.589 2.539 0 1.068-.35 2.074-1.04 2.961a15.51 15.51 0 0 1-2.982 2.727c-1.026.746-2.058 1.372-3.096 1.896C13.944 17.608 12.949 18 12 18.318z"/>
            </svg>
            ☕ Support
          </a>

          {/* Copy link */}
          <button
            onClick={onCopyLink}
            className="px-4 py-2 bg-indigo-900/60 text-indigo-100 rounded-lg border border-indigo-800/50
                      hover:bg-indigo-800/80 transition-all duration-200 text-sm
                      shadow-lg flex items-center transform hover:scale-105"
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

          {/* Leave */}
          <button
            onClick={onLeaveRoom}
            className="px-4 py-2 bg-red-800/30 text-red-100 rounded-lg border border-red-700/30
                      hover:bg-red-700/40 transition-all duration-200 text-sm shadow-lg
                      flex items-center transform hover:scale-105"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M3 3a1 1 0 00-1 1v12a1 1 0 001 1h12a1 1 0 001-1V7.414l-5-5H3zm4.293 10.293a1 1 0 001.414 1.414L10 13.414l1.293 1.293a1 1 0 001.414-1.414L11.414 12l1.293-1.293a1 1 0 00-1.414-1.414L10 10.586 8.707 9.293a1 1 0 00-1.414 1.414L8.586 12l-1.293 1.293z" clipRule="evenodd" />
            </svg>
            Leave Room
          </button>
        </div>
      </div>
    </div>
  );
};

export default RoomManager;