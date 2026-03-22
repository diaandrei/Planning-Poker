import React, { useState, useEffect, useCallback, useRef } from 'react';
import CardDeck from './CardDeck';
import PokerTable from './PokerTable';
import RoomManager from './RoomManager';
import UserRegistration from './UserRegistration';
import StarryBackground from './StarryBackground';
import { ConnectionStatus, Loading, ErrorMessage } from './LoadingAndError';
import { WebSocketClient } from '../services/websocket-client';
import axios from 'axios';

interface User {
  id: string;
  name: string;
  vote: string | null;
  joinedAt: number;
  lastUpdated: number;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3001/ws';

const PlanningPokerApp: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [roomId, setRoomId] = useState<string | null>(null);

  const [isRevealed, setIsRevealed] = useState(false);
  const [animateReveal, setAnimateReveal] = useState(false);
  const [copied, setCopied] = useState(false);

  const [isSelectingCard, setIsSelectingCard] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  const wsClientRef = useRef<WebSocketClient | null>(null);
  const isVotingRef = useRef(false);
  const currentUserRef = useRef<User | null>(null);
  const roomIdRef = useRef<string | null>(null);
  const isRevealedRef = useRef(false);
  const hasJoinedRef = useRef(false);
  const wsInitializedRef = useRef(false);

  useEffect(() => { currentUserRef.current = currentUser; }, [currentUser]);
  useEffect(() => { roomIdRef.current = roomId; }, [roomId]);
  useEffect(() => { isRevealedRef.current = isRevealed; }, [isRevealed]);

  useEffect(() => {
    hasJoinedRef.current = false;
  }, [roomId]);

  const sendJoin = useCallback((client: WebSocketClient) => {
    const user = currentUserRef.current;
    const room = roomIdRef.current;
    if (user && room && !hasJoinedRef.current) {
      hasJoinedRef.current = true;
      client.send('join', { roomId: room, user });
    }
  }, []);

  const connectWS = useCallback(() => {
    if (wsClientRef.current?.isConnected) return;

    if (wsClientRef.current) {
      wsClientRef.current.disconnect();
      wsClientRef.current = null;
    }

    const client = new WebSocketClient();
    wsClientRef.current = client;

    client.onMessage((data: any) => {
      switch (data.type) {
        case 'connected':
          setIsConnected(true);
          setConnectionError(null);
          hasJoinedRef.current = false;
          sendJoin(client);
          break;

        case 'joined':
          if (data.success && data.room) {
            const room = data.room;
            const usersList: User[] = Array.isArray(room.users)
              ? room.users
              : room.users ? Object.values(room.users) : [];
            setUsers(usersList);
            setIsRevealed(!!room.state?.isRevealed);
          } else {
            setApiError(data.error || 'Failed to join room');
          }
          break;

        case 'roomUpdated': {
          const room = data.data;
          if (!room || room.id !== roomIdRef.current) break;

          const newUsers: User[] = Array.isArray(room.users)
            ? room.users
            : room.users ? Object.values(room.users) : [];

          const newIsRevealed = !!room.isRevealed;

          setUsers(newUsers);
          setIsRevealed(newIsRevealed);

          if (newIsRevealed && !isRevealedRef.current) {
            setAnimateReveal(true);
            setTimeout(() => setAnimateReveal(false), 1000);
          }

          if (currentUserRef.current && !isVotingRef.current) {
            const updated = newUsers.find(u => u.id === currentUserRef.current!.id);
            if (updated && JSON.stringify(updated) !== JSON.stringify(currentUserRef.current)) {
              setCurrentUser(updated);
            }
          }
          break;
        }

        case 'error':
          setApiError(data.message || 'An error occurred');
          break;

        case 'pong':
          break;

        default:
          console.warn('[WS] Unknown message type:', data.type);
      }
    });

    const origConnect = client.connect.bind(client);
    (client as any).connect = (url: string) => {
      origConnect(url);
      const poll = setInterval(() => {
        const ws = (client as any).ws as WebSocket | null;
        if (ws) {
          clearInterval(poll);
          const origClose = ws.onclose;
          ws.onclose = (ev) => {
            setIsConnected(false);
            setConnectionError('Disconnected — reconnecting...');
            hasJoinedRef.current = false;
            if (origClose) (origClose as any)(ev);
          };
        }
      }, 50);
    };

    (client as any).connect(WS_URL);
  }, [sendJoin]);

  useEffect(() => {
    if (isConnected && currentUser && roomId && wsClientRef.current) {
      sendJoin(wsClientRef.current);
    }
  }, [isConnected, currentUser, roomId, sendJoin]);

  const testConnection = useCallback(async () => {
    try {
      await axios.get(`${API_BASE_URL}/api/test`);
      return true;
    } catch {
      setApiError('Could not connect to server. Please try again later.');
      return false;
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlRoomId = params.get('room');

    if (urlRoomId) {
      setRoomId(urlRoomId);

      const savedUserId = localStorage.getItem(`poker_user_id_${urlRoomId}`);
      if (savedUserId) {
        const savedUserData = localStorage.getItem(`poker_user_${savedUserId}`);
        if (savedUserData) {
          try {
            setCurrentUser(JSON.parse(savedUserData));
          } catch {
            localStorage.removeItem(`poker_user_${savedUserId}`);
            localStorage.removeItem(`poker_user_id_${urlRoomId}`);
          }
        } else {
          localStorage.removeItem(`poker_user_id_${urlRoomId}`);
        }
      }
    } else {
      setIsInitializing(false);
    }
  }, []);

  useEffect(() => {
    if (!roomId || wsInitializedRef.current) return;
    wsInitializedRef.current = true;

    const init = async () => {
      setIsInitializing(true);
      const ok = await testConnection();
      if (ok) connectWS();
      setIsInitializing(false);
    };

    init();

    return () => {
      wsInitializedRef.current = false;
    };
  }, [roomId, testConnection, connectWS]);

  // Persist user to localStorage
  useEffect(() => {
    if (currentUser && roomId) {
      localStorage.setItem(`poker_user_${currentUser.id}`, JSON.stringify(currentUser));
      localStorage.setItem(`poker_user_id_${roomId}`, currentUser.id);
    }
  }, [currentUser, roomId]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      wsClientRef.current?.disconnect();
      wsClientRef.current = null;
    };
  }, []);

  const generateId = () => Math.random().toString(36).substring(2, 15);

  const createRoom = useCallback(async () => {
    const newRoomId = generateId();
    setRoomId(newRoomId);
    const url = new URL(window.location.href);
    url.searchParams.set('room', newRoomId);
    window.history.replaceState({}, '', url.toString());
    return newRoomId;
  }, []);

  const handleJoin = useCallback(async (userName: string) => {
    try {
      setIsLoading(true);
      setApiError(null);

      const userId = generateId();
      const newUser: User = {
        id: userId,
        name: userName,
        vote: null,
        joinedAt: Date.now(),
        lastUpdated: Date.now(),
      };

      setCurrentUser(newUser);
      localStorage.setItem('planning_poker_username', userName);

      if (!roomId) {
        await createRoom();
      }

      if (!wsClientRef.current?.isConnected) {
        const ok = await testConnection();
        if (ok) connectWS();
      }

      setIsLoading(false);
    } catch {
      setApiError('Failed to join room. Please try again.');
      setCurrentUser(null);
      setIsLoading(false);
    }
  }, [roomId, createRoom, connectWS, testConnection]);

  const handleLeaveRoom = useCallback(() => {
    if (!currentUser || !roomId) return;
    if (!window.confirm('Are you sure you want to leave this room?')) return;

    wsClientRef.current?.send('leave', { roomId, userId: currentUser.id });
    wsClientRef.current?.disconnect();
    wsClientRef.current = null;
    wsInitializedRef.current = false;
    hasJoinedRef.current = false;

    localStorage.removeItem(`poker_user_${currentUser.id}`);
    localStorage.removeItem(`poker_user_id_${roomId}`);

    setCurrentUser(null);
    setUsers([]);
    setRoomId(null);
    setApiError(null);
    setIsConnected(false);
    setIsRevealed(false);
    setCopied(false);

    const url = new URL(window.location.href);
    url.searchParams.delete('room');
    window.history.replaceState({}, '', url.toString());
  }, [currentUser, roomId]);

  const handleSelectCard = useCallback((value: string) => {
    if (!currentUser || !roomId) return;
    if (isSelectingCard || isRevealed || !isConnected) return;
    if (isVotingRef.current) return;

    isVotingRef.current = true;
    setIsSelectingCard(true);

    const previousVote = currentUser.vote;
    setCurrentUser(prev => prev ? { ...prev, vote: value, lastUpdated: Date.now() } : null);

    const success = wsClientRef.current?.send('vote', {
      roomId,
      userId: currentUser.id,
      vote: value,
    });

    if (!success) {
      setApiError('Failed to submit vote. Connection issue?');
      setCurrentUser(prev => prev ? { ...prev, vote: previousVote } : null);
    }

    setTimeout(() => {
      isVotingRef.current = false;
      setIsSelectingCard(false);
    }, 500);
  }, [currentUser, roomId, isSelectingCard, isRevealed, isConnected]);

  const handleReveal = useCallback(() => {
    if (!roomId || !isConnected) return;

    setAnimateReveal(true);
    const success = wsClientRef.current?.send('revealCards', { roomId });

    if (!success) {
      setApiError('Failed to reveal cards. Connection issue?');
      setAnimateReveal(false);
    }

    setTimeout(() => setAnimateReveal(false), 1500);
  }, [roomId, isConnected]);

  const handleNewRound = useCallback(() => {
    if (!roomId || !isConnected) return;

    const success = wsClientRef.current?.send('newRound', { roomId });
    if (!success) {
      setApiError('Failed to start new round. Connection issue?');
    }
  }, [roomId, isConnected]);

  const copyRoomLink = useCallback(() => {
    if (!roomId) return;
    const link = `${window.location.origin}${window.location.pathname}?room=${roomId}`;
    navigator.clipboard.writeText(link)
      .then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); })
      .catch(() => setApiError('Could not copy link to clipboard.'));
  }, [roomId]);

  const renderError = () => {
    if (!apiError) return null;
    return (
      <div className="my-4">
        <ErrorMessage
          message={apiError}
          onRetry={() => {
            setApiError(null);
            if (!isConnected) connectWS();
          }}
        />
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-indigo-950 py-4 text-white relative overflow-hidden flex flex-col">
      <StarryBackground />

      <div className="container mx-auto px-4 relative z-10 flex-grow flex flex-col max-h-screen">
        {(isLoading || isInitializing) && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
            <Loading message={isInitializing ? 'Initializing...' : 'Loading...'} />
          </div>
        )}

        {!currentUser && !isInitializing && (
          <div className="max-w-md mx-auto my-auto">
            <h1 className="text-4xl font-bold text-center mb-12 text-white drop-shadow-lg">
              Planning Poker
            </h1>
            {renderError()}
            <UserRegistration
              onJoin={handleJoin}
              existingUsers={users.map(u => u.name)}
              roomId={roomId}
              disabled={isLoading}
            />
          </div>
        )}

        {currentUser && !isInitializing && (
          <div className="space-y-4 flex-grow flex flex-col overflow-hidden">
            <RoomManager
              userName={currentUser.name}
              roomId={roomId || ''}
              onLeaveRoom={handleLeaveRoom}
              onCopyLink={copyRoomLink}
              copied={copied}
            />

            {renderError()}

            <div className="bg-gray-900/50 backdrop-blur-sm p-4 rounded-xl border border-indigo-900/50 shadow-xl transition-all duration-500 hover:shadow-indigo-700/10 flex-grow flex flex-col overflow-hidden">
              <PokerTable
                users={users}
                currentUser={currentUser.id}
                isRevealed={isRevealed}
                animateReveal={animateReveal}
              />

              <div className="mt-auto pt-8 space-y-4">
                {!isRevealed && (
                  <CardDeck
                    onSelectCard={handleSelectCard}
                    disabled={isRevealed || isSelectingCard || isLoading || !isConnected}
                    selectedCard={currentUser.vote}
                  />
                )}

                <div className="mt-4 flex justify-center">
                  {!isRevealed && users.every(u => u.vote !== null) && users.length > 0 && (
                    <button
                      onClick={handleReveal}
                      disabled={isLoading || !isConnected}
                      className={`px-8 py-3 bg-emerald-600 text-white rounded-lg font-bold shadow-lg
                                hover:bg-emerald-700 hover:shadow-xl transform hover:-translate-y-1
                                transition-all duration-200 flex items-center space-x-2
                                ${isLoading || !isConnected ? 'opacity-70 cursor-not-allowed' : ''}`}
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
                      disabled={isLoading || !isConnected}
                      className={`px-8 py-3 bg-indigo-700 text-white rounded-lg font-bold shadow-lg
                                hover:bg-indigo-800 hover:shadow-xl transform hover:-translate-y-1
                                transition-all duration-200 flex items-center space-x-2
                                ${isLoading || !isConnected ? 'opacity-70 cursor-not-allowed' : ''}`}
                    >
                      <span>New Round</span>
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
                      </svg>
                    </button>
                  )}
                </div>

                {connectionError && (
                  <div className="mt-4 p-3 bg-red-600/20 border border-red-400/40 rounded-lg text-red-100 text-center">
                    <p>Connection error: {connectionError}</p>
                    <button
                      onClick={() => { setConnectionError(null); connectWS(); }}
                      className="mt-2 px-4 py-1 bg-red-500/30 hover:bg-red-500/50 rounded-md text-sm"
                    >
                      Retry Connection
                    </button>
                  </div>
                )}

                {isRevealed && users.length > 0 && (
                  <div className="mt-6 bg-indigo-900/30 backdrop-blur-sm rounded-lg p-4 shadow-lg border border-indigo-800/50 transition-all duration-500">
                    <h3 className="text-xl font-bold mb-4">Results Summary</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {(['Average', 'Lowest', 'Highest'] as const).map((label) => {
                        const numericVotes = users
                          .map(u => u.vote)
                          .filter((v): v is string => v !== null && v !== '?' && v !== '☕' && !isNaN(Number(v)))
                          .map(Number);
                        let value = 'N/A';
                        if (numericVotes.length > 0) {
                          if (label === 'Average') value = (numericVotes.reduce((a, b) => a + b, 0) / numericVotes.length).toFixed(1);
                          if (label === 'Lowest') value = Math.min(...numericVotes).toString();
                          if (label === 'Highest') value = Math.max(...numericVotes).toString();
                        }
                        return (
                          <div key={label} className="bg-indigo-800/40 p-4 rounded-lg border border-indigo-700/50 transform transition-all duration-300 hover:scale-105 hover:bg-indigo-800/50">
                            <div className="text-sm text-indigo-200">{label}</div>
                            <div className="text-2xl font-bold">{value}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="sticky bottom-0 left-0 right-0 z-20">
        <ConnectionStatus isConnected={isConnected} />
      </div>
    </div>
  );
};

export default PlanningPokerApp;