export type WatchPartyPlaybackSpeed = 0.75 | 1 | 1.25 | 1.5 | 2;

export interface WatchPartyParticipant {
  id: string;
  name: string;
  role: string;
  initials: string;
  accentColor: string;
  status: 'connected' | 'invited' | 'left';
  isHost?: boolean;
}

export interface WatchPartyPlaybackState {
  isPlaying: boolean;
  elapsed: number;
  playbackSpeed: WatchPartyPlaybackSpeed;
  updatedAt: number;
  updatedBy: string;
}

export interface WatchPartyChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole?: string;
  senderInitials: string;
  senderColor: string;
  text: string;
  createdAt: string;
  timestampSeconds?: number;
  kind: 'user' | 'system';
}

export type WatchPartyClientEvent =
  | {
      type: 'session:join';
      eventId: string;
      roomId: string;
      episodeId: string;
      participant: WatchPartyParticipant;
      initialPlayback: WatchPartyPlaybackState;
    }
  | {
      type: 'session:request_sync';
      eventId: string;
      roomId: string;
      senderId: string;
    }
  | {
      type: 'invite:collaborator';
      eventId: string;
      roomId: string;
      inviterName: string;
      collaborator: WatchPartyParticipant;
    }
  | {
      type: 'playback:sync';
      eventId: string;
      roomId: string;
      senderId: string;
      senderName: string;
      actionLabel: string;
      playback: WatchPartyPlaybackState;
    }
  | {
      type: 'chat:send';
      eventId: string;
      roomId: string;
      message: WatchPartyChatMessage;
    }
  | {
      type: 'typing:status';
      eventId: string;
      roomId: string;
      userId: string;
      userName: string;
      isTyping: boolean;
    };

export type WatchPartyServerEvent =
  | {
      type: 'session:init';
      eventId: string;
      roomId: string;
      episodeId: string;
      participants: WatchPartyParticipant[];
      messages: WatchPartyChatMessage[];
      playback: WatchPartyPlaybackState;
    }
  | {
      type: 'user:joined';
      eventId: string;
      roomId: string;
      participant: WatchPartyParticipant;
      systemMessage: WatchPartyChatMessage;
    }
  | {
      type: 'user:left';
      eventId: string;
      roomId: string;
      participantId: string;
      systemMessage: WatchPartyChatMessage;
    }
  | {
      type: 'playback:sync';
      eventId: string;
      roomId: string;
      senderId: string;
      senderName: string;
      actionLabel: string;
      playback: WatchPartyPlaybackState;
    }
  | {
      type: 'chat:message';
      eventId: string;
      roomId: string;
      message: WatchPartyChatMessage;
    }
  | {
      type: 'typing:status';
      eventId: string;
      roomId: string;
      userId: string;
      userName: string;
      isTyping: boolean;
    };

interface RoomRecord {
  roomId: string;
  episodeId: string;
  participants: WatchPartyParticipant[];
  messages: WatchPartyChatMessage[];
  playback: WatchPartyPlaybackState;
  sockets: Set<MockWatchPartyWebSocket>;
  processedEventIds: Set<string>;
}

const roomRegistry = new Map<string, RoomRecord>();

const COLLABORATOR_JOIN_NOTES = [
  'Joined the synchronized stream — notes synced cleanly.',
  'Following along on the transcript timeline from this chapter.',
  'Great framing on the primary derivation in this segment.',
  'Watching live — drop a timestamp if you want to pause and annotate.',
];

export function generateWatchPartyCode(): string {
  const digits = Math.floor(1000 + Math.random() * 8999);
  return `OKK-${digits}`;
}

export function createEventId(prefix = 'evt'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function getOrCreateRoom(roomId: string, episodeId: string): RoomRecord {
  const existing = roomRegistry.get(roomId);
  if (existing) return existing;

  const created: RoomRecord = {
    roomId,
    episodeId,
    participants: [],
    messages: [
      {
        id: createEventId('sys'),
        senderId: 'system',
        senderName: 'Okkhor Sync',
        senderInitials: 'OS',
        senderColor: '#4d8eff',
        text: `Shared session ${roomId} initialized over WebSocket. Playback & chat are live.`,
        createdAt: nowTimeLabel(),
        kind: 'system',
      },
    ],
    playback: {
      isPlaying: true,
      elapsed: 0,
      playbackSpeed: 1,
      updatedAt: Date.now(),
      updatedBy: 'Host',
    },
    sockets: new Set(),
    processedEventIds: new Set(),
  };
  roomRegistry.set(roomId, created);
  return created;
}

/**
 * MockWebSocket implementation adhering to the browser WebSocket surface
 * (readyState, send, close, onopen/onmessage/onclose/onerror) backed by an
 * authoritative room registry and cross-tab BroadcastChannel bridge.
 */
export class MockWatchPartyWebSocket {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSING = 2;
  static readonly CLOSED = 3;

  readonly url: string;
  readonly roomId: string;
  readonly episodeId: string;
  readyState: number = MockWatchPartyWebSocket.CONNECTING;

  onopen: ((ev: Event) => void) | null = null;
  onmessage: ((ev: MessageEvent<string>) => void) | null = null;
  onclose: ((ev: CloseEvent) => void) | null = null;
  onerror: ((ev: Event) => void) | null = null;

  private channel: BroadcastChannel | null = null;
  private openTimer: number | null = null;
  private pendingTimers: number[] = [];

  constructor(roomId: string, episodeId: string) {
    this.roomId = roomId;
    this.episodeId = episodeId;
    this.url = `wss://sync.okkhor.archive/watch-party/${encodeURIComponent(roomId)}`;

    const room = getOrCreateRoom(roomId, episodeId);
    room.sockets.add(this);

    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        this.channel = new BroadcastChannel(`okkhor-watch-party-${roomId}`);
        this.channel.onmessage = (ev: MessageEvent<WatchPartyServerEvent>) => {
          const payload = ev.data;
          if (!payload || typeof payload !== 'object') return;
          this.handleCrossTabEvent(payload);
        };
      } catch {
        this.channel = null;
      }
    }

    // Simulate realistic asynchronous WebSocket handshake (~90ms)
    this.openTimer = window.setTimeout(() => {
      if (this.readyState !== MockWatchPartyWebSocket.CONNECTING) return;
      this.readyState = MockWatchPartyWebSocket.OPEN;
      this.onopen?.(new Event('open'));
    }, 90);
  }

  private deliverToClient(event: WatchPartyServerEvent) {
    if (this.readyState !== MockWatchPartyWebSocket.OPEN) return;
    const msgEvent = new MessageEvent('message', {
      data: JSON.stringify(event),
    });
    this.onmessage?.(msgEvent);
  }

  private broadcastRoomEvent(event: WatchPartyServerEvent, relayCrossTab = true) {
    const room = getOrCreateRoom(this.roomId, this.episodeId);
    if (room.processedEventIds.has(event.eventId)) return;
    room.processedEventIds.add(event.eventId);

    for (const sock of room.sockets) {
      sock.deliverToClient(event);
    }

    if (relayCrossTab && this.channel) {
      try {
        this.channel.postMessage(event);
      } catch {
        // Ignore closed BroadcastChannel
      }
    }
  }

  private handleCrossTabEvent(event: WatchPartyServerEvent) {
    const room = getOrCreateRoom(this.roomId, this.episodeId);
    if (room.processedEventIds.has(event.eventId)) return;
    room.processedEventIds.add(event.eventId);

    if (event.type === 'user:joined') {
      if (!room.participants.some((p) => p.id === event.participant.id)) {
        room.participants = [...room.participants, event.participant];
      }
      if (!room.messages.some((m) => m.id === event.systemMessage.id)) {
        room.messages = [...room.messages, event.systemMessage];
      }
    } else if (event.type === 'playback:sync') {
      room.playback = event.playback;
    } else if (event.type === 'chat:message') {
      if (!room.messages.some((m) => m.id === event.message.id)) {
        room.messages = [...room.messages, event.message];
      }
    } else if (event.type === 'user:left') {
      room.participants = room.participants.map((p) =>
        p.id === event.participantId ? { ...p, status: 'left' } : p
      );
      if (!room.messages.some((m) => m.id === event.systemMessage.id)) {
        room.messages = [...room.messages, event.systemMessage];
      }
    }

    for (const sock of room.sockets) {
      sock.deliverToClient(event);
    }
  }

  send(rawData: string) {
    if (this.readyState !== MockWatchPartyWebSocket.OPEN) {
      return;
    }

    let event: WatchPartyClientEvent;
    try {
      event = JSON.parse(rawData) as WatchPartyClientEvent;
    } catch {
      return;
    }

    const room = getOrCreateRoom(this.roomId, this.episodeId);
    if (room.processedEventIds.has(event.eventId)) return;

    switch (event.type) {
      case 'session:join': {
        room.processedEventIds.add(event.eventId);
        const alreadyPresent = room.participants.some((p) => p.id === event.participant.id);
        if (!alreadyPresent) {
          room.participants = [...room.participants, event.participant];
        } else {
          room.participants = room.participants.map((p) =>
            p.id === event.participant.id ? { ...p, status: 'connected' } : p
          );
        }
        if (room.participants.length === 1) {
          room.playback = event.initialPlayback;
        }
        this.deliverToClient({
          type: 'session:init',
          eventId: createEventId('init'),
          roomId: room.roomId,
          episodeId: room.episodeId,
          participants: room.participants,
          messages: room.messages,
          playback: room.playback,
        });
        if (!alreadyPresent && !event.participant.isHost) {
          const joinedEvent: WatchPartyServerEvent = {
            type: 'user:joined',
            eventId: createEventId('join'),
            roomId: room.roomId,
            participant: event.participant,
            systemMessage: {
              id: createEventId('sys'),
              senderId: 'system',
              senderName: 'Okkhor Sync',
              senderInitials: 'OS',
              senderColor: '#4d8eff',
              text: `${event.participant.name} joined the watch party.`,
              createdAt: nowTimeLabel(),
              kind: 'system',
            },
          };
          room.messages = [...room.messages, joinedEvent.systemMessage];
          this.broadcastRoomEvent(joinedEvent);
        }
        break;
      }

      case 'session:request_sync': {
        room.processedEventIds.add(event.eventId);
        this.deliverToClient({
          type: 'session:init',
          eventId: createEventId('syncinit'),
          roomId: room.roomId,
          episodeId: room.episodeId,
          participants: room.participants,
          messages: room.messages,
          playback: room.playback,
        });
        break;
      }

      case 'invite:collaborator': {
        room.processedEventIds.add(event.eventId);
        const collab: WatchPartyParticipant = {
          ...event.collaborator,
          status: 'invited',
        };
        if (!room.participants.some((p) => p.id === collab.id)) {
          room.participants = [...room.participants, collab];
        }
        const inviteNotice: WatchPartyChatMessage = {
          id: createEventId('sys'),
          senderId: 'system',
          senderName: 'Okkhor Sync',
          senderInitials: 'OS',
          senderColor: '#4d8eff',
          text: `${event.inviterName} invited ${collab.name} (${collab.role}) to watch synchronously.`,
          createdAt: nowTimeLabel(),
          kind: 'system',
        };
        room.messages = [...room.messages, inviteNotice];
        this.broadcastRoomEvent({
          type: 'chat:message',
          eventId: createEventId('chat'),
          roomId: room.roomId,
          message: inviteNotice,
        });

        // Deliver collaborator WebSocket handshake & greeting once connected
        const joinDelay = window.setTimeout(() => {
          if (this.readyState !== MockWatchPartyWebSocket.OPEN) return;
          const activeCollab: WatchPartyParticipant = { ...collab, status: 'connected' };
          room.participants = room.participants.map((p) =>
            p.id === activeCollab.id ? activeCollab : p
          );
          const sysJoin: WatchPartyChatMessage = {
            id: createEventId('sys'),
            senderId: 'system',
            senderName: 'Okkhor Sync',
            senderInitials: 'OS',
            senderColor: '#4d8eff',
            text: `${activeCollab.name} connected to room ${room.roomId}.`,
            createdAt: nowTimeLabel(),
            kind: 'system',
          };
          room.messages = [...room.messages, sysJoin];
          this.broadcastRoomEvent({
            type: 'user:joined',
            eventId: createEventId('join'),
            roomId: room.roomId,
            participant: activeCollab,
            systemMessage: sysJoin,
          });

          const typingOnTimer = window.setTimeout(() => {
            if (this.readyState !== MockWatchPartyWebSocket.OPEN) return;
            this.broadcastRoomEvent({
              type: 'typing:status',
              eventId: createEventId('typ'),
              roomId: room.roomId,
              userId: activeCollab.id,
              userName: activeCollab.name,
              isTyping: true,
            });
          }, 350);

          const greetingTimer = window.setTimeout(() => {
            if (this.readyState !== MockWatchPartyWebSocket.OPEN) return;
            this.broadcastRoomEvent({
              type: 'typing:status',
              eventId: createEventId('typ'),
              roomId: room.roomId,
              userId: activeCollab.id,
              userName: activeCollab.name,
              isTyping: false,
            });

            const noteText =
              COLLABORATOR_JOIN_NOTES[room.participants.length % COLLABORATOR_JOIN_NOTES.length];
            const helloMsg: WatchPartyChatMessage = {
              id: createEventId('msg'),
              senderId: activeCollab.id,
              senderName: activeCollab.name,
              senderRole: activeCollab.role,
              senderInitials: activeCollab.initials,
              senderColor: activeCollab.accentColor,
              text: noteText,
              createdAt: nowTimeLabel(),
              timestampSeconds: Math.max(0, Math.floor(room.playback.elapsed)),
              kind: 'user',
            };
            room.messages = [...room.messages, helloMsg];
            this.broadcastRoomEvent({
              type: 'chat:message',
              eventId: createEventId('chat'),
              roomId: room.roomId,
              message: helloMsg,
            });
          }, 1150);

          this.pendingTimers.push(typingOnTimer, greetingTimer);
        }, 550);
        this.pendingTimers.push(joinDelay);
        break;
      }

      case 'playback:sync': {
        room.playback = event.playback;
        const sysNotice: WatchPartyChatMessage = {
          id: createEventId('sys'),
          senderId: 'system',
          senderName: 'Okkhor Sync',
          senderInitials: 'OS',
          senderColor: '#4d8eff',
          text: `${event.senderName} ${event.actionLabel}`,
          createdAt: nowTimeLabel(),
          timestampSeconds: Math.floor(event.playback.elapsed),
          kind: 'system',
        };
        room.messages = [...room.messages, sysNotice];

        this.broadcastRoomEvent({
          type: 'playback:sync',
          eventId: event.eventId,
          roomId: room.roomId,
          senderId: event.senderId,
          senderName: event.senderName,
          actionLabel: event.actionLabel,
          playback: event.playback,
        });
        this.broadcastRoomEvent({
          type: 'chat:message',
          eventId: createEventId('chat'),
          roomId: room.roomId,
          message: sysNotice,
        });
        break;
      }

      case 'chat:send': {
        if (room.messages.some((m) => m.id === event.message.id)) return;
        room.messages = [...room.messages, event.message];
        this.broadcastRoomEvent({
          type: 'chat:message',
          eventId: event.eventId,
          roomId: room.roomId,
          message: event.message,
        });

        // If another collaborator is connected in the session, acknowledge active chat threads cleanly
        const remotePeers = room.participants.filter((p) => !p.isHost && p.status === 'connected');
        if (remotePeers.length > 0 && event.message.senderId.startsWith('host-')) {
          const responder = remotePeers[room.messages.length % remotePeers.length];
          const textLower = event.message.text.toLowerCase();
          let replyText = 'Agreed — let us pin that point in the shared notes.';
          if (textLower.includes('pause') || textLower.includes('wait')) {
            replyText = 'Standing by — ready whenever you resume playback.';
          } else if (textLower.includes('?')) {
            replyText = 'Good question — check the citation in the active chapter drawer too.';
          } else if (textLower.includes('note') || textLower.includes('citation')) {
            replyText = 'Logged that reference for our BibTeX export.';
          }

          const t1 = window.setTimeout(() => {
            if (this.readyState !== MockWatchPartyWebSocket.OPEN) return;
            this.broadcastRoomEvent({
              type: 'typing:status',
              eventId: createEventId('typ'),
              roomId: room.roomId,
              userId: responder.id,
              userName: responder.name,
              isTyping: true,
            });
          }, 420);

          const t2 = window.setTimeout(() => {
            if (this.readyState !== MockWatchPartyWebSocket.OPEN) return;
            this.broadcastRoomEvent({
              type: 'typing:status',
              eventId: createEventId('typ'),
              roomId: room.roomId,
              userId: responder.id,
              userName: responder.name,
              isTyping: false,
            });
            const replyMsg: WatchPartyChatMessage = {
              id: createEventId('msg'),
              senderId: responder.id,
              senderName: responder.name,
              senderRole: responder.role,
              senderInitials: responder.initials,
              senderColor: responder.accentColor,
              text: replyText,
              createdAt: nowTimeLabel(),
              timestampSeconds: Math.max(0, Math.floor(room.playback.elapsed)),
              kind: 'user',
            };
            room.messages = [...room.messages, replyMsg];
            this.broadcastRoomEvent({
              type: 'chat:message',
              eventId: createEventId('chat'),
              roomId: room.roomId,
              message: replyMsg,
            });
          }, 1250);

          this.pendingTimers.push(t1, t2);
        }
        break;
      }

      case 'typing:status': {
        this.broadcastRoomEvent({
          type: 'typing:status',
          eventId: event.eventId,
          roomId: room.roomId,
          userId: event.userId,
          userName: event.userName,
          isTyping: event.isTyping,
        });
        break;
      }
    }
  }

  close(code = 1000, reason = 'Normal closure') {
    if (this.readyState === MockWatchPartyWebSocket.CLOSED) return;
    if (this.openTimer !== null) {
      window.clearTimeout(this.openTimer);
      this.openTimer = null;
    }
    for (const timer of this.pendingTimers) {
      window.clearTimeout(timer);
    }
    this.pendingTimers = [];

    const room = roomRegistry.get(this.roomId);
    room?.sockets.delete(this);

    if (this.channel) {
      this.channel.close();
      this.channel = null;
    }

    this.readyState = MockWatchPartyWebSocket.CLOSED;
    this.onclose?.(new CloseEvent('close', { code, reason, wasClean: true }));
  }
}
