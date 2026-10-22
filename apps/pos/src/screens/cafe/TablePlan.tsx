import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Permission, formatTRY } from '@denoor/shared';
import { Modal } from '../../components/Modal';
import { useAuth, useToast } from '../../app/providers';
import { ApiError, api } from '../../lib/api';
import type { MergeResult, Order, TablePlanArea } from '../../lib/types';

/** Masanin ne kadar suredir acik oldugu */
function minutesSince(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
}

/** Uzun basma esigi — kasiyer eli titrese bile yanlislikla acilmasin */
const LONG_PRESS_MS = 500;

/** Bolge sekmesi yerine "hepsi birden" secildigini gosteren deger */
const TUM_BOLGELER = 'TUM_BOLGELER';

/** Islem menusu acilan masa */
interface TableAction {
  tableId: string;
  tableName: string;
  orderId: string;
  orderCode: string;
  total: number;
}

/** Hedef masa secme ekraninin hangi is icin acildigi */
type PickerMode = 'MOVE' | 'MERGE';

export function TablePlan() {
  const navigate = useNavigate();
  const toast = useToast();
  const client = useQueryClient();
  const { can } = useAuth();
  const [areaId, setAreaId] = useState<string | null>(null);
  const [action, setAction] = useState<TableAction | null>(null);
  const [picker, setPicker] = useState<PickerMode | null>(null);

  // Uzun basma, karta bagli normal tiklamayi tetiklemesin diye tutulur.
  const pressTimer = useRef<number | null>(null);
  const longPressed = useRef(false);

  const plan = useQuery({
    queryKey: ['table-plan'],
    queryFn: () => api.get<TablePlanArea[]>('/orders/table-plan'),
    refetchInterval: 30_000,
  });

  const openOrder = useMutation({
    mutationFn: (input: { tableId?: string; takeaway?: boolean }) =>
      api.offlinePost<Order>('/orders', input, 'Masa açıldı'),
    onSuccess: (order) => {
      void client.invalidateQueries({ queryKey: ['table-plan'] });
      navigate(`/adisyon/${order.id}`);
    },
    onError: (error) =>
      toast.show(error instanceof ApiError ? error.message : 'Adisyon açılamadı', 'error'),
  });

  const fail = (error: unknown) =>
    toast.show(error instanceof ApiError ? error.message : 'İşlem yapılamadı', 'error');

  const closeSheets = () => {
    setPicker(null);
    setAction(null);
  };

  /**
   * Tasima ve birlestirme cevrimdisi kuyruga ALINMAZ.
   *
   * Ikisi de hedefin o anki durumuna bakarak karar veriyor (masa dolu mu,
   * odeme alinmis mi). Kuyruga alinip sonra calistirilirsa karar eski
   * duruma gore verilmis olur ve iki adisyon yanlis masada birlesir.
   */
  const moveTable = useMutation({
    mutationFn: (input: { orderId: string; tableId: string }) =>
      api.post<Order>(`/orders/${input.orderId}/move-table`, { tableId: input.tableId }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['table-plan'] });
      toast.show('Adisyon taşındı', 'success');
      closeSheets();
    },
    onError: fail,
  });

  const mergeOrders = useMutation({
    mutationFn: (input: { sourceOrderId: string; targetOrderId: string }) =>
      api.post<MergeResult>(`/orders/${input.sourceOrderId}/merge`, {
        targetOrderId: input.targetOrderId,
      }),
    onSuccess: (result) => {
      void client.invalidateQueries({ queryKey: ['table-plan'] });
      void client.invalidateQueries({ queryKey: ['order', result.order.id] });
      toast.show(`${result.mergedFrom} birleştirildi · ${result.movedLines} kalem taşındı`, 'success');
      closeSheets();
      navigate(`/adisyon/${result.order.id}`);
    },
    onError: fail,
  });

  const areas = plan.data ?? [];
  // "Tumu" secilince butun bolgeler alt alta cikar: kasiyer salonda bos masa
  // ararken sekme sekme dolasmasin.
  const tumunuGoster = areaId === TUM_BOLGELER;
  const active = tumunuGoster ? undefined : (areas.find((area) => area.id === areaId) ?? areas[0]);
  /** Ekranda cizilecek bolgeler — tek bolge de, hepsi de ayni sekilde cizilir */
  const gosterilenBolgeler = tumunuGoster ? areas : active ? [active] : [];
  const canMove = can(Permission.ORDER_MOVE_TABLE);
  const busy = moveTable.isPending || mergeOrders.isPending;

  /** Hedef secimi butun bolgelerden yapilir — yan salona da tasinabilir */
  const allTables = areas.flatMap((area) =>
    area.tables.map((table) => ({ ...table, areaName: area.name })),
  );
  const targets =
    picker === 'MOVE'
      ? allTables.filter((table) => !table.order)
      : allTables.filter((table) => table.order && table.id !== action?.tableId);

  const clearPress = () => {
    if (pressTimer.current !== null) {
      window.clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
  };

  const openActions = (table: { id: string; name: string }, order: { id: string; code: string; total: number }) => {
    setAction({
      tableId: table.id,
      tableName: table.name,
      orderId: order.id,
      orderCode: order.code,
      total: order.total,
    });
  };

  return (
    <div className="content">
      <div className="page-head">
        <h1>Masa Planı</h1>
        <div className="chiprow" style={{ marginLeft: 'auto' }}>
          {/* Birden fazla bolge varken anlamli; tek bolgede sekme zaten gereksiz */}
          {areas.length > 1 && (
            <button
              type="button"
              className={`chip chip--navy${tumunuGoster ? ' chip--active' : ''}`}
              onClick={() => setAreaId(TUM_BOLGELER)}
            >
              Tümü
            </button>
          )}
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
        {can(Permission.TABLE_MANAGE) && (
          <button type="button" className="btn btn--ghost" onClick={() => navigate('/masalar/duzen')}>
            🪑 Masa düzeni
          </button>
        )}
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

      {plan.isLoading && <div className="empty">Masalar yükleniyor...</div>}

      {!plan.isLoading && areas.length === 0 && (
        <div className="empty">
          <div className="empty__icon">🪑</div>
          Henüz masa tanımlanmamış
          {can(Permission.TABLE_MANAGE) && (
            <div style={{ marginTop: 12 }}>
              <button type="button" className="btn btn--accent" onClick={() => navigate('/masalar/duzen')}>
                Masa düzenini kur
              </button>
            </div>
          )}
        </div>
      )}

      {gosterilenBolgeler.map((bolge, sira) => (
        <div key={bolge.id}>
          {/* Tek bolge secilince baslik gereksiz — sekmede zaten yaziyor */}
          {tumunuGoster && (
            <div className="section-title" style={{ marginTop: sira === 0 ? 0 : 18 }}>
              {bolge.name} · {bolge.tables.filter((table) => table.order).length}/
              {bolge.tables.length} dolu
            </div>
          )}
          <div className="table-grid">
            {bolge.tables.map((table) => {
              const order = table.order;
              const waiting = order ? minutesSince(order.openedAt) : 0;
              const billRequested = Boolean(order?.billRequestedAt);
              const className = billRequested
                ? 'table-card table-card--bill'
                : order
                  ? 'table-card table-card--occupied'
                  : 'table-card';

              return (
                // Islem butonu karti ortmesin diye kart bir sarmalayiciya alindi;
                // buton icice gecmis <button> olamaz.
                <div key={table.id} className="table-cell">
                  <button
                    type="button"
                    className={className}
                    onPointerDown={() => {
                      longPressed.current = false;
                      if (!order || !canMove) return;
                      pressTimer.current = window.setTimeout(() => {
                        longPressed.current = true;
                        openActions(table, order);
                      }, LONG_PRESS_MS);
                    }}
                    onPointerUp={clearPress}
                    onPointerLeave={clearPress}
                    onPointerCancel={clearPress}
                    onClick={() => {
                      // Uzun basma menuyu actiysa adisyon ekranina gitme
                      if (longPressed.current) {
                        longPressed.current = false;
                        return;
                      }
                      if (order) navigate(`/adisyon/${order.id}`);
                      else openOrder.mutate({ tableId: table.id });
                    }}
                  >
                    <div className="table-card__head">
                      <span>{table.name}</span>
                      {order ? (
                        <span className={`badge ${waiting > 90 ? 'badge--danger' : 'badge--navy'}`}>
                          {waiting} dk
                        </span>
                      ) : (
                        <span className="badge">Boş</span>
                      )}
                    </div>

                    {order ? (
                      <>
                        <div className="table-card__label">
                          {billRequested ? 'Hesap İstendi' : 'Güncel Hesap'}
                        </div>
                        <div className="table-card__amount">{formatTRY(order.total)}</div>
                        <div className="table-card__meta">
                          {order._count.lines} kalem · {order.openedBy.name}
                        </div>
                      </>
                    ) : (
                      <div className="table-card__empty">🪑</div>
                    )}
                  </button>

                  {order && canMove && (
                    <button
                      type="button"
                      className="table-card__more"
                      title="Tasi / Birlestir"
                      aria-label={`${table.name} islemleri`}
                      onClick={() => openActions(table, order)}
                    >
                      ⋯
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          {bolge.tables.length === 0 && (
            <div className="empty">
              <div className="empty__icon">▦</div>
              Bu bölgede masa yok
              {can(Permission.TABLE_MANAGE) && (
                <div style={{ marginTop: 12 }}>
                  <button type="button" className="btn btn--accent" onClick={() => navigate('/masalar/duzen')}>
                    Masa ekle
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      ))}

      {action && !picker && (
        <Modal title={`${action.tableName} · ${formatTRY(action.total)}`} onClose={closeSheets}>
          <div className="sheet-actions">
            <button
              type="button"
              className="btn btn--primary btn--lg btn--block"
              onClick={() => navigate(`/adisyon/${action.orderId}`)}
            >
              🧾 Adisyonu Aç
            </button>
            <button
              type="button"
              className="btn btn--lg btn--block"
              onClick={() => setPicker('MOVE')}
            >
              ↔ Başka Masaya Taşı
            </button>
            <button
              type="button"
              className="btn btn--lg btn--block"
              onClick={() => setPicker('MERGE')}
            >
              ⇉ Başka Masayla Birleştir
            </button>
            <button type="button" className="btn btn--block" onClick={closeSheets}>
              Vazgeç
            </button>
          </div>
        </Modal>
      )}

      {action && picker && (
        <Modal
          title={picker === 'MOVE' ? `${action.tableName} nereye tasinsin?` : `${action.tableName} kiminle birlessin?`}
          onClose={closeSheets}
          locked={busy}
          actions={
            <button type="button" className="btn" onClick={() => setPicker(null)} disabled={busy}>
              Geri
            </button>
          }
        >
          {picker === 'MERGE' && (
            <p className="sheet-note">
              {action.orderCode} adisyonunun kalemleri secilen masaya tasinir, {action.tableName}{' '}
              bosalir. Odemesi alinmis adisyon birlestirilemez.
            </p>
          )}

          <div className="table-picker">
            {targets.map((table) => (
              <button
                key={table.id}
                type="button"
                className={`table-picker__item${table.order ? ' table-picker__item--busy' : ''}`}
                disabled={busy}
                onClick={() => {
                  if (picker === 'MOVE') {
                    moveTable.mutate({ orderId: action.orderId, tableId: table.id });
                    return;
                  }
                  if (table.order) {
                    mergeOrders.mutate({
                      sourceOrderId: action.orderId,
                      targetOrderId: table.order.id,
                    });
                  }
                }}
              >
                <span className="table-picker__name">{table.name}</span>
                <span className="table-picker__area">{table.areaName}</span>
                <span className="table-picker__amount num">
                  {table.order ? formatTRY(table.order.total) : 'Boş'}
                </span>
              </button>
            ))}
          </div>

          {targets.length === 0 && (
            <div className="empty">
              {picker === 'MOVE' ? 'Boş masa yok' : 'Birleştirilecek başka açık masa yok'}
            </div>
          )}

          {busy && <p className="sheet-note">İşlem yapılıyor...</p>}
        </Modal>
      )}
    </div>
  );
}
