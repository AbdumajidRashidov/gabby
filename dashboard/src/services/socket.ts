import { io, Socket } from 'socket.io-client';
import { Order } from '../types';

const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

type SocketCallback = (data: unknown) => void;

class SocketService {
  private socket: Socket | null = null;
  private listeners: Map<string, Set<SocketCallback>> = new Map();

  connect(): void {
    if (this.socket?.connected) return;

    this.socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
    });

    this.socket.on('connect', () => {
      // Socket connected successfully
    });

    this.socket.on('disconnect', (_reason) => {
      // Socket disconnected
    });

    this.socket.on('connect_error', (_error) => {
      // Socket connection error - reconnection will be attempted automatically
    });

    // Set up event listeners
    this.socket.on('order:created', (order: Order) => {
      this.emit('order:created', order);
    });

    this.socket.on('order:updated', (order: Order) => {
      this.emit('order:updated', order);
    });

    this.socket.on('order:cancelled', (order: Order) => {
      this.emit('order:cancelled', order);
    });

    this.socket.on('order:modified', (order: Order) => {
      this.emit('order:modified', order);
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.listeners.clear();
    }
  }

  joinShop(shopId: string): void {
    if (this.socket?.connected) {
      this.socket.emit('join-shop', shopId);
    }
  }

  leaveShop(shopId: string): void {
    if (this.socket?.connected) {
      this.socket.emit('leave-shop', shopId);
    }
  }

  on(event: string, callback: SocketCallback): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)?.add(callback);
  }

  off(event: string, callback: SocketCallback): void {
    this.listeners.get(event)?.delete(callback);
  }

  private emit(event: string, data: unknown): void {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      callbacks.forEach((callback) => callback(data));
    }
  }

  isConnected(): boolean {
    return this.socket?.connected ?? false;
  }
}

export const socketService = new SocketService();
