import {WebSocket} from 'ws';

export interface Pixel {
  x: number;
  y: number;
  color: string;
  size: number;
}

export interface ActiveConnections {
  [id: string]: WebSocket;
}

export interface IncomingMessage {
  type: string;
  payload: Pixel[];
}

export interface OutgoingMessage {
  type: string;
  payload: Pixel[];
}