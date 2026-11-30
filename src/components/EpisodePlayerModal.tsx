import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { Collaborator, CollaboratorRole } from '../data/scholarOsData';
import { PlayerMode } from '../types/okkhor';
import { downloadEpisodeBibtex, formatTimestamp } from '../utils/fileExports';
import {
  createEventId,
  generateWatchPartyCode,
  MockWatchPartyWebSocket,
  WatchPartyChatMessage,
  WatchPartyParticipant,
  WatchPartyPlaybackSpeed,
  WatchPartyServerEvent,
} from '../utils/mockWatchPartySocket';
import { getRelatedEpisodes } from '../utils/recommendations';
import { getEpisodeWatchStats } from '../utils/watchProgress';
import { SmartImage } from './SmartImage';
import { ThumbnailProgressOverlay } from './ThumbnailProgressOverlay';
import { ThumbnailStatusBadge, getEpisodeStatusBadge } from './ThumbnailStatusBadge';

type PlaybackSpeed = WatchPartyPlaybackSpeed;
type SubtitleMode = 'bilingual' | 'en' | 'off';

interface VendorFullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
  msRequestFullscreen?: () => Promise<void> | void;
}

interface VendorFullscreenDocument extends Document {
  webkitFullscreenElement?: Element | null;
  msFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
  msExitFullscreen?: () => Promise<void> | void;
  webkitFullscreenEnabled?: boolean;
}

interface CenterPulse {
  id: number;
  icon: string;
  label?: string;
}

const SPEED_OPTIONS: PlaybackSpeed[] = [0.75, 1, 1.25, 1.5, 2];

function getNativeFullscreenElement(): Element | null {
  const doc = document as VendorFullscreenDocument;
  return document.fullscreenElement ?? doc.webkitFullscreenElement ?? doc.msFullscreenElement ?? null;
}

export const EpisodePlayerModal: React.FC = () => {
  const {
    playerState,
    closePlayer,
    openPlayer,
    episodes,
    showToast,
    watchProgress,
    updateWatchProgress,
    videoBookmarks,
    addVideoBookmark,
    removeVideoBookmark,
    customQueueIds,
    toggleQueueEpisode,
    cachedArticles,
    isOnline,
    user,
    collaborators,
    inviteCollaborator,
    watchPartyRoomId,
    setWatchPartyRoomId,
  } = useApp();

  const episodeIndex = Math.max(
    0,
    episodes.findIndex((e) => e.id === playerState.episodeId)
  );
  const episode = episodes[episodeIndex] ?? episodes[0];
  const cachedRecord = cachedArticles[episode.id];
  const isCachedOffline = Boolean(cachedRecord);

  const [cachedPosterUrl, setCachedPosterUrl] = useState<string | null>(null);
  useEffect(() => {
    const blob = cachedRecord?.posterBlob;
    if (!blob) {
      setCachedPosterUrl(null);
      return;
    }
    const url = URL.createObjectURL(blob);
    setCachedPosterUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [cachedRecord?.posterBlob]);

  const activeQueue = useMemo(() => {
    if (!playerState.playlistIds || playerState.playlistIds.length === 0) return [];
    return playerState.playlistIds
      .map((id) => episodes.find((ep) => ep.id === id))
      .filter((ep): ep is (typeof episodes)[number] => Boolean(ep));
  }, [playerState.playlistIds, episodes]);

  const queueIndex = activeQueue.findIndex((ep) => ep.id === episode.id);
  const nextEpisode =
    activeQueue.length > 1 && queueIndex >= 0
      ? activeQueue[(queueIndex + 1) % activeQueue.length]
      : episodes[(episodeIndex + 1) % episodes.length];
  const prevEpisode =
    activeQueue.length > 1 && queueIndex >= 0
      ? activeQueue[(queueIndex - 1 + activeQueue.length) % activeQueue.length]
      : episodes[(episodeIndex - 1 + episodes.length) % episodes.length];

  const [isPlaying, setIsPlaying] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<PlaybackSpeed>(1);
  const [subtitleMode, setSubtitleMode] = useState<SubtitleMode>('bilingual');
  const [volume, setVolume] = useState<number>(85);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [showRemainingTime, setShowRemainingTime] = useState<boolean>(true);

  // Fullscreen & Netflix Theater state
  const [isNativeFullscreen, setIsNativeFullscreen] = useState<boolean>(false);
  const [companionOpen, setCompanionOpen] = useState<boolean>(false);
  const [companionTab, setCompanionTab] = useState<'transcript' | 'related' | 'party'>('transcript');
  const [introSlateVisible, setIntroSlateVisible] = useState<boolean>(false);
  const [upNextDismissed, setUpNextDismissed] = useState<boolean>(false);

  // Shared Viewing Session (Watch Party + MockWebSocket) state
  const localClientId = useMemo(
    () => `host-${Math.random().toString(36).slice(2, 7)}`,
    []
  );
  const [partyRoomId, setPartyRoomId] = useState<string | null>(
    () => playerState.watchPartyRoomId ?? watchPartyRoomId ?? null
  );
  const [wsStatus, setWsStatus] = useState<'disconnected' | 'connecting' | 'connected'>(
    'disconnected'
  );
  const [partyParticipants, setPartyParticipants] = useState<WatchPartyParticipant[]>([]);
  const [partyMessages, setPartyMessages] = useState<WatchPartyChatMessage[]>([]);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [chatDraft, setChatDraft] = useState<string>('');
  const [includeTimestampInChat, setIncludeTimestampInChat] = useState<boolean>(true);
  const [inviteDrawerOpen, setInviteDrawerOpen] = useState<boolean>(false);
  const [inviteEmailDraft, setInviteEmailDraft] = useState<string>('');
  const [inviteRoleDraft, setInviteRoleDraft] = useState<CollaboratorRole>('Reviewer');
  const [linkCopied, setLinkCopied] = useState<boolean>(false);

  const socketRef = useRef<MockWatchPartyWebSocket | null>(null);
  const processedEventIdsRef = useRef<Set<string>>(new Set());
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const relatedSuggestions = useMemo(
    () => getRelatedEpisodes(episode, episodes, 6),
    [episode, episodes]
  );

  // Auto-hiding HUD & Scrubber state
  const [hudVisible, setHudVisible] = useState<boolean>(true);
  const [isHoveringControls, setIsHoveringControls] = useState<boolean>(false);
  const [activePopover, setActivePopover] = useState<
    'speed' | 'subtitles' | 'chapters' | 'bookmark' | null
  >(null);
  const [bookmarkDraft, setBookmarkDraft] = useState<string>('');
  const [isScrubbing, setIsScrubbing] = useState<boolean>(false);
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [hoverPercent, setHoverPercent] = useState<number>(0);
  const [centerPulse, setCenterPulse] = useState<CenterPulse | null>(null);

  const theaterRef = useRef<HTMLDivElement | null>(null);
  const scrubberRef = useRef<HTMLDivElement | null>(null);
  const hideHudTimerRef = useRef<number | null>(null);
  const clickTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const slateTimerRef = useRef<number | null>(null);
  const latestElapsedRef = useRef<number>(elapsed);
  latestElapsedRef.current = elapsed;

  const duration = Math.max(60, episode.audioDurationSeconds);

  const episodeBookmarks = useMemo(
    () =>
      videoBookmarks
        .filter((bm) => bm.episodeId === episode.id)
        .sort((a, b) => a.timestampSeconds - b.timestampSeconds),
    [videoBookmarks, episode.id]
  );

  const chapters = useMemo(() => {
    const sections = episode.sections.length > 0 ? episode.sections : [];
    const count = Math.max(1, sections.length);
    return sections.map((sec, idx) => ({
      id: sec.id,
      heading: sec.heading,
      body: sec.body,
      banglaNote: sec.banglaNote,
      citation: sec.citation,
      startSeconds: Math.floor((idx / count) * duration),
      pct: (idx / count) * 100,
    }));
  }, [episode.sections, duration]);

  const activeChapter = useMemo(() => {
    if (chapters.length === 0) return null;
    let current = chapters[0];
    for (const ch of chapters) {
      if (elapsed >= ch.startSeconds) current = ch;
    }
    return current;
  }, [chapters, elapsed]);

  const hoverChapter = useMemo(() => {
    if (hoverTime === null || chapters.length === 0) return null;
    let current = chapters[0];
    for (const ch of chapters) {
      if (hoverTime >= ch.startSeconds) current = ch;
    }
    return current;
  }, [chapters, hoverTime]);

  const triggerPulse = useCallback((icon: string, label?: string) => {
    setCenterPulse({ id: Date.now(), icon, label });
    if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = window.setTimeout(() => {
      setCenterPulse(null);
    }, 680);
  }, []);

  const resetHudIdleTimer = useCallback(() => {
    setHudVisible(true);
    if (hideHudTimerRef.current) {
      window.clearTimeout(hideHudTimerRef.current);
      hideHudTimerRef.current = null;
    }
    if (isPlaying && !isHoveringControls && !activePopover && !isScrubbing) {
      hideHudTimerRef.current = window.setTimeout(() => {
        setHudVisible(false);
      }, 2600);
    }
  }, [isPlaying, isHoveringControls, activePopover, isScrubbing]);

  const exitNativeFullscreenSafe = useCallback(async () => {
    const nativeEl = getNativeFullscreenElement();
    if (nativeEl) {
      const doc = document as VendorFullscreenDocument;
      try {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        } else if (doc.msExitFullscreen) {
          await doc.msExitFullscreen();
        }
      } catch {
        // Ignore exit rejections
      }
    }
    setIsNativeFullscreen(false);
  }, []);

  const toggleNativeFullscreen = useCallback(async () => {
    if (isNativeFullscreen) {
      await exitNativeFullscreenSafe();
      triggerPulse('fullscreen_exit', 'Windowed Theater');
      resetHudIdleTimer();
      return;
    }

    const stage = theaterRef.current as VendorFullscreenElement | null;
    if (!stage) return;

    const doc = document as VendorFullscreenDocument;
    const nativeAllowed = document.fullscreenEnabled ?? doc.webkitFullscreenEnabled ?? false;

    if (nativeAllowed) {
      try {
        if (stage.requestFullscreen) {
          await stage.requestFullscreen();
          setIsNativeFullscreen(true);
          triggerPulse('fullscreen', 'OS Fullscreen');
          resetHudIdleTimer();
          return;
        }
        if (stage.webkitRequestFullscreen) {
          await stage.webkitRequestFullscreen();
          setIsNativeFullscreen(true);
          triggerPulse('fullscreen', 'OS Fullscreen');
          resetHudIdleTimer();
          return;
        }
        if (stage.msRequestFullscreen) {
          await stage.msRequestFullscreen();
          setIsNativeFullscreen(true);
          triggerPulse('fullscreen', 'OS Fullscreen');
          resetHudIdleTimer();
          return;
        }
      } catch {
        // Already running in full-viewport Cinema Theater inside iframe
      }
    }

    triggerPulse('fullscreen', 'Cinema Theater Active');
    resetHudIdleTimer();
  }, [isNativeFullscreen, exitNativeFullscreenSafe, triggerPulse, resetHudIdleTimer]);

  // Sync with native Fullscreen API events
  useEffect(() => {
    const handleFullscreenChange = () => {
      const activeEl = getNativeFullscreenElement();
      setIsNativeFullscreen(Boolean(activeEl && activeEl === theaterRef.current));
      setHudVisible(true);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, []);

  // Hydrate starting timestamp + crisp 420ms Netflix title slate on episode launch
  useEffect(() => {
    if (!playerState.open) {
      exitNativeFullscreenSafe();
      setCompanionOpen(false);
      return;
    }

    const savedSec = watchProgress[episode.id];
    const startSec =
      playerState.startTimeSeconds !== undefined
        ? Math.min(duration, Math.max(0, playerState.startTimeSeconds))
        : savedSec !== undefined && savedSec > 0 && savedSec < duration - 5
          ? savedSec
          : 0;

    setElapsed(startSec);
    setIsPlaying(playerState.mode !== 'transcript');
    setActivePopover(null);
    setBookmarkDraft('');
    setUpNextDismissed(false);

    if (playerState.mode === 'video') {
      if (playerState.watchPartyRoomId) {
        setPartyRoomId(playerState.watchPartyRoomId);
      }
      if (playerState.companionTab) {
        setCompanionTab(playerState.companionTab);
        setCompanionOpen(true);
      }
      setIntroSlateVisible(true);
      if (slateTimerRef.current) window.clearTimeout(slateTimerRef.current);
      slateTimerRef.current = window.setTimeout(() => {
        setIntroSlateVisible(false);
      }, 420);
    } else {
      exitNativeFullscreenSafe();
      setIntroSlateVisible(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    playerState.open,
    playerState.mode,
    playerState.episodeId,
    playerState.startTimeSeconds,
    playerState.watchPartyRoomId,
    playerState.companionTab,
  ]);

  // Lock body scroll while Watch Theater or modal is open
  useEffect(() => {
    if (!playerState.open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [playerState.open]);

  // Playback clock tick + Netflix auto-advance to Up Next when episode completes
  useEffect(() => {
    if (!playerState.open || !isPlaying || isScrubbing) return;
    const stepMs = Math.round(1000 / playbackSpeed);
    const timer = window.setInterval(() => {
      setElapsed((prev) => {
        if (prev + 1 >= duration) {
          if (playerState.mode === 'video' && !upNextDismissed && nextEpisode.id !== episode.id) {
            updateWatchProgress(episode.id, duration);
            window.setTimeout(() => {
              openPlayer(
                'video',
                nextEpisode.id,
                0,
                playerState.playlistIds,
                playerState.playlistLabel
              );
            }, 0);
            return duration;
          }
          setIsPlaying(false);
          return duration;
        }
        return prev + 1;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [
    playerState.open,
    playerState.mode,
    playerState.playlistIds,
    playerState.playlistLabel,
    isPlaying,
    isScrubbing,
    playbackSpeed,
    duration,
    upNextDismissed,
    nextEpisode.id,
    episode.id,
    updateWatchProgress,
    openPlayer,
  ]);

  // Persist watch progress every few seconds and on pause
  useEffect(() => {
    if (!playerState.open || playerState.mode === 'transcript') return;
    if (elapsed > 0 && (elapsed % 3 === 0 || !isPlaying)) {
      updateWatchProgress(episode.id, elapsed);
    }
  }, [playerState.open, playerState.mode, elapsed, isPlaying, episode.id, updateWatchProgress]);

  // Manage auto-hide HUD timer
  useEffect(() => {
    if (!playerState.open || playerState.mode !== 'video') return;
    resetHudIdleTimer();
    return () => {
      if (hideHudTimerRef.current) {
        window.clearTimeout(hideHudTimerRef.current);
      }
    };
  }, [
    playerState.open,
    playerState.mode,
    isPlaying,
    isHoveringControls,
    activePopover,
    isScrubbing,
    resetHudIdleTimer,
  ]);

  // Cleanup all timers on unmount
  useEffect(() => {
    return () => {
      if (hideHudTimerRef.current) window.clearTimeout(hideHudTimerRef.current);
      if (clickTimerRef.current) window.clearTimeout(clickTimerRef.current);
      if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
      if (slateTimerRef.current) window.clearTimeout(slateTimerRef.current);
    };
  }, []);

  const emitPlaybackSync = useCallback(
    (
      nextPlaying: boolean,
      nextElapsed: number,
      nextSpeed: PlaybackSpeed,
      actionLabel: string
    ) => {
      const sock = socketRef.current;
      if (!sock || sock.readyState !== MockWatchPartyWebSocket.OPEN || !partyRoomId) return;
      sock.send(
        JSON.stringify({
          type: 'playback:sync',
          eventId: createEventId('sync'),
          roomId: partyRoomId,
          senderId: localClientId,
          senderName: user.name,
          actionLabel,
          playback: {
            isPlaying: nextPlaying,
            elapsed: nextElapsed,
            playbackSpeed: nextSpeed,
            updatedAt: Date.now(),
            updatedBy: user.name,
          },
        })
      );
    },
    [partyRoomId, localClientId, user.name]
  );

  // Connect / disconnect MockWatchPartyWebSocket when a shared room is active
  useEffect(() => {
    if (!playerState.open || playerState.mode !== 'video' || !partyRoomId) {
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
      setWsStatus('disconnected');
      return;
    }

    processedEventIdsRef.current.clear();
    setWsStatus('connecting');
    const ws = new MockWatchPartyWebSocket(partyRoomId, episode.id);
    socketRef.current = ws;

    ws.onopen = () => {
      setWsStatus('connected');
      ws.send(
        JSON.stringify({
          type: 'session:join',
          eventId: createEventId('join'),
          roomId: partyRoomId,
          episodeId: episode.id,
          participant: {
            id: localClientId,
            name: user.name,
            role: user.role,
            initials: user.avatarInitials,
            accentColor: '#adc6ff',
            status: 'connected',
            isHost: true,
          },
          initialPlayback: {
            isPlaying,
            elapsed: latestElapsedRef.current,
            playbackSpeed,
            updatedAt: Date.now(),
            updatedBy: user.name,
          },
        })
      );
    };

    ws.onmessage = (ev) => {
      let evt: WatchPartyServerEvent;
      try {
        evt = JSON.parse(ev.data) as WatchPartyServerEvent;
      } catch {
        return;
      }
      if (processedEventIdsRef.current.has(evt.eventId)) return;
      processedEventIdsRef.current.add(evt.eventId);

      if (evt.type === 'session:init') {
        setPartyParticipants(evt.participants);
        setPartyMessages(evt.messages);
        if (evt.participants.length > 1) {
          setIsPlaying(evt.playback.isPlaying);
          setElapsed(evt.playback.elapsed);
          setPlaybackSpeed(evt.playback.playbackSpeed);
        }
      } else if (evt.type === 'user:joined') {
        setPartyParticipants((prev) => {
          const exists = prev.some((p) => p.id === evt.participant.id);
          return exists
            ? prev.map((p) => (p.id === evt.participant.id ? evt.participant : p))
            : [...prev, evt.participant];
        });
        setPartyMessages((prev) =>
          prev.some((m) => m.id === evt.systemMessage.id) ? prev : [...prev, evt.systemMessage]
        );
        if (evt.participant.id !== localClientId) {
          showToast(`${evt.participant.name} joined watch party ${evt.roomId}.`, 'info');
        }
      } else if (evt.type === 'user:left') {
        setPartyParticipants((prev) =>
          prev.map((p) => (p.id === evt.participantId ? { ...p, status: 'left' } : p))
        );
        setPartyMessages((prev) =>
          prev.some((m) => m.id === evt.systemMessage.id) ? prev : [...prev, evt.systemMessage]
        );
      } else if (evt.type === 'playback:sync') {
        if (evt.senderId !== localClientId) {
          setIsPlaying(evt.playback.isPlaying);
          setElapsed(evt.playback.elapsed);
          setPlaybackSpeed(evt.playback.playbackSpeed);
          updateWatchProgress(episode.id, evt.playback.elapsed);
          triggerPulse(
            'sync',
            `Synced · ${evt.senderName} (${formatTimestamp(evt.playback.elapsed)})`
          );
        }
      } else if (evt.type === 'chat:message') {
        setPartyMessages((prev) =>
          prev.some((m) => m.id === evt.message.id) ? prev : [...prev, evt.message]
        );
      } else if (evt.type === 'typing:status') {
        if (evt.userId === localClientId) return;
        setTypingUsers((prev) => {
          if (evt.isTyping) {
            return prev.includes(evt.userName) ? prev : [...prev, evt.userName];
          }
          return prev.filter((name) => name !== evt.userName);
        });
      }
    };

    ws.onclose = () => {
      setWsStatus('disconnected');
    };

    return () => {
      ws.close();
      if (socketRef.current === ws) {
        socketRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerState.open, playerState.mode, partyRoomId, episode.id, localClientId]);

  useEffect(() => {
    if (companionOpen && companionTab === 'party') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [partyMessages.length, companionOpen, companionTab]);

  const startWatchPartySession = useCallback(() => {
    const code = generateWatchPartyCode();
    setWatchPartyRoomId(code);
    setPartyRoomId(code);
    setCompanionTab('party');
    setCompanionOpen(true);
    setInviteDrawerOpen(true);
    showToast(`Watch Party ${code} live — invite collaborators to watch together.`, 'success');
  }, [setWatchPartyRoomId, showToast]);

  const leaveWatchPartySession = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.close();
      socketRef.current = null;
    }
    setPartyRoomId(null);
    setWatchPartyRoomId(null);
    setPartyParticipants([]);
    setPartyMessages([]);
    setTypingUsers([]);
    setWsStatus('disconnected');
    showToast('Left shared viewing session.', 'info');
  }, [setWatchPartyRoomId, showToast]);

  const handleInviteExistingCollaborator = (collab: Collaborator) => {
    const sock = socketRef.current;
    if (!sock || sock.readyState !== MockWatchPartyWebSocket.OPEN || !partyRoomId) return;
    sock.send(
      JSON.stringify({
        type: 'invite:collaborator',
        eventId: createEventId('inv'),
        roomId: partyRoomId,
        inviterName: user.name,
        collaborator: {
          id: collab.id,
          name: collab.name,
          role: collab.role,
          initials: collab.initials,
          accentColor: collab.accentColor,
          status: 'invited',
        },
      })
    );
    showToast(`Invited ${collab.name} to room ${partyRoomId}.`, 'success');
  };

  const handleInviteByEmail = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = inviteEmailDraft.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      showToast('Enter a valid collaborator email address.', 'warning');
      return;
    }
    const derivedName =
      cleanEmail
        .split('@')[0]
        .replace(/[._-]/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase()) || 'Invited Fellow';
    const initials =
      derivedName
        .split(' ')
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase() || 'IF';

    inviteCollaborator(cleanEmail, inviteRoleDraft);

    const sock = socketRef.current;
    if (sock && sock.readyState === MockWatchPartyWebSocket.OPEN && partyRoomId) {
      sock.send(
        JSON.stringify({
          type: 'invite:collaborator',
          eventId: createEventId('inv'),
          roomId: partyRoomId,
          inviterName: user.name,
          collaborator: {
            id: `guest-${Date.now()}`,
            name: derivedName,
            role: inviteRoleDraft,
            initials,
            accentColor: '#ffb786',
            status: 'invited',
          },
        })
      );
    }
    setInviteEmailDraft('');
  };

  const handleCopyInviteLink = async () => {
    if (!partyRoomId) return;
    const base = window.location.href.split('#')[0];
    const inviteUrl = `${base}#/episode-detail?episode=${encodeURIComponent(episode.id)}&party=${encodeURIComponent(partyRoomId)}`;
    try {
      await navigator.clipboard?.writeText(inviteUrl);
    } catch {
      // Ignore restricted clipboard environments
    }
    setLinkCopied(true);
    window.setTimeout(() => setLinkCopied(false), 2200);
    showToast(`Copied invite link for Watch Party ${partyRoomId}.`, 'success');
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatDraft.trim();
    if (!text) return;
    const sock = socketRef.current;
    if (!sock || sock.readyState !== MockWatchPartyWebSocket.OPEN || !partyRoomId) {
      showToast('Connect to a Watch Party session to send chat messages.', 'warning');
      return;
    }
    const message: WatchPartyChatMessage = {
      id: createEventId('msg'),
      senderId: localClientId,
      senderName: user.name,
      senderRole: user.role,
      senderInitials: user.avatarInitials,
      senderColor: '#adc6ff',
      text,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      timestampSeconds: includeTimestampInChat ? Math.floor(elapsed) : undefined,
      kind: 'user',
    };
    sock.send(
      JSON.stringify({
        type: 'chat:send',
        eventId: createEventId('chat'),
        roomId: partyRoomId,
        message,
      })
    );
    setChatDraft('');
  };

  const seekBy = useCallback(
    (deltaSeconds: number) => {
      const next = Math.max(0, Math.min(duration, latestElapsedRef.current + deltaSeconds));
      setElapsed(next);
      updateWatchProgress(episode.id, next);
      emitPlaybackSync(
        isPlaying,
        next,
        playbackSpeed,
        `jumped ${deltaSeconds < 0 ? `${deltaSeconds}s` : `+${deltaSeconds}s`} to ${formatTimestamp(next)}`
      );
      triggerPulse(
        deltaSeconds < 0 ? 'replay_10' : 'forward_10',
        deltaSeconds < 0 ? `${deltaSeconds}s` : `+${deltaSeconds}s`
      );
      resetHudIdleTimer();
    },
    [
      duration,
      episode.id,
      updateWatchProgress,
      emitPlaybackSync,
      isPlaying,
      playbackSpeed,
      triggerPulse,
      resetHudIdleTimer,
    ]
  );

  const togglePlayPause = useCallback(() => {
    const next = !isPlaying;
    const nextElapsed = next && latestElapsedRef.current >= duration ? 0 : latestElapsedRef.current;
    if (next && latestElapsedRef.current >= duration) {
      setElapsed(0);
    }
    setIsPlaying(next);
    emitPlaybackSync(
      next,
      nextElapsed,
      playbackSpeed,
      next
        ? `resumed playback at ${formatTimestamp(nextElapsed)}`
        : `paused playback at ${formatTimestamp(nextElapsed)}`
    );
    triggerPulse(next ? 'play_arrow' : 'pause', next ? 'Playing' : 'Paused');
    resetHudIdleTimer();
  }, [isPlaying, duration, playbackSpeed, emitPlaybackSync, triggerPulse, resetHudIdleTimer]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      triggerPulse(next ? 'volume_off' : 'volume_up', next ? 'Muted' : `${volume}%`);
      return next;
    });
    resetHudIdleTimer();
  }, [triggerPulse, volume, resetHudIdleTimer]);

  const cycleSubtitles = useCallback(() => {
    setSubtitleMode((prev) => {
      const next: SubtitleMode = prev === 'bilingual' ? 'en' : prev === 'en' ? 'off' : 'bilingual';
      const label =
        next === 'bilingual' ? 'CC: EN + বাংলা' : next === 'en' ? 'CC: English' : 'CC: Off';
      triggerPulse('closed_caption', label);
      return next;
    });
    resetHudIdleTimer();
  }, [triggerPulse, resetHudIdleTimer]);

  const openBookmarkComposer = useCallback(() => {
    setIsPlaying(false);
    setActivePopover('bookmark');
    setHudVisible(true);
  }, []);

  const handleSaveBookmark = (e: React.FormEvent) => {
    e.preventDefault();
    addVideoBookmark({
      episodeId: episode.id,
      timestampSeconds: elapsed,
      chapterTitle: activeChapter?.heading || episode.discipline,
      note: bookmarkDraft,
    });
    setBookmarkDraft('');
    setActivePopover(null);
    triggerPulse('bookmark_added', `Pinned ${formatTimestamp(elapsed)}`);
  };

  const handleCloseTheater = useCallback(() => {
    if (playerState.mode !== 'transcript') {
      updateWatchProgress(episode.id, latestElapsedRef.current);
    }
    if (isNativeFullscreen) {
      exitNativeFullscreenSafe();
    }
    closePlayer();
  }, [
    playerState.mode,
    episode.id,
    updateWatchProgress,
    isNativeFullscreen,
    exitNativeFullscreenSafe,
    closePlayer,
  ]);

  const seekToAbsolute = useCallback(
    (targetSeconds: number, pulseIcon: string, pulseLabel: string) => {
      const clamped = Math.max(0, Math.min(duration, Math.round(targetSeconds)));
      setElapsed(clamped);
      updateWatchProgress(episode.id, clamped);
      emitPlaybackSync(
        isPlaying,
        clamped,
        playbackSpeed,
        `jumped to ${formatTimestamp(clamped)}`
      );
      triggerPulse(pulseIcon, pulseLabel);
      resetHudIdleTimer();
    },
    [
      duration,
      episode.id,
      updateWatchProgress,
      emitPlaybackSync,
      isPlaying,
      playbackSpeed,
      triggerPulse,
      resetHudIdleTimer,
    ]
  );

  const stepPlaybackSpeed = useCallback(
    (direction: -1 | 1) => {
      const currentIdx = SPEED_OPTIONS.indexOf(playbackSpeed);
      const safeIdx = currentIdx === -1 ? 1 : currentIdx;
      const nextIdx = Math.max(0, Math.min(SPEED_OPTIONS.length - 1, safeIdx + direction));
      const nextSpeed = SPEED_OPTIONS[nextIdx];
      setPlaybackSpeed(nextSpeed);
      emitPlaybackSync(
        isPlaying,
        latestElapsedRef.current,
        nextSpeed,
        `set playback speed to ${nextSpeed}x`
      );
      triggerPulse('speed', `${nextSpeed}x`);
      resetHudIdleTimer();
    },
    [playbackSpeed, isPlaying, emitPlaybackSync, triggerPulse, resetHudIdleTimer]
  );

  // Professional streaming-grade global keyboard controls (Video & Audio modes)
  useEffect(() => {
    if (!playerState.open || (playerState.mode !== 'video' && playerState.mode !== 'audio')) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditable =
        Boolean(target) &&
        (target!.tagName === 'INPUT' ||
          target!.tagName === 'TEXTAREA' ||
          target!.tagName === 'SELECT' ||
          target!.isContentEditable ||
          Boolean(target!.closest('[contenteditable="true"], [role="textbox"]')));

      if (isEditable) {
        if (event.key === 'Escape' && activePopover) {
          event.preventDefault();
          event.stopPropagation();
          setActivePopover(null);
        }
        return;
      }

      if (event.ctrlKey || event.metaKey || event.altKey) return;

      // Let '?' propagate to KeyboardShortcutsOverlay so help can open over the player
      if (event.key === '?') return;

      if (event.key === 'Escape') {
        // If KeyboardShortcutsOverlay is open above the player, let it handle Escape first
        if (document.querySelector('[data-shortcuts-modal="true"]')) {
          return;
        }
        if (activePopover) {
          event.preventDefault();
          event.stopPropagation();
          setActivePopover(null);
          return;
        }
        if (isNativeFullscreen) {
          event.preventDefault();
          event.stopPropagation();
          exitNativeFullscreenSafe();
          triggerPulse('fullscreen_exit', 'Windowed Theater');
          return;
        }
        if (companionOpen) {
          event.preventDefault();
          event.stopPropagation();
          setCompanionOpen(false);
          return;
        }
        event.preventDefault();
        event.stopPropagation();
        handleCloseTheater();
        return;
      }

      const lower = event.key.toLowerCase();

      // Playback speed stepping: '<' (Shift+,) and '>' (Shift+.)
      if (event.key === '<' || (event.shiftKey && event.code === 'Comma')) {
        event.preventDefault();
        event.stopPropagation();
        stepPlaybackSpeed(-1);
        return;
      }
      if (event.key === '>' || (event.shiftKey && event.code === 'Period')) {
        event.preventDefault();
        event.stopPropagation();
        stepPlaybackSpeed(1);
        return;
      }

      // Episode navigation: Shift+N (next) / Shift+P (previous)
      if (event.shiftKey && lower === 'n') {
        event.preventDefault();
        event.stopPropagation();
        if (nextEpisode && nextEpisode.id !== episode.id) {
          updateWatchProgress(episode.id, latestElapsedRef.current);
          openPlayer(
            playerState.mode,
            nextEpisode.id,
            watchProgress[nextEpisode.id],
            playerState.playlistIds,
            playerState.playlistLabel
          );
          showToast(`Up Next: ${nextEpisode.title}`, 'info');
        }
        return;
      }
      if (event.shiftKey && lower === 'p') {
        event.preventDefault();
        event.stopPropagation();
        if (prevEpisode && prevEpisode.id !== episode.id) {
          updateWatchProgress(episode.id, latestElapsedRef.current);
          openPlayer(
            playerState.mode,
            prevEpisode.id,
            watchProgress[prevEpisode.id],
            playerState.playlistIds,
            playerState.playlistLabel
          );
          showToast(`Previous: ${prevEpisode.title}`, 'info');
        }
        return;
      }

      // Ignore other Shift combos
      if (event.shiftKey) return;

      // Number keys 0-9 jump to 0%-90% of episode duration
      if (/^[0-9]$/.test(event.key)) {
        event.preventDefault();
        event.stopPropagation();
        const pct = Number(event.key) * 10;
        const targetSec = Math.round((duration * pct) / 100);
        seekToAbsolute(targetSec, 'fast_forward', `${pct}% • ${formatTimestamp(targetSec)}`);
        return;
      }

      if (event.key === 'Home') {
        event.preventDefault();
        event.stopPropagation();
        seekToAbsolute(0, 'skip_previous', '0:00');
        return;
      }
      if (event.key === 'End') {
        event.preventDefault();
        event.stopPropagation();
        const endSec = Math.max(0, duration - 1);
        seekToAbsolute(endSec, 'skip_next', formatTimestamp(endSec));
        return;
      }

      if (event.code === 'Space' || lower === 'k') {
        event.preventDefault();
        event.stopPropagation();
        togglePlayPause();
      } else if (lower === 'f') {
        event.preventDefault();
        event.stopPropagation();
        if (playerState.mode === 'audio') {
          updateWatchProgress(episode.id, latestElapsedRef.current);
          openPlayer(
            'video',
            episode.id,
            latestElapsedRef.current,
            playerState.playlistIds,
            playerState.playlistLabel
          );
        } else {
          toggleNativeFullscreen();
        }
      } else if (lower === 'b' && playerState.mode === 'video') {
        event.preventDefault();
        event.stopPropagation();
        openBookmarkComposer();
      } else if (lower === 't' && playerState.mode === 'video') {
        event.preventDefault();
        event.stopPropagation();
        setCompanionOpen((prev) => !prev);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        event.stopPropagation();
        seekBy(-5);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        event.stopPropagation();
        seekBy(5);
      } else if (lower === 'j') {
        event.preventDefault();
        event.stopPropagation();
        seekBy(-10);
      } else if (lower === 'l') {
        event.preventDefault();
        event.stopPropagation();
        seekBy(10);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        event.stopPropagation();
        setIsMuted(false);
        setVolume((prev) => {
          const next = Math.min(100, prev + 10);
          triggerPulse('volume_up', `${next}%`);
          return next;
        });
        resetHudIdleTimer();
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        event.stopPropagation();
        setVolume((prev) => {
          const next = Math.max(0, prev - 10);
          if (next === 0) setIsMuted(true);
          triggerPulse(next === 0 ? 'volume_off' : 'volume_down', `${next}%`);
          return next;
        });
        resetHudIdleTimer();
      } else if (lower === 'm') {
        event.preventDefault();
        event.stopPropagation();
        toggleMute();
      } else if (lower === 'c' && playerState.mode === 'video') {
        event.preventDefault();
        event.stopPropagation();
        cycleSubtitles();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [
    playerState.open,
    playerState.mode,
    playerState.playlistIds,
    playerState.playlistLabel,
    episode.id,
    duration,
    nextEpisode,
    prevEpisode,
    watchProgress,
    isNativeFullscreen,
    companionOpen,
    activePopover,
    exitNativeFullscreenSafe,
    handleCloseTheater,
    togglePlayPause,
    toggleNativeFullscreen,
    openBookmarkComposer,
    seekBy,
    seekToAbsolute,
    stepPlaybackSpeed,
    toggleMute,
    cycleSubtitles,
    triggerPulse,
    resetHudIdleTimer,
    updateWatchProgress,
    openPlayer,
    showToast,
  ]);

  const computeTimeFromClientX = useCallback(
    (clientX: number) => {
      const bar = scrubberRef.current;
      if (!bar) return { pct: 0, seconds: 0 };
      const rect = bar.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
      return {
        pct: ratio * 100,
        seconds: Math.round(ratio * duration),
      };
    },
    [duration]
  );

  const handleScrubberPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsScrubbing(true);
    const { pct, seconds } = computeTimeFromClientX(e.clientX);
    setElapsed(seconds);
    setHoverPercent(pct);
    setHoverTime(seconds);
  };

  const handleScrubberPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const { pct, seconds } = computeTimeFromClientX(e.clientX);
    setHoverPercent(pct);
    setHoverTime(seconds);
    if (isScrubbing) {
      setElapsed(seconds);
    }
  };

  const handleScrubberPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isScrubbing) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsScrubbing(false);
    updateWatchProgress(episode.id, latestElapsedRef.current);
    emitPlaybackSync(
      isPlaying,
      latestElapsedRef.current,
      playbackSpeed,
      `scrubbed to ${formatTimestamp(latestElapsedRef.current)}`
    );
    resetHudIdleTimer();
  };

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-player-control="true"]')) return;
    if (activePopover) {
      setActivePopover(null);
      return;
    }
    if (clickTimerRef.current) {
      window.clearTimeout(clickTimerRef.current);
      clickTimerRef.current = null;
      return;
    }
    clickTimerRef.current = window.setTimeout(() => {
      clickTimerRef.current = null;
      togglePlayPause();
    }, 210);
  };

  const handleStageDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-player-control="true"]')) return;
    if (clickTimerRef.current) {
      window.clearTimeout(clickTimerRef.current);
      clickTimerRef.current = null;
    }
    toggleNativeFullscreen();
  };

  if (!playerState.open) return null;

  const progressPct = Math.min(100, (elapsed / duration) * 100);
  const bufferedPct = Math.min(100, progressPct + 14);
  const remainingSeconds = Math.max(0, duration - elapsed);
  const effectiveVolume = isMuted ? 0 : volume;
  const volumeIcon =
    effectiveVolume === 0 ? 'volume_off' : effectiveVolume < 50 ? 'volume_down' : 'volume_up';

  const showSkipIntro =
    elapsed >= 3 && elapsed <= 32 && chapters.length > 1 && chapters[1].startSeconds > 32;
  const showUpNextCard =
    remainingSeconds <= 12 &&
    remainingSeconds > 0 &&
    !upNextDismissed &&
    nextEpisode.id !== episode.id;

  const switchMode = (mode: PlayerMode) => {
    updateWatchProgress(episode.id, elapsed);
    if (mode !== 'video' && isNativeFullscreen) {
      exitNativeFullscreenSafe();
    }
    openPlayer(
      mode,
      episode.id,
      elapsed,
      playerState.playlistIds,
      playerState.playlistLabel
    );
  };

  const handleCiteDownload = () => {
    const bib = downloadEpisodeBibtex(episode);
    navigator.clipboard?.writeText(bib).catch(() => {});
    showToast(`Downloaded ${episode.episodeCode} BibTeX (.bib) & copied to clipboard.`, 'success');
  };

  const activeCaptionEnglish =
    activeChapter?.body.split(/(?<=[.!?])\s+/)[0] || episode.summary;
  const activeCaptionBangla =
    activeChapter?.banglaNote || 'গবেষণা ও পাণ্ডুলিপি বিশ্লেষণের সমন্বিত ডিজিটাল আর্কাইভ।';

  // =========================================================================
  // 1. NETFLIX FULL-VIEWPORT WATCH THEATER (Video / Start Episode Experience)
  // =========================================================================
  if (playerState.mode === 'video') {
    return (
      <div
        ref={theaterRef}
        role="dialog"
        aria-modal="true"
        aria-label={`Watching ${episode.title}`}
        className="fixed inset-0 z-[150] w-screen h-screen bg-black text-white flex overflow-hidden select-none animate-okkhor-fade-in"
      >
        {/* Main Full-Bleed Cinema Stage */}
        <div
          onMouseMove={resetHudIdleTimer}
          onMouseLeave={() => {
            if (isPlaying && !activePopover && !isScrubbing) {
              setHudVisible(false);
            }
          }}
          onClick={handleStageClick}
          onDoubleClick={handleStageDoubleClick}
          className={`group/player relative flex-1 h-full overflow-hidden bg-black ${
            !hudVisible && isPlaying ? 'cursor-none' : 'cursor-pointer'
          }`}
        >
          {/* Cinematic Video Canvas */}
          <div className="absolute inset-0 overflow-hidden bg-black">
            <SmartImage
              src={!isOnline && cachedPosterUrl ? cachedPosterUrl : episode.image}
              alt={episode.title}
              className={`w-full h-full object-cover transition-transform duration-[14000ms] ease-linear ${
                isPlaying ? 'scale-110 opacity-85' : 'scale-100 opacity-60'
              }`}
            />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_38%,rgba(0,0,0,0.78)_100%)] pointer-events-none" />
          </div>

          {/* Crisp 420ms Cinematic Launch Slate */}
          {introSlateVisible && (
            <div className="pointer-events-none absolute inset-0 z-40 bg-black/85 flex flex-col items-center justify-center gap-2 text-center px-6 animate-okkhor-fade-in">
              <span className="text-[11px] font-bold uppercase tracking-[0.28em] text-primary">
                Okkhor Cinema • {episode.episodeCode}
              </span>
              <h2 className="font-headline text-2xl sm:text-4xl font-extrabold text-white max-w-2xl">
                {episode.title}
              </h2>
              <p className="text-xs text-white/65">
                {elapsed > 5
                  ? `Resuming at ${formatTimestamp(elapsed)}`
                  : 'Starting 4K HDR Lecture Stream'}
              </p>
            </div>
          )}

          {/* Center Animated Action Pulse */}
          {centerPulse && (
            <div
              key={centerPulse.id}
              className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
            >
              <div className="flex flex-col items-center gap-1.5 px-6 py-4 rounded-2xl bg-black/75 backdrop-blur-md border border-white/15 text-white shadow-2xl animate-okkhor-fade-in">
                <span className="material-symbols-outlined text-4xl">{centerPulse.icon}</span>
                {centerPulse.label && (
                  <span className="text-xs font-bold tracking-wider uppercase">
                    {centerPulse.label}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Paused Center Play Indicator */}
          {!isPlaying && !centerPulse && !introSlateVisible && activePopover !== 'bookmark' && (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-black/60 backdrop-blur-md border border-white/25 text-white flex items-center justify-center shadow-2xl transition-transform group-hover/player:scale-105">
                <span className="material-symbols-outlined text-5xl ml-1">play_arrow</span>
              </div>
            </div>
          )}

          {/* Top Cinema Bar (Back to Episode + Title + Companion Toggles) */}
          <div
            data-player-control="true"
            onMouseEnter={() => setIsHoveringControls(true)}
            onMouseLeave={() => setIsHoveringControls(false)}
            className={`absolute top-0 inset-x-0 z-30 bg-gradient-to-b from-black/90 via-black/45 to-transparent px-4 sm:px-8 pt-5 pb-12 flex items-start justify-between gap-4 transition-opacity duration-300 ${
              hudVisible || !isPlaying ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <button
                type="button"
                onClick={handleCloseTheater}
                aria-label="Back to episode page"
                className="group/back inline-flex items-center gap-2 px-3 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors shrink-0"
              >
                <span className="material-symbols-outlined text-xl group-hover/back:-translate-x-0.5 transition-transform">
                  arrow_back
                </span>
                <span className="hidden sm:inline text-xs font-bold">Back</span>
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-white/15 backdrop-blur-sm text-[10px] font-bold tracking-widest uppercase text-white border border-white/15">
                    {isCachedOffline && !isOnline ? 'Local Cache' : '4K HDR'}
                  </span>
                  {isCachedOffline && (
                    <span className="px-2 py-0.5 rounded bg-tertiary/25 text-[10px] font-bold tracking-wider uppercase text-tertiary border border-tertiary/40">
                      Offline Ready
                    </span>
                  )}
                  {activeQueue.length > 1 && queueIndex >= 0 && (
                    <span className="px-2 py-0.5 rounded bg-primary/30 text-[10px] font-bold tracking-wider uppercase text-primary border border-primary/40">
                      {playerState.playlistLabel ? `${playerState.playlistLabel} · ` : ''}
                      {queueIndex + 1}/{activeQueue.length}
                    </span>
                  )}
                  <span className="text-[11px] font-bold uppercase tracking-wider text-white/75 truncate">
                    {episode.episodeCode}
                    {activeChapter ? ` • ${activeChapter.heading}` : ''}
                  </span>
                </div>
                <h2 className="font-headline font-bold text-base sm:text-xl text-white truncate mt-0.5">
                  {episode.title}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('okkhor:toggle-shortcuts'))}
                title="Keyboard Shortcuts (?)"
                aria-label="Show video keyboard shortcuts"
                className="p-2 rounded-xl bg-black/55 hover:bg-black/80 text-white border border-white/15 flex items-center justify-center transition-colors"
              >
                <span className="material-symbols-outlined text-base">keyboard</span>
              </button>

              <button
                type="button"
                onClick={openBookmarkComposer}
                title="Pin Timestamped Note (B)"
                className="px-3 py-2 rounded-xl bg-black/55 hover:bg-black/80 text-xs font-bold text-amber-300 border border-amber-400/35 flex items-center gap-1.5 transition-colors"
              >
                <span className="material-symbols-outlined text-base">bookmark_add</span>
                <span className="hidden md:inline">Pin Note</span>
              </button>

              <button
                type="button"
                onClick={() => setActivePopover((p) => (p === 'chapters' ? null : 'chapters'))}
                className="px-3 py-2 rounded-xl bg-black/55 hover:bg-black/80 text-xs font-semibold text-white border border-white/15 flex items-center gap-1.5 transition-colors"
              >
                <span className="material-symbols-outlined text-base">list</span>
                <span className="hidden md:inline">Chapters</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (companionOpen && companionTab === 'transcript') {
                    setCompanionOpen(false);
                  } else {
                    setCompanionTab('transcript');
                    setCompanionOpen(true);
                  }
                }}
                title="Toggle Transcript & Notes Drawer (T)"
                className={`px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-colors ${
                  companionOpen && companionTab === 'transcript'
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-black/55 hover:bg-black/80 text-white border-white/15'
                }`}
              >
                <span className="material-symbols-outlined text-base">menu_book</span>
                <span className="hidden sm:inline">Transcript</span>
                {episodeBookmarks.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-black/25 text-[10px] font-mono">
                    {episodeBookmarks.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (companionOpen && companionTab === 'related') {
                    setCompanionOpen(false);
                  } else {
                    setCompanionTab('related');
                    setCompanionOpen(true);
                  }
                }}
                title="Browse More Like This"
                className={`px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-colors ${
                  companionOpen && companionTab === 'related'
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-black/55 hover:bg-black/80 text-white border-white/15'
                }`}
              >
                <span className="material-symbols-outlined text-base">auto_awesome_motion</span>
                <span className="hidden lg:inline">More Like This</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!partyRoomId) {
                    startWatchPartySession();
                  } else if (companionOpen && companionTab === 'party') {
                    setCompanionOpen(false);
                  } else {
                    setCompanionTab('party');
                    setCompanionOpen(true);
                  }
                }}
                title="Shared Viewing Session & Live Chat"
                className={`px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-colors ${
                  companionOpen && companionTab === 'party'
                    ? 'bg-primary text-on-primary border-primary'
                    : partyRoomId
                      ? 'bg-tertiary/20 text-tertiary border-tertiary/45 hover:bg-tertiary/30'
                      : 'bg-black/55 hover:bg-black/80 text-white border-white/15'
                }`}
              >
                <span className="material-symbols-outlined text-base">groups</span>
                <span className="hidden sm:inline">
                  {partyRoomId ? 'Watch Party' : 'Watch Together'}
                </span>
                {partyRoomId && (
                  <span className="px-1.5 py-0.5 rounded bg-black/30 text-[10px] font-mono tabular-nums">
                    {partyParticipants.filter((p) => p.status === 'connected').length || 1}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => switchMode('audio')}
                title="Switch to Lossless Audio Mode"
                aria-label="Switch to audio mode"
                className="p-2 rounded-xl bg-black/55 hover:bg-black/80 text-white/85 hover:text-white border border-white/15 transition-colors"
              >
                <span className="material-symbols-outlined text-lg">headphones</span>
              </button>
            </div>
          </div>

          {/* Inline Timestamped Bookmark Composer Overlay */}
          {activePopover === 'bookmark' && (
            <form
              data-player-control="true"
              onSubmit={handleSaveBookmark}
              onMouseEnter={() => setIsHoveringControls(true)}
              onMouseLeave={() => setIsHoveringControls(false)}
              className="absolute inset-x-4 sm:inset-x-auto sm:right-8 top-20 z-40 sm:w-84 rounded-xl bg-black/92 backdrop-blur-xl border border-amber-400/35 p-4 shadow-2xl space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-amber-300 text-lg">
                    bookmark_add
                  </span>
                  <span className="text-xs font-bold text-white">
                    Note at{' '}
                    <span className="font-mono text-amber-300">{formatTimestamp(elapsed)}</span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActivePopover(null)}
                  className="text-white/60 hover:text-white"
                >
                  <span className="material-symbols-outlined text-base">close</span>
                </button>
              </div>
              <textarea
                rows={2}
                autoFocus
                value={bookmarkDraft}
                onChange={(e) => setBookmarkDraft(e.target.value)}
                placeholder="Capture a key insight, equation, or citation note..."
                className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-xs text-white placeholder:text-white/50 focus:outline-none focus:border-amber-300 resize-none"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActivePopover(null)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white/75 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-lg bg-amber-400 text-black text-xs font-bold hover:bg-amber-300"
                >
                  Save Note
                </button>
              </div>
            </form>
          )}

          {/* Chapters Popover */}
          {activePopover === 'chapters' && (
            <div
              data-player-control="true"
              onMouseEnter={() => setIsHoveringControls(true)}
              onMouseLeave={() => setIsHoveringControls(false)}
              className="absolute top-20 right-4 sm:right-8 z-40 w-76 max-h-72 overflow-y-auto custom-scrollbar rounded-xl bg-black/92 backdrop-blur-xl border border-white/15 p-2 shadow-2xl"
            >
              <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-widest text-white/60">
                Manuscript Chapters
              </div>
              {chapters.map((ch, idx) => {
                const isCurrent = activeChapter?.id === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      setElapsed(ch.startSeconds);
                      updateWatchProgress(episode.id, ch.startSeconds);
                      emitPlaybackSync(
                        isPlaying,
                        ch.startSeconds,
                        playbackSpeed,
                        `jumped to chapter "${ch.heading}" (${formatTimestamp(ch.startSeconds)})`
                      );
                      setActivePopover(null);
                      triggerPulse('fast_forward', ch.heading);
                    }}
                    className={`w-full text-left px-2.5 py-2 rounded-lg flex items-center justify-between gap-2 text-xs transition-colors ${
                      isCurrent
                        ? 'bg-primary text-on-primary font-bold'
                        : 'text-white/85 hover:bg-white/10'
                    }`}
                  >
                    <span className="truncate">
                      {idx + 1}. {ch.heading}
                    </span>
                    <span className="font-mono text-[11px] opacity-80 shrink-0">
                      {formatTimestamp(ch.startSeconds)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Netflix-style "Skip Intro" Chip */}
          {showSkipIntro && (
            <button
              type="button"
              data-player-control="true"
              onClick={() => {
                const targetSec = chapters[1].startSeconds;
                setElapsed(targetSec);
                updateWatchProgress(episode.id, targetSec);
                emitPlaybackSync(
                  isPlaying,
                  targetSec,
                  playbackSpeed,
                  `skipped intro to ${formatTimestamp(targetSec)}`
                );
                triggerPulse('fast_forward', 'Skipped Intro');
              }}
              className={`absolute right-5 sm:right-8 z-30 px-4 py-2 rounded-lg bg-white text-black font-headline font-extrabold text-xs sm:text-sm tracking-wide shadow-2xl hover:bg-white/90 active:scale-95 transition-all flex items-center gap-1.5 ${
                hudVisible || !isPlaying ? 'bottom-32' : 'bottom-12'
              }`}
            >
              <span>Skip Intro</span>
              <span className="material-symbols-outlined text-base">skip_next</span>
            </button>
          )}

          {/* Netflix-style "Up Next" Auto-Play Countdown Card */}
          {showUpNextCard && (
            <div
              data-player-control="true"
              onMouseEnter={() => setIsHoveringControls(true)}
              onMouseLeave={() => setIsHoveringControls(false)}
              className={`absolute right-5 sm:right-8 z-30 w-72 sm:w-80 rounded-2xl bg-black/90 backdrop-blur-xl border border-white/20 p-3.5 shadow-2xl space-y-3 animate-okkhor-fade-in ${
                hudVisible || !isPlaying ? 'bottom-32' : 'bottom-10'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider">
                <span className="text-primary">Up Next in {remainingSeconds}s</span>
                <button
                  type="button"
                  onClick={() => setUpNextDismissed(true)}
                  className="text-white/60 hover:text-white"
                >
                  Cancel
                </button>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-20 h-12 rounded-lg overflow-hidden shrink-0 border border-white/15 relative">
                  <SmartImage
                    src={nextEpisode.image}
                    alt={nextEpisode.title}
                    className="w-full h-full object-cover"
                  />
                  <ThumbnailProgressOverlay
                    episode={nextEpisode}
                    watchedSeconds={watchProgress[nextEpisode.id]}
                    showStatusTag={false}
                    barHeightClass="h-1"
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold text-white/60 uppercase">
                    {nextEpisode.episodeCode}
                  </div>
                  <div className="text-xs font-bold text-white line-clamp-2">
                    {nextEpisode.title}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  updateWatchProgress(episode.id, duration);
                  openPlayer(
                    'video',
                    nextEpisode.id,
                    0,
                    playerState.playlistIds,
                    playerState.playlistLabel
                  );
                }}
                className="w-full py-2 rounded-lg bg-white text-black text-xs font-extrabold hover:bg-white/90 transition-colors flex items-center justify-center gap-1.5"
              >
                <span className="material-symbols-outlined text-base">play_arrow</span>
                Play Next Episode
              </button>
            </div>
          )}

          {/* Synchronized Subtitles Overlay */}
          {subtitleMode !== 'off' && !introSlateVisible && (
            <div
              className={`pointer-events-none absolute inset-x-4 z-20 flex justify-center transition-all duration-300 ${
                hudVisible || !isPlaying ? 'bottom-28 sm:bottom-32' : 'bottom-10'
              }`}
            >
              <div className="bg-black/78 backdrop-blur-md px-5 py-3 rounded-xl border border-white/10 max-w-3xl text-center space-y-1 shadow-xl">
                <p className="text-sm sm:text-lg text-white leading-snug font-medium">
                  {activeCaptionEnglish}
                </p>
                {subtitleMode === 'bilingual' && (
                  <p className="text-xs sm:text-base text-amber-300/95 font-bangla leading-snug">
                    {activeCaptionBangla}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Bottom Netflix-Grade Transport & Scrubber Deck */}
          <div
            data-player-control="true"
            onMouseEnter={() => setIsHoveringControls(true)}
            onMouseLeave={() => setIsHoveringControls(false)}
            className={`absolute bottom-0 inset-x-0 z-30 bg-gradient-to-t from-black/95 via-black/75 to-transparent px-4 sm:px-8 pb-5 pt-14 space-y-3 transition-opacity duration-300 ${
              hudVisible || !isPlaying ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            {/* Interactive Scrubber */}
            <div className="flex items-center gap-3">
              <div
                ref={scrubberRef}
                role="slider"
                tabIndex={0}
                aria-label="Seek lecture timeline"
                aria-valuemin={0}
                aria-valuemax={duration}
                aria-valuenow={elapsed}
                onPointerDown={handleScrubberPointerDown}
                onPointerMove={handleScrubberPointerMove}
                onPointerUp={handleScrubberPointerUp}
                onPointerLeave={() => {
                  if (!isScrubbing) setHoverTime(null);
                }}
                className="group/scrub relative flex-1 h-5 flex items-center cursor-pointer touch-none"
              >
                {hoverTime !== null && (
                  <div
                    style={{ left: `${Math.max(8, Math.min(92, hoverPercent))}%` }}
                    className="pointer-events-none absolute -top-12 -translate-x-1/2 px-2.5 py-1 rounded-lg bg-black/92 border border-white/20 text-center whitespace-nowrap shadow-xl"
                  >
                    {hoverChapter && (
                      <div className="text-[10px] font-semibold text-white/75 max-w-[200px] truncate">
                        {hoverChapter.heading}
                      </div>
                    )}
                    <div className="text-[11px] font-mono font-bold text-white">
                      {formatTimestamp(hoverTime)}
                    </div>
                  </div>
                )}

                <div className="w-full h-1 group-hover/scrub:h-2 transition-all rounded-full bg-white/25 relative overflow-hidden">
                  <div
                    className="absolute inset-y-0 left-0 bg-white/35 rounded-full"
                    style={{ width: `${bufferedPct}%` }}
                  />
                  <div
                    className="absolute inset-y-0 left-0 bg-primary rounded-full"
                    style={{ width: `${progressPct}%` }}
                  />
                  {chapters.slice(1).map((ch) => (
                    <span
                      key={ch.id}
                      style={{ left: `${ch.pct}%` }}
                      className="absolute inset-y-0 w-0.5 bg-black/80"
                    />
                  ))}
                  {episodeBookmarks.map((bm) => {
                    const bmPct = Math.min(100, (bm.timestampSeconds / duration) * 100);
                    return (
                      <span
                        key={bm.id}
                        title={`Note at ${formatTimestamp(bm.timestampSeconds)}: ${bm.note}`}
                        style={{ left: `${bmPct}%` }}
                        className="absolute inset-y-0 w-1.5 -translate-x-1/2 bg-amber-300 shadow"
                      />
                    );
                  })}
                </div>

                <div
                  style={{ left: `${progressPct}%` }}
                  className={`absolute -translate-x-1/2 rounded-full bg-primary ring-4 ring-primary/30 shadow-lg transition-all ${
                    isScrubbing
                      ? 'w-4 h-4 scale-110'
                      : 'w-3 h-3 opacity-0 group-hover/scrub:opacity-100 group-hover/scrub:w-4 group-hover/scrub:h-4'
                  }`}
                />
              </div>

              <button
                type="button"
                onClick={() => setShowRemainingTime((v) => !v)}
                title="Toggle remaining / elapsed time"
                className="text-xs font-mono font-semibold text-white/90 hover:text-white tabular-nums shrink-0 min-w-[56px] text-right"
              >
                {showRemainingTime
                  ? `-${formatTimestamp(remainingSeconds)}`
                  : `${formatTimestamp(elapsed)} / ${formatTimestamp(duration)}`}
              </button>
            </div>

            {/* Control Bar Row */}
            <div className="flex items-center justify-between gap-2 relative">
              <div className="flex items-center gap-1 sm:gap-2">
                <button
                  type="button"
                  onClick={togglePlayPause}
                  aria-label={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
                  title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
                  className="w-10 h-10 rounded-full hover:bg-white/15 text-white flex items-center justify-center transition-colors"
                >
                  <span className="material-symbols-outlined text-3xl">
                    {isPlaying ? 'pause' : 'play_arrow'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => seekBy(-10)}
                  aria-label="Rewind 10 seconds"
                  title="Rewind 10s (←)"
                  className="w-10 h-10 rounded-full hover:bg-white/15 text-white flex items-center justify-center transition-colors"
                >
                  <span className="material-symbols-outlined text-2xl">replay_10</span>
                </button>

                <button
                  type="button"
                  onClick={() => seekBy(10)}
                  aria-label="Forward 10 seconds"
                  title="Forward 10s (→)"
                  className="w-10 h-10 rounded-full hover:bg-white/15 text-white flex items-center justify-center transition-colors"
                >
                  <span className="material-symbols-outlined text-2xl">forward_10</span>
                </button>

                <div className="group/vol flex items-center">
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={isMuted ? 'Unmute (M)' : 'Mute (M)'}
                    title={isMuted ? 'Unmute (M)' : 'Mute (M)'}
                    className="w-10 h-10 rounded-full hover:bg-white/15 text-white flex items-center justify-center transition-colors"
                  >
                    <span className="material-symbols-outlined text-2xl">{volumeIcon}</span>
                  </button>
                  <div className="hidden sm:flex items-center w-0 overflow-hidden group-hover/vol:w-22 focus-within:w-22 transition-all duration-200">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={effectiveVolume}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setVolume(val);
                        setIsMuted(val === 0);
                      }}
                      aria-label="Volume"
                      className="w-20 ml-1 accent-primary cursor-pointer h-1"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 sm:gap-2">
                <button
                  type="button"
                  onClick={() => {
                    updateWatchProgress(episode.id, elapsed);
                    openPlayer(
                      'video',
                      nextEpisode.id,
                      0,
                      playerState.playlistIds,
                      playerState.playlistLabel
                    );
                    showToast(`Playing Next: ${nextEpisode.title}`, 'info');
                  }}
                  title={`Next: ${nextEpisode.title}`}
                  aria-label="Next episode"
                  className="w-10 h-10 rounded-full hover:bg-white/15 text-white flex items-center justify-center transition-colors"
                >
                  <span className="material-symbols-outlined text-2xl">skip_next</span>
                </button>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setActivePopover((p) => (p === 'subtitles' ? null : 'subtitles'))
                    }
                    aria-label="Subtitles and language"
                    title="Subtitles (C)"
                    className={`h-10 px-2 rounded-lg hover:bg-white/15 flex items-center gap-1 text-xs font-bold transition-colors ${
                      subtitleMode !== 'off' ? 'text-primary' : 'text-white/80'
                    }`}
                  >
                    <span className="material-symbols-outlined text-2xl">closed_caption</span>
                  </button>

                  {activePopover === 'subtitles' && (
                    <div className="absolute bottom-13 right-0 w-46 rounded-xl bg-black/94 backdrop-blur-xl border border-white/15 p-1.5 shadow-2xl">
                      <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-white/60">
                        Subtitles
                      </div>
                      {(
                        [
                          { id: 'bilingual', label: 'EN + বাংলা (Bilingual)' },
                          { id: 'en', label: 'English Only' },
                          { id: 'off', label: 'Off' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setSubtitleMode(opt.id);
                            setActivePopover(null);
                          }}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between transition-colors ${
                            subtitleMode === opt.id
                              ? 'bg-primary text-on-primary font-bold'
                              : 'text-white/85 hover:bg-white/10'
                          }`}
                        >
                          <span>{opt.label}</span>
                          {subtitleMode === opt.id && (
                            <span className="material-symbols-outlined text-sm">check</span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setActivePopover((p) => (p === 'speed' ? null : 'speed'))}
                    aria-label="Playback speed"
                    title="Playback speed"
                    className="h-10 px-2.5 rounded-lg hover:bg-white/15 text-white text-xs font-mono font-bold flex items-center gap-1 transition-colors"
                  >
                    <span className="material-symbols-outlined text-xl">speed</span>
                    <span className="hidden sm:inline">{playbackSpeed}x</span>
                  </button>

                  {activePopover === 'speed' && (
                    <div className="absolute bottom-13 right-0 w-36 rounded-xl bg-black/94 backdrop-blur-xl border border-white/15 p-1.5 shadow-2xl">
                      <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-white/60">
                        Speed
                      </div>
                      {SPEED_OPTIONS.map((spd) => (
                        <button
                          key={spd}
                          type="button"
                          onClick={() => {
                            setPlaybackSpeed(spd);
                            emitPlaybackSync(
                              isPlaying,
                              elapsed,
                              spd,
                              `changed playback speed to ${spd}x`
                            );
                            setActivePopover(null);
                            triggerPulse('speed', `${spd}x`);
                          }}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-mono flex items-center justify-between transition-colors ${
                            playbackSpeed === spd
                              ? 'bg-primary text-on-primary font-bold'
                              : 'text-white/85 hover:bg-white/10'
                          }`}
                        >
                          <span>{spd === 1 ? '1.0x (Normal)' : `${spd}x`}</span>
                          {playbackSpeed === spd && (
                            <span className="material-symbols-outlined text-sm">check</span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={toggleNativeFullscreen}
                  aria-label={isNativeFullscreen ? 'Exit OS fullscreen (F)' : 'Enter OS fullscreen (F)'}
                  title={isNativeFullscreen ? 'Exit OS Fullscreen (F)' : 'OS Fullscreen (F)'}
                  className="w-10 h-10 rounded-full hover:bg-white/15 text-white flex items-center justify-center transition-colors"
                >
                  <span className="material-symbols-outlined text-3xl">
                    {isNativeFullscreen ? 'fullscreen_exit' : 'fullscreen'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Optional Slide-Over Companion Drawer: Transcript & Notes, Watch Party Chat, or More Like This */}
        {companionOpen && (
          <aside className="w-full sm:w-96 h-full bg-[#0d1117]/95 backdrop-blur-xl border-l border-white/12 flex flex-col shrink-0 z-40 animate-okkhor-fade-in">
            <div className="px-4 py-3.5 border-b border-white/10 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-headline font-bold text-sm text-white truncate">
                    {companionTab === 'party'
                      ? 'Shared Watch Party'
                      : companionTab === 'related'
                        ? 'More Like This'
                        : 'Transcript & Notes'}
                  </h3>
                  <p className="text-[11px] text-white/60 truncate">
                    {companionTab === 'party'
                      ? partyRoomId
                        ? `Room ${partyRoomId} · WebSocket ${wsStatus === 'connected' ? 'Connected' : wsStatus}`
                        : 'Start a room to watch & chat in sync'
                      : companionTab === 'related'
                        ? `Related to ${episode.discipline}`
                        : 'Click any chapter or note to jump'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleCiteDownload}
                    title="Download BibTeX (.bib)"
                    className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold text-primary transition-colors"
                  >
                    Cite (.bib)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompanionOpen(false)}
                    aria-label="Close companion drawer"
                    className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10"
                  >
                    <span className="material-symbols-outlined text-lg">close</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-white/5 border border-white/10">
                <button
                  type="button"
                  onClick={() => setCompanionTab('transcript')}
                  className={`py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                    companionTab === 'transcript'
                      ? 'bg-primary text-on-primary'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  Transcript
                </button>
                <button
                  type="button"
                  onClick={() => setCompanionTab('party')}
                  className={`py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap flex items-center justify-center gap-1 ${
                    companionTab === 'party'
                      ? 'bg-primary text-on-primary'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  <span>Watch Party</span>
                  {partyRoomId && (
                    <span className="text-[10px] font-mono opacity-80 tabular-nums">
                      ({partyParticipants.filter((p) => p.status === 'connected').length || 1})
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setCompanionTab('related')}
                  className={`py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                    companionTab === 'related'
                      ? 'bg-primary text-on-primary'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  More Like This
                </button>
              </div>
            </div>

            {companionTab === 'party' ? (
              !partyRoomId ? (
                <div className="flex-1 overflow-y-auto custom-scrollbar p-5 flex flex-col justify-center items-center text-center space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-primary/15 border border-primary/30 flex items-center justify-center text-primary">
                    <span className="material-symbols-outlined text-3xl">groups</span>
                  </div>
                  <div className="space-y-1.5 max-w-xs">
                    <h4 className="font-headline font-bold text-base text-white">
                      Watch Synchronously with Collaborators
                    </h4>
                    <p className="text-xs text-white/65 leading-relaxed">
                      Launch a WebSocket-synced viewing room to share play, pause, scrubbing, and
                      timestamped chat notes in real time.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={startWatchPartySession}
                    className="px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-95 transition-opacity flex items-center gap-2 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-base">sensors</span>
                    <span>Start Shared Viewing Session</span>
                  </button>
                </div>
              ) : (
                <div className="flex-1 flex flex-col min-h-0">
                  {/* Session Control Strip & Presence */}
                  <div className="p-3.5 border-b border-white/10 space-y-3 bg-white/[0.02]">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="material-symbols-outlined text-base text-tertiary shrink-0">
                          {wsStatus === 'connected' ? 'wifi_tethering' : 'sync'}
                        </span>
                        <span className="text-xs font-mono font-bold text-white truncate">
                          {partyRoomId}
                        </span>
                        <span className="text-[11px] text-white/55 whitespace-nowrap">
                          · {wsStatus === 'connected' ? 'Live Sync' : 'Connecting'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            emitPlaybackSync(
                              isPlaying,
                              elapsed,
                              playbackSpeed,
                              `synced room to ${formatTimestamp(elapsed)}`
                            )
                          }
                          title="Broadcast current playback position to all participants"
                          className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-white transition-colors"
                        >
                          Sync Now
                        </button>
                        <button
                          type="button"
                          onClick={handleCopyInviteLink}
                          className="px-2.5 py-1 rounded-lg bg-primary/20 hover:bg-primary/30 text-[11px] font-bold text-primary transition-colors flex items-center gap-1"
                        >
                          <span className="material-symbols-outlined text-xs">
                            {linkCopied ? 'check' : 'link'}
                          </span>
                          <span>{linkCopied ? 'Copied' : 'Invite Link'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={leaveWatchPartySession}
                          title="Leave Watch Party"
                          aria-label="Leave Watch Party"
                          className="p-1 rounded-lg text-white/55 hover:text-red-400 hover:bg-white/10 transition-colors"
                        >
                          <span className="material-symbols-outlined text-base">logout</span>
                        </button>
                      </div>
                    </div>

                    {/* Connected Collaborators & Invite Trigger */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                        {partyParticipants.map((p) => (
                          <div
                            key={p.id}
                            title={`${p.name} (${p.role}) · ${p.status}`}
                            className="flex items-center gap-1.5 pr-2 pl-1 py-0.5 rounded-lg bg-white/5 border border-white/10 shrink-0"
                          >
                            <span
                              style={{ backgroundColor: p.accentColor }}
                              className="w-5 h-5 rounded-md text-[10px] font-extrabold text-black flex items-center justify-center"
                            >
                              {p.initials}
                            </span>
                            <span className="text-[11px] font-medium text-white max-w-[92px] truncate">
                              {p.isHost ? 'You' : p.name.split(' ')[0]}
                            </span>
                            <span className="text-[10px] text-white/50">
                              {p.status === 'invited' ? 'Joining…' : ''}
                            </span>
                          </div>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setInviteDrawerOpen((v) => !v)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors shrink-0 flex items-center gap-1 ${
                          inviteDrawerOpen
                            ? 'bg-tertiary text-on-tertiary border-tertiary'
                            : 'bg-white/10 text-white border-white/15 hover:bg-white/20'
                        }`}
                      >
                        <span className="material-symbols-outlined text-sm">person_add</span>
                        <span>Invite</span>
                      </button>
                    </div>

                    {/* Collaborator Invite Panel */}
                    {inviteDrawerOpen && (
                      <div className="p-3 rounded-xl bg-black/55 border border-white/12 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-white/80">
                            Invite Research Collaborators
                          </span>
                          <button
                            type="button"
                            onClick={() => setInviteDrawerOpen(false)}
                            className="text-white/50 hover:text-white text-[11px]"
                          >
                            Done
                          </button>
                        </div>

                        <div className="space-y-1.5 max-h-32 overflow-y-auto custom-scrollbar pr-1">
                          {collaborators.map((collab) => {
                            const alreadyInRoom = partyParticipants.some((p) => p.id === collab.id);
                            return (
                              <div
                                key={collab.id}
                                className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-white/5"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span
                                    style={{ backgroundColor: collab.accentColor }}
                                    className="w-6 h-6 rounded-md text-[10px] font-extrabold text-black flex items-center justify-center shrink-0"
                                  >
                                    {collab.initials}
                                  </span>
                                  <div className="min-w-0">
                                    <div className="text-xs font-semibold text-white truncate">
                                      {collab.name}
                                    </div>
                                    <div className="text-[10px] text-white/55 truncate">
                                      {collab.role} · {collab.status}
                                    </div>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  disabled={alreadyInRoom}
                                  onClick={() => handleInviteExistingCollaborator(collab)}
                                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold shrink-0 transition-colors ${
                                    alreadyInRoom
                                      ? 'bg-white/10 text-white/50 cursor-default'
                                      : 'bg-primary text-on-primary hover:opacity-95 cursor-pointer'
                                  }`}
                                >
                                  {alreadyInRoom ? 'In Room' : 'Invite'}
                                </button>
                              </div>
                            );
                          })}
                        </div>

                        <form onSubmit={handleInviteByEmail} className="flex items-center gap-1.5">
                          <input
                            type="email"
                            value={inviteEmailDraft}
                            onChange={(e) => setInviteEmailDraft(e.target.value)}
                            placeholder="Invite by email..."
                            className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs text-white placeholder:text-white/45 focus:outline-none focus:border-primary"
                          />
                          <select
                            aria-label="Collaborator role"
                            value={inviteRoleDraft}
                            onChange={(e) => setInviteRoleDraft(e.target.value as CollaboratorRole)}
                            className="px-2 py-1.5 rounded-lg bg-white/10 border border-white/15 text-[11px] text-white focus:outline-none"
                          >
                            <option value="Reviewer" className="bg-slate-900">
                              Reviewer
                            </option>
                            <option value="Editor" className="bg-slate-900">
                              Editor
                            </option>
                          </select>
                          <button
                            type="submit"
                            className="px-2.5 py-1.5 rounded-lg bg-tertiary text-on-tertiary text-[11px] font-bold hover:opacity-95 shrink-0"
                          >
                            Send
                          </button>
                        </form>
                      </div>
                    )}
                  </div>

                  {/* Real-Time Chat Messages */}
                  <div className="flex-1 overflow-y-auto custom-scrollbar p-3.5 space-y-2.5">
                    {partyMessages.map((msg) => {
                      if (msg.kind === 'system') {
                        return (
                          <div
                            key={msg.id}
                            className="px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/8 text-[11px] text-white/65 flex items-center justify-between gap-2"
                          >
                            <span className="leading-snug">{msg.text}</span>
                            <span className="font-mono text-[10px] text-white/40 shrink-0 tabular-nums">
                              {msg.createdAt}
                            </span>
                          </div>
                        );
                      }

                      const isSelf = msg.senderId === localClientId;
                      return (
                        <div
                          key={msg.id}
                          className={`p-2.5 rounded-xl border space-y-1.5 ${
                            isSelf
                              ? 'bg-primary/12 border-primary/30'
                              : 'bg-white/5 border-white/10'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                style={{ backgroundColor: msg.senderColor }}
                                className="w-5 h-5 rounded-md text-[10px] font-extrabold text-black flex items-center justify-center shrink-0"
                              >
                                {msg.senderInitials}
                              </span>
                              <span className="text-xs font-bold text-white truncate">
                                {isSelf ? 'You' : msg.senderName}
                              </span>
                              {msg.timestampSeconds !== undefined && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const ts = msg.timestampSeconds ?? 0;
                                    setElapsed(ts);
                                    updateWatchProgress(episode.id, ts);
                                    emitPlaybackSync(
                                      isPlaying,
                                      ts,
                                      playbackSpeed,
                                      `jumped to ${formatTimestamp(ts)}`
                                    );
                                    triggerPulse('play_arrow', formatTimestamp(ts));
                                  }}
                                  className="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 font-mono text-[10px] font-bold hover:bg-amber-400/30 transition-colors tabular-nums"
                                >
                                  @{formatTimestamp(msg.timestampSeconds)}
                                </button>
                              )}
                            </div>
                            <span className="font-mono text-[10px] text-white/45 shrink-0 tabular-nums">
                              {msg.createdAt}
                            </span>
                          </div>
                          <p className="text-xs text-white/90 leading-relaxed break-words">
                            {msg.text}
                          </p>
                        </div>
                      );
                    })}

                    {typingUsers.length > 0 && (
                      <div className="text-[11px] text-white/55 italic px-1">
                        {typingUsers.join(', ')} typing…
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </div>

                  {/* Chat Composer */}
                  <form
                    onSubmit={handleSendChat}
                    className="p-3 border-t border-white/10 bg-black/50 space-y-2"
                  >
                    <div className="flex items-center justify-between text-[11px] text-white/60">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={includeTimestampInChat}
                          onChange={(e) => setIncludeTimestampInChat(e.target.checked)}
                          className="accent-primary rounded"
                        />
                        <span className="tabular-nums">
                          Tag timestamp ({formatTimestamp(elapsed)})
                        </span>
                      </label>
                      <span className="font-mono text-[10px] text-white/45">WebSocket Live</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={chatDraft}
                        onChange={(e) => setChatDraft(e.target.value)}
                        placeholder="Discuss this section live..."
                        aria-label="Send message to Watch Party chat"
                        className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-xs text-white placeholder:text-white/45 focus:outline-none focus:border-primary"
                      />
                      <button
                        type="submit"
                        disabled={!chatDraft.trim()}
                        aria-label="Send chat message"
                        className="px-3.5 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-95 disabled:opacity-40 transition-opacity shrink-0"
                      >
                        Send
                      </button>
                    </div>
                  </form>
                </div>
              )
            ) : companionTab === 'related' ? (
              <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-3">
                {relatedSuggestions.map(({ episode: rel, matchReason }) => {
                  const isQueued = customQueueIds.includes(rel.id);
                  return (
                    <div
                      key={rel.id}
                      className="rounded-xl bg-white/5 border border-white/10 overflow-hidden hover:border-primary/50 transition-colors"
                    >
                      <div className="flex gap-3 p-3">
                        <div className="w-24 h-16 rounded-lg overflow-hidden shrink-0 bg-black relative">
                          <SmartImage
                            src={rel.image}
                            alt={rel.title}
                            className="w-full h-full object-cover"
                          />
                          <ThumbnailProgressOverlay
                            episode={rel}
                            watchedSeconds={watchProgress[rel.id]}
                            showStatusTag={false}
                            barHeightClass="h-1"
                          />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="text-[10px] font-bold text-primary truncate">
                            {matchReason}
                          </div>
                          <h4 className="font-headline font-bold text-xs text-white line-clamp-2 leading-snug">
                            {rel.title}
                          </h4>
                          <div className="text-[10px] text-white/60 tabular-nums">
                            {rel.duration} · {rel.difficulty} · {rel.rating.toFixed(1)} ★
                            {(() => {
                              const relStats = getEpisodeWatchStats(rel, watchProgress[rel.id]);
                              if (relStats.isCompleted) return ' · Watched';
                              if (relStats.isInProgress) return ` · ${relStats.percent}%`;
                              return '';
                            })()}
                          </div>
                        </div>
                      </div>
                      <div className="px-3 pb-3 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            updateWatchProgress(episode.id, elapsed);
                            openPlayer(
                              'video',
                              rel.id,
                              watchProgress[rel.id],
                              relatedSuggestions.map((r) => r.episode.id),
                              `More Like ${episode.episodeCode}`
                            );
                          }}
                          className="flex-1 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-bold hover:opacity-95 flex items-center justify-center gap-1"
                        >
                          <span className="material-symbols-outlined text-sm material-symbols-filled">
                            play_arrow
                          </span>
                          Watch Now
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleQueueEpisode(rel.id)}
                          aria-pressed={isQueued}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors flex items-center gap-1 ${
                            isQueued
                              ? 'bg-tertiary text-on-tertiary border-tertiary'
                              : 'bg-white/10 text-white border-white/15 hover:bg-white/20'
                          }`}
                        >
                          <span className="material-symbols-outlined text-sm">
                            {isQueued ? 'playlist_add_check' : 'playlist_add'}
                          </span>
                          {isQueued ? 'Queued' : 'Queue'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-5">
                {/* Timestamped Notes */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-widest text-amber-300">
                      Timestamped Notes ({episodeBookmarks.length})
                    </span>
                    <button
                      type="button"
                      onClick={openBookmarkComposer}
                      className="text-[11px] font-bold text-primary hover:underline"
                    >
                      + Pin {formatTimestamp(elapsed)}
                    </button>
                  </div>

                  {episodeBookmarks.length === 0 ? (
                    <p className="text-xs text-white/55 bg-white/5 rounded-xl p-3 border border-white/10">
                      Press <kbd className="px-1 py-0.5 rounded bg-white/15 font-mono">B</kbd> or click{' '}
                      <strong>Pin Note</strong> to save a timestamped note while watching.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {episodeBookmarks.map((bm) => (
                        <div
                          key={bm.id}
                          className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-start justify-between gap-2"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setElapsed(bm.timestampSeconds);
                              updateWatchProgress(episode.id, bm.timestampSeconds);
                              emitPlaybackSync(
                                isPlaying,
                                bm.timestampSeconds,
                                playbackSpeed,
                                `jumped to note at ${formatTimestamp(bm.timestampSeconds)}`
                              );
                              triggerPulse('play_arrow', formatTimestamp(bm.timestampSeconds));
                            }}
                            className="text-left min-w-0 flex-1 space-y-1"
                          >
                            <div className="flex items-center gap-2">
                              <span className="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 font-mono text-[10px] font-bold">
                                {formatTimestamp(bm.timestampSeconds)}
                              </span>
                              <span className="text-[10px] font-semibold text-white/60 truncate">
                                {bm.chapterTitle}
                              </span>
                            </div>
                            <p className="text-xs text-white/90 leading-snug">{bm.note}</p>
                          </button>
                          <button
                            type="button"
                            onClick={() => removeVideoBookmark(bm.id)}
                            aria-label="Delete note"
                            className="p-1 text-white/45 hover:text-red-400 shrink-0"
                          >
                            <span className="material-symbols-outlined text-base">delete</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Synchronized Interactive Transcript Chapters */}
                <div className="space-y-2.5">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-white/60">
                    Interactive Transcript
                  </span>
                  <div className="space-y-2.5">
                    {chapters.map((ch) => {
                      const isCurrent = activeChapter?.id === ch.id;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => {
                            setElapsed(ch.startSeconds);
                            updateWatchProgress(episode.id, ch.startSeconds);
                            emitPlaybackSync(
                              isPlaying,
                              ch.startSeconds,
                              playbackSpeed,
                              `jumped to chapter "${ch.heading}" (${formatTimestamp(ch.startSeconds)})`
                            );
                            triggerPulse('play_arrow', ch.heading);
                          }}
                          className={`w-full text-left p-3.5 rounded-xl border transition-all space-y-1.5 ${
                            isCurrent
                              ? 'bg-primary/15 border-primary/50'
                              : 'bg-white/5 border-white/10 hover:bg-white/10'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-headline font-bold text-xs text-white">
                              {ch.heading}
                            </span>
                            <span className="font-mono text-[10px] text-primary shrink-0">
                              {formatTimestamp(ch.startSeconds)}
                            </span>
                          </div>
                          <p className="text-xs text-white/75 leading-relaxed">{ch.body}</p>
                          {ch.banglaNote && (
                            <p className="text-xs text-amber-300/90 font-bangla pt-1 border-t border-white/10">
                              {ch.banglaNote}
                            </p>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </aside>
        )}
      </div>
    );
  }

  // =========================================================================
  // 2. AUDIO STUDIO & TRANSCRIPT READER MODAL (Focused Study Modes)
  // =========================================================================
  return (
    <div
      className="fixed inset-0 z-[140] flex items-center justify-center bg-black/75 backdrop-blur-md p-3 sm:p-4 animate-okkhor-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={`${episode.title} Study Reader`}
    >
      <div className="w-full max-w-4xl bg-surface-container border border-outline-variant/40 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 bg-surface-container-low border-b border-outline-variant/25 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary">
              {episode.episodeCode} • {episode.discipline}
            </span>
            <h3 className="font-headline font-bold text-base sm:text-lg text-on-surface truncate">
              {episode.title}
            </h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center bg-surface-container-high p-1 rounded-lg border border-outline-variant/25">
              {(['transcript', 'audio', 'video'] as PlayerMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => switchMode(m)}
                  className={`px-2.5 sm:px-3 py-1 rounded text-xs font-semibold capitalize transition-colors ${
                    playerState.mode === m
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {m === 'video' ? 'Cinema' : m}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleCloseTheater}
              aria-label="Close reader"
              className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto custom-scrollbar space-y-6">
          {playerState.mode === 'audio' && (
            <div className="p-6 rounded-xl bg-surface-container-low border border-outline-variant/30 space-y-5">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-outline-variant/30">
                  <SmartImage
                    src={episode.image}
                    alt={episode.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold uppercase tracking-widest text-tertiary">
                    Narrated Archive Audio
                  </p>
                  <h4 className="font-headline font-bold text-base text-on-surface truncate">
                    {episode.authors}
                  </h4>
                  <p className="text-xs text-on-surface-variant">
                    Studio Lossless Synthesis • {episode.duration}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = (SPEED_OPTIONS.indexOf(playbackSpeed) + 1) % SPEED_OPTIONS.length;
                    setPlaybackSpeed(SPEED_OPTIONS[nextIdx]);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-surface-container-high text-xs font-bold text-primary border border-outline-variant/30 font-mono"
                >
                  {playbackSpeed}x
                </button>
              </div>

              <div className="flex items-end gap-1 h-12 px-1">
                {Array.from({ length: 40 }).map((_, idx) => {
                  const pct = (idx / 40) * 100;
                  const active = pct <= progressPct;
                  const height = 28 + ((idx * 17) % 72);
                  return (
                    <div
                      key={idx}
                      style={{ height: `${height}%` }}
                      className={`flex-1 rounded-full transition-colors ${
                        active ? 'bg-primary' : 'bg-surface-container-highest'
                      }`}
                    />
                  );
                })}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setElapsed((v) => Math.max(0, v - 15))}
                  className="p-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
                  aria-label="Rewind 15 seconds"
                >
                  <span className="material-symbols-outlined">replay_10</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className="w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center shadow"
                >
                  <span className="material-symbols-outlined">
                    {isPlaying ? 'pause' : 'play_arrow'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setElapsed((v) => Math.min(duration, v + 15))}
                  className="p-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
                  aria-label="Forward 15 seconds"
                >
                  <span className="material-symbols-outlined">forward_10</span>
                </button>
                <input
                  type="range"
                  min={0}
                  max={duration}
                  value={elapsed}
                  onChange={(e) => setElapsed(Number(e.target.value))}
                  aria-label="Audio scrubber"
                  className="flex-1 accent-primary cursor-pointer"
                />
                <span className="text-xs font-mono text-on-surface-variant">
                  {formatTimestamp(elapsed)} / {formatTimestamp(duration)}
                </span>
              </div>
            </div>
          )}

          {/* Launch Cinema Banner inside Transcript / Audio Mode */}
          <div className="p-4 rounded-xl bg-primary/10 border border-primary/25 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="material-symbols-outlined text-primary text-2xl">movie</span>
              <div>
                <div className="text-xs font-bold text-on-surface">
                  Prefer the full-viewport Cinema Watch Experience?
                </div>
                <div className="text-[11px] text-on-surface-variant">
                  Watch with auto-hiding HUD, chapters, bilingual subtitles &amp; side-by-side notes.
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => switchMode('video')}
              className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-95 transition-opacity inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-base">play_arrow</span>
              Launch Cinema
            </button>
          </div>

          {/* Timestamped Lecture Notes for Current Episode */}
          {episodeBookmarks.length > 0 && (
            <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/25 space-y-3">
              <h4 className="font-headline font-bold text-xs uppercase tracking-widest text-tertiary flex items-center gap-1.5">
                <span className="material-symbols-outlined text-base">bookmark_added</span>
                Timestamped Notes ({episodeBookmarks.length})
              </h4>
              <div className="space-y-2">
                {episodeBookmarks.map((bm) => (
                  <div
                    key={bm.id}
                    className="flex items-start justify-between gap-3 p-2.5 rounded-lg bg-surface-container border border-outline-variant/20"
                  >
                    <button
                      type="button"
                      onClick={() => openPlayer('video', episode.id, bm.timestampSeconds)}
                      className="flex items-start gap-2.5 text-left min-w-0 flex-1 group"
                    >
                      <span className="px-2 py-0.5 rounded bg-primary/15 text-primary font-mono text-[11px] font-bold shrink-0 group-hover:bg-primary group-hover:text-on-primary transition-colors">
                        {formatTimestamp(bm.timestampSeconds)}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold text-on-surface-variant">
                          {bm.chapterTitle}
                        </div>
                        <p className="text-xs text-on-surface leading-snug mt-0.5">{bm.note}</p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeVideoBookmark(bm.id)}
                      aria-label="Remove note"
                      className="p-1 text-on-surface-variant hover:text-error shrink-0"
                    >
                      <span className="material-symbols-outlined text-base">delete</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Transcript / Manuscript Reader */}
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h4 className="font-headline font-bold text-sm uppercase tracking-widest text-on-surface-variant">
                Interactive Transcript &amp; Manuscript Notes
              </h4>
              <button
                type="button"
                onClick={handleCiteDownload}
                className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-sm">download</span>
                Cite Episode (.bib)
              </button>
            </div>
            <p className="text-sm leading-relaxed text-on-surface-variant">{episode.summary}</p>
            <div className="space-y-4">
              {episode.sections.map((sec) => (
                <div
                  key={sec.id}
                  className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/25 space-y-2"
                >
                  <h5 className="font-headline font-bold text-sm text-on-surface">
                    {sec.heading}
                  </h5>
                  <p className="text-sm text-on-surface-variant leading-relaxed">{sec.body}</p>
                  {sec.banglaNote && (
                    <p className="text-sm text-tertiary font-bangla pt-1 border-t border-outline-variant/20">
                      {sec.banglaNote}
                    </p>
                  )}
                  {sec.citation && (
                    <p className="text-[11px] font-mono text-outline">{sec.citation}</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* More Like This (Study Reader Discovery) */}
          {relatedSuggestions.length > 0 && (
            <div className="pt-5 border-t border-outline-variant/25 space-y-3.5">
              <div>
                <h4 className="font-headline font-extrabold text-base text-on-surface">
                  More Like This
                </h4>
                <p className="text-xs text-on-surface-variant">
                  Related monographs in {episode.discipline} &amp; {episode.category}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                {relatedSuggestions.map(({ episode: rel, matchReason }) => (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() =>
                      openPlayer(
                        playerState.mode,
                        rel.id,
                        watchProgress[rel.id],
                        relatedSuggestions.map((r) => r.episode.id),
                        `More Like ${episode.episodeCode}`
                      )
                    }
                    className="group text-left rounded-xl bg-surface-container-low border border-outline-variant/25 overflow-hidden hover:border-primary/50 transition-all flex flex-col"
                  >
                    <div className="aspect-[16/10] relative overflow-hidden">
                      <SmartImage
                        src={rel.image}
                        alt={rel.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      {(() => {
                        const relBadge = getEpisodeStatusBadge(rel);
                        return relBadge ? (
                          <div className="absolute top-2 left-2 z-10">
                            <ThumbnailStatusBadge
                              status={relBadge.status}
                              releaseWindow={relBadge.releaseWindow}
                              compact
                            />
                          </div>
                        ) : null;
                      })()}
                      <ThumbnailProgressOverlay
                        episode={rel}
                        watchedSeconds={watchProgress[rel.id]}
                        statusPosition="bottom-left"
                        barHeightClass="h-1"
                      />
                    </div>
                    <div className="p-3 space-y-1 flex-1 flex flex-col justify-between">
                      <div className="space-y-1">
                        <div className="text-[10px] font-bold text-primary truncate">
                          {matchReason}
                        </div>
                        <div className="font-headline font-bold text-xs text-on-surface line-clamp-2 group-hover:text-primary transition-colors">
                          {rel.title}
                        </div>
                      </div>
                      <div className="text-[10px] text-on-surface-variant pt-1.5 border-t border-outline-variant/20 flex items-center justify-between tabular-nums">
                        <span>{rel.duration} · {rel.difficulty}</span>
                        <span>{rel.rating.toFixed(1)} ★</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
