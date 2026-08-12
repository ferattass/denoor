import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Permission, formatTRY } from '@denoor/shared';
import { useAuth, useToast } from '../../app/providers';
import { DecimalInput, decimalValue } from '../../components/DecimalInput';
import { Thumb } from '../../components/ImagePicker';
import { Modal } from '../../components/Modal';
import { ApiError, api } from '../../lib/api';
import { formatQty } from '../../lib/format';
import type { Ingredient } from '../../lib/types';

const UNIT_LABEL: Record<Ingredient['unit'], string> = {
  KG: 'kg',
  G: 'g',
  L: 'lt',
  ML: 'ml',
  PCS: 'adet',
  PACK: 'paket',
};

/**
 * Hizli miktar secenekleri birime gore degisir.
 * Un/sut gramaji ondalikli girilir, bardak/fincan tam sayidir.
 */
function quickAmounts(unit: Ingredient['unit']): string[] {
  switch (unit) {
    case 'KG':
    case 'L':
      return ['0,1', '0,25', '0,5', '1', '2', '5'];
    case 'G':
    case 'ML':
      return ['50', '100', '250', '500', '1000'];
    default:
      return ['1', '2', '5', '10', '20'];
  }
}

export function InventoryScreen() {
  const client = useQueryClient();
  const toast = useToast();
  const { can } = useAuth();
  const [tab, setTab] = useState<Ingredient['kind']>('CONSUMABLE');
  const [selected, setSelected] = useState<Ingredient | null>(null);
  const [amount, setAmount] = useState('1');
  const [mode, setMode] = useState<'consume' | 'waste'>('consume');
  const [reason, setReason] = useState('');
  const [receiveOpen, setReceiveOpen] = useState(false);
  const [receive, setReceive] = useState({ supplier: '', ingredientId: '', quantity: '1', unitCost: '' });

  const items = useQuery({
    queryKey: ['inventory'],
    queryFn: () => api.get<Ingredient[]>('/inventory'),
  });

  const fail = (error: unknown) =>
    toast.show(error instanceof ApiError ? error.message : 'Islem yapilamadi', 'error');

  const done = (message: string) => {
    void client.invalidateQueries({ queryKey: ['inventory'] });
    toast.show(message, 'success');
    setSelected(null);
    setReason('');
    setAmount('1');
  };

  const consume = useMutation({
    mutationFn: (input: { ingredientId: string; quantity: number }) =>
      api.post('/inventory/consume', input),
    onSuccess: () => done('Stoktan dusuldu'),
    onError: fail,
  });

  const waste = useMutation({
    mutationFn: (input: { ingredientId: string; quantity: number; reason: string }) =>
      api.post('/inventory/waste', input),
    onSuccess: () => done('Fire kaydedildi'),
    onError: fail,
  });

  const receiveGoods = useMutation({
    mutationFn: () =>
      api.post('/inventory/receive', {
        supplier: receive.supplier,
        lines: [
          {
            ingredientId: receive.ingredientId,
            quantity: decimalValue(receive.quantity),
            unitCost: Math.round(decimalValue(receive.unitCost) * 100),
          },
        ],
      }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['inventory'] });
      toast.show('Mal kabul kaydedildi', 'success');
      setReceiveOpen(false);
      setReceive({ supplier: '', ingredientId: '', quantity: '1', unitCost: '' });
    },
    onError: fail,
  });

  // Demirbas (fincan, tabak) tukenmez; ayri sekmede durur ve yalnizca
  // kirilinca/kaybolunca dusulur.
  const equipment = tab === 'EQUIPMENT';
  const list = (items.data ?? []).filter((item) => item.kind === tab);
  const critical = list.filter((item) => Number(item.currentQty) <= Number(item.criticalQty));
  const quantity = decimalValue(amount);
  const remaining = selected ? Number(selected.currentQty) - quantity : 0;
  const selectedIsEquipment = selected?.kind === 'EQUIPMENT';

  return (
    <div className="content">
      <div className="page-head">
        <h1>{equipment ? 'Demirbaslar' : 'Mutfak Stogu'}</h1>
        <div className="chiprow" style={{ flex: '0 0 auto' }}>
          <button
            type="button"
            className={`chip${!equipment ? ' chip--active' : ''}`}
            onClick={() => setTab('CONSUMABLE')}
          >
            Malzeme
          </button>
          <button
            type="button"
            className={`chip${equipment ? ' chip--active' : ''}`}
            onClick={() => setTab('EQUIPMENT')}
          >
            Demirbas
          </button>
        </div>
        {critical.length > 0 && (
          <span className="badge badge--danger">
            {critical.length} {equipment ? 'demirbas azaldi' : 'malzeme kritik'}
          </span>
        )}
        {can(Permission.KITCHEN_RECEIVE) && (
          <button
            type="button"
            className="btn btn--primary"
            style={{ marginLeft: 'auto' }}
            onClick={() => setReceiveOpen(true)}
          >
            {equipment ? '+ Demirbas Alimi' : '+ Mal Kabul'}
          </button>
        )}
      </div>

      {list.map((item) => {
        const current = Number(item.currentQty);
        const isCritical = current <= Number(item.criticalQty);
        return (
          <button
            key={item.id}
            type="button"
            className={`stock-row${isCritical ? ' stock-row--critical' : ''}`}
            style={{ width: '100%', textAlign: 'left' }}
            onClick={() => {
              setSelected(item);
              // Demirbas "kullanilmaz", yalnizca kirilir/kaybolur
              setMode(item.kind === 'EQUIPMENT' ? 'waste' : 'consume');
              setReason('');
              setAmount(item.unit === 'KG' || item.unit === 'L' ? '0,5' : '1');
            }}
          >
            <Thumb url={item.imageUrl} fallback={equipment ? '🍽️' : '🥫'} size={44} />
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600 }}>{item.name}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Kritik seviye: {formatQty(item.criticalQty)} {UNIT_LABEL[item.unit]} ·{' '}
                {formatTRY(item.unitCost)} / {UNIT_LABEL[item.unit]}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="num" style={{ fontSize: 20, fontWeight: 700 }}>
                {formatQty(current)}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{UNIT_LABEL[item.unit]}</div>
            </div>
          </button>
        );
      })}

      {selected && (
        <Modal
          title={selected.name}
          onClose={() => setSelected(null)}
          actions={
            <>
              <button type="button" className="btn" onClick={() => setSelected(null)}>
                Vazgec
              </button>
              <button
                type="button"
                className={mode === 'consume' ? 'btn btn--send' : 'btn btn--danger'}
                disabled={quantity <= 0 || (mode === 'waste' && reason.trim().length < 2)}
                onClick={() =>
                  mode === 'consume'
                    ? consume.mutate({ ingredientId: selected.id, quantity })
                    : waste.mutate({ ingredientId: selected.id, quantity, reason })
                }
              >
                {mode === 'consume' ? 'KULLANDIM' : selectedIsEquipment ? 'DUS' : 'FIRE YAZ'}
              </button>
            </>
          }
        >
          {!selectedIsEquipment && (
            <div className="chiprow" style={{ marginBottom: 14 }}>
              <button
                type="button"
                className={`chip chip--navy${mode === 'consume' ? ' chip--active' : ''}`}
                onClick={() => setMode('consume')}
              >
                Kullandim
              </button>
              <button
                type="button"
                className={`chip chip--navy${mode === 'waste' ? ' chip--active' : ''}`}
                onClick={() => setMode('waste')}
              >
                Fire
              </button>
            </div>
          )}

          <div className="section-title">Miktar ({UNIT_LABEL[selected.unit]})</div>
          <div className="chiprow" style={{ marginBottom: 12 }}>
            {quickAmounts(selected.unit).map((value) => (
              <button
                key={value}
                type="button"
                className={`chip${amount === value ? ' chip--active' : ''}`}
                onClick={() => setAmount(value)}
              >
                {value}
              </button>
            ))}
          </div>

          <div className="field">
            <DecimalInput
              value={amount}
              onChange={setAmount}
              suffix={UNIT_LABEL[selected.unit]}
              placeholder="0,856"
            />
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Ondalikli girebilirsiniz: 0,856 · 1,5 · 2,25
            </span>
          </div>

          {mode === 'waste' && (
            <div className="field">
              <label htmlFor="waste-reason">{selectedIsEquipment ? 'Sebep' : 'Fire sebebi'}</label>
              {selectedIsEquipment && (
                <div className="chiprow" style={{ marginBottom: 8 }}>
                  {['Kirildi', 'Kayboldu', 'Musteri goturdu', 'Cizildi/atildi'].map((option) => (
                    <button
                      key={option}
                      type="button"
                      className={`chip${reason === option ? ' chip--active' : ''}`}
                      onClick={() => setReason(option)}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              )}
              <input
                id="waste-reason"
                className="input"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder={selectedIsEquipment ? 'Kirildi, kayboldu...' : 'Bozuldu, dokuldu, kirildi...'}
              />
            </div>
          )}

          <p
            style={{
              fontSize: 13,
              margin: 0,
              color: remaining < 0 ? 'var(--red)' : 'var(--text-muted)',
            }}
          >
            Mevcut: {formatQty(selected.currentQty)} {UNIT_LABEL[selected.unit]} → islem sonrasi{' '}
            <strong>
              {formatQty(remaining)} {UNIT_LABEL[selected.unit]}
            </strong>
            {remaining < 0 && ' — stok eksiye duser'}
          </p>
        </Modal>
      )}

      {receiveOpen && (
        <Modal
          title="Mal Kabul"
          onClose={() => setReceiveOpen(false)}
          actions={
            <>
              <button type="button" className="btn" onClick={() => setReceiveOpen(false)}>
                Vazgec
              </button>
              <button
                type="button"
                className="btn btn--primary"
                disabled={
                  receive.supplier.trim().length < 2 ||
                  !receive.ingredientId ||
                  decimalValue(receive.quantity) <= 0 ||
                  receiveGoods.isPending
                }
                onClick={() => receiveGoods.mutate()}
              >
                Kaydet
              </button>
            </>
          }
        >
          <div className="field">
            <label htmlFor="supplier">Tedarikci</label>
            <input
              id="supplier"
              className="input"
              value={receive.supplier}
              onChange={(event) => setReceive({ ...receive, supplier: event.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="ingredient">Malzeme</label>
            <select
              id="ingredient"
              className="input"
              value={receive.ingredientId}
              onChange={(event) => setReceive({ ...receive, ingredientId: event.target.value })}
            >
              <option value="">Seciniz</option>
              {list.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} ({UNIT_LABEL[item.unit]})
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="rq">Miktar</label>
            <DecimalInput
              id="rq"
              value={receive.quantity}
              onChange={(text) => setReceive({ ...receive, quantity: text })}
              suffix={
                list.find((item) => item.id === receive.ingredientId)
                  ? UNIT_LABEL[list.find((item) => item.id === receive.ingredientId)!.unit]
                  : undefined
              }
            />
          </div>
          <div className="field">
            <label htmlFor="rc">Birim fiyat (TL)</label>
            <DecimalInput
              id="rc"
              value={receive.unitCost}
              onChange={(text) => setReceive({ ...receive, unitCost: text })}
              suffix="₺"
            />
          </div>
          {decimalValue(receive.quantity) > 0 && decimalValue(receive.unitCost) > 0 && (
            <div className="totals__row">
              <span>Toplam</span>
              <strong>
                {formatTRY(
                  Math.round(decimalValue(receive.quantity) * decimalValue(receive.unitCost) * 100),
                )}
              </strong>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
