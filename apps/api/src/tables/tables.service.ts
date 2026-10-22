import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthContext } from '../common/auth.decorators';
import { PrismaService } from '../prisma/prisma.service';

/** Tek seferde en fazla bu kadar masa eklenir — yanlislikla 500 masa acilmasin */
export const MAX_BULK_TABLES = 50;

/**
 * Masa ve bolge yonetimi.
 *
 * Adisyon akisindan (OrdersService) bilerek ayridir: masa duzeni yonetici
 * isidir ve gun icinde nadiren degisir, adisyon ise saniyede degisir. Ayni
 * serviste durduklarinda masa silme gibi bir yonetim islemi, satis yolundaki
 * kodla ayni yerden gecer ve gozden kacar.
 *
 * Hatalar kasiyerin anlayacagi dille doner: veritabanindan gelen "unique
 * constraint" ya da "foreign key" kasada "islem yapilamadi" diye gorunuyor,
 * kimse neyi degistirmesi gerektigini anlamiyordu.
 *
 * Gecmisi olan masa SILINMEZ, kaldirilir (active=false): eski adisyonlar ve
 * fisler o masaya baglidir. Ayni ad tekrar eklenirse kaldirilan masa geri
 * acilir; boylece "09'u kaldirdim, simdi 09 eklenmiyor" durumu olmaz.
 */
@Injectable()
export class TablesService {
  constructor(private readonly prisma: PrismaService) {}

  async createTable(_auth: AuthContext, data: { name: string; areaId: string; seats?: number }) {
    const [table] = await this.createTables({ areaId: data.areaId, names: [data.name], seats: data.seats });
    return table;
  }

  /** Bir bolgeye bir ya da birden fazla masa. Ad cakisirsa hicbiri eklenmez. */
  async createTables(data: { areaId: string; names: string[]; seats?: number }) {
    const area = await this.activeArea(data.areaId);
    const names = data.names.map((name) => name.trim()).filter(Boolean);
    if (names.length === 0) throw new BadRequestException('Masa adi yazilmali');
    if (names.length > MAX_BULK_TABLES) {
      throw new BadRequestException(`Tek seferde en fazla ${MAX_BULK_TABLES} masa eklenebilir`);
    }
    const tekrar = names.find((name, index) => names.indexOf(name) !== index);
    if (tekrar) throw new BadRequestException(`"${tekrar}" listede iki kez geciyor`);

    const existing = await this.prisma.cafeTable.findMany({
      where: { areaId: area.id, name: { in: names } },
    });
    const dolu = existing.filter((table) => table.active).map((table) => table.name);
    if (dolu.length > 0) {
      throw new ConflictException(
        `${area.name} bolgesinde ${dolu.join(', ')} adli masa zaten var. Baska bir ad verin.`,
      );
    }
    const kaldirilmis = new Map(existing.map((table) => [table.name, table]));

    return this.prisma.$transaction(async (tx) => {
      const created = [];
      for (const name of names) {
        const eski = kaldirilmis.get(name);
        created.push(
          eski
            ? await tx.cafeTable.update({
                where: { id: eski.id },
                data: { active: true, seats: data.seats ?? eski.seats, status: 'EMPTY' },
              })
            : await tx.cafeTable.create({
                data: {
                  name,
                  areaId: area.id,
                  outletId: area.outletId,
                  seats: data.seats ?? 4,
                  status: 'EMPTY',
                  active: true,
                },
              }),
        );
      }
      return created;
    });
  }

  async updateTable(
    id: string,
    data: { name?: string; areaId?: string; seats?: number; active?: boolean },
  ) {
    const table = await this.prisma.cafeTable.findUnique({ where: { id } });
    if (!table) throw new NotFoundException('Masa bulunamadi');

    const name = data.name?.trim() ?? table.name;
    if (!name) throw new BadRequestException('Masa adi bos olamaz');
    const area = data.areaId ? await this.activeArea(data.areaId) : null;
    const areaId = area?.id ?? table.areaId;

    if (name !== table.name || areaId !== table.areaId) {
      const clash = await this.prisma.cafeTable.findFirst({
        where: { areaId, name, id: { not: id } },
        include: { area: { select: { name: true } } },
      });
      if (clash?.active) {
        throw new ConflictException(`${clash.area.name} bolgesinde ${name} adli masa zaten var`);
      }
      if (clash) {
        // Ayni adli kaldirilmis masa yolu tikiyor; gecmisi korunarak adi degisir
        await this.prisma.cafeTable.update({
          where: { id: clash.id },
          data: { name: `${clash.name} (eski ${clash.id.slice(-4)})` },
        });
      }
    }

    // Masa baska bir bolgeye tasiniyorsa sube de o bolgeninki olmali; aksi
    // halde masa, plan ekraninda bagli oldugu subede gorunmez.
    return this.prisma.cafeTable.update({
      where: { id },
      data: {
        name,
        ...(data.seats !== undefined ? { seats: data.seats } : {}),
        ...(data.active !== undefined ? { active: data.active } : {}),
        ...(area ? { areaId: area.id, outletId: area.outletId } : {}),
      },
    });
  }

  /** Bos masa kaldirilir; gecmisi yoksa tamamen silinir */
  async deleteTable(id: string) {
    const table = await this.prisma.cafeTable.findUnique({ where: { id } });
    if (!table) throw new NotFoundException('Masa bulunamadi');

    const [open, history] = await Promise.all([
      this.prisma.order.count({ where: { tableId: id, status: 'OPEN' } }),
      this.prisma.order.count({ where: { tableId: id } }),
    ]);
    if (open > 0) {
      throw new ConflictException(`${table.name} masasinda acik adisyon var; once hesabi kapatin`);
    }
    if (history > 0) {
      await this.prisma.cafeTable.update({ where: { id }, data: { active: false, status: 'EMPTY' } });
      return { id, removed: 'archived' as const };
    }
    await this.prisma.cafeTable.delete({ where: { id } });
    return { id, removed: 'deleted' as const };
  }

  async createArea(auth: AuthContext, data: { name: string }) {
    const name = data.name.trim();
    if (!name) throw new BadRequestException('Bolge adi yazilmali');

    const existing = await this.prisma.area.findFirst({
      where: { outletId: auth.outletId, name: { equals: name, mode: 'insensitive' } },
    });
    if (existing?.active) throw new ConflictException(`${existing.name} bolgesi zaten var`);
    if (existing) {
      return this.prisma.area.update({ where: { id: existing.id }, data: { active: true, name } });
    }

    const last = await this.prisma.area.aggregate({
      where: { outletId: auth.outletId },
      _max: { sortOrder: true },
    });
    return this.prisma.area.create({
      data: { name, outletId: auth.outletId, sortOrder: (last._max.sortOrder ?? 0) + 1 },
    });
  }

  async updateArea(id: string, data: { name?: string; sortOrder?: number }) {
    const area = await this.activeArea(id);
    const name = data.name?.trim();
    if (data.name !== undefined && !name) throw new BadRequestException('Bolge adi bos olamaz');
    if (name && name.toLocaleLowerCase('tr') !== area.name.toLocaleLowerCase('tr')) {
      const clash = await this.prisma.area.findFirst({
        where: {
          outletId: area.outletId,
          active: true,
          id: { not: id },
          name: { equals: name, mode: 'insensitive' },
        },
      });
      if (clash) throw new ConflictException(`${clash.name} bolgesi zaten var`);
    }
    return this.prisma.area.update({
      where: { id },
      data: {
        ...(name ? { name } : {}),
        ...(data.sortOrder !== undefined ? { sortOrder: data.sortOrder } : {}),
      },
    });
  }

  /** Bos bolge silinir; kaldirilmis masalarin gecmisi varsa bolge de kaldirilir */
  async deleteArea(id: string) {
    const area = await this.activeArea(id);
    const [active, all] = await Promise.all([
      this.prisma.cafeTable.count({ where: { areaId: id, active: true } }),
      this.prisma.cafeTable.count({ where: { areaId: id } }),
    ]);
    if (active > 0) {
      throw new ConflictException(
        `${area.name} bolgesinde ${active} masa var; once masalari kaldirin ya da baska bolgeye tasiyin`,
      );
    }
    if (all > 0) {
      await this.prisma.area.update({ where: { id }, data: { active: false } });
      return { id, removed: 'archived' as const };
    }
    await this.prisma.area.delete({ where: { id } });
    return { id, removed: 'deleted' as const };
  }

  private async activeArea(id: string) {
    const area = await this.prisma.area.findUnique({ where: { id } });
    if (!area || !area.active) throw new NotFoundException('Bolge bulunamadi');
    return area;
  }
}
