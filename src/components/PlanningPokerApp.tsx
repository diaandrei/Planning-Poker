import React, { useState, useEffect, useCallback, useRef } from 'react';
import CardDeck from './CardDeck';
import PokerTable from './PokerTable';
import RoomManager from './RoomManager';
import UserRegistration from './UserRegistration';
import StarryBackground from './StarryBackground';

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
  lastUpdated: number;
}

const useIndexedDB = () => {
  const dbRef = useRef<IDBDatabase | null>(null);
  
  const initDB = useCallback((): Promise<IDBDatabase> => {
    return new Promise((resolve, reject) => {
      if (dbRef.current) {
        resolve(dbRef.current);
        return;
      }
      
      const request = indexedDB.open('PlanningPokerDB', 1);
      
      request.onerror = (event) => {
        console.error('IndexedDB error:', event);
        reject('Could not open IndexedDB');
      };
      
      request.onsuccess = (event) => {
        dbRef.current = (event.target as IDBOpenDBRequest).result;
        resolve(dbRef.current);
      };
      
      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        
        if (!db.objectStoreNames.contains('rooms')) {
          db.createObjectStore('rooms', { keyPath: 'id' });
        }
        
        if (!db.objectStoreNames.contains('users')) {
          db.createObjectStore('users', { keyPath: 'id' });
        }
      };
    });
  }, []);
  
  // Get room by ID
  const getRoom = useCallback(async (roomId: string): Promise<Room | null> => {
    try {
      const db = await initDB();
      return new Promise((resolve, reject) => {
        const transaction = db.transaction(['rooms'], 'readonly');
        const store = transaction.objectStore('rooms');
        const request = store.get(roomId);
        
        request.onsuccess = () => {
          resolve(request.result || null);
        };
        
        request.onerror = () => {
          reject('Error getting room');
        };
      });
    } catch (error) {
      console.error('Error getting room:', error);
      return null;
    }
  }, [initDB]);
  
  const saveRoom = useCallback(async (room: Room): Promise<void> => {
    try {
      const db = await initDB();
      return new Promise((resolve, reject) => {
        const transaction = db.transaction(['rooms'], 'readwrite');
        const store = transaction.objectStore('rooms');
        const request = store.put(room);
        
        request.onsuccess = () => {
          resolve();
        };
        
        request.onerror = () => {
          reject('Error saving room');
        };
      });
    } catch (error) {
      console.error('Error saving room:', error);
    }
  }, [initDB]);
  
  // Get user by ID
  const getUser = useCallback(async (userId: string): Promise<User | null> => {
    try {
      const db = await initDB();
      return new Promise((resolve, reject) => {
        const transaction = db.transaction(['users'], 'readonly');
        const store = transaction.objectStore('users');
        const request = store.get(userId);
        
        request.onsuccess = () => {
          resolve(request.result || null);
        };
        
        request.onerror = () => {
          reject('Error getting user');
        };
      });
    } catch (error) {
      console.error('Error getting user:', error);
      return null;
    }
  }, [initDB]);
  
  // Save user
  const saveUser = useCallback(async (user: User): Promise<void> => {
    try {
      const db = await initDB();
      return new Promise((resolve, reject) => {
        const transaction = db.transaction(['users'], 'readwrite');
        const store = transaction.objectStore('users');
        const request = store.put(user);
        
        request.onsuccess = () => {
          resolve();
        };
        
        request.onerror = () => {
          reject('Error saving user');
        };
      });
    } catch (error) {
      console.error('Error saving user:', error);
    }
  }, [initDB]);
  
  return { getRoom, saveRoom, getUser, saveUser };
};

const PlanningPokerApp: React.FC = () => {
  const { getRoom, saveRoom, getUser, saveUser } = useIndexedDB();
  
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [roomId, setRoomId] = useState<string | null>(null);
  
  const [isRevealed, setIsRevealed] = useState(false);
  const [animateReveal, setAnimateReveal] = useState(false);
  const [copied, setCopied] = useState(false);
  
  const [isSelectingCard, setIsSelectingCard] = useState(false);
  
  const isVotingRef = useRef(false);

  const syncIntervalRef = useRef<NodeJS.Timeout | null>(null);
  
  const syncRoom = useCallback(async (roomId: string) => {
    if (!roomId || isVotingRef.current) return;
    
    try {
      const room = await getRoom(roomId);
      
      if (room) {
        if (room.isRevealed !== isRevealed) {
          setIsRevealed(room.isRevealed);
        }

        const mergedUsers = [...users];
        let hasChanges = false;
        
        for (const roomUser of room.users) {
          const existingUserIndex = mergedUsers.findIndex(u => u.id === roomUser.id);
          
          if (existingUserIndex >= 0) {
            if (roomUser.lastUpdated > mergedUsers[existingUserIndex].lastUpdated) {
              if (currentUser && roomUser.id === currentUser.id && isVotingRef.current) {
                mergedUsers[existingUserIndex] = {
                  ...roomUser,
                  vote: currentUser.vote
                };
              } else {
                mergedUsers[existingUserIndex] = roomUser;
              }
              hasChanges = true;
            }
          } else {
            mergedUsers.push(roomUser);
            hasChanges = true;
          }
        }
        
        const updatedUsers = mergedUsers.filter(user => 
          room.users.some(roomUser => roomUser.id === user.id)
        );
        
        if (hasChanges || updatedUsers.length !== users.length) {
          setUsers(updatedUsers);
          
          if (currentUser) {
            const updatedCurrentUser = updatedUsers.find(u => u.id === currentUser.id);
            if (updatedCurrentUser && updatedCurrentUser.lastUpdated > currentUser.lastUpdated && !isVotingRef.current) {
              setCurrentUser(updatedCurrentUser);
            }
          }
        }
      }
    } catch (error) {
      console.error('Error syncing room:', error);
    }
  }, [getRoom, isRevealed, users, currentUser]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlRoomId = params.get('room');
    
    if (urlRoomId) {
      setRoomId(urlRoomId);
      
      const loadSavedUser = async () => {
        const savedUserId = localStorage.getItem(`poker_user_id_${urlRoomId}`);
        
        if (savedUserId) {
          const user = await getUser(savedUserId);
          if (user) {
            setCurrentUser(user);
          }
        }

        await syncRoom(urlRoomId);
      };
      
      loadSavedUser();
    }
    
    syncIntervalRef.current = setInterval(() => {
      if (urlRoomId) {
        syncRoom(urlRoomId);
      }
    }, 2000);
    
    return () => {
      if (syncIntervalRef.current) {
        clearInterval(syncIntervalRef.current);
      }
    };
  }, [getUser, syncRoom]);
  
  useEffect(() => {
    const updateRoom = async () => {
      if (!currentUser || !roomId) return;

      await saveUser(currentUser);

      localStorage.setItem(`poker_user_id_${roomId}`, currentUser.id);

      const room = await getRoom(roomId);
      
      if (room) {
        const userIndex = room.users.findIndex(u => u.id === currentUser.id);
        
        if (userIndex >= 0) {
          room.users[userIndex] = currentUser;
        } else {
          room.users.push(currentUser);
        }
        
        room.lastUpdated = Date.now();
        await saveRoom(room);
      } else {
        const newRoom: Room = {
          id: roomId,
          users: [currentUser],
          isRevealed: false,
          lastUpdated: Date.now()
        };
        await saveRoom(newRoom);
      }
    };
    
    updateRoom();
  }, [currentUser, roomId, saveUser, getRoom, saveRoom]);
  
  useEffect(() => {
    const updateRoomRevealedState = async () => {
      if (!roomId) return;
      
      const room = await getRoom(roomId);
      
      if (room && room.isRevealed !== isRevealed) {
        room.isRevealed = isRevealed;
        room.lastUpdated = Date.now();
        await saveRoom(room);
      }
    };
    
    updateRoomRevealedState();
  }, [isRevealed, roomId, getRoom, saveRoom]);
  
  const generateId = () => {
    return Date.now().toString(36) + Math.random().toString(36).substring(2, 5);
  };

  const createRoom = useCallback(async () => {
    const newRoomId = generateId();
    setRoomId(newRoomId);

    const url = new URL(window.location.href);
    url.searchParams.set('room', newRoomId);
    window.history.replaceState({}, '', url.toString());
    
    if (currentUser) {
      const newRoom: Room = {
        id: newRoomId,
        users: [currentUser],
        isRevealed: false,
        lastUpdated: Date.now()
      };
      
      await saveRoom(newRoom);
    }
    
    return newRoomId;
  }, [currentUser, saveRoom]);
  
  const handleJoin = useCallback(async (userName: string) => {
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
    } else {
      const room = await getRoom(currentRoomId);
      
      if (room) {
        if (room.users.some(u => u.name === userName)) {
          newUser.name = `${userName} (${Math.floor(Math.random() * 1000)})`;
        }
        
        room.users.push(newUser);
        room.lastUpdated = Date.now();
        await saveRoom(room);

        setUsers([...room.users]);
      } else {
        const newRoom: Room = {
          id: currentRoomId,
          users: [newUser],
          isRevealed: false,
          lastUpdated: Date.now()
        };
        
        await saveRoom(newRoom);
        setUsers([newUser]);
      }
    }
    
    localStorage.setItem(`poker_user_id_${currentRoomId}`, userId);
    
    await saveUser(newUser);
  }, [roomId, createRoom, getRoom, saveRoom, saveUser]);
  
  const handleLeaveRoom = useCallback(async () => {
    if (!currentUser || !roomId) return;
    
    const room = await getRoom(roomId);
    
    if (room) {
      room.users = room.users.filter(u => u.id !== currentUser.id);
      room.lastUpdated = Date.now();

      await saveRoom(room);
    }
    
    localStorage.removeItem(`poker_user_id_${roomId}`);
    
    setCurrentUser(null);
    

    const url = new URL(window.location.href);
    url.searchParams.delete('room');
    window.history.replaceState({}, '', url.toString());
  }, [currentUser, roomId, getRoom, saveRoom]);
  
  const handleSelectCard = useCallback(async (value: string) => {
    if (!currentUser || !roomId || isVotingRef.current) return;
    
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
    
    await saveUser(updatedUser);

    const room = await getRoom(roomId);
    
    if (room) {
      const userIndex = room.users.findIndex(u => u.id === currentUser.id);
      
      if (userIndex >= 0) {
        room.users[userIndex] = updatedUser;
      } else {
        room.users.push(updatedUser);
      }
      
      room.lastUpdated = Date.now();
      await saveRoom(room);
    }
    
    setTimeout(() => {
      isVotingRef.current = false;
      setIsSelectingCard(false);
    }, 1000);
  }, [currentUser, roomId, saveUser, getRoom, saveRoom]);
  
  const handleReveal = useCallback(async () => {
    if (!roomId) return;
    
    setAnimateReveal(true);
    
    const room = await getRoom(roomId);
    
    if (room) {
      room.isRevealed = true;
      room.lastUpdated = Date.now();
      await saveRoom(room);
    }
    
    setTimeout(() => {
      setIsRevealed(true);
      setAnimateReveal(false);
    }, 500);
  }, [roomId, getRoom, saveRoom]);
  
  const handleNewRound = useCallback(async () => {
    if (!roomId || !currentUser) return;
    
    const updatedUser: User = {
      ...currentUser,
      vote: null,
      lastUpdated: Date.now()
    };
    
    setCurrentUser(updatedUser);
    
    await saveUser(updatedUser);
    
    const room = await getRoom(roomId);
    
    if (room) {
      room.isRevealed = false;
      
      const userIndex = room.users.findIndex(u => u.id === currentUser.id);
      
      if (userIndex >= 0) {
        room.users[userIndex] = updatedUser;
      }
      
      room.lastUpdated = Date.now();
      await saveRoom(room);
      
      setIsRevealed(false);
      setUsers(room.users.map(u => u.id === currentUser.id ? updatedUser : u));
    }
  }, [roomId, currentUser, getRoom, saveUser, saveRoom]);
  
  const copyRoomLink = useCallback(() => {
    if (!roomId) return;
    
    const link = `${window.location.origin}${window.location.pathname}?room=${roomId}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    
    setTimeout(() => {
      setCopied(false);
    }, 2000);
  }, [roomId]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-indigo-950 py-8 text-white relative overflow-hidden">
      <StarryBackground />
      
      <div className="container mx-auto px-4 relative z-10">
        {!currentUser ? (
          <div className="max-w-md mx-auto">
            <h1 className="text-4xl font-bold text-center mb-12 text-white drop-shadow-lg">
              Planning Poker
            </h1>
            <UserRegistration 
              onJoin={handleJoin} 
              existingUsers={users.map(u => u.name)} 
              roomId={roomId}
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
                  disabled={isRevealed || isSelectingCard}
                  selectedCard={currentUser.vote}
                />
              )}
              
              <div className="mt-8 flex justify-center">
                {!isRevealed && users.every(user => user.vote !== null) && users.length > 0 && (
                  <button
                    onClick={handleReveal}
                    className="px-8 py-3 bg-emerald-600 text-white rounded-lg font-bold shadow-lg 
                              hover:bg-emerald-700 hover:shadow-xl transform hover:-translate-y-1 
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
                    className="px-8 py-3 bg-indigo-700 text-white rounded-lg font-bold shadow-lg 
                              hover:bg-indigo-800 hover:shadow-xl transform hover:-translate-y-1 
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
                <div className="mt-8 bg-indigo-900/30 backdrop-blur-sm rounded-lg p-6 shadow-lg border border-indigo-800/50 transition-all duration-500">
                  <h3 className="text-xl font-bold mb-4">Results Summary</h3>
                  <div className="grid grid-cols-3 gap-4">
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
    </div>
  );
};

export default PlanningPokerApp;