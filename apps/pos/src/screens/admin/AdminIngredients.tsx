import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { formatTRY, toKurus } from '@denoor/shared';
import { useToast } from '../../app/providers';
import { DecimalInput, decimalValue } from '../../components/DecimalInput';
import { ImagePicker, Thumb } from '../../components/ImagePicker';
import { Modal } from '../../components/Modal';
import { ApiError, api } from '../../lib/api';
import { formatQty, toInputText } from '../../lib/format';
import type { Ingredient } from '../../lib/types';

const UNITS: Array<{ value: Ingredient['unit']; label: string }> = [
  { value: 'KG', label: 'Kilogram (kg)' },
  { value: 'G', label: 'Gram (g)' },
  { value: 'L', label: 'Litre (lt)' },
  { value: 'ML', label: 'Mililitre (ml)' },
  { value: 'PCS', label: 'Adet' },
  { value: 'PACK', label: 'Paket' },
];

const UNIT_SHORT: Record<Ingredient['unit'], string> = {
  KG: 'kg',
  G: 'g',
  L: 'lt',
  ML: 'ml',
  PCS: 'adet',
  PACK: 'paket',
};

const emptyForm = {
  id: '',
  name: '',
  kind: 'CONSUMABLE' as Ingredient['kind'],
  unit: 'KG' as Ingredient['unit'],
  criticalQty: '',
  unitCost: '',
  supplier: '',
  imageUrl: null as string | null,
  openingQty: '',
};

/**
 * Mutfak malzemesi ve demirbas tanimlari.
 *
 * Miktar buradan degistirilemez — stok yalnizca mal kabul, kullanim, fire ve
 * sayimla degisir. Aksi halde "stok neden azaldi" sorusunun cevabi kaybolur.
 *
 * Sarf malzemesi (kahve, sut) receteden otomatik duser. Demirbas (fincan,
 * tabak) tukenmez: yalnizca kirilinca/kaybolunca fire olarak dusulur.
 */
export function AdminIngredients() {
  const client = useQueryClient();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<Ingredient['kind']>('CONSUMABLE');
  const [form, setForm] = useState<typeof emptyForm | null>(null);
  const equipment = tab === 'EQUIPMENT';

  const items = useQuery({
    queryKey: ['inventory'],
    queryFn: () => api.get<Ingredient[]>('/inventory'),
  });

  const fail = (error: unknown) =>
    toast.show(error instanceof ApiError ? error.message : 'Islem yapilamadi', 'error');

  const save = useMutation({
    mutationFn: () => {
      const base = {
        name: form!.name,
        kind: form!.kind,
        unit: form!.unit,
        criticalQty: decimalValue(form!.criticalQty),
        unitCost: toKurus(decimalValue(form!.unitCost)),
        supplier: form!.supplier || null,
        imageUrl: form!.imageUrl,
      };
      return form!.id
        ? api.patch(`/inventory/ingredients/${form!.id}`, base)
        : api.post('/inventory/ingredients', {
            ...base,
            supplier: form!.supplier || undefined,
            imageUrl: form!.imageUrl ?? undefined,
            openingQty: decimalValue(form!.openingQty),
          });
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['inventory'] });
      toast.show('Malzeme kaydedildi', 'success');
      setForm(null);
    },
    onError: fail,
  });

  const list = (items.data ?? []).filter(
    (item) =>
      item.kind === tab &&
      item.name.toLocaleLowerCase('tr').includes(search.toLocaleLowerCase('tr')),
  );

  return (
    <div className="content">
      <div className="page-head">
        <h1>{equipment ? 'Demirbaslar' : 'Malzemeler'}</h1>
        <div className="chiprow" style={{ flex: '0 0 auto' }}>
          <button
            type="button"
            className={`chip${!equipment ? ' chip--active' : ''}`}
            onClick={() => setTab('CONSUMABLE')}
          >
            Sarf malzemesi
          </button>
          <button
            type="button"
            className={`chip${equipment ? ' chip--active' : ''}`}
            onClick={() => setTab('EQUIPMENT')}
          >
            Demirbas
          </button>
        </div>
        <input
          className="input"
          style={{ maxWidth: 240 }}
          placeholder={equipment ? 'Demirbas ara...' : 'Malzeme ara...'}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <button
          type="button"
          className="btn btn--primary"
          onClick={() =>
            setForm(
              equipment
                ? { ...emptyForm, kind: 'EQUIPMENT', unit: 'PCS' }
                : { ...emptyForm },
            )
          }
        >
          {equipment ? '+ Demirbas Ekle' : '+ Malzeme Ekle'}
        </button>
      </div>

      <table className="table">
        <thead>
          <tr>
            <th style={{ width: 56 }} />
            <th>Malzeme</th>
            <th>Birim</th>
            <th className="num">Mevcut</th>
            <th className="num">Kritik</th>
            <th className="num">Birim maliyet</th>
            <th>Tedarikci</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {list.map((item) => {
            const critical = Number(item.currentQty) <= Number(item.criticalQty);
            return (
              <tr key={item.id}>
                <td>
                  <Thumb url={item.imageUrl ?? null} fallback={equipment ? '🍽️' : '🥫'} />
                </td>
                <td style={{ fontWeight: 600 }}>{item.name}</td>
                <td>{UNIT_SHORT[item.unit]}</td>
                <td className="num" style={critical ? { color: 'var(--red)', fontWeight: 700 } : undefined}>
                  {formatQty(item.currentQty)}
                </td>
                <td className="num">{formatQty(item.criticalQty)}</td>
                <td className="num">{formatTRY(item.unitCost)}</td>
                <td>{item.supplier ?? '—'}</td>
                <td>
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={() =>
                      setForm({
                        id: item.id,
                        name: item.name,
                        kind: item.kind,
                        unit: item.unit,
                        criticalQty: toInputText(Number(item.criticalQty)),
                        unitCost: toInputText(item.unitCost / 100),
                        supplier: item.supplier ?? '',
                        imageUrl: item.imageUrl ?? null,
                        openingQty: '',
                      })
                    }
                  >
                    Duzenle
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {form && (
        <Modal
          title={
            form.kind === 'EQUIPMENT'
              ? form.id
                ? 'Demirbasi Duzenle'
                : 'Yeni Demirbas'
              : form.id
                ? 'Malzemeyi Duzenle'
                : 'Yeni Malzeme'
          }
          onClose={() => setForm(null)}
          actions={
            <>
              <button type="button" className="btn" onClick={() => setForm(null)}>
                Vazgec
              </button>
              <button
                type="button"
                className="btn btn--primary"
                disabled={form.name.trim().length < 2 || save.isPending}
                onClick={() => save.mutate()}
              >
                Kaydet
              </button>
            </>
          }
        >
          <ImagePicker
            value={form.imageUrl}
            onChange={(url) => setForm({ ...form, imageUrl: url })}
            label={form.kind === 'EQUIPMENT' ? 'Demirbas fotografi' : 'Malzeme fotografi'}
            size={80}
          />

          <div className="field">
            <label htmlFor="ikind">Tur</label>
            <select
              id="ikind"
              className="input"
              value={form.kind}
              onChange={(event) => {
                const kind = event.target.value as Ingredient['kind'];
                // Demirbas her zaman adetle sayilir
                setForm({ ...form, kind, unit: kind === 'EQUIPMENT' ? 'PCS' : form.unit });
              }}
            >
              <option value="CONSUMABLE">Sarf malzemesi — receteden duser</option>
              <option value="EQUIPMENT">Demirbas — yalnizca kirilinca duser</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="iname">{form.kind === 'EQUIPMENT' ? 'Demirbas adi' : 'Malzeme adi'}</label>
            <input
              id="iname"
              className="input"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              autoFocus
            />
          </div>

          <div className="field">
            <label htmlFor="iunit">Birim</label>
            <select
              id="iunit"
              className="input"
              value={form.unit}
              onChange={(event) => setForm({ ...form, unit: event.target.value as Ingredient['unit'] })}
            >
              {UNITS.map((unit) => (
                <option key={unit.value} value={unit.value}>
                  {unit.label}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', gap: 12 }}>
            <div className="field" style={{ flex: 1 }}>
              <label htmlFor="icrit">Kritik seviye</label>
              <DecimalInput
                id="icrit"
                value={form.criticalQty}
                onChange={(text) => setForm({ ...form, criticalQty: text })}
                suffix={UNIT_SHORT[form.unit]}
              />
            </div>
            <div className="field" style={{ flex: 1 }}>
              <label htmlFor="icost">Birim maliyet</label>
              <DecimalInput
                id="icost"
                value={form.unitCost}
                onChange={(text) => setForm({ ...form, unitCost: text })}
                suffix="₺"
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="isup">Tedarikci</label>
            <input
              id="isup"
              className="input"
              value={form.supplier}
              onChange={(event) => setForm({ ...form, supplier: event.target.value })}
              placeholder="Hal, toptanci..."
            />
          </div>

          {!form.id && (
            <div className="field">
              <label htmlFor="iopen">
                {form.kind === 'EQUIPMENT' ? 'Eldeki adet' : 'Baslangic stogu'}
              </label>
              <DecimalInput
                id="iopen"
                value={form.openingQty}
                onChange={(text) => setForm({ ...form, openingQty: text })}
                suffix={UNIT_SHORT[form.unit]}
              />
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {form.kind === 'EQUIPMENT'
                  ? 'Kac tane oldugunu sayip yazin. Kirilan veya kaybolan cikinca fire olarak dusulur.'
                  : 'Elinizde ne kadar varsa yazin. Sonrasinda stok yalnizca mal kabul, kullanim, fire ve sayimla degisir.'}
              </span>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
