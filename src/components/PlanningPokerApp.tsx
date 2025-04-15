import React, { useState, useEffect, useCallback, useRef } from 'react';
import CardDeck from './CardDeck';
import PokerTable from './PokerTable';
import RoomManager from './RoomManager';
import UserRegistration from './UserRegistration';
import StarryBackground from './StarryBackground';
import { ConnectionStatus, Loading, ErrorMessage } from './LoadingAndError';
import * as signalR from "@microsoft/signalr";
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

const API_URL = "https://planning-poker-functions.azurewebsites.net/api";
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000;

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
  
  const connectionRef = useRef<signalR.HubConnection | null>(null);
  const isVotingRef = useRef(false);
  const retryCountRef = useRef(0);
  
  const callApiWithRetry = useCallback(async <T,>(method: 'get' | 'post', endpoint: string, data?: Record<string, unknown>): Promise<T> => {
    retryCountRef.current = 0;
    
    const attemptApiCall = async (): Promise<T> => {
      try {
        let response;
        if (method === 'get') {
          response = await axios.get<T>(`${API_URL}/${endpoint}`);
        } else {
          response = await axios.post<T>(`${API_URL}/${endpoint}`, data, {
            headers: { 'Content-Type': 'application/json' }
          });
        }
        retryCountRef.current = 0;
        return response.data;
      } catch (error) {
        if (axios.isAxiosError(error)) {
          console.error(`API error (${endpoint}):`, {
            status: error.response?.status,
            data: error.response?.data,
            message: error.message
          });
          
          if (error.response?.status === 404) {
            throw error;
          }
          
          if (retryCountRef.current < MAX_RETRIES) {
            retryCountRef.current++;
            const delay = RETRY_DELAY * Math.pow(2, retryCountRef.current - 1);
            console.log(`Retrying API call (${retryCountRef.current}/${MAX_RETRIES}) after ${delay}ms`);
            await new Promise(resolve => setTimeout(resolve, delay));
            return attemptApiCall();
          }
        }
        throw error;
      }
    };
    
    return attemptApiCall();
  }, []);
  
  const testConnection = useCallback(async () => {
    try {
      setIsLoading(true);
      setApiError(null);
      
      interface TestResponse {
        message: string;
        storage: {
          connectionString: string;
          tableClientInitialized: boolean;
          storageType: string;
          memoryRoomsCount: number;
        };
        timestamp: string;
      }
      
      const response = await callApiWithRetry<TestResponse>('get', 'test');
      console.log("Test response:", response);
      
      if (response.storage?.tableClientInitialized === false) {
        console.warn("Storage service is not properly initialized:", response.storage);
        setConnectionError("Backend storage service is in fallback mode. Some features may be limited.");
      }
      
      setIsLoading(false);
      return true;
    } catch (error) {
      console.error("Test error:", error);
      setApiError("Could not connect to server. Please try again later.");
      setIsLoading(false);
      return false;
    }
  }, [callApiWithRetry]);
  
  const fetchRoom = useCallback(async () => {
    if (!roomId) return;
    
    try {
      setIsLoading(true);
      console.log(`Fetching room data for ${roomId}`);
      const room = await callApiWithRetry<Room>('get', `getRoom/${roomId}`);
      
      if (room) {
        console.log("Room data received:", room);
        setIsRevealed(!!room.isRevealed);
        setUsers(room.users || []);
        
        if (currentUser) {
          const updatedCurrentUser = room.users?.find((u: User) => u.id === currentUser.id);
          if (updatedCurrentUser && !isVotingRef.current) {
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
  }, [roomId, currentUser, callApiWithRetry]);
  
  const connectSignalR = useCallback(async () => {
    if (connectionRef.current?.state === signalR.HubConnectionState.Connected) {
      console.log("SignalR already connected, skipping connection");
      return; 
    }
    
    try {
      setIsLoading(true);
      console.log(`Attempting to connect to SignalR via ${API_URL}/negotiate`);
      
      console.log("Negotiate request:", {
        url: `${API_URL}/negotiate`,
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      
      const rawResponse = await fetch(`${API_URL}/negotiate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      if (!rawResponse.ok) {
        throw new Error(`HTTP error! status: ${rawResponse.status}`);
      }
      
      const responseText = await rawResponse.text();
      console.log("Raw response text:", responseText);

      let connectionInfo;
      if (responseText === "[object Object]") {
        console.log("Detected special case: response is '[object Object]'");

        try {
          const directResponse = await axios.post(`${API_URL}/negotiate`, {});
          console.log("Direct axios response:", directResponse);
        } catch (e) {
          console.log("Direct request also failed:", e);
        }

        setConnectionError("SignalR negotiation failed. Please try refreshing the page.");
        setIsConnected(false);
        setIsLoading(false);
        return;
      } else {
        try {
          connectionInfo = JSON.parse(responseText);
          console.log("Parsed connection info:", connectionInfo);
        } catch (parseError) {
          console.error("Failed to parse negotiate response:", parseError);
          setConnectionError(`Failed to parse connection info: ${parseError.message}`);
          setIsConnected(false);
          setIsLoading(false);
          return;
        }
      }
      
      const connectionUrl = connectionInfo.url || connectionInfo.endpoint;
      const token = connectionInfo.accessToken || connectionInfo.token || connectionInfo.connectionToken;
      
      if (!connectionUrl || !token) {
        console.error("Invalid negotiate response format:", connectionInfo);
        setConnectionError(`Invalid connection information received from server. Missing ${!connectionUrl ? 'URL' : 'token'}.`);
        setIsConnected(false);
        setIsLoading(false);
        return;
      }
      
      const connection = new signalR.HubConnectionBuilder()
        .withUrl(connectionUrl, {
          accessTokenFactory: () => token
        })
        .configureLogging(signalR.LogLevel.Information)
        .withAutomaticReconnect([0, 2000, 5000, 10000, 15000, 30000])
        .build();
      
      connection.onclose((error) => {
        console.log("SignalR connection closed", error);
        setIsConnected(false);
      });
      
      connection.onreconnecting((error) => {
        console.log("SignalR reconnecting", error);
        setIsConnected(false);
      });
      
      connection.onreconnected(() => {
        console.log("SignalR reconnected");
        setIsConnected(true);
        fetchRoom();
      });
      
      connection.on("roomUpdated", (updatedRoom: Room) => {
        console.log("Received room update:", updatedRoom);
        
        if (updatedRoom.id === roomId) {
          setUsers(updatedRoom.users || []);
          setIsRevealed(!!updatedRoom.isRevealed);
          
          if (currentUser) {
            const updatedCurrentUser = updatedRoom.users?.find(u => u.id === currentUser.id);
            if (updatedCurrentUser && !isVotingRef.current) {
              setCurrentUser(updatedCurrentUser);
            }
          }
        }
      });
      
      console.log("Starting SignalR connection...");
      await connection.start();
      connectionRef.current = connection;
      setIsConnected(true);
      setConnectionError(null);
      
      console.log("SignalR connected successfully");
      setIsLoading(false);
    } catch (error) {
      console.error("SignalR connection error:", error);
      if (error instanceof Error) {
        setConnectionError(`Connection failed: ${error.message}`);
      } else {
        setConnectionError("Connection failed: Unknown error");
      }
      setIsConnected(false);
      setIsLoading(false);
    }
  }, [roomId, currentUser, fetchRoom]);
  
  useEffect(() => {
    return () => {
      if (connectionRef.current) {
        connectionRef.current.stop().catch(err => {
          console.error("Error stopping SignalR connection:", err);
        });
      }
    };
  }, []);
  
  useEffect(() => {
    if (roomId) {
      testConnection().then(success => {
        if (success) {
          connectSignalR();
          fetchRoom();
        }
      });
    }
  }, [connectSignalR, fetchRoom, roomId, testConnection]);
  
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
          } catch (e) {
            console.error("Error parsing saved user data:", e);
            localStorage.removeItem(`poker_user_${savedUserId}`);
          }
        }
      }
    }
  }, []);
  
  useEffect(() => {
    if (currentUser && roomId) {
      localStorage.setItem(`poker_user_${currentUser.id}`, JSON.stringify(currentUser));
      localStorage.setItem(`poker_user_id_${roomId}`, currentUser.id);
    }
  }, [currentUser, roomId]);
  
  const generateId = () => {
    return Date.now().toString(36) + Math.random().toString(36).substring(2, 5);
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
      
      let currentRoomId = roomId;
      if (!currentRoomId) {
        currentRoomId = await createRoom();
      }
      
      console.log(`Joining room ${currentRoomId} as ${userName}`);
      const response = await callApiWithRetry<Room>('post', 'joinRoom', {
        roomId: currentRoomId,
        user: newUser
      });
      
      console.log("Join room response:", response);
      
      if (response) {
        const userFromResponse = response.users?.find((u: User) => u.id === userId);
        if (userFromResponse) {
          setCurrentUser(userFromResponse);
        }
        
        setUsers(response.users || []);
        setIsRevealed(!!response.isRevealed);
        
        connectSignalR();
      }
      
      setIsLoading(false);
    } catch (error) {
      console.error("Error joining room:", error);
      if (axios.isAxiosError(error)) {
        const errorMessage = error.response?.data?.message || error.message;
        setApiError(`Failed to join room: ${errorMessage}`);
      } else if (error instanceof Error) {
        setApiError(`Failed to join room: ${error.message}`);
      } else {
        setApiError("Failed to join room. Please try again.");
      }
      setCurrentUser(null);
      setIsLoading(false);
    }
  }, [roomId, createRoom, callApiWithRetry, connectSignalR]);
  
  const handleLeaveRoom = useCallback(() => {
    if (!currentUser || !roomId) return;
    
    const leaveRoom = async () => {
      try {
        setIsLoading(true);
        console.log(`Leaving room ${roomId}`);
        await callApiWithRetry<ApiResponse<unknown>>('post', 'leaveRoom', {
          roomId,
          userId: currentUser.id
        });
        
        localStorage.removeItem(`poker_user_id_${roomId}`);

        if (connectionRef.current) {
          await connectionRef.current.stop();
          connectionRef.current = null;
        }
        
        setCurrentUser(null);
        setUsers([]);
        setRoomId(null);
        setApiError(null);
        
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
  }, [currentUser, roomId, callApiWithRetry]);
  
  const handleSelectCard = useCallback((value: string) => {
    if (!currentUser || !roomId || isSelectingCard) return;
    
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
    
    const submitVote = async () => {
      try {
        console.log(`Submitting vote: ${value}`);
        await callApiWithRetry<Room>('post', 'vote', {
          roomId,
          userId: currentUser.id,
          vote: value
        });
        console.log("Vote submitted successfully via API");
      } catch (error) {
        console.error("Error submitting vote:", error);
        if (currentUser) {
          setCurrentUser({ ...currentUser, vote: null });
          setUsers(prevUsers => 
            prevUsers.map(user => 
              user.id === currentUser.id ? { ...user, vote: null } : user
            )
          );
        }
        setApiError("Failed to submit vote. Please try again.");
      } finally {
        setTimeout(() => {
          isVotingRef.current = false;
          setIsSelectingCard(false);
        }, 500);
      }
    };
    
    submitVote();
  }, [currentUser, roomId, isSelectingCard, callApiWithRetry]);
  
  const handleReveal = useCallback(() => {
    if (!roomId) return;
    
    setAnimateReveal(true);
    
    const revealCards = async () => {
      try {
        console.log("Revealing cards");
        await callApiWithRetry<Room>('post', 'revealCards', {
          roomId
        });
      } catch (error) {
        console.error("Error revealing cards:", error);
        setApiError("Failed to reveal cards. Please try again.");
        setAnimateReveal(false);
      }
    };
    
    revealCards();

    setTimeout(() => {
      setIsRevealed(true); 
      setAnimateReveal(false);
    }, 500); 
  }, [roomId, callApiWithRetry]);
  
  const handleNewRound = useCallback(() => {
    if (!roomId || !currentUser) return;
    
    const startNewRound = async () => {
      try {
        setIsLoading(true);
        console.log("Starting new round");
        await callApiWithRetry<Room>('post', 'newRound', {
          roomId
        });
        setIsLoading(false);
      } catch (error) {
        console.error("Error starting new round:", error);
        setApiError("Failed to start new round. Please try again.");
        setIsLoading(false);
      }
    };
    
    startNewRound();
  }, [roomId, currentUser, callApiWithRetry]);
  
  const copyRoomLink = useCallback(() => {
    if (!roomId) return;
    
    const link = `${window.location.origin}${window.location.pathname}?room=${roomId}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    
    setTimeout(() => {
      setCopied(false);
    }, 2000);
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
            if (roomId) {
              testConnection().then(success => {
                if (success) {
                  connectSignalR();
                  fetchRoom();
                }
              });
            }
          }} 
        />
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-indigo-950 py-8 text-white relative overflow-hidden">
      <StarryBackground />
      
      <div className="container mx-auto px-4 relative z-10">
        {isLoading && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
            <Loading message="Loading..." />
          </div>
        )}
      
        {!currentUser ? (
          <div className="max-w-md mx-auto">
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
          <div className="space-y-8">
            <RoomManager 
              userName={currentUser.name} 
              roomId={roomId || ''}
              onLeaveRoom={handleLeaveRoom}
              onCopyLink={copyRoomLink}
              copied={copied}
            />
            
            {renderError()}
            
            <div className="bg-gray-900/50 backdrop-blur-sm p-6 rounded-xl border border-indigo-900/50 shadow-xl transition-all duration-500 hover:shadow-indigo-700/10">
              <PokerTable 
                users={users} 
                currentUser={currentUser.id}
                isRevealed={isRevealed}
                animateReveal={animateReveal}
              />
              
              {!isRevealed && (
                <CardDeck 
                  onSelectCard={handleSelectCard} 
                  disabled={isRevealed || isSelectingCard || isLoading}
                  selectedCard={currentUser.vote}
                />
              )}
              
              <div className="mt-8 flex justify-center">
                {!isRevealed && users.every(user => user.vote !== null) && users.length > 0 && (
                  <button
                    onClick={handleReveal}
                    disabled={isLoading}
                    className={`px-8 py-3 bg-emerald-600 text-white rounded-lg font-bold shadow-lg 
                              hover:bg-emerald-700 hover:shadow-xl transform hover:-translate-y-1 
                              transition-all duration-200 flex items-center space-x-2
                              ${isLoading ? 'opacity-70 cursor-not-allowed' : ''}`}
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
                    disabled={isLoading}
                    className={`px-8 py-3 bg-indigo-700 text-white rounded-lg font-bold shadow-lg 
                              hover:bg-indigo-800 hover:shadow-xl transform hover:-translate-y-1 
                              transition-all duration-200 flex items-center space-x-2
                              ${isLoading ? 'opacity-70 cursor-not-allowed' : ''}`}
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
                    onClick={() => connectSignalR()}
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
                    
                    <div className="bg-indigo-800/40 p-4 rounded-lg border border-indigo-700/50 transform transition-all duration-300 hover:scale-105 hover:bg-indigo-800/50">
                      <div className="text-sm text-indigo-200">Lowest</div>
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
                    
                    <div className="bg-indigo-800/40 p-4 rounded-lg border border-indigo-700/50 transform transition-all duration-300 hover:scale-105 hover:bg-indigo-800/50">
                      <div className="text-sm text-indigo-200">Highest</div>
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
      
      <ConnectionStatus isConnected={isConnected} />
    </div>
  );
};

export default PlanningPokerApp;