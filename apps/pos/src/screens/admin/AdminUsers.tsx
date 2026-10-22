import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Role, formatTRY } from '@denoor/shared';
import { useToast } from '../../app/providers';
import { DecimalInput, decimalValue } from '../../components/DecimalInput';
import { Modal } from '../../components/Modal';
import { ApiError, api } from '../../lib/api';

interface UserRow {
  id: string;
  name: string;
  role: Role;
  phone: string | null;
  active: boolean;
  hourlyRate: number | null;
}

const ROLE_LABEL: Record<Role, string> = {
  SAHIP: 'İşletme Sahibi',
  KAFE: 'Kafe',
  MAGAZA: 'Mağaza',
  MUTFAK: 'Mutfak',
};

export function AdminUsers() {
  const client = useQueryClient();
  const toast = useToast();
  const [editing, setEditing] = useState<UserRow | 'new' | null>(null);
  const [form, setForm] = useState<{
    name: string;
    role: Role;
    pin: string;
    phone: string;
    hourlyRate: string;
  }>({ name: '', role: Role.MUTFAK, pin: '', phone: '', hourlyRate: '' });

  const users = useQuery({
    queryKey: ['users'],
    queryFn: () => api.get<UserRow[]>('/staff/users'),
  });

  const fail = (error: unknown) =>
    toast.show(error instanceof ApiError ? error.message : 'İşlem yapılamadı', 'error');

  const done = (message: string) => {
    void client.invalidateQueries({ queryKey: ['users'] });
    toast.show(message, 'success');
    setEditing(null);
  };

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        name: form.name,
        role: form.role,
        ...(form.pin ? { pin: form.pin } : {}),
        ...(form.phone ? { phone: form.phone } : {}),
        ...(form.hourlyRate
          ? { hourlyRate: Math.round(decimalValue(form.hourlyRate) * 100) }
          : {}),
      };
      return editing === 'new'
        ? api.post('/staff/users', payload)
        : api.patch(`/staff/users/${(editing as UserRow).id}`, payload);
    },
    onSuccess: () => done('Kaydedildi'),
    onError: fail,
  });

  const toggleActive = useMutation({
    mutationFn: (user: UserRow) => api.patch(`/staff/users/${user.id}`, { active: !user.active }),
    onSuccess: () => done('Güncellendi'),
    onError: fail,
  });

  const openForm = (user: UserRow | 'new') => {
    setEditing(user);
    setForm(
      user === 'new'
        ? { name: '', role: Role.MUTFAK, pin: '', phone: '', hourlyRate: '' }
        : {
            name: user.name,
            role: user.role,
            pin: '',
            phone: user.phone ?? '',
            hourlyRate: user.hourlyRate ? String(user.hourlyRate / 100) : '',
          },
    );
  };

  return (
    <div className="content">
      <div className="page-head">
        <h1>Kullanıcılar</h1>
        <button
          type="button"
          className="btn btn--primary"
          style={{ marginLeft: 'auto' }}
          onClick={() => openForm('new')}
        >
          + Personel Ekle
        </button>
      </div>

      <table className="table">
        <thead>
          <tr>
            <th>Ad</th>
            <th>Rol</th>
            <th>Telefon</th>
            <th className="num">Saatlik</th>
            <th>Durum</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {(users.data ?? []).map((user) => (
            <tr key={user.id}>
              <td>{user.name}</td>
              <td>{ROLE_LABEL[user.role]}</td>
              <td>{user.phone ?? '—'}</td>
              <td className="num">{user.hourlyRate ? formatTRY(user.hourlyRate) : '—'}</td>
              <td>
                <span className={`badge ${user.active ? 'badge--new' : 'badge--danger'}`}>
                  {user.active ? 'Aktif' : 'Pasif'}
                </span>
              </td>
              <td style={{ display: 'flex', gap: 6 }}>
                <button type="button" className="btn btn--ghost" onClick={() => openForm(user)}>
                  Düzenle
                </button>
                <button
                  type="button"
                  className={user.active ? 'btn btn--danger' : 'btn'}
                  onClick={() => toggleActive.mutate(user)}
                >
                  {user.active ? 'Pasife al' : 'Aktif et'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {editing && (
        <Modal
          title={editing === 'new' ? 'Yeni Personel' : 'Personel Düzenle'}
          onClose={() => setEditing(null)}
          actions={
            <>
              <button type="button" className="btn" onClick={() => setEditing(null)}>
                Vazgeç
              </button>
              <button
                type="button"
                className="btn btn--primary"
                disabled={
                  form.name.trim().length < 2 ||
                  (editing === 'new' && !/^\d{4,6}$/.test(form.pin)) ||
                  save.isPending
                }
                onClick={() => save.mutate()}
              >
                Kaydet
              </button>
            </>
          }
        >
          <div className="field">
            <label htmlFor="uname">Ad soyad</label>
            <input
              id="uname"
              className="input"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="urole">Rol</label>
            <select
              id="urole"
              className="input"
              value={form.role}
              onChange={(event) => setForm({ ...form, role: event.target.value as Role })}
            >
              {Object.values(Role).map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABEL[role]}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="upin">
              PIN {editing !== 'new' && '(boş birakilirsa degismez)'}
            </label>
            <input
              id="upin"
              className="input"
              inputMode="numeric"
              value={form.pin}
              onChange={(event) => setForm({ ...form, pin: event.target.value })}
              placeholder="4 haneli"
            />
          </div>
          <div className="field">
            <label htmlFor="uphone">Telefon</label>
            <input
              id="uphone"
              className="input"
              value={form.phone}
              onChange={(event) => setForm({ ...form, phone: event.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="urate">Saatlik ücret (TL)</label>
            <DecimalInput
              id="urate"
              value={form.hourlyRate}
              onChange={(text) => setForm({ ...form, hourlyRate: text })}
              suffix="₺"
            />
          </div>
        </Modal>
      )}
    </div>
  );
}
