import type { QueryClient } from '@tanstack/react-query';
import { io, type Socket } from 'socket.io-client';
import { tokens } from './api';

/**
 * Canli senkron.
 *
 * Sunucudan gelen her olay, ilgili sorgulari tazeler. Kasada birisi odeme
 * alinca garson tabletindeki masa plani kendiliginden guncellenir; kimse
 * "yenile" tusuna basmak zorunda kalmaz.
 */
export type RealtimeStatus = 'connecting' | 'online' | 'offline';

export interface RealtimeHandlers {
  onStatus?: (status: RealtimeStatus) => void;
  onStockCritical?: (payload: { name: string; currentQty: string; unit: string }) => void;
  onOkcStatus?: (payload: unknown) => void;
}

export function connectRealtime(client: QueryClient, handlers: RealtimeHandlers = {}): Socket {
  const socket = io('/realtime', {
    auth: { token: tokens.access },
    transports: ['websocket', 'polling'],
    // Kablosuz kopmalarinda hizli geri donsun
    reconnectionDelay: 500,
    reconnectionDelayMax: 4_000,
  });

  const invalidate = (keys: string[][]) => {
    for (const key of keys) void client.invalidateQueries({ queryKey: key });
  };

  socket.on('connect', () => handlers.onStatus?.('online'));
  socket.on('disconnect', () => handlers.onStatus?.('offline'));
  socket.on('connect_error', () => handlers.onStatus?.('offline'));

  socket.on('order:updated', () =>
    invalidate([['table-plan'], ['orders', 'open'], ['order'], ['reports', 'open-tables']]),
  );
  socket.on('order:closed', () =>
    invalidate([['table-plan'], ['orders', 'open'], ['order'], ['reports', 'open-tables'], ['reports', 'orders']]),
  );
  socket.on('table:updated', () => invalidate([['table-plan']]));
  socket.on('kitchen:updated', () =>
    invalidate([['kitchen'], ['table-plan'], ['order'], ['reports', 'open-tables']]),
  );
  socket.on('stock:changed', () => invalidate([['inventory'], ['store-stock'], ['inventory', 'critical']]));
  socket.on('store:sale', () => invalidate([['store-stock'], ['reports', 'daily'], ['reports', 'orders']]));
  socket.on('shift:updated', () => invalidate([['shift'], ['reports', 'daily']]));
  socket.on('payment:updated', () =>
    invalidate([['table-plan'], ['order'], ['reports', 'daily'], ['reports', 'open-tables']]),
  );

  socket.on('stock:critical', (payload) => handlers.onStockCritical?.(payload));
  socket.on('okc:status', (payload) => {
    handlers.onOkcStatus?.(payload);
    invalidate([['okc', 'status']]);
  });

  return socket;
}
