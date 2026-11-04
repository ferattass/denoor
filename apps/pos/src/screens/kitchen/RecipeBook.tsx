import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Permission } from '@denoor/shared';
import { useMemo, useState } from 'react';
import { useAuth, useToast } from '../../app/providers';
import { Modal } from '../../components/Modal';
import { ApiError, api } from '../../lib/api';
import type { KitchenRecipe, KitchenRecipeComponent } from '../../lib/types';

const GROUPS = ['Pasta & Tatlı', 'Atıştırmalık & Kasa Önü', 'Temel Reçete'] as const;
const BASE_GROUP = 'Temel Reçete';

const GROUP_ICON: Record<string, string> = {
  'Pasta & Tatlı': '🍰',
  'Atıştırmalık & Kasa Önü': '🍪',
  'Temel Reçete': '🥣',
};

/**
 * Bilesen adi ile temel recete adi farkli yazilmis olabilir: pastadaki
 * "Fıstıklı Dolgu" temel recetelerde "Egzotik Krema" diye gecer.
 */
const BASE_ALIAS: Record<string, string> = {
  'fıstıklı dolgu': 'egzotik krema',
  'limon krema': 'limon kreması',
};

const key = (text: string) => text.toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim();

/** "250 gr tereyağ" -> ["250 gr", "tereyağ"]; miktar kalin yazilsin diye */
function splitQty(item: string): [string, string] {
  const match = item.match(
    /^((?:\d+[.,]?\d*|az)\s*(?:gr|g|kg|ml|lt|l|adet|damla|shot|bağ|paket)?\.?)\s+(.*)$/i,
  );
  return match ? [match[1] ?? '', match[2] ?? item] : ['', item];
}

/**
 * Mutfak recete defteri.
 *
 * Pasta, kurabiye ve temel hazirliklarin (sponge cake, ganaj, mousse...)
 * malzeme ve yapilis karti. Pasta bilesenleri temel recete ile ayni adi
 * tasiyorsa tek dokunusla o recete acilir: "Sponge Cake nasil yapiliyordu?"
 * sorusu icin ikinci kez aramak gerekmez.
 */
export function RecipeBook() {
  const { can } = useAuth();
  const canEdit = can(Permission.KITCHEN_COUNT);
  const [search, setSearch] = useState('');
  const [group, setGroup] = useState<string>('ALL');
  const [openId, setOpenId] = useState<string | null>(null);
  const [editing, setEditing] = useState<KitchenRecipe | 'new' | null>(null);

  const recipes = useQuery({
    queryKey: ['recipes'],
    queryFn: () => api.get<KitchenRecipe[]>('/recipes'),
  });

  const all = recipes.data ?? [];
  const baseByName = useMemo(() => {
    const map = new Map<string, KitchenRecipe>();
    for (const recipe of all) if (recipe.group === BASE_GROUP) map.set(key(recipe.name), recipe);
    return map;
  }, [all]);

  const groups = useMemo(() => {
    const extra = [...new Set(all.map((recipe) => recipe.group))].filter(
      (name) => !(GROUPS as readonly string[]).includes(name),
    );
    return [...GROUPS, ...extra];
  }, [all]);

  const query = key(search);
  const visible = all.filter((recipe) => {
    if (group !== 'ALL' && recipe.group !== group) return false;
    if (!query) return true;
    if (key(recipe.name).includes(query)) return true;
    // Malzemeden de aranabilsin: "frambuaz" yazinca frambuazli her sey
    return recipe.components.some(
      (component) =>
        key(component.title).includes(query) ||
        component.items.some((item) => key(item).includes(query)),
    );
  });

  const opened = all.find((recipe) => recipe.id === openId) ?? null;

  if (opened) {
    return (
      <>
        <RecipeDetail
          recipe={opened}
          baseFor={(title) => {
            const found = baseByName.get(BASE_ALIAS[key(title)] ?? key(title));
            return found && found.id !== opened.id ? found : null;
          }}
          onBack={() => setOpenId(null)}
          onOpen={setOpenId}
          onEdit={canEdit ? () => setEditing(opened) : undefined}
        />
        {editing && (
          <RecipeEditor
            recipe={editing === 'new' ? null : editing}
            groups={groups}
            onClose={() => setEditing(null)}
            onDeleted={() => {
              setEditing(null);
              setOpenId(null);
            }}
          />
        )}
      </>
    );
  }

  return (
    <div className="content">
      <div className="page-head">
        <div>
          <h1>📖 Reçete Defteri</h1>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>
            {all.length} reçete · malzeme, verim ve yapılış
          </p>
        </div>
        {canEdit && (
          <button type="button" className="btn btn--primary" onClick={() => setEditing('new')}>
            + Yeni reçete
          </button>
        )}
      </div>

      <input
        className="input"
        placeholder="Reçete veya malzeme ara (ör. frambuaz, ganaj)"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        style={{ width: '100%', marginBottom: 12 }}
      />

      <div className="chiprow" style={{ marginBottom: 16 }}>
        <button
          type="button"
          className={`chip${group === 'ALL' ? ' chip--active' : ''}`}
          onClick={() => setGroup('ALL')}
        >
          Tümü · {all.length}
        </button>
        {groups.map((name) => (
          <button
            key={name}
            type="button"
            className={`chip${group === name ? ' chip--active' : ''}`}
            onClick={() => setGroup(name)}
          >
            {GROUP_ICON[name] ?? '📄'} {name} · {all.filter((recipe) => recipe.group === name).length}
          </button>
        ))}
      </div>

      {recipes.isLoading ? (
        <div className="empty">Yükleniyor...</div>
      ) : visible.length === 0 ? (
        <div className="empty">
          <div className="empty__icon">📖</div>
          {all.length === 0 ? 'Henüz reçete eklenmemiş' : 'Aramaya uyan reçete yok'}
        </div>
      ) : (
        <div className="recipe-list">
          {visible.map((recipe) => (
            <button
              key={recipe.id}
              type="button"
              className="recipe-tile"
              onClick={() => setOpenId(recipe.id)}
            >
              <span className="recipe-tile__icon">{GROUP_ICON[recipe.group] ?? '📄'}</span>
              <span className="recipe-tile__body">
                <span className="recipe-tile__name">{recipe.name}</span>
                <span className="recipe-tile__meta">
                  {recipe.components.length > 1
                    ? recipe.components.map((component) => component.title).join(' · ')
                    : `${recipe.components[0]?.items.length ?? 0} malzeme`}
                </span>
              </span>
              {recipe.yieldNote && <span className="badge badge--navy">{shortYield(recipe.yieldNote)}</span>}
            </button>
          ))}
        </div>
      )}

      {editing && (
        <RecipeEditor
          recipe={editing === 'new' ? null : editing}
          groups={groups}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            setEditing(null);
            setOpenId(saved.id);
          }}
        />
      )}
    </div>
  );
}

/** "Toplam 3180 gr ÷ 200 gr = 15,9 adet" -> "15,9 adet" */
function shortYield(note: string): string {
  const match = note.match(/=\s*(.+)$/);
  return match?.[1] ?? note;
}

function RecipeDetail(props: {
  recipe: KitchenRecipe;
  baseFor: (title: string) => KitchenRecipe | null;
  onBack: () => void;
  onOpen: (id: string) => void;
  onEdit?: () => void;
}) {
  const { recipe } = props;
  const single = recipe.components.length === 1;

  return (
    <div className="content recipe">
      <div className="page-head">
        <div>
          <button type="button" className="btn btn--ghost btn--sm" onClick={props.onBack}>
            ← Reçeteler
          </button>
          <h1 style={{ marginTop: 8 }}>
            {GROUP_ICON[recipe.group] ?? '📄'} {recipe.name}
          </h1>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>{recipe.group}</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn btn--ghost" onClick={() => window.print()}>
            🖨️ Yazdır
          </button>
          {props.onEdit && (
            <button type="button" className="btn btn--primary" onClick={props.onEdit}>
              Düzenle
            </button>
          )}
        </div>
      </div>

      {recipe.yieldNote && (
        <div className="recipe-yield">
          <span>Verim</span>
          <b>{recipe.yieldNote}</b>
        </div>
      )}

      <p className="section-title">{single ? 'Malzemeler' : `Bileşenler (${recipe.components.length})`}</p>
      <div className="recipe-components">
        {recipe.components.map((component, index) => {
          const base = props.baseFor(component.title);
          return (
            <div className="card card__body recipe-component" key={`${component.title}-${index}`}>
              {!single && (
                <div className="recipe-component__head">
                  <span className="recipe-component__no">{index + 1}</span>
                  <b>{component.title}</b>
                  {component.yield && <span className="badge">{component.yield}</span>}
                </div>
              )}
              <ul className="recipe-items">
                {component.items.map((item, itemIndex) => {
                  const [qty, name] = splitQty(item);
                  return (
                    <li key={itemIndex}>
                      {qty && <span className="recipe-items__qty">{qty}</span>}
                      <span>{name}</span>
                    </li>
                  );
                })}
              </ul>
              {base && (
                <button
                  type="button"
                  className="btn btn--ghost btn--sm recipe-component__base"
                  onClick={() => props.onOpen(base.id)}
                >
                  🥣 {base.name} nasıl yapılır →
                </button>
              )}
            </div>
          );
        })}
      </div>

      <p className="section-title">Yapılışı</p>
      {recipe.steps.length === 0 ? (
        <div className="empty">Yapılış adımı yazılmamış</div>
      ) : (
        <ol className="recipe-steps">
          {recipe.steps.map((step, index) => (
            <li key={index}>
              <span className="recipe-steps__no">{index + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      )}

      {recipe.note && (
        <>
          <p className="section-title">Not</p>
          <div className="card card__body" style={{ whiteSpace: 'pre-wrap' }}>
            {recipe.note}
          </div>
        </>
      )}
    </div>
  );
}

interface DraftComponent {
  title: string;
  yield: string;
  items: string;
}

function RecipeEditor(props: {
  recipe: KitchenRecipe | null;
  groups: string[];
  onClose: () => void;
  onSaved?: (recipe: KitchenRecipe) => void;
  onDeleted?: () => void;
}) {
  const client = useQueryClient();
  const toast = useToast();
  const initial = props.recipe;
  const [name, setName] = useState(initial?.name ?? '');
  const [group, setGroup] = useState(initial?.group ?? GROUPS[0]);
  const [yieldNote, setYieldNote] = useState(initial?.yieldNote ?? '');
  const [note, setNote] = useState(initial?.note ?? '');
  const [steps, setSteps] = useState((initial?.steps ?? []).join('\n'));
  const [components, setComponents] = useState<DraftComponent[]>(
    (initial?.components.length ? initial.components : [{ title: 'Malzemeler', items: [] }]).map(
      (component: KitchenRecipeComponent) => ({
        title: component.title,
        yield: component.yield ?? '',
        items: component.items.join('\n'),
      }),
    ),
  );

  const lines = (text: string) =>
    text
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

  const save = useMutation({
    mutationFn: () => {
      const body = {
        name: name.trim(),
        group: group.trim(),
        yieldNote: yieldNote.trim() || null,
        note: note.trim() || null,
        steps: lines(steps),
        components: components
          .map((component) => ({
            title: component.title.trim() || 'Malzemeler',
            yield: component.yield.trim() || null,
            items: lines(component.items),
          }))
          .filter((component) => component.items.length > 0),
      };
      return initial
        ? api.patch<KitchenRecipe>(`/recipes/${initial.id}`, body)
        : api.post<KitchenRecipe>('/recipes', body);
    },
    onSuccess: (saved) => {
      void client.invalidateQueries({ queryKey: ['recipes'] });
      toast.show('Reçete kaydedildi', 'success');
      if (props.onSaved) props.onSaved(saved);
      else props.onClose();
    },
    onError: (error) =>
      toast.show(error instanceof ApiError ? error.message : 'Kaydedilemedi', 'error'),
  });

  const remove = useMutation({
    mutationFn: () => api.delete(`/recipes/${initial?.id}`),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['recipes'] });
      toast.show('Reçete silindi', 'success');
      props.onDeleted?.();
    },
    onError: (error) =>
      toast.show(error instanceof ApiError ? error.message : 'Silinemedi', 'error'),
  });

  const patch = (index: number, change: Partial<DraftComponent>) =>
    setComponents((current) =>
      current.map((component, i) => (i === index ? { ...component, ...change } : component)),
    );

  return (
    <Modal
      title={initial ? `${initial.name} — düzenle` : 'Yeni reçete'}
      onClose={props.onClose}
      locked={save.isPending}
      actions={
        <>
          {initial && props.onDeleted && (
            <button
              type="button"
              className="btn btn--danger"
              disabled={remove.isPending}
              onClick={() => {
                if (window.confirm(`"${initial.name}" reçetesi silinsin mi?`)) remove.mutate();
              }}
            >
              Sil
            </button>
          )}
          <button type="button" className="btn btn--ghost" onClick={props.onClose}>
            Vazgeç
          </button>
          <button
            type="button"
            className="btn btn--primary"
            disabled={save.isPending || name.trim().length < 2}
            onClick={() => save.mutate()}
          >
            Kaydet
          </button>
        </>
      }
    >
      <div className="recipe-editor">
        <div className="field">
          <label>Reçete adı</label>
          <input className="input" value={name} onChange={(event) => setName(event.target.value)} />
        </div>
        <div className="field">
          <label>Grup</label>
          <input
            className="input"
            list="recipe-groups"
            value={group}
            onChange={(event) => setGroup(event.target.value)}
          />
          <datalist id="recipe-groups">
            {props.groups.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </div>
        <div className="field">
          <label>Toplam verim (ör. Toplam 3180 gr ÷ 200 gr = 15 adet)</label>
          <input className="input" value={yieldNote} onChange={(event) => setYieldNote(event.target.value)} />
        </div>

        {components.map((component, index) => (
          <div className="card card__body" key={index} style={{ marginBottom: 12 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <div className="field" style={{ flex: 2 }}>
                <label>Bileşen {index + 1}</label>
                <input
                  className="input"
                  value={component.title}
                  placeholder="ör. Tart Hamuru"
                  onChange={(event) => patch(index, { title: event.target.value })}
                />
              </div>
              <div className="field" style={{ flex: 1 }}>
                <label>Verim</label>
                <input
                  className="input"
                  value={component.yield}
                  placeholder="12 adet"
                  onChange={(event) => patch(index, { yield: event.target.value })}
                />
              </div>
            </div>
            <div className="field">
              <label>Malzemeler — her satıra bir malzeme</label>
              <textarea
                className="input recipe-editor__area"
                rows={Math.max(4, lines(component.items).length + 1)}
                value={component.items}
                placeholder={'500 gr un\n250 gr tereyağ'}
                onChange={(event) => patch(index, { items: event.target.value })}
              />
            </div>
            {components.length > 1 && (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => setComponents((current) => current.filter((_, i) => i !== index))}
              >
                Bileşeni kaldır
              </button>
            )}
          </div>
        ))}
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          style={{ marginBottom: 12 }}
          onClick={() => setComponents((current) => [...current, { title: '', yield: '', items: '' }])}
        >
          + Bileşen ekle
        </button>

        <div className="field">
          <label>Yapılış — her satıra bir adım</label>
          <textarea
            className="input recipe-editor__area"
            rows={Math.max(5, lines(steps).length + 1)}
            value={steps}
            onChange={(event) => setSteps(event.target.value)}
          />
        </div>
        <div className="field">
          <label>Not (isteğe bağlı)</label>
          <textarea
            className="input recipe-editor__area"
            rows={2}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </div>
      </div>
    </Modal>
  );
}
