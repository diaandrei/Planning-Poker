import React, { useState, useEffect, useCallback, useRef } from 'react';
import CardDeck from './CardDeck';
import PokerTable from './PokerTable';
import RoomManager from './RoomManager';
import UserRegistration from './UserRegistration';
import StarryBackground from './StarryBackground';
import { ConnectionStatus, Loading, ErrorMessage } from './LoadingAndError';
import axios from "axios";

interface User {
  id: string;
  name: string;
  vote: string | null;
  joinedAt: number;
  lastUpdated: number;
}

const API_BASE_URL = "https://planning-poker-server-h0axhjc3cydqf2cn.uksouth-01.azurewebsites.net";
const WS_URL = "wss://planning-poker-server-h0axhjc3cydqf2cn.uksouth-01.azurewebsites.net";
const PING_INTERVAL = 30000; 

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

  const webSocketRef = useRef<WebSocket | null>(null);
  const isVotingRef = useRef(false);
  const pingIntervalRef = useRef<number | null>(null);

  const sendWebSocketMessage = useCallback((type: string, payload: Record<string, unknown>) => {
    if (webSocketRef.current && webSocketRef.current.readyState === WebSocket.OPEN) {
      webSocketRef.current.send(JSON.stringify({
        type,
        payload
      }));
      return true;
    }
    return false;
  }, []); 

  const setupPingInterval = useCallback(() => {
    if (pingIntervalRef.current) {
      clearInterval(pingIntervalRef.current);
    }

    pingIntervalRef.current = window.setInterval(() => {
      if (isConnected) {
        sendWebSocketMessage('ping', {});
      }
    }, PING_INTERVAL);

    return () => {
      if (pingIntervalRef.current) {
        clearInterval(pingIntervalRef.current);
        pingIntervalRef.current = null;
      }
    };
  }, [isConnected, sendWebSocketMessage]);

  const connectWebSocket = useCallback(() => {
    if (webSocketRef.current?.readyState === WebSocket.OPEN) {
      return;
    }

    try {
      setIsLoading(true);

      const socket = new WebSocket(WS_URL);

      socket.onopen = () => {
        webSocketRef.current = socket;
        setIsConnected(true);
        setConnectionError(null);
        setIsLoading(false);

        if (currentUser && roomId) {
          sendWebSocketMessage('join', { roomId, user: currentUser });
        }

        setupPingInterval();
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          switch (data.type) {
            case 'roomData':
            case 'roomUpdated':
              if (data.payload && data.payload.id === roomId) {
                const updatedRoom = data.payload;
                
                const newIsRevealed = !!updatedRoom.isRevealed;
                
                setUsers(updatedRoom.users || []);
                setIsRevealed(newIsRevealed);
                
                if (newIsRevealed && !isRevealed) {
                  setAnimateReveal(true);
                  setTimeout(() => setAnimateReveal(false), 1000);
                }
                
                if (currentUser && !isVotingRef.current) {
                  const updatedCurrentUser = updatedRoom.users?.find((u: User) => u.id === currentUser.id);
                  if (updatedCurrentUser) {
                    const hasChanged = JSON.stringify(updatedCurrentUser) !== JSON.stringify(currentUser);
                    if (hasChanged) {
                      setCurrentUser(updatedCurrentUser);
                    }
                  }
                }
              }
              break;
            case 'error':
              setApiError(data.message);
              break;
            case 'pong':
              break;
            default:
              break;
          }
        } catch {
        }
      };

      socket.onclose = (event) => {
        setIsConnected(false);
        webSocketRef.current = null;

        if (!event.wasClean) {
          setTimeout(() => {
            if (!webSocketRef.current || webSocketRef.current.readyState !== WebSocket.OPEN) {
              connectWebSocket();
            }
          }, 3000);
        }
      };

      socket.onerror = () => {
        setConnectionError("Connection failed. Please try again later.");
        setIsConnected(false);
        setIsLoading(false);
      };
    } catch {
      setConnectionError("Connection failed: Unknown error");
      setIsConnected(false);
      setIsLoading(false);
    }
  }, [roomId, currentUser, isRevealed, setupPingInterval, sendWebSocketMessage]);

  const testConnection = useCallback(async () => {
    try {
      setIsLoading(true);
      setApiError(null);

      await axios.get(`${API_BASE_URL}/api/test`);
      setIsLoading(false);
      return true;
    } catch {
      setApiError("Could not connect to server. Please try again later.");
      setIsLoading(false);
      return false;
    }
  }, []); 

  const fetchRoom = useCallback(async () => {
    if (!roomId) return;

    try {
      setIsLoading(true);

      const response = await axios.get(`${API_BASE_URL}/api/getRoom/${roomId}`);
      const room = response.data;

      if (room) {
        setIsRevealed(!!room.isRevealed);
        setUsers(room.users || []);

        if (currentUser) {
          const updatedCurrentUser = room.users?.find((u: User) => u.id === currentUser.id);
          if (updatedCurrentUser && !isVotingRef.current && JSON.stringify(updatedCurrentUser) !== JSON.stringify(currentUser)) {
            setCurrentUser(updatedCurrentUser);
          }
        }
      }

      setIsLoading(false);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
      } else {
        setApiError("Failed to load room data. Please try again.");
      }
      setIsLoading(false);
    }
  }, [roomId, currentUser]); 

  useEffect(() => {
    return () => {
      if (webSocketRef.current) {
        webSocketRef.current.close();
        webSocketRef.current = null;
      }

      if (pingIntervalRef.current) {
        clearInterval(pingIntervalRef.current);
        pingIntervalRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (roomId) {
      const initializeRoom = async () => {
        setIsInitializing(true);
        const success = await testConnection();
        if (success) {
          connectWebSocket();
          await fetchRoom(); 
        }
        setIsInitializing(false);
      };
      initializeRoom();
    } else {
      setIsInitializing(false);
    }
  }, [roomId]);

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
             const parsedUser = JSON.parse(savedUserData);
             setCurrentUser(parsedUser);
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
    if (currentUser && roomId) {
      localStorage.setItem(`poker_user_${currentUser.id}`, JSON.stringify(currentUser));
      localStorage.setItem(`poker_user_id_${roomId}`, currentUser.id);
    }
  }, [currentUser, roomId]); 

  const generateId = () => {
    return Math.random().toString(36).substring(2, 15);
  };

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
        lastUpdated: Date.now()
      };

      setCurrentUser(newUser); 
      localStorage.setItem('planning_poker_username', userName);

      let targetRoomId = roomId;
      if (!targetRoomId) {
        targetRoomId = await createRoom(); 
      } else {
         if (isConnected && webSocketRef.current?.readyState === WebSocket.OPEN) {
             sendWebSocketMessage('join', {
                 roomId: targetRoomId,
                 user: newUser
             });
         } else {
             await connectWebSocket();
         }
      }

      setIsLoading(false);
    } catch {
      setApiError("Failed to join room. Please try again.");
      setCurrentUser(null); 
      setIsLoading(false);
    }

  }, [roomId, createRoom, connectWebSocket, isConnected, sendWebSocketMessage]);

  const handleLeaveRoom = useCallback(() => {
    if (!currentUser || !roomId) return;

    const leaveRoom = async () => {
      try {
        setIsLoading(true);

        sendWebSocketMessage('leave', {
          roomId,
          userId: currentUser.id
        });

        localStorage.removeItem(`poker_user_${currentUser.id}`);
        localStorage.removeItem(`poker_user_id_${roomId}`);

        if (webSocketRef.current) {
          webSocketRef.current.close(1000, "User leaving room");
          webSocketRef.current = null;
        }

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

        setIsLoading(false);
      } catch {
        setApiError("Failed to leave room. Please try refreshing the page.");
        setIsLoading(false);
      }
    };

    if (window.confirm("Are you sure you want to leave this room?")) {
      leaveRoom();
    }
  }, [currentUser, roomId, sendWebSocketMessage]);

  const handleSelectCard = useCallback((value: string) => {
    if (!currentUser || !roomId) {
       return;
    }
    if (isSelectingCard || isRevealed || !isConnected) {
      return;
    }

    if (isVotingRef.current) {
      return;
    }

    isVotingRef.current = true;
    setIsSelectingCard(true);

    setCurrentUser(prevUser => {
      if (!prevUser) return null;
      return {
        ...prevUser,
        vote: value,
        lastUpdated: Date.now()
      };
    });

    const success = sendWebSocketMessage('vote', {
      roomId,
      userId: currentUser.id,
      vote: value
    });

    if (!success) {
      setApiError("Failed to submit vote. Connection issue?");
      setCurrentUser(prevUser => {
        if (!prevUser) return null;
        return {
          ...prevUser,
          vote: currentUser.vote,
          lastUpdated: Date.now()
        };
      });
    }

    setTimeout(() => {
      isVotingRef.current = false;
      setIsSelectingCard(false);
    }, 500);

  }, [currentUser, roomId, isSelectingCard, isRevealed, isConnected, sendWebSocketMessage]);

  const handleReveal = useCallback(() => {
    if (!roomId || !isConnected) return;

    setAnimateReveal(true); 

    const success = sendWebSocketMessage('revealCards', { roomId });

    if (!success) {
        setApiError("Failed to reveal cards. Connection issue?");
        setAnimateReveal(false);
    }

    setTimeout(() => {
      setAnimateReveal(false);
    }, 1500);

  }, [roomId, isConnected, sendWebSocketMessage]); 

  const handleNewRound = useCallback(() => {
    if (!roomId || !isConnected) return;

    setIsLoading(true); 

    const success = sendWebSocketMessage('newRound', { roomId });

     if (!success) {
        setApiError("Failed to start new round. Connection issue?");
    }

    setIsLoading(false);

  }, [roomId, isConnected, sendWebSocketMessage]);

  const copyRoomLink = useCallback(() => {
    if (!roomId) return;

    const link = `${window.location.origin}${window.location.pathname}?room=${roomId}`;
    navigator.clipboard.writeText(link).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => {
       setApiError("Could not copy link to clipboard.");
    });
  }, [roomId]);

  const clearApiError = useCallback(() => {
    setApiError(null);
  }, []);

  useEffect(() => {
    if (roomId || currentUser) {
      const timer = setTimeout(() => {
        clearApiError();
      }, 100);
      
      return () => clearTimeout(timer);
    }
  }, [roomId, currentUser, clearApiError]); 

  const renderError = () => {
    if (!apiError) return null;

    return (
      <div className="my-4">
        <ErrorMessage
          message={apiError}
          onRetry={() => {
            setApiError(null);
            if (!isConnected) {
              connectWebSocket();
            } else if (roomId && currentUser) {
              fetchRoom();
            } else {
               testConnection();
            }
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
            <Loading message={isInitializing ? "Initializing..." : "Loading..."} />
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
                   {!isRevealed && users.every(user => user.vote !== null) && users.length > 0 && (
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
                       onClick={() => { setConnectionError(null); connectWebSocket(); }}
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
                       <div className="bg-indigo-800/40 p-4 rounded-lg border border-indigo-700/50 transform transition-all duration-300 hover:scale-105 hover:bg-indigo-800/50">
                         <div className="text-sm text-indigo-200">Average</div>
                         <div className="text-2xl font-bold">
                           {(() => {
                             const numericVotes = users
                               .map(user => user.vote)
                               .filter((vote): vote is string => vote !== null && vote !== '?' && vote !== '☕' && !isNaN(Number(vote)))
                               .map(Number);

                             if (numericVotes.length === 0) return 'N/A';
                             const sum = numericVotes.reduce((acc, val) => acc + val, 0);
                             return (sum / numericVotes.length).toFixed(1);
                           })()}
                         </div>
                       </div>
                        <div className="bg-indigo-800/40 p-4 rounded-lg border border-indigo-700/50 transform transition-all duration-300 hover:scale-105 hover:bg-indigo-800/50">
                         <div className="text-sm text-indigo-200">Lowest</div>
                         <div className="text-2xl font-bold">
                           {(() => {
                             const numericVotes = users
                               .map(user => user.vote)
                               .filter((vote): vote is string => vote !== null && vote !== '?' && vote !== '☕' && !isNaN(Number(vote)))
                               .map(Number);

                             if (numericVotes.length === 0) return 'N/A';
                             return Math.min(...numericVotes).toString();
                           })()}
                         </div>
                       </div>
                        <div className="bg-indigo-800/40 p-4 rounded-lg border border-indigo-700/50 transform transition-all duration-300 hover:scale-105 hover:bg-indigo-800/50">
                         <div className="text-sm text-indigo-200">Highest</div>
                         <div className="text-2xl font-bold">
                           {(() => {
                             const numericVotes = users
                               .map(user => user.vote)
                               .filter((vote): vote is string => vote !== null && vote !== '?' && vote !== '☕' && !isNaN(Number(vote)))
                               .map(Number);

                             if (numericVotes.length === 0) return 'N/A';
                             return Math.max(...numericVotes).toString();
                           })()}
                         </div>
                       </div>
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