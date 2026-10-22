import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '../../app/providers';
import { ApiError, api } from '../../lib/api';
import type { KitchenTicket } from '../../lib/types';

/**
 * Mutfak kuyrugu.
 *
 * Kalemler geldigi sirayla listelenir; 15 dakikayi gecen siparis kirmizi
 * olur ki mutfakta unutulan tabak gozden kacmasin.
 */
export function KitchenScreen() {
  const client = useQueryClient();
  const toast = useToast();

  const queue = useQuery({
    queryKey: ['kitchen'],
    queryFn: () => api.get<KitchenTicket[]>('/orders/kitchen'),
    refetchInterval: 20_000,
  });

  const setStatus = useMutation({
    mutationFn: (input: { orderId: string; lineId: string; status: 'READY' | 'SERVED' }) =>
      api.post(`/orders/${input.orderId}/lines/${input.lineId}/status`, { status: input.status }),
    onSuccess: () => void client.invalidateQueries({ queryKey: ['kitchen'] }),
    onError: (error) =>
      toast.show(error instanceof ApiError ? error.message : 'Guncellenemedi', 'error'),
  });

  const tickets = queue.data ?? [];

  return (
    <div className="content">
      <div className="page-head">
        <h1>Mutfak</h1>
        <span className="badge badge--navy">{tickets.length} kalem bekliyor</span>
      </div>

      {tickets.length === 0 && (
        <div className="empty">
          <div className="empty__icon">🍳</div>
          Bekleyen sipariş yok
        </div>
      )}

      <div className="kitchen-list">
        {tickets.map((ticket) => (
          <div
            key={ticket.id}
            className={`kitchen-item${ticket.waitingMinutes >= 15 ? ' kitchen-item--late' : ''}`}
          >
            <div className="kitchen-item__qty num">{ticket.quantity}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600 }}>{ticket.name}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {ticket.tableName} · {ticket.orderCode} · {ticket.waitingMinutes} dk
              </div>
              {ticket.note && (
                <div style={{ fontSize: 12, fontStyle: 'italic', color: 'var(--orange-dark)' }}>
                  {ticket.note}
                </div>
              )}
            </div>

            {ticket.status === 'SENT' ? (
              <button
                type="button"
                className="btn btn--send"
                onClick={() =>
                  setStatus.mutate({ orderId: ticket.orderId, lineId: ticket.id, status: 'READY' })
                }
              >
                Hazır
              </button>
            ) : (
              <button
                type="button"
                className="btn btn--primary"
                onClick={() =>
                  setStatus.mutate({ orderId: ticket.orderId, lineId: ticket.id, status: 'SERVED' })
                }
              >
                Servis edildi
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
