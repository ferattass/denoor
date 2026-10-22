import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma, type SalesChannel } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

type Tx = Prisma.TransactionClient;

export interface OutletInput {
  name: string;
  kind: SalesChannel;
  code?: string | null;
  address?: string | null;
  phone?: string | null;
}

/**
 * Birimler: bir isletmenin satis noktalari.
 *
 * "Alt katta kafe, ust katta magaza" en yaygin hali; ama bir isletmenin
 * 10 magazasi da olabilir. Her birimin kendi kasasi, kendi stogu ve kendi
 * gun sonu vardir. Menu ve personel isletme genelindedir.
 */
@Injectable()
export class OutletsService {
  private readonly logger = new Logger(OutletsService.name);

  constructor(private readonly prisma: PrismaService) {}

  list(options?: { includeInactive?: boolean }) {
    return this.prisma.outlet.findMany({
      where: options?.includeInactive ? {} : { active: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  }

  /** Birim + o birime bagli sayilar (yonetim ekrani icin) */
  async listWithCounts() {
    const outlets = await this.list({ includeInactive: true });
    const [devices, users] = await Promise.all([
      this.prisma.device.groupBy({ by: ['outletId'], _count: { _all: true } }),
      this.prisma.outletUser.groupBy({ by: ['outletId'], _count: { _all: true } }),
    ]);

    const deviceCount = new Map(devices.map((row) => [row.outletId, row._count._all]));
    const userCount = new Map(users.map((row) => [row.outletId, row._count._all]));

    return outlets.map((outlet) => ({
      ...outlet,
      deviceCount: deviceCount.get(outlet.id) ?? 0,
      /** 0 ise: kimse atanmamis demektir, yani BUTUN personel bu birimde calisabilir */
      assignedUserCount: userCount.get(outlet.id) ?? 0,
    }));
  }

  async byId(id: string) {
    const outlet = await this.prisma.outlet.findUnique({ where: { id } });
    if (!outlet) throw new NotFoundException('Birim bulunamadi');
    return outlet;
  }

  async create(input: OutletInput) {
    const name = input.name.trim();
    if (name.length < 2) throw new BadRequestException('Birim adi en az 2 karakter');

    const clash = await this.prisma.outlet.findFirst({ where: { name } });
    if (clash) throw new BadRequestException(`"${name}" adinda bir birim zaten var`);

    const last = await this.prisma.outlet.findFirst({ orderBy: { sortOrder: 'desc' } });

    const outlet = await this.prisma.outlet.create({
      data: {
        name,
        kind: input.kind,
        code: input.code?.trim() || null,
        address: input.address ?? null,
        phone: input.phone ?? null,
        sortOrder: (last?.sortOrder ?? 0) + 1,
      },
    });

    // Yeni birim bos stokla acilir: isletmenin mevcut malzeme ve varyantlari
    // buraya 0 miktarla dusulur, boylece sayim ekrani ilk gunden calisir.
    await this.seedStock(outlet.id, outlet.kind);

    this.logger.log(`Birim acildi: ${outlet.name} (${outlet.kind})`);
    return outlet;
  }

  async update(id: string, input: Partial<OutletInput> & { active?: boolean; sortOrder?: number }) {
    await this.byId(id);
    if (input.name) {
      const clash = await this.prisma.outlet.findFirst({
        where: { name: input.name.trim(), id: { not: id } },
      });
      if (clash) throw new BadRequestException(`"${input.name}" adinda bir birim zaten var`);
    }
    return this.prisma.outlet.update({
      where: { id },
      data: {
        ...(input.name ? { name: input.name.trim() } : {}),
        ...(input.kind ? { kind: input.kind } : {}),
        ...(input.code !== undefined ? { code: input.code?.trim() || null } : {}),
        ...(input.address !== undefined ? { address: input.address } : {}),
        ...(input.phone !== undefined ? { phone: input.phone } : {}),
        ...(input.active !== undefined ? { active: input.active } : {}),
        ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      },
    });
  }

  /**
   * Birimi kapatir. Silmez: gecmis satislar, fisler ve raporlar yerinde kalir.
   * Kapali birime bagli cihazlardan giris yapilamaz.
   */
  async close(id: string) {
    const outlet = await this.byId(id);
    const open = await this.prisma.shift.count({ where: { outletId: id, status: 'OPEN' } });
    if (open > 0) {
      throw new BadRequestException('Bu birimde acik kasa var. Once gun sonu yapilmali.');
    }
    this.logger.warn(`Birim kapatildi: ${outlet.name}`);
    return this.prisma.outlet.update({ where: { id }, data: { active: false } });
  }

  /**
   * Isletmenin malzeme/varyant tanimlarini bir birime 0 miktarla tanitir.
   * Kafe birimine magaza varyanti, magaza birimine mutfak malzemesi acilmaz.
   */
  async seedStock(outletId: string, kind: SalesChannel, tx?: Tx): Promise<void> {
    const db = tx ?? this.prisma;

    if (kind === 'CAFE') {
      const ingredients = await db.ingredient.findMany({ select: { id: true } });
      if (ingredients.length > 0) {
        await db.ingredientStock.createMany({
          data: ingredients.map((item) => ({ outletId, ingredientId: item.id })),
          skipDuplicates: true,
        });
      }
    } else {
      const variants = await db.storeVariant.findMany({ select: { id: true } });
      if (variants.length > 0) {
        await db.variantStock.createMany({
          data: variants.map((item) => ({ outletId, variantId: item.id })),
          skipDuplicates: true,
        });
      }
    }
  }

  /** Yeni bir malzeme tanimlaninca butun kafe birimlerine 0 miktarla acilir */
  async attachIngredientToOutlets(ingredientId: string, criticalQty = 0, tx?: Tx): Promise<void> {
    const db = tx ?? this.prisma;
    const outlets = await db.outlet.findMany({ where: { kind: 'CAFE' }, select: { id: true } });
    if (outlets.length === 0) return;
    await db.ingredientStock.createMany({
      data: outlets.map((outlet) => ({ outletId: outlet.id, ingredientId, criticalQty })),
      skipDuplicates: true,
    });
  }

  /** Yeni bir varyant tanimlaninca butun magaza birimlerine 0 adetle acilir */
  async attachVariantToOutlets(variantId: string, criticalStock = 0, tx?: Tx): Promise<void> {
    const db = tx ?? this.prisma;
    const outlets = await db.outlet.findMany({ where: { kind: 'STORE' }, select: { id: true } });
    if (outlets.length === 0) return;
    await db.variantStock.createMany({
      data: outlets.map((outlet) => ({ outletId: outlet.id, variantId, criticalStock })),
      skipDuplicates: true,
    });
  }

  /**
   * Bir malzemenin bir birimdeki stok satiri — yoksa olusturur.
   * Stok hareketi yazan her yer buradan gecer; "kayit yok" diye hata
   * verip kasayi durdurmaz.
   */
  async ingredientStock(tx: Tx, outletId: string, ingredientId: string) {
    const existing = await tx.ingredientStock.findUnique({
      where: { outletId_ingredientId: { outletId, ingredientId } },
    });
    if (existing) return existing;
    return tx.ingredientStock.create({ data: { outletId, ingredientId } });
  }

  /** Bir varyantin bir birimdeki stok satiri — yoksa olusturur */
  async variantStock(tx: Tx, outletId: string, variantId: string) {
    const existing = await tx.variantStock.findUnique({
      where: { outletId_variantId: { outletId, variantId } },
    });
    if (existing) return existing;
    return tx.variantStock.create({ data: { outletId, variantId } });
  }

  // ------------------------------------------------------- personel atamasi

  /**
   * Personelin calisabilecegi birimler.
   * Bos liste = kisitlama yok, butun birimlerde calisabilir. Kucuk isletme
   * atama yapmak zorunda kalmasin diye kural boyle.
   */
  async userOutlets(userId: string): Promise<string[]> {
    const rows = await this.prisma.outletUser.findMany({
      where: { userId },
      select: { outletId: true },
    });
    return rows.map((row) => row.outletId);
  }

  async setUserOutlets(userId: string, outletIds: string[]) {
    await this.prisma.$transaction(async (tx) => {
      await tx.outletUser.deleteMany({ where: { userId } });
      if (outletIds.length > 0) {
        await tx.outletUser.createMany({
          data: outletIds.map((outletId) => ({ userId, outletId })),
          skipDuplicates: true,
        });
      }
    });
    return this.userOutlets(userId);
  }
}
