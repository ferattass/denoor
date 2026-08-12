import { Injectable } from '@nestjs/common';
import { RealtimeGateway } from './realtime.gateway';

/**
 * Yayin adlari tek yerde toplandi; arayuz bu adlari dinler.
 * Yeni bir olay eklerken hem burada hem arayuzde ayni ad kullanilir.
 */
export const RealtimeEvent = {
  ORDER_UPDATED: 'order:updated',
  ORDER_CLOSED: 'order:closed',
  TABLE_UPDATED: 'table:updated',
  KITCHEN_UPDATED: 'kitchen:updated',
  STOCK_CHANGED: 'stock:changed',
  STOCK_CRITICAL: 'stock:critical',
  STORE_SALE: 'store:sale',
  SHIFT_UPDATED: 'shift:updated',
  PAYMENT_UPDATED: 'payment:updated',
  OKC_STATUS: 'okc:status',
} as const;

@Injectable()
export class RealtimeService {
  constructor(private readonly gateway: RealtimeGateway) {}

  orderUpdated(payload: unknown): void {
    this.gateway.emit(['cafe', 'admin'], RealtimeEvent.ORDER_UPDATED, payload);
  }

  orderClosed(payload: unknown): void {
    this.gateway.emit(['cafe', 'admin'], RealtimeEvent.ORDER_CLOSED, payload);
  }

  tableUpdated(payload: unknown): void {
    this.gateway.emit(['cafe', 'admin'], RealtimeEvent.TABLE_UPDATED, payload);
  }

  kitchenUpdated(payload: unknown): void {
    this.gateway.emit(['kitchen', 'cafe'], RealtimeEvent.KITCHEN_UPDATED, payload);
  }

  stockChanged(payload: unknown): void {
    this.gateway.emit(['stock', 'admin'], RealtimeEvent.STOCK_CHANGED, payload);
  }

  /** Kritik seviyenin altina dusen malzeme — mutfak ve yonetim aninda gorur */
  stockCritical(payload: unknown): void {
    this.gateway.emit(['stock', 'admin', 'kitchen'], RealtimeEvent.STOCK_CRITICAL, payload);
  }

  storeSale(payload: unknown): void {
    this.gateway.emit(['store', 'admin'], RealtimeEvent.STORE_SALE, payload);
  }

  shiftUpdated(payload: unknown): void {
    this.gateway.emit(['cafe', 'store', 'admin'], RealtimeEvent.SHIFT_UPDATED, payload);
  }

  paymentUpdated(payload: unknown): void {
    this.gateway.emit(['cafe', 'store', 'admin'], RealtimeEvent.PAYMENT_UPDATED, payload);
  }

  okcStatus(payload: unknown): void {
    this.gateway.emit(['cafe', 'store', 'admin'], RealtimeEvent.OKC_STATUS, payload);
  }
}
