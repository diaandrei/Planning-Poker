import React, { useState, useEffect, useRef, useCallback } from 'react';
import CardDeck from './CardDeck';
import PokerTable from './PokerTable';
import RoomManager from './RoomManager';
import UserRegistration from './UserRegistration';
import StarryBackground from './StarryBackground';
import { ConnectionStatus, Loading, ErrorMessage } from './LoadingAndError';
import { WebSocketClient } from '../services/websocket-client';
import axios from 'axios';
import Celebration from './Celebration';

interface User {
  id: string;
  name: string;
  vote: string | null;
  isSpectator: boolean;
  joinedAt: number;
  lastUpdated: number;
}

interface ActiveEmote {
  id: string;
  emote: string;
  expiresAt: number;
}

const EMOTES = ['👍', '👎', '🤔', '😅', '🔥', '💀', '🎉', '⚡'];
const EMOTE_DURATION = 2800;

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
const WS_URL       = process.env.NEXT_PUBLIC_WS_URL  || 'ws://localhost:3001/ws';

const FIBONACCI = [1, 2, 3, 5, 8, 13, 21, 34, 55, 89];
function nearestFibonacci(avg: number): number {
  return FIBONACCI.reduce((prev, curr) => {
    const diffCurr = Math.abs(curr - avg);
    const diffPrev = Math.abs(prev - avg);
    // When equal distance, round up (pick higher fibonacci)
    if (diffCurr === diffPrev) return curr;
    return diffCurr < diffPrev ? curr : prev;
  });
}

const PlanningPokerApp: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers]             = useState<User[]>([]);
  const [roomId, setRoomId]           = useState<string | null>(null);
  const [isRevealed, setIsRevealed]   = useState(false);
  const [animateReveal, setAnimateReveal] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [consensusValue, setConsensusValue]   = useState('');
  const [copied, setCopied]           = useState(false);
  const [isSelectingCard, setIsSelectingCard] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading]     = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [apiError, setApiError]       = useState<string | null>(null);
  const [statusMsg, setStatusMsg]     = useState<string | null>(null);
  const [isOnTable, setIsOnTable]     = useState(false);
  const [isTogglingRole, setIsTogglingRole] = useState(false);
  const [activeEmotes, setActiveEmotes] = useState<Record<string, ActiveEmote[]>>({});
  const [emotePickerOpen, setEmotePickerOpen] = useState(false);
  const [isHidden, setIsHidden] = useState(false);

  const wsRef         = useRef<WebSocketClient | null>(null);
  const isVotingRef   = useRef(false);
  const isRevealedRef = useRef(false);
  const sessionRef    = useRef<{ roomId: string; user: User } | null>(null);

  useEffect(() => { isRevealedRef.current = isRevealed; }, [isRevealed]);

  const addEmote = useCallback((userId: string, emote: string) => {
    const id        = `${userId}-${Date.now()}-${Math.random()}`;
    const expiresAt = Date.now() + EMOTE_DURATION;
    setActiveEmotes(prev => ({
      ...prev,
      [userId]: [...(prev[userId] ?? []), { id, emote, expiresAt }],
    }));
    setTimeout(() => {
      setActiveEmotes(prev => ({
        ...prev,
        [userId]: (prev[userId] ?? []).filter(e => e.id !== id),
      }));
    }, EMOTE_DURATION);
  }, []);

  const startConnection = useCallback((roomId: string, user: User) => {
    sessionRef.current = { roomId, user };
    if (wsRef.current) { wsRef.current.disconnect(); wsRef.current = null; }
    setIsOnTable(false);
    setStatusMsg('Connecting...');

    const client = new WebSocketClient();
    wsRef.current = client;

    client
      .onOpen(() => {
        setIsConnected(true);
        setStatusMsg('Joining room...');
        const s = sessionRef.current!;
        client.send('join', { roomId: s.roomId, user: s.user });
      })
      .onClose(() => {
        setIsConnected(false);
        setStatusMsg('Reconnecting...');
      })
      .onMessage((data: any) => {
        const s = sessionRef.current;
        switch (data.type) {
          case 'connected': break;

          case 'joined': {
            if (data.success && data.room) {
              const list: User[] = Array.isArray(data.room.users)
                ? data.room.users : Object.values(data.room.users ?? {});
              setUsers(list);
              setIsRevealed(!!data.room.state?.isRevealed);
              if (s) {
                const me = list.find(u => u.id === s.user.id);
                if (me) { setCurrentUser(me); sessionRef.current = { ...s, user: me }; }
                setIsOnTable(true);
                setStatusMsg(null);
              }
            } else {
              setApiError(data.error || 'Failed to join room');
              setStatusMsg(null);
            }
            break;
          }

          case 'roomUpdated': {
            const room = data.data;
            if (!room || !s || room.id !== s.roomId) break;
            const list: User[] = Array.isArray(room.users)
              ? room.users : Object.values(room.users ?? {});
            setUsers(list);
            setIsRevealed(!!room.isRevealed);

            if (room.isRevealed && !isRevealedRef.current) {
              setAnimateReveal(true);
              setTimeout(() => setAnimateReveal(false), 1000);

              const votes = list
                .filter(u => !u.isSpectator && u.vote !== null)
                .map(u => u.vote);
              if (votes.length > 1 && votes.every(v => v === votes[0])) {
                setConsensusValue(votes[0] as string);
                setShowCelebration(true);
                setTimeout(() => setShowCelebration(false), 4500);
              }
            }

            const me = list.find(u => u.id === s.user.id);
            if (me) {
              setIsOnTable(true);
              if (!isVotingRef.current) {
                setCurrentUser(prev => JSON.stringify(me) !== JSON.stringify(prev) ? me : prev);
                sessionRef.current = { ...s, user: me };
              }
            }
            break;
          }

          case 'emote': {
            const { userId, emote } = data.data ?? {};
            if (userId && emote) addEmote(userId, emote);
            break;
          }

          case 'error':
            setApiError(data.message || 'Server error');
            break;

          case 'pong': break;
          default:
        }
      });

    client.connect(WS_URL);
  }, [addEmote]);

  const handleSendEmote = useCallback((emote: string) => {
    if (!currentUser || !roomId || !isConnected || !isOnTable) return;
    wsRef.current?.send('emote', { roomId, userId: currentUser.id, emote });
    addEmote(currentUser.id, emote);
    setEmotePickerOpen(false);
  }, [currentUser, roomId, isConnected, isOnTable, addEmote]);

  const handleToggleRole = useCallback(async () => {
    if (!currentUser || !roomId || !isConnected || isTogglingRole) return;
    setIsTogglingRole(true);
    const updatedUser: User = { ...currentUser, isSpectator: !currentUser.isSpectator, vote: null };
    sessionRef.current = { roomId, user: updatedUser };
    wsRef.current?.send('join', { roomId, user: updatedUser });
    setCurrentUser(updatedUser);
    setTimeout(() => setIsTogglingRole(false), 600);
  }, [currentUser, roomId, isConnected, isTogglingRole]);

  useEffect(() => {
    const params    = new URLSearchParams(window.location.search);
    const urlRoomId = params.get('room');
    if (!urlRoomId) { setIsInitializing(false); return; }
    setRoomId(urlRoomId);
    const savedUid = localStorage.getItem(`poker_user_id_${urlRoomId}`);
    const savedRaw = savedUid ? localStorage.getItem(`poker_user_${savedUid}`) : null;
    if (savedRaw) {
      try {
        const parsed   = JSON.parse(savedRaw) as User;
        const restored: User = { ...parsed, vote: null };
        setCurrentUser(restored);
        axios.get(`${API_BASE_URL}/api/test`)
          .then(() => startConnection(urlRoomId, restored))
          .catch(() => setApiError('Could not reach server. Is the backend running?'))
          .finally(() => setIsInitializing(false));
        return;
      } catch {
        if (savedUid) {
          localStorage.removeItem(`poker_user_${savedUid}`);
          localStorage.removeItem(`poker_user_id_${urlRoomId}`);
        }
      }
    }
    setIsInitializing(false);
  }, []);

  useEffect(() => {
    if (currentUser && roomId) {
      localStorage.setItem(`poker_user_${currentUser.id}`, JSON.stringify(currentUser));
      localStorage.setItem(`poker_user_id_${roomId}`, currentUser.id);
    }
  }, [currentUser, roomId]);

  useEffect(() => { return () => { wsRef.current?.disconnect(); }; }, []);

  const genId = () => Math.random().toString(36).substring(2, 15);

  const handleJoin = useCallback(async (userName: string, asSpectator: boolean) => {
    setIsLoading(true); setApiError(null);
    try { await axios.get(`${API_BASE_URL}/api/test`); }
    catch { setApiError('Could not reach server. Is the backend running?'); setIsLoading(false); return; }
    const newUser: User = { id: genId(), name: userName, vote: null, isSpectator: asSpectator, joinedAt: Date.now(), lastUpdated: Date.now() };
    setCurrentUser(newUser);
    localStorage.setItem('planning_poker_username', userName);
    let rid = roomId;
    if (!rid) {
      rid = genId(); setRoomId(rid);
      const url = new URL(window.location.href);
      url.searchParams.set('room', rid);
      window.history.replaceState({}, '', url.toString());
    }
    startConnection(rid, newUser);
    setIsLoading(false);
  }, [roomId, startConnection]);

  const handleLeave = useCallback(() => {
    if (!currentUser || !roomId) return;
    if (!window.confirm('Leave this room?')) return;
    wsRef.current?.send('leave', { roomId, userId: currentUser.id });
    wsRef.current?.disconnect(); wsRef.current = null; sessionRef.current = null;
    localStorage.removeItem(`poker_user_${currentUser.id}`); localStorage.removeItem(`poker_user_id_${roomId}`);
    setCurrentUser(null); setUsers([]); setRoomId(null);
    setIsConnected(false); setIsRevealed(false);
    setIsOnTable(false); setApiError(null); setStatusMsg(null); setCopied(false);
    setActiveEmotes({});
    const url = new URL(window.location.href);
    url.searchParams.delete('room'); window.history.replaceState({}, '', url.toString());
  }, [currentUser, roomId]);

  const handleSelectCard = useCallback((value: string) => {
    if (!currentUser || !roomId || !isOnTable || !isConnected || isRevealed) return;
    if (currentUser.isSpectator) return;
    if (isVotingRef.current || isSelectingCard) return;
    isVotingRef.current = true; setIsSelectingCard(true);
    const prev = currentUser.vote;
    setCurrentUser(u => u ? { ...u, vote: value } : null);
    if (!wsRef.current?.send('vote', { roomId, userId: currentUser.id, vote: value })) {
      setApiError('Vote failed — connection issue');
      setCurrentUser(u => u ? { ...u, vote: prev } : null);
    }
    setTimeout(() => { isVotingRef.current = false; setIsSelectingCard(false); }, 500);
  }, [currentUser, roomId, isOnTable, isConnected, isRevealed, isSelectingCard]);

  const handleReveal = useCallback(() => {
    if (!roomId || !isConnected) return;
    setAnimateReveal(true);
    wsRef.current?.send('revealCards', { roomId });
    setTimeout(() => setAnimateReveal(false), 1500);
  }, [roomId, isConnected]);

  const handleNewRound = useCallback(() => {
    if (!roomId || !isConnected) return;
    wsRef.current?.send('newRound', { roomId });
    setIsHidden(false);
  }, [roomId, isConnected]);

  const handleRetry = useCallback(() => {
    setApiError(null);
    const s = sessionRef.current;
    if (s) startConnection(s.roomId, s.user);
  }, [startConnection]);

  const copyLink = useCallback(() => {
    if (!roomId) return;
    const link = `${window.location.origin}${window.location.pathname}?room=${roomId}`;
    navigator.clipboard.writeText(link)
      .then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); })
      .catch(() => setApiError('Could not copy link.'));
  }, [roomId]);

  const players      = users.filter(u => !u.isSpectator);
  const isSpectator  = currentUser?.isSpectator ?? false;
  const numericVotes = players.map(u => u.vote)
    .filter((v): v is string => v !== null && v !== '?' && v !== '☕' && !isNaN(Number(v)))
    .map(Number);
  const allVoted = players.length > 0 && players.every(u => u.vote !== null);
  const votedCount = players.filter(u => u.vote !== null).length;
  const rawAverage = numericVotes.length > 0
    ? numericVotes.reduce((a, b) => a + b, 0) / numericVotes.length
    : null;
  const average = rawAverage !== null ? rawAverage.toFixed(1) : 'N/A';
  const suggestedFib = rawAverage !== null ? nearestFibonacci(rawAverage) : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-indigo-950 text-white relative overflow-hidden">
      <StarryBackground />
      <div className="relative z-10 flex flex-col h-screen overflow-hidden">

        {(isLoading || isInitializing) && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
            <Loading message={isInitializing ? 'Initializing...' : 'Loading...'} />
          </div>
        )}

        {!currentUser && !isInitializing && (
          <div className="flex-1 flex items-center justify-center px-4">
            <div className="w-full max-w-md">
              <h1 className="text-4xl font-bold text-center mb-10 drop-shadow-lg">Planning Poker</h1>
              {apiError && <div className="mb-4"><ErrorMessage message={apiError} onRetry={() => setApiError(null)} /></div>}
              <UserRegistration onJoin={handleJoin} existingUsers={users.map(u => u.name)} roomId={roomId} disabled={isLoading} />
            </div>
          </div>
        )}

        {currentUser && !isInitializing && (
          <div className="flex flex-col h-full">

            <div className="flex-shrink-0 px-4 pt-3 pb-2">
              <RoomManager
                userName={currentUser.name} roomId={roomId || ''}
                onLeaveRoom={handleLeave} onCopyLink={copyLink} copied={copied}
                isSpectator={isSpectator}
                onToggleRole={isOnTable ? handleToggleRole : undefined}
                isTogglingRole={isTogglingRole}
              />
            </div>

            <div className="flex-shrink-0 flex justify-end items-center gap-3 px-4" style={{ height: 36, paddingRight: 460 }}>
              {isOnTable && (
                <>
                  <div className={`
                    inline-flex items-center gap-2.5 px-5 py-1.5 rounded-full font-semibold border transition-colors duration-300 text-sm
                    ${allVoted && !isRevealed
                      ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300 shadow-lg shadow-emerald-500/10'
                      : isRevealed
                        ? 'bg-indigo-950/80 border-indigo-500/50 text-indigo-200'
                        : 'bg-gray-900/60 border-gray-700/40 text-gray-400'
                    }
                  `}>
                    {isRevealed ? (
                      <>
                        <span className="text-indigo-400/60 text-xs">Avg</span>
                        <span className="text-indigo-300 text-sm font-semibold">{average}</span>
                        {suggestedFib !== null && (
                          <>
                            <span className="text-indigo-500/60 text-xs">→</span>
                            <strong className="text-white text-xl font-black">{suggestedFib}</strong>
                          </>
                        )}
                      </>
                    ) : allVoted ? (
                      <><span className="text-emerald-400">✓</span> All voted — ready to reveal!</>
                    ) : (
                      <>
                        <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${votedCount > 0 ? 'bg-indigo-400' : 'bg-gray-600'}`} />
                        {players.length === 0 ? 'Waiting for players' : `${votedCount} / ${players.length} voted`}
                      </>
                    )}
                  </div>

                  {!isRevealed && allVoted && !isSpectator && (
                    <button
                      onClick={handleReveal}
                      disabled={!isConnected}
                      className="px-5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-full font-bold text-sm shadow-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 hover:scale-105 active:scale-95"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M10 12a2 2 0 100-4 2 2 0 000 4z"/>
                        <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd"/>
                      </svg>
                      Reveal
                    </button>
                  )}
                  {isRevealed && !isSpectator && (
                    <button
                      onClick={handleNewRound}
                      disabled={!isConnected}
                      className="px-5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-full font-bold text-sm shadow-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 hover:scale-105 active:scale-95"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd"/>
                      </svg>
                      New Round
                    </button>
                  )}
                </>
              )}
            </div>

            {apiError && (
              <div className="flex-shrink-0 mx-4 mb-1">
                <ErrorMessage message={apiError} onRetry={handleRetry} />
              </div>
            )}

            {!isOnTable && (
              <div className="flex-shrink-0 flex items-center justify-center py-2">
                <div className="inline-flex items-center gap-3 px-5 py-2 bg-indigo-950/80 border border-indigo-600/40 rounded-full shadow-lg backdrop-blur-sm">
                  {!isConnected ? (
                    <>
                      <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                      <span className="text-amber-200 text-sm font-medium">{statusMsg ?? 'Connecting...'}</span>
                      <button onClick={handleRetry} className="text-xs text-amber-300 underline hover:text-white ml-1">Retry</button>
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4 text-indigo-400 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                      </svg>
                      <span className="text-indigo-200 text-sm font-medium">{statusMsg ?? 'Joining room...'}</span>
                    </>
                  )}
                </div>
              </div>
            )}

            <div className="flex-1 min-h-0 flex items-center justify-center px-2 overflow-visible">
              <div className="w-full" style={{ maxWidth: 900 }}>
                <PokerTable
                  users={users}
                  currentUser={currentUser.id}
                  isRevealed={isRevealed}
                  animateReveal={animateReveal}
                  activeEmotes={activeEmotes}
                />
              </div>
            </div>

            <div className="flex-shrink-0 border-t border-indigo-900/40 bg-gray-900/30 backdrop-blur-sm px-4 pt-1 pb-1 relative" style={{ height: 170, zIndex: 5 }}>

              <div style={{ height: 132 }}>
                {isSpectator ? (
                  <div className="flex flex-col items-center justify-center h-full gap-4">
                    <div className="flex items-center gap-3 px-5 py-3 bg-indigo-950/60 border border-indigo-700/40 rounded-2xl">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-indigo-400 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M10 12a2 2 0 100-4 2 2 0 000 4z"/>
                        <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd"/>
                      </svg>
                      <div>
                        <p className="text-white font-semibold text-sm">You&apos;re spectating</p>
                        <p className="text-indigo-300 text-xs mt-0.5">Watching only — use the button above to join as a player</p>
                      </div>
                    </div>
                  </div>
                ) : !isRevealed && isOnTable ? (
                  <div className="relative flex items-center justify-center" style={{ height: 132 }}>
                    <div style={{ visibility: isHidden ? 'hidden' : 'visible', pointerEvents: isHidden ? 'none' : 'auto' }}>
                      <CardDeck
                        onSelectCard={handleSelectCard}
                        disabled={isSelectingCard || !isConnected}
                        selectedCard={currentUser.vote}
                      />
                    </div>
                    {isHidden && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="px-5 py-3 bg-indigo-950/80 border border-indigo-700/40 rounded-2xl text-center">
                          <p className="text-indigo-300 text-sm font-medium">🙈 Your vote is hidden</p>
                          <p className="text-indigo-500/60 text-xs mt-1">Click Show to reveal your cards</p>
                        </div>
                      </div>
                    )}
                  </div>
                ) : isRevealed && numericVotes.length > 0 ? (
                  <div className="flex items-center justify-center gap-6 h-full">
                    {[
                      { label: 'Suggested', value: suggestedFib !== null ? String(suggestedFib) : 'N/A' },
                      { label: 'Raw Avg', value: rawAverage !== null ? rawAverage.toFixed(1) : 'N/A' },
                      { label: 'Lowest',  value: Math.min(...numericVotes).toString() },
                      { label: 'Highest', value: Math.max(...numericVotes).toString() },
                    ].map(({ label, value }) => (
                      <div key={label} className="bg-indigo-900/40 border border-indigo-700/40 rounded-2xl px-8 py-4 text-center min-w-[100px]">
                        <div className="text-indigo-300/70 text-xs mb-1 tracking-widest uppercase">{label}</div>
                        <div className="text-white font-bold text-3xl">{value}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ height: 132 }} />
                )}
              </div>

              <div className="flex justify-center items-center gap-3 mb-2" style={{ height: 32 }}>
                {isOnTable && !isSpectator && (
                  <div className="relative">
                    {emotePickerOpen && (
                      <div className="absolute bottom-12 left-1/2 -translate-x-1/2 p-3 bg-gray-900/96 border border-indigo-700/50 rounded-2xl shadow-2xl backdrop-blur-sm z-20"
                        style={{ minWidth: 220 }}>
                        <div className="grid grid-cols-4 gap-2">
                          {EMOTES.map(emote => (
                            <button
                              key={emote}
                              onClick={() => handleSendEmote(emote)}
                              disabled={!isConnected}
                              className="flex items-center justify-center rounded-xl border border-indigo-800/30 bg-indigo-950/60 hover:bg-indigo-700/60 hover:border-indigo-500/60 hover:scale-110 active:scale-95 transition-all duration-150 disabled:opacity-30 disabled:cursor-not-allowed"
                              style={{ width: 48, height: 48, fontSize: 24 }}
                            >
                              {emote}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    <button
                      onClick={() => setEmotePickerOpen(o => !o)}
                      className={`flex items-center justify-center rounded-xl border transition-all duration-150 hover:scale-105 active:scale-95 ${
                        emotePickerOpen
                          ? 'bg-indigo-700/80 border-indigo-500/70 shadow-lg'
                          : 'bg-indigo-950/60 border-indigo-800/40 hover:bg-indigo-800/50 hover:border-indigo-600/50'
                      }`}
                      style={{ width: 36, height: 36, fontSize: 20 }}
                      title="Send a reaction"
                    >
                      {emotePickerOpen ? '✕' : '😊'}
                    </button>
                  </div>
                )}
                {isOnTable && !isSpectator && !isRevealed && (
                  <button
                    onClick={() => setIsHidden(h => !h)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-all duration-150 hover:scale-105 active:scale-95 ${
                      isHidden
                        ? 'bg-amber-700/70 border-amber-500/60 text-amber-100'
                        : 'bg-indigo-950/60 border-indigo-800/40 text-indigo-300 hover:bg-indigo-800/50'
                    }`}
                  >
                    {isHidden ? '👁 Show' : '🙈 Hide'}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {currentUser && !isInitializing && users.some(u => u.isSpectator) && (
        <div className="fixed bottom-4 right-4 z-20 flex flex-col items-end gap-2">
          <div className="bg-gray-900/80 backdrop-blur-sm border border-indigo-800/40 rounded-xl px-4 py-3 shadow-xl min-w-[160px]">
            <div className="flex items-center gap-1.5 mb-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-indigo-400" viewBox="0 0 20 20" fill="currentColor">
                <path d="M10 12a2 2 0 100-4 2 2 0 000 4z"/>
                <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd"/>
              </svg>
              <span className="text-indigo-400 text-xs font-semibold tracking-widest uppercase">Spectators</span>
            </div>
            <div className="flex flex-col gap-1.5">
              {users.filter(u => u.isSpectator).map(u => (
                <div key={u.id} className="flex items-center gap-2">
                  <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${u.id === currentUser.id ? 'bg-indigo-400' : 'bg-gray-600'}`} />
                  <span className={`text-sm truncate max-w-[120px] ${u.id === currentUser.id ? 'text-indigo-200 font-medium' : 'text-gray-400'}`}>
                    {u.name}{u.id === currentUser.id && <span className="text-indigo-400/60 text-xs ml-1">(you)</span>}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="fixed bottom-4 left-4 z-20">
        <ConnectionStatus isConnected={isConnected} />
      </div>

      <Celebration active={showCelebration} value={consensusValue} />
    </div>
  );
};

export default PlanningPokerApp;