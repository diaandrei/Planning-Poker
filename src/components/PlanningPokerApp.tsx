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

interface Room {
  id: string;
  users: User[];
  isRevealed: boolean;
  lastUpdated: string | number;
}

interface ApiResponse<T> {
  success?: boolean;
  message?: string;
  error?: string;
  [key: string]: unknown;
}

const API_BASE_URL = "http://localhost:3001";
const WS_URL = "ws://localhost:3001";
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
  const [apiError, setApiError] = useState<string | null>(null);

  const webSocketRef = useRef<WebSocket | null>(null);
  const isVotingRef = useRef(false);
  const pingIntervalRef = useRef<number | null>(null);

  const sendWebSocketMessage = useCallback((type: string, payload: any) => {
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
      console.log("WebSocket already connected, skipping connection");
      return;
    }

    try {
      setIsLoading(true);
      console.log(`Connecting to WebSocket at ${WS_URL}`);

      const socket = new WebSocket(WS_URL);

      socket.onopen = () => {
        console.log("WebSocket connected successfully");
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
          console.log("Received message:", data);

          switch (data.type) {
            case 'roomData':
            case 'roomUpdated':
              if (data.payload && data.payload.id === roomId) {
                const updatedRoom = data.payload;
                setUsers(updatedRoom.users || []);
                setIsRevealed(!!updatedRoom.isRevealed);
                if (currentUser) {
                  const updatedCurrentUser = updatedRoom.users?.find((u: User) => u.id === currentUser.id);
                  if (updatedCurrentUser && !isVotingRef.current && JSON.stringify(updatedCurrentUser) !== JSON.stringify(currentUser)) {
                    console.log("Updating current user from WebSocket message");
                    setCurrentUser(updatedCurrentUser);
                  }
                }
              }
              break;
            case 'error':
              console.error("WebSocket error:", data.message);
              setApiError(data.message);
              break;
            case 'pong':
              break;
            default:
              console.log("Unknown message type:", data.type);
          }
        } catch (error) {
          console.error("Error parsing WebSocket message:", error);
        }
      };

      socket.onclose = (event) => {
        console.log("WebSocket connection closed", event);
        setIsConnected(false);

        if (!event.wasClean) {
          setTimeout(() => {
            console.log("Attempting to reconnect WebSocket...");
            connectWebSocket();
          }, 3000);
        }
      };

      socket.onerror = (error) => {
        console.error("WebSocket error:", error);
        setConnectionError("Connection failed. Please try again later.");
        setIsConnected(false);
        setIsLoading(false);
      };
    } catch (error) {
      console.error("Error setting up WebSocket:", error);
      if (error instanceof Error) {
        setConnectionError(`Connection failed: ${error.message}`);
      } else {
        setConnectionError("Connection failed: Unknown error");
      }
      setIsConnected(false);
      setIsLoading(false);
    }
  }, [roomId, setupPingInterval, sendWebSocketMessage, WS_URL]);

  const testConnection = useCallback(async () => {
    try {
      setIsLoading(true);
      setApiError(null);

      const response = await axios.get(`${API_BASE_URL}/api/test`);
      console.log("Test response:", response.data);

      setIsLoading(false);
      return true;
    } catch (error) {
      console.error("Test error:", error);
      setApiError("Could not connect to server. Please try again later.");
      setIsLoading(false);
      return false;
    }
  }, [API_BASE_URL]); 

  // *** MODIFIED HERE: Removed currentUser dependency ***
  const fetchRoom = useCallback(async () => {
    if (!roomId) return;

    try {
      setIsLoading(true);
      console.log(`Workspaceing room data for ${roomId}`);

      const response = await axios.get(`${API_BASE_URL}/api/getRoom/${roomId}`);
      const room = response.data;

      if (room) {
        console.log("Room data received:", room);
        setIsRevealed(!!room.isRevealed);
        setUsers(room.users || []);

        if (currentUser) {
          const updatedCurrentUser = room.users?.find((u: User) => u.id === currentUser.id);
          if (updatedCurrentUser && !isVotingRef.current && JSON.stringify(updatedCurrentUser) !== JSON.stringify(currentUser)) {
            console.log("Updating current user from fetched room data");
            setCurrentUser(updatedCurrentUser);
          }
        }
      }

      setIsLoading(false);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        console.log(`Room ${roomId} not found on backend (normal for new room).`);
      } else {
        console.error("Error fetching room:", error);
        setApiError("Failed to load room data. Please try again.");
      }
      setIsLoading(false);
    }
  }, [roomId, API_BASE_URL]); 

  useEffect(() => {
    return () => {
      if (webSocketRef.current) {
        console.log("Closing WebSocket connection on unmount.");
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
      console.log("Room ID set or changed, initializing connection and fetching room data.");
      testConnection().then(success => {
        if (success) {
          connectWebSocket();
          fetchRoom(); 
        }
      });
    }
  }, [roomId, testConnection]); 

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlRoomId = params.get('room');

    if (urlRoomId) {
      if (roomId !== urlRoomId) {
         console.log(`Setting room ID from URL: ${urlRoomId}`);
         setRoomId(urlRoomId);
      }

      const savedUserId = localStorage.getItem(`poker_user_id_${urlRoomId}`);
      if (savedUserId) {
        const savedUserData = localStorage.getItem(`poker_user_${savedUserId}`);
        if (savedUserData) {
          try {
             const parsedUser = JSON.parse(savedUserData);
             if (!currentUser || JSON.stringify(currentUser) !== JSON.stringify(parsedUser)) {
                 console.log(`Setting current user from local storage: ${parsedUser.name}`);
                 setCurrentUser(parsedUser);
             }
          } catch (e) {
            console.error("Error parsing saved user data:", e);
            localStorage.removeItem(`poker_user_${savedUserId}`);
            localStorage.removeItem(`poker_user_id_${urlRoomId}`);
          }
        } else {
           localStorage.removeItem(`poker_user_id_${urlRoomId}`);
        }
      }
    }
  }, []); 

  useEffect(() => {
    if (currentUser && roomId) {
      console.log(`Saving user ${currentUser.id} for room ${roomId} to local storage.`);
      localStorage.setItem(`poker_user_${currentUser.id}`, JSON.stringify(currentUser));
      localStorage.setItem(`poker_user_id_${roomId}`, currentUser.id);
    }
  }, [currentUser, roomId]); 

  const generateId = () => {
    return Math.random().toString(36).substring(2, 15);
  };

  const createRoom = useCallback(async () => {
    const newRoomId = generateId();
    console.log(`Creating new room: ${newRoomId}`);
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
        console.log("No room ID found, creating a new one.");
        targetRoomId = await createRoom(); 
      } else {
         console.log(`Joining existing room ${targetRoomId} as ${userName}`);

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
    } catch (error) {
      console.error("Error joining room:", error);
      if (error instanceof Error) {
        setApiError(`Failed to join room: ${error.message}`);
      } else {
        setApiError("Failed to join room. Please try again.");
      }
      setCurrentUser(null); 
      setIsLoading(false);
    }

  }, [roomId, createRoom, connectWebSocket, isConnected, sendWebSocketMessage]);

  const handleLeaveRoom = useCallback(() => {
    if (!currentUser || !roomId) return;

    const leaveRoom = async () => {
      try {
        setIsLoading(true);
        console.log(`Leaving room ${roomId}`);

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
      } catch (error) {
        console.error("Error leaving room:", error);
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
       console.warn("Cannot vote: No current user or room ID.");
       return;
    }
    if (isSelectingCard || isRevealed || !isConnected) {
      console.warn("Cannot vote: Action in progress, cards revealed, or disconnected.");
      return;
    }

    isVotingRef.current = true;
    setIsSelectingCard(true);

    const updatedUser: User = {
      ...currentUser,
      vote: value,
      lastUpdated: Date.now()
    };
    setCurrentUser(updatedUser);
    setUsers(prevUsers =>
      prevUsers.map(user =>
        user.id === currentUser.id ? updatedUser : user
      )
    );

    const success = sendWebSocketMessage('vote', {
      roomId,
      userId: currentUser.id,
      vote: value
    });

    if (success) {
      console.log(`Vote ${value} sent successfully via WebSocket`);
    } else {
      console.error("Failed to send vote via WebSocket.");
      setApiError("Failed to submit vote. Connection issue?");
      setCurrentUser(prevUser => prevUser ? { ...prevUser, vote: currentUser.vote } : null);
      setUsers(prevUsers =>
        prevUsers.map(user =>
          user.id === currentUser.id ? { ...user, vote: currentUser.vote } : user 
        )
      );
    }

    setTimeout(() => {
      isVotingRef.current = false;
      setIsSelectingCard(false);
    }, 300); 

  }, [currentUser, roomId, isSelectingCard, isRevealed, isConnected, sendWebSocketMessage]);

  const handleReveal = useCallback(() => {
    if (!roomId || !isConnected) return;

    setAnimateReveal(true); 

    const success = sendWebSocketMessage('revealCards', { roomId });

    if (success) {
        console.log("Reveal cards message sent successfully.");
    } else {
        console.error("Failed to send reveal cards message.");
        setApiError("Failed to reveal cards. Connection issue?");
        setAnimateReveal(false);
    }

    setTimeout(() => {
      if (animateReveal) { 
        setAnimateReveal(false);
        console.warn("Resetting reveal animation via timeout (WS message might have been missed).");
      }
    }, 1500);

  }, [roomId, isConnected, sendWebSocketMessage, animateReveal]); 

  const handleNewRound = useCallback(() => {
    if (!roomId || !isConnected) return;

    setIsLoading(true); 

    const success = sendWebSocketMessage('newRound', { roomId });

     if (success) {
        console.log("New round message sent successfully.");
    } else {
        console.error("Failed to send new round message.");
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
    }).catch(err => {
       console.error('Failed to copy room link: ', err);
       setApiError("Could not copy link to clipboard.");
    });
  }, [roomId]);

  useEffect(() => {
    setApiError(null);
  }, [roomId, currentUser]); 

  const renderError = () => {
    if (!apiError) return null;

    return (
      <div className="my-4">
        <ErrorMessage
          message={apiError}
          onRetry={() => {
            setApiError(null);
            if (!isConnected) {
              console.log("Retrying connection...");
              connectWebSocket();
            } else if (roomId && currentUser) {
              console.log("Retrying fetch room data...");
              fetchRoom();
            } else {
               console.log("Retrying test connection...");
               testConnection();
            }
          }}
        />
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-indigo-950 py-8 text-white relative overflow-hidden flex flex-col">
      <StarryBackground />

      <div className="container mx-auto px-4 relative z-10 flex-grow flex flex-col">
        {isLoading && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
            <Loading message="Loading..." />
          </div>
        )}

        {!currentUser ? (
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
        ) : (
          <div className="space-y-8 flex-grow flex flex-col">
            <RoomManager
              userName={currentUser.name}
              roomId={roomId || ''} 
              onLeaveRoom={handleLeaveRoom}
              onCopyLink={copyRoomLink}
              copied={copied}
            />

            {renderError()}
            <div className="bg-gray-900/50 backdrop-blur-sm p-6 rounded-xl border border-indigo-900/50 shadow-xl transition-all duration-500 hover:shadow-indigo-700/10 flex-grow flex flex-col">
              <PokerTable
                users={users}
                currentUser={currentUser.id}
                isRevealed={isRevealed}
                animateReveal={animateReveal}
              />

              <div className="mt-auto pt-8">
                 {!isRevealed && (
                   <CardDeck
                     onSelectCard={handleSelectCard}
                     disabled={isRevealed || isSelectingCard || isLoading || !isConnected} 
                     selectedCard={currentUser.vote}
                   />
                 )}

                 <div className="mt-8 flex justify-center">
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
                   <div className="mt-8 bg-indigo-900/30 backdrop-blur-sm rounded-lg p-6 shadow-lg border border-indigo-800/50 transition-all duration-500">
                     <h3 className="text-xl font-bold mb-4">Results Summary</h3>
                     <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                       <div className="bg-indigo-800/40 p-4 rounded-lg border border-indigo-700/50 transform transition-all duration-300 hover:scale-105 hover:bg-indigo-800/50">
                         <div className="text-sm text-indigo-200">Average</div>
                         <div className="text-2xl font-bold">
                           {(() => {
                             const numericVotes = users
                               .map(user => user.vote)
                               .filter((vote): vote is string => vote !== null && vote !== '?' && !isNaN(Number(vote)))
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
                               .filter((vote): vote is string => vote !== null && vote !== '?' && !isNaN(Number(vote)))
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
                               .filter((vote): vote is string => vote !== null && vote !== '?' && !isNaN(Number(vote)))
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