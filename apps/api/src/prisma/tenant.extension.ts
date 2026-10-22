import { Prisma } from '@prisma/client';
import { currentScope } from './tenant-context';

/**
 * Isletme siniri — sistemin en kritik parcasi.
 *
 * 30'dan fazla tabloya elle `where: { tenantId }` yazmak zorunda kalirsak
 * bir gun biri unutulur ve bir kafe baska kafenin cirosunu gorur. Bu yuzden
 * sinir tek yerden, sorgu katmaninda uygulanir:
 *
 *  * okuma  -> where'e tenantId eklenir
 *  * yazma  -> data'ya tenantId eklenir (ic ice yazmalar dahil)
 *  * baglam yoksa sorgu CALISMAZ; sessizce butun kafelere acilmaz
 *
 * Ham SQL ($queryRaw) bu korumanin DISINDADIR — orada tenantId elle yazilir.
 */

/** tenantId tasiyan modeller — semadan uretilir, elle liste tutulmaz */
const TENANT_MODELS = new Set(
  Prisma.dmmf.datamodel.models
    .filter((model) => model.fields.some((field) => field.name === 'tenantId'))
    .map((model) => model.name),
);

/** model -> (iliski alani -> hedef model). Ic ice yazmalarda yon bulmak icin. */
const RELATIONS = new Map<string, Map<string, string>>(
  Prisma.dmmf.datamodel.models.map((model) => [
    model.name,
    new Map(
      model.fields
        .filter((field) => field.kind === 'object')
        .map((field) => [field.name, field.type]),
    ),
  ]),
);

/** Where kabul eden islemler */
const WHERE_OPS = new Set([
  'findUnique',
  'findUniqueOrThrow',
  'findFirst',
  'findFirstOrThrow',
  'findMany',
  'update',
  'updateMany',
  'updateManyAndReturn',
  'delete',
  'deleteMany',
  'count',
  'aggregate',
  'groupBy',
]);

/** Data kabul eden islemler */
const DATA_OPS = new Set([
  'create',
  'createMany',
  'createManyAndReturn',
  'update',
  'updateMany',
  'updateManyAndReturn',
]);

type AnyRecord = Record<string, unknown>;

function isPlainObject(value: unknown): value is AnyRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * data agacina tenantId ekler.
 *
 * `order.create({ data: { lines: { create: [...] } } })` gibi ic ice
 * yazmalarda alt satirlar da isletmeye baglanmali; yoksa tenantId bos kalir
 * ve veritabani kaydi reddeder.
 */
function injectData(model: string, data: unknown, tenantId: string, isCreate: boolean): unknown {
  if (Array.isArray(data)) {
    return data.map((item) => injectData(model, item, tenantId, isCreate));
  }
  if (!isPlainObject(data)) return data;

  const out: AnyRecord = { ...data };

  // Guncellemede tenantId'ye dokunulmaz: kayit baska kafeye tasinamaz.
  if (isCreate && TENANT_MODELS.has(model)) out.tenantId = tenantId;

  const relations = RELATIONS.get(model);
  if (!relations) return out;

  for (const [key, value] of Object.entries(out)) {
    const target = relations.get(key);
    if (!target || !isPlainObject(value)) continue;

    const nested: AnyRecord = { ...value };

    if (nested.create !== undefined) {
      nested.create = injectData(target, nested.create, tenantId, true);
    }
    if (isPlainObject(nested.createMany) && nested.createMany.data !== undefined) {
      nested.createMany = {
        ...nested.createMany,
        data: injectData(target, nested.createMany.data, tenantId, true),
      };
    }
    if (nested.connectOrCreate !== undefined) {
      const applyOne = (entry: unknown): unknown =>
        isPlainObject(entry) && entry.create !== undefined
          ? { ...entry, create: injectData(target, entry.create, tenantId, true) }
          : entry;
      nested.connectOrCreate = Array.isArray(nested.connectOrCreate)
        ? nested.connectOrCreate.map(applyOne)
        : applyOne(nested.connectOrCreate);
    }
    if (nested.upsert !== undefined) {
      const applyOne = (entry: unknown): unknown => {
        if (!isPlainObject(entry)) return entry;
        const next = { ...entry };
        if (next.create !== undefined) {
          next.create = injectData(target, next.create, tenantId, true);
        }
        if (next.update !== undefined) {
          next.update = injectData(target, next.update, tenantId, false);
        }
        return next;
      };
      nested.upsert = Array.isArray(nested.upsert)
        ? nested.upsert.map(applyOne)
        : applyOne(nested.upsert);
    }
    if (nested.update !== undefined) {
      const applyOne = (entry: unknown): unknown => {
        if (!isPlainObject(entry)) return entry;
        // { where, data } bicimi ya da dogrudan alan listesi
        return entry.data !== undefined
          ? { ...entry, data: injectData(target, entry.data, tenantId, false) }
          : injectData(target, entry, tenantId, false);
      };
      nested.update = Array.isArray(nested.update)
        ? nested.update.map(applyOne)
        : applyOne(nested.update);
    }

    out[key] = nested;
  }

  return out;
}

/** Bir sorgunun argumanlarini isletmeye baglar. Test edilebilmesi icin disa acik. */
export function scopeArgs(
  model: string,
  operation: string,
  args: unknown,
  tenantId: string,
): unknown {
  const next: AnyRecord = isPlainObject(args) ? { ...args } : {};

  if (WHERE_OPS.has(operation)) {
    next.where = { ...(isPlainObject(next.where) ? next.where : {}), tenantId };
  }

  if (DATA_OPS.has(operation) && next.data !== undefined) {
    const isCreate = operation.startsWith('create');
    next.data = injectData(model, next.data, tenantId, isCreate);
  }

  if (operation === 'upsert') {
    next.where = { ...(isPlainObject(next.where) ? next.where : {}), tenantId };
    if (next.create !== undefined) next.create = injectData(model, next.create, tenantId, true);
    if (next.update !== undefined) next.update = injectData(model, next.update, tenantId, false);
  }

  return next;
}

export function tenantExtension() {
  return Prisma.defineExtension({
    name: 'denoor-tenant-guard',
    query: {
      $allModels: {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        async $allOperations({ model, operation, args, query }: any) {
          if (!TENANT_MODELS.has(model)) return query(args);

          const scope = currentScope();
          if (!scope) {
            throw new Error(
              `Isletme baglami olmadan ${model}.${operation} calistirilamaz. ` +
                'HTTP isteginde TenantGuard, arka plan isinde runAsSystem/runAsTenant kullanin.',
            );
          }
          if (scope.kind !== 'tenant') return query(args);

          return query(scopeArgs(model, operation, args, scope.tenantId));
        },
      },
    },
  });
}

/** Test ve denetim icin: hangi modeller isletmeye bagli */
export const TENANT_SCOPED_MODELS: ReadonlySet<string> = TENANT_MODELS;
