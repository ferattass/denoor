import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { PaymentMethod, formatTRY, toKurus } from '@denoor/shared';
import { useToast } from '../../app/providers';
import { DecimalInput, decimalValue } from '../../components/DecimalInput';
import { Modal } from '../../components/Modal';
import { ApiError, api } from '../../lib/api';

interface ExpenseRow {
  id: string;
  category: string;
  description: string | null;
  amount: number;
  method: string;
  paidAt: string;
  paidBy: { name: string };
}

const METHOD_LABEL: Record<string, string> = {
  CASH: 'Nakit',
  CARD: 'Kart',
  TRANSFER: 'Havale',
  MEAL_CARD: 'Yemek Karti',
};

export function AdminExpenses() {
  const client = useQueryClient();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    category: '',
    description: '',
    amount: '',
    method: PaymentMethod.CASH as PaymentMethod,
  });

  const expenses = useQuery({
    queryKey: ['expenses'],
    queryFn: () => api.get<ExpenseRow[]>('/expenses?limit=100'),
  });

  const categories = useQuery({
    queryKey: ['expenses', 'categories'],
    queryFn: () => api.get<string[]>('/expenses/categories'),
  });

  const create = useMutation({
    mutationFn: () =>
      api.post('/expenses', {
        category: form.category,
        ...(form.description ? { description: form.description } : {}),
        amount: toKurus(decimalValue(form.amount)),
        method: form.method,
      }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['expenses'] });
      void client.invalidateQueries({ queryKey: ['reports'] });
      toast.show('Gider kaydedildi', 'success');
      setOpen(false);
      setForm({ category: '', description: '', amount: '', method: PaymentMethod.CASH });
    },
    onError: (error) =>
      toast.show(error instanceof ApiError ? error.message : 'Gider kaydedilemedi', 'error'),
  });

  const total = (expenses.data ?? []).reduce((sum, row) => sum + row.amount, 0);

  return (
    <div className="content">
      <div className="page-head">
        <h1>Giderler</h1>
        <span className="badge badge--navy">{formatTRY(total)}</span>
        <button
          type="button"
          className="btn btn--primary"
          style={{ marginLeft: 'auto' }}
          onClick={() => setOpen(true)}
        >
          + Gider Ekle
        </button>
      </div>

      <table className="table">
        <thead>
          <tr>
            <th>Tarih</th>
            <th>Kategori</th>
            <th>Aciklama</th>
            <th>Odeme</th>
            <th>Kaydeden</th>
            <th className="num">Tutar</th>
          </tr>
        </thead>
        <tbody>
          {(expenses.data ?? []).map((row) => (
            <tr key={row.id}>
              <td>{new Date(row.paidAt).toLocaleDateString('tr-TR')}</td>
              <td>{row.category}</td>
              <td>{row.description ?? '—'}</td>
              <td>{METHOD_LABEL[row.method] ?? row.method}</td>
              <td>{row.paidBy.name}</td>
              <td className="num">{formatTRY(row.amount)}</td>
            </tr>
          ))}
          {(expenses.data ?? []).length === 0 && (
            <tr>
              <td colSpan={6} style={{ color: 'var(--text-muted)' }}>
                Kayit yok
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {open && (
        <Modal
          title="Yeni Gider"
          onClose={() => setOpen(false)}
          actions={
            <>
              <button type="button" className="btn" onClick={() => setOpen(false)}>
                Vazgec
              </button>
              <button
                type="button"
                className="btn btn--primary"
                disabled={form.category.trim().length < 2 || !form.amount || create.isPending}
                onClick={() => create.mutate()}
              >
                Kaydet
              </button>
            </>
          }
        >
          <div className="field">
            <label htmlFor="cat">Kategori</label>
            <input
              id="cat"
              className="input"
              list="expense-categories"
              value={form.category}
              onChange={(event) => setForm({ ...form, category: event.target.value })}
            />
            <datalist id="expense-categories">
              {(categories.data ?? []).map((category) => (
                <option key={category} value={category} />
              ))}
            </datalist>
          </div>
          <div className="field">
            <label htmlFor="desc">Aciklama</label>
            <input
              id="desc"
              className="input"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="amount">Tutar (TL)</label>
            <DecimalInput
              id="amount"
              value={form.amount}
              onChange={(text) => setForm({ ...form, amount: text })}
              suffix="₺"
            />
          </div>
          <div className="field">
            <label htmlFor="method">Odeme turu</label>
            <select
              id="method"
              className="input"
              value={form.method}
              onChange={(event) => setForm({ ...form, method: event.target.value as PaymentMethod })}
            >
              {Object.values(PaymentMethod)
                .filter((value) => value !== PaymentMethod.TREAT)
                .map((value) => (
                  <option key={value} value={value}>
                    {METHOD_LABEL[value] ?? value}
                  </option>
                ))}
            </select>
          </div>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
            Nakit gider kasadan duser; bu yuzden kasanin acik olmasi gerekir.
          </p>
        </Modal>
      )}
    </div>
  );
}
