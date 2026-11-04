/**
 * DE NooR mutfak recete defteri iceri aktarma
 * Kaynak: "Denoor Pasta Receteleri", "Atistirmalik ve kasa onu",
 * "Recete Yapilislari" Excel dosyalari -> prisma/data/mutfak-receteleri.json
 *
 * Kullanim:
 *   node scripts/import-recipes.mjs                 -> ilk kafe tenantina yazar
 *   node scripts/import-recipes.mjs --tenant=slug   -> belirli tenanta yazar
 *   node scripts/import-recipes.mjs --dry           -> hicbir sey yazmadan ozet verir
 *
 * Ada gore eslestirir: ayni adli recete guncellenir, yenisi eklenir.
 * Elle eklenmis diger receteler silinmez.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const here = dirname(fileURLToPath(import.meta.url));

/** JSON betigin yanina da kopyalanabilir (canlida docker cp ile tek dosya) */
function loadRecipes() {
  for (const path of [
    join(here, 'mutfak-receteleri.json'),
    join(here, '..', 'prisma', 'data', 'mutfak-receteleri.json'),
  ]) {
    try {
      return JSON.parse(readFileSync(path, 'utf8'));
    } catch {
      // siradaki yolu dene
    }
  }
  throw new Error('mutfak-receteleri.json bulunamadi');
}

async function pickTenant(slug) {
  if (slug) {
    const tenant = await prisma.tenant.findUnique({ where: { slug } });
    if (!tenant) throw new Error(`Tenant bulunamadi: ${slug}`);
    return tenant;
  }
  const tenants = await prisma.tenant.findMany({
    where: { isGroup: false },
    orderBy: { createdAt: 'asc' },
  });
  if (tenants.length === 0) throw new Error('Sistemde kafe tenanti yok.');
  if (tenants.length > 1) {
    console.log('Birden fazla tenant var, ilki secildi. Digerleri icin --tenant=slug kullan:');
    tenants.forEach((t) => console.log(`  - ${t.slug} (${t.name})`));
  }
  return tenants[0];
}

async function main() {
  const args = process.argv.slice(2);
  const dry = args.includes('--dry');
  const tenantArg = args.find((a) => a.startsWith('--tenant='))?.split('=')[1];

  const recipes = loadRecipes();
  const tenant = await pickTenant(tenantArg);
  console.log(`Hedef tenant: ${tenant.name} (${tenant.slug})${dry ? ' [DENEME]' : ''}`);

  let created = 0;
  let updated = 0;
  for (const recipe of recipes) {
    const data = {
      group: recipe.group,
      components: recipe.components,
      steps: recipe.steps,
      yieldNote: recipe.yieldNote ?? null,
      sortOrder: recipe.sortOrder ?? 0,
      active: true,
    };
    const existing = await prisma.kitchenRecipe.findUnique({
      where: { tenantId_name: { tenantId: tenant.id, name: recipe.name } },
    });
    if (existing) updated += 1;
    else created += 1;
    if (dry) continue;
    await prisma.kitchenRecipe.upsert({
      where: { tenantId_name: { tenantId: tenant.id, name: recipe.name } },
      create: { tenantId: tenant.id, name: recipe.name, ...data },
      update: data,
    });
  }

  const groups = {};
  for (const recipe of recipes) groups[recipe.group] = (groups[recipe.group] ?? 0) + 1;
  console.log(`Receteler: ${created} yeni, ${updated} guncellendi`);
  for (const [group, count] of Object.entries(groups)) console.log(`  - ${group}: ${count}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
