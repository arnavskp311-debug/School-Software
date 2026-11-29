import { EventEmitter } from 'events';

// Global EventEmitter singleton across hot-reloads and API calls
const globalForEvents = globalThis as unknown as { posEventEmitter?: EventEmitter };

export const posEvents = globalForEvents.posEventEmitter || new EventEmitter();
posEvents.setMaxListeners(100);

if (process.env.NODE_ENV !== 'production') {
  globalForEvents.posEventEmitter = posEvents;
}

export type PosEventType =
  | 'order_created'
  | 'order_updated'
  | 'table_updated'
  | 'menu_updated'
  | 'settings_updated'
  | 'utr_submitted'
  | 'utr_approved'
  | 'utr_rejected'
  | 'upi_accounts_updated';

export function broadcastPosEvent(type: PosEventType, data: unknown) {
  posEvents.emit('pos_event', { type, data, timestamp: new Date().toISOString() });
}
