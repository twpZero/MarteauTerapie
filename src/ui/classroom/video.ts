export interface VideoPeer {
  id: string;
  name: string;
  stream: MediaStream | undefined;
}

/** connecting: reaching the signaling server; alone: nobody else yet; full: room limit. */
export type VideoStatus = 'connecting' | 'alone' | 'live' | 'full' | 'offline';

export interface VideoCall {
  peers(): VideoPeer[];
  status(): VideoStatus;
  subscribe(listener: () => void): () => void;
  leave(): void;
}

/** Peer-to-peer video for small groups (the app wires WebRTC; tests may wire nothing). */
export interface VideoService {
  readonly available: boolean;
  join(room: string, name: string, local: MediaStream): VideoCall;
}

export const noVideo: VideoService = {
  available: false,
  join: () => {
    throw new Error('Video is not available on this device');
  },
};
