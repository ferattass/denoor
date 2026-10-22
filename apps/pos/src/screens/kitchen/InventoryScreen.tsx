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
import { ProductionPanel } from './ProductionPanel';

const UNIT_LABEL: Record<Ingredient['unit'], string> = {
  KG: 'kg',
  G: 'g',
  L: 'lt',
  ML: 'ml',
  PCS: 'adet',
  PACK: 'paket',
};

/** Mal kabulde "listede yok" secenegi */
const NEW_INGREDIENT = '__new__';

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
  const [tab, setTab] = useState<Ingredient['kind'] | 'PRODUCTION'>('CONSUMABLE');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Ingredient | null>(null);
  const [amount, setAmount] = useState('1');
  const [mode, setMode] = useState<'consume' | 'waste'>('consume');
  const [reason, setReason] = useState('');
  const [receiveOpen, setReceiveOpen] = useState(false);
  const [receive, setReceive] = useState({
    supplier: '',
    ingredientId: '',
    quantity: '1',
    unitCost: '',
    // Listede olmayan malzeme (ornegin yeni bir surup) burada tanimlanir
    newName: '',
    newUnit: 'KG' as Ingredient['unit'],
    newCritical: '',
  });

  const items = useQuery({
    queryKey: ['inventory'],
    queryFn: () => api.get<Ingredient[]>('/inventory'),
  });

  const fail = (error: unknown) =>
    toast.show(error instanceof ApiError ? error.message : 'İşlem yapılamadı', 'error');

  const done = (message: string) => {
    void client.invalidateQueries({ queryKey: ['inventory'] });
    toast.show(message, 'success');
    setSelected(null);
    setReason('');
    setAmount('1');
  };

  const consume = useMutation({
    mutationFn: (input: { ingredientId: string; quantity: number }) =>
      api.offlinePost('/inventory/consume', input, 'Malzeme düşüldü'),
    onSuccess: () => done('Stoktan düşüldü'),
    onError: fail,
  });

  const waste = useMutation({
    mutationFn: (input: { ingredientId: string; quantity: number; reason: string }) =>
      api.offlinePost('/inventory/waste', input, 'Fire kaydı'),
    onSuccess: () => done('Fire kaydedildi'),
    onError: fail,
  });

  const receiveGoods = useMutation({
    mutationFn: () =>
      api.offlinePost(
        '/inventory/receive',
        {
          supplier: receive.supplier,
          lines: [
            {
              ...(newIngredient
                ? {
                    newIngredient: {
                      name: receive.newName.trim(),
                      kind: equipment ? 'EQUIPMENT' : 'CONSUMABLE',
                      unit: receive.newUnit,
                      criticalQty: decimalValue(receive.newCritical),
                    },
                  }
                : { ingredientId: receive.ingredientId }),
              quantity: decimalValue(receive.quantity),
              unitCost: Math.round(decimalValue(receive.unitCost) * 100),
            },
          ],
        },
        'Mal kabul',
      ),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['inventory'] });
      toast.show('Mal kabul kaydedildi', 'success');
      setReceiveOpen(false);
      setReceive({
        supplier: '',
        ingredientId: '',
        quantity: '1',
        unitCost: '',
        newName: '',
        newUnit: 'KG',
        newCritical: '',
      });
    },
    onError: fail,
  });

  // Demirbas (fincan, tabak) tukenmez; ayri sekmede durur ve yalnizca
  // kirilinca/kaybolunca dusulur.
  const equipment = tab === 'EQUIPMENT';
  const list = (items.data ?? []).filter((item) => item.kind === tab);
  const newIngredient = receive.ingredientId === NEW_INGREDIENT;
  const receiveUnit = newIngredient
    ? receive.newUnit
    : list.find((item) => item.id === receive.ingredientId)?.unit;
  const critical = list.filter((item) => Number(item.currentQty) <= Number(item.criticalQty));
  // Arama yalnizca listeyi daraltir; mal kabul secimi butun malzemelerden yapilir
  const query = search.trim().toLocaleLowerCase('tr');
  const visible = query
    ? list.filter((item) => item.name.toLocaleLowerCase('tr').includes(query))
    : list;
  const quantity = decimalValue(amount);
  const remaining = selected ? Number(selected.currentQty) - quantity : 0;
  const selectedIsEquipment = selected?.kind === 'EQUIPMENT';

  const tabs = (
    <div className="chiprow" style={{ flex: '0 0 auto' }}>
      {(
        [
          ['CONSUMABLE', 'Malzeme'],
          ['EQUIPMENT', 'Demirbaş'],
          ...(can(Permission.KITCHEN_CONSUME) ? [['PRODUCTION', 'Üretim']] : []),
        ] as Array<[typeof tab, string]>
      ).map(([key, label]) => (
        <button
          key={key}
          type="button"
          className={`chip${tab === key ? ' chip--active' : ''}`}
          onClick={() => setTab(key)}
        >
          {label}
        </button>
      ))}
    </div>
  );

  if (tab === 'PRODUCTION') {
    return (
      <div className="content">
        <div className="page-head">
          <h1>Mutfak Üretimi</h1>
          {tabs}
        </div>
        <ProductionPanel />
      </div>
    );
  }

  return (
    <div className="content">
      <div className="page-head">
        <h1>{equipment ? 'Demirbaslar' : 'Mutfak Stoğu'}</h1>
        {tabs}
        <input
          className="input"
          type="search"
          style={{ maxWidth: 240 }}
          placeholder="Malzeme ara..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        {critical.length > 0 && (
          <span className="badge badge--danger">
            {critical.length} {equipment ? 'demirbaş azaldı' : 'malzeme kritik'}
          </span>
        )}
        {can(Permission.KITCHEN_RECEIVE) && (
          <button
            type="button"
            className="btn btn--primary btn--lg"
            style={{ width: '100%', marginTop: 12, marginBottom: 12 }}
            onClick={() => setReceiveOpen(true)}
          >
            {equipment ? '+ Demirbaş Alimi (Giriş)' : '+ Mal Kabul (Stok Girişi)'}
          </button>
        )}
      </div>

      {query && visible.length === 0 && (
        <div className="empty">
          <div className="empty__icon">🔎</div>
          Aramaya uyan kayıt yok
        </div>
      )}

      {visible.map((item) => {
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
              <button type="button" className="btn btn--lg btn--block" onClick={() => setSelected(null)}>
                VAZGEÇ
              </button>
              <button
                type="button"
                className={`btn btn--lg btn--block ${mode === 'consume' ? 'btn--send' : 'btn--danger'}`}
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
            <div className="chiprow" style={{ marginBottom: 16 }}>
              <button
                type="button"
                className={`chip chip--navy ${mode === 'consume' ? 'chip--active' : ''}`}
                style={{ padding: '16px 24px', fontSize: 16, flex: 1, justifyContent: 'center' }}
                onClick={() => setMode('consume')}
              >
                ✅ KULLANDIM
              </button>
              <button
                type="button"
                className={`chip chip--navy ${mode === 'waste' ? 'chip--active' : ''}`}
                style={{ padding: '16px 24px', fontSize: 16, flex: 1, justifyContent: 'center' }}
                onClick={() => setMode('waste')}
              >
                🗑️ FİRE
              </button>
            </div>
          )}

          <div className="section-title">Miktar ({UNIT_LABEL[selected.unit]})</div>
          <div className="chiprow" style={{ marginBottom: 12 }}>
            {quickAmounts(selected.unit).map((value) => (
              <button
                key={value}
                type="button"
                className={`chip ${amount === value ? 'chip--active' : ''}`}
                style={{ padding: '14px 20px', fontSize: 16 }}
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
              Ondalıklı girebilirsiniz: 0,856 · 1,5 · 2,25
            </span>
          </div>

          {mode === 'waste' && (
            <div className="field">
              <label htmlFor="waste-reason">{selectedIsEquipment ? 'Sebep' : 'Fire sebebi'}</label>
              {selectedIsEquipment && (
                <div className="chiprow" style={{ marginBottom: 8 }}>
                  {['Kırıldı', 'Kayboldu', 'Müşteri götürdü', 'Cizildi/atildi'].map((option) => (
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
                placeholder={selectedIsEquipment ? 'Kırıldı, kayboldu...' : 'Bozuldu, döküldü, kırıldı...'}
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
            {remaining < 0 && ' — stok eksiye düşer'}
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
                Vazgeç
              </button>
              <button
                type="button"
                className="btn btn--primary"
                disabled={
                  receive.supplier.trim().length < 2 ||
                  !receive.ingredientId ||
                  (newIngredient && receive.newName.trim().length < 2) ||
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
            <label htmlFor="supplier">Tedarikçi</label>
            <input
              id="supplier"
              className="input"
              value={receive.supplier}
              onChange={(event) => setReceive({ ...receive, supplier: event.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="ingredient">{equipment ? 'Demirbaş' : 'Malzeme'}</label>
            <select
              id="ingredient"
              className="input"
              value={receive.ingredientId}
              onChange={(event) =>
                setReceive({
                  ...receive,
                  ingredientId: event.target.value,
                  // Yeni tanimda birim en sik kullanilanla acilir: sarf
                  // malzemesi kiloyla, demirbas adetle gelir.
                  newUnit: equipment ? 'PCS' : 'KG',
                })
              }
            >
              <option value="">Seçiniz</option>
              {list.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} ({UNIT_LABEL[item.unit]})
                </option>
              ))}
              <option value={NEW_INGREDIENT}>
                ➕ Listede yok — yeni {equipment ? 'demirbaş' : 'malzeme'} ekle
              </option>
            </select>
          </div>
          {newIngredient && (
            <>
              <div className="field">
                <label htmlFor="new-name">{equipment ? 'Demirbaş adı' : 'Malzeme adı'}</label>
                <input
                  id="new-name"
                  className="input"
                  autoFocus
                  value={receive.newName}
                  onChange={(event) => setReceive({ ...receive, newName: event.target.value })}
                  placeholder={equipment ? 'Çay bardağı, tabak...' : 'Şurup, vanilya, krema...'}
                />
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  Aynı adda kayıt varsa yenisi açılmaz, mevcut kayda eklenir.
                </span>
              </div>
              <div className="field">
                <label htmlFor="new-unit">Birim</label>
                <select
                  id="new-unit"
                  className="input"
                  value={receive.newUnit}
                  onChange={(event) =>
                    setReceive({ ...receive, newUnit: event.target.value as Ingredient['unit'] })
                  }
                >
                  {(Object.keys(UNIT_LABEL) as Ingredient['unit'][]).map((unit) => (
                    <option key={unit} value={unit}>
                      {UNIT_LABEL[unit]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="new-critical">Kritik seviye</label>
                <DecimalInput
                  id="new-critical"
                  value={receive.newCritical}
                  onChange={(text) => setReceive({ ...receive, newCritical: text })}
                  suffix={UNIT_LABEL[receive.newUnit]}
                />
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  Bu seviyenin altına düşünce uyarı verir. Boş bırakılabilir.
                </span>
              </div>
            </>
          )}
          <div className="field">
            <label htmlFor="rq">Miktar</label>
            <DecimalInput
              id="rq"
              value={receive.quantity}
              onChange={(text) => setReceive({ ...receive, quantity: text })}
              suffix={receiveUnit ? UNIT_LABEL[receiveUnit] : undefined}
            />
          </div>
          <div className="field">
            <label htmlFor="rc">
              Birim fiyat (TL{receiveUnit ? ` / ${UNIT_LABEL[receiveUnit]}` : ''})
            </label>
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
