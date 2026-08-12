import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Permission, formatTRY } from '@denoor/shared';
import { useAuth, useToast } from '../../app/providers';
import { ApiError, api } from '../../lib/api';
import type { Order, TablePlanArea } from '../../lib/types';

/** Masanin ne kadar suredir acik oldugu */
function minutesSince(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
}

export function TablePlan() {
  const navigate = useNavigate();
  const toast = useToast();
  const client = useQueryClient();
  const { can } = useAuth();
  const [areaId, setAreaId] = useState<string | null>(null);

  const plan = useQuery({
    queryKey: ['table-plan'],
    queryFn: () => api.get<TablePlanArea[]>('/orders/table-plan'),
    refetchInterval: 30_000,
  });

  const openOrder = useMutation({
    mutationFn: (input: { tableId?: string; takeaway?: boolean }) =>
      api.post<Order>('/orders', input),
    onSuccess: (order) => {
      void client.invalidateQueries({ queryKey: ['table-plan'] });
      navigate(`/adisyon/${order.id}`);
    },
    onError: (error) =>
      toast.show(error instanceof ApiError ? error.message : 'Adisyon acilamadi', 'error'),
  });

  const areas = plan.data ?? [];
  const active = areas.find((area) => area.id === areaId) ?? areas[0];

  return (
    <div className="content">
      <div className="page-head">
        <h1>Masa Plani</h1>
        <div className="chiprow" style={{ marginLeft: 'auto' }}>
          {areas.map((area) => (
            <button
              key={area.id}
              type="button"
              className={`chip chip--navy${active?.id === area.id ? ' chip--active' : ''}`}
              onClick={() => setAreaId(area.id)}
            >
              {area.name}
            </button>
          ))}
        </div>
        {can(Permission.ORDER_CREATE) && (
          <button
            type="button"
            className="btn btn--accent"
            onClick={() => openOrder.mutate({ takeaway: true })}
            disabled={openOrder.isPending}
          >
            🛵 Paket Servis
          </button>
        )}
      </div>

      {plan.isLoading && <div className="empty">Masalar yukleniyor...</div>}

      {active && (
        <div className="table-grid">
          {active.tables.map((table) => {
            const order = table.order;
            const waiting = order ? minutesSince(order.openedAt) : 0;
            const billRequested = Boolean(order?.billRequestedAt);
            const className = billRequested
              ? 'table-card table-card--bill'
              : order
                ? 'table-card table-card--occupied'
                : 'table-card';

            return (
              <button
                key={table.id}
                type="button"
                className={className}
                onClick={() =>
                  order ? navigate(`/adisyon/${order.id}`) : openOrder.mutate({ tableId: table.id })
                }
              >
                <div className="table-card__head">
                  <span>{table.name}</span>
                  {order ? (
                    <span className={`badge ${waiting > 90 ? 'badge--danger' : 'badge--navy'}`}>
                      {waiting} dk
                    </span>
                  ) : (
                    <span className="badge">Bos</span>
                  )}
                </div>

                {order ? (
                  <>
                    <div className="table-card__label">
                      {billRequested ? 'Hesap Istendi' : 'Guncel Hesap'}
                    </div>
                    <div className="table-card__amount">{formatTRY(order.total)}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {order._count.lines} kalem · {order.openedBy.name}
                    </div>
                  </>
                ) : (
                  <div className="table-card__empty">🪑</div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {active?.tables.length === 0 && (
        <div className="empty">
          <div className="empty__icon">▦</div>
          Bu bolgede masa tanimli degil
        </div>
      )}
    </div>
  );
}
