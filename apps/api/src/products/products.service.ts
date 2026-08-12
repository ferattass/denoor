import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Kafe POS ekraninin menusu: kategoriler ve altindaki urunler */
  async cafeMenu() {
    const categories = await this.prisma.category.findMany({
      where: { channel: 'CAFE', active: true },
      orderBy: { sortOrder: 'asc' },
      include: {
        products: {
          where: { active: true },
          orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
          select: {
            id: true,
            name: true,
            price: true,
            vatRate: true,
            isKitchen: true,
            color: true,
            imageUrl: true,
          },
        },
      },
    });
    return categories.map((category) => ({
      id: category.id,
      name: category.name,
      color: category.color,
      imageUrl: category.imageUrl,
      products: category.products,
    }));
  }

  /** Yonetim ekranindaki tam urun listesi (pasifler dahil) */
  listAll() {
    return this.prisma.product.findMany({
      orderBy: [{ active: 'desc' }, { categoryId: 'asc' }, { sortOrder: 'asc' }],
      include: {
        category: { select: { id: true, name: true } },
        _count: { select: { recipe: true } },
      },
    });
  }

  async create(input: {
    categoryId: string;
    name: string;
    price: number;
    vatRate?: number;
    isKitchen?: boolean;
    imageUrl?: string;
    color?: string;
    sortOrder?: number;
  }) {
    return this.prisma.product.create({
      data: {
        categoryId: input.categoryId,
        name: input.name,
        price: input.price,
        vatRate: input.vatRate ?? 10,
        isKitchen: input.isKitchen ?? true,
        imageUrl: input.imageUrl ?? null,
        color: input.color ?? null,
        sortOrder: input.sortOrder ?? 0,
      },
    });
  }

  async update(
    id: string,
    input: Partial<{
      name: string;
      price: number;
      vatRate: number;
      active: boolean;
      categoryId: string;
      isKitchen: boolean;
      imageUrl: string | null;
      color: string | null;
      sortOrder: number;
    }>,
  ) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException('Urun bulunamadi');
    return this.prisma.product.update({ where: { id }, data: input });
  }

  /** Kategori olustur / guncelle — menuyu isletme kendi duzenler */
  createCategory(input: {
    name: string;
    channel?: 'CAFE' | 'STORE';
    sortOrder?: number;
    color?: string;
    imageUrl?: string;
  }) {
    return this.prisma.category.create({
      data: {
        name: input.name,
        channel: input.channel ?? 'CAFE',
        sortOrder: input.sortOrder ?? 0,
        color: input.color ?? null,
        imageUrl: input.imageUrl ?? null,
      },
    });
  }

  async updateCategory(
    id: string,
    input: Partial<{
      name: string;
      sortOrder: number;
      color: string | null;
      imageUrl: string | null;
      active: boolean;
    }>,
  ) {
    const category = await this.prisma.category.findUnique({ where: { id } });
    if (!category) throw new NotFoundException('Kategori bulunamadi');
    return this.prisma.category.update({ where: { id }, data: input });
  }

  /** Recete: urun satildiginda dusecek malzemeler */
  async setRecipe(productId: string, items: Array<{ ingredientId: string; quantity: number }>) {
    // Demirbas (fincan, tabak) satista tukenmez; receteye girerse her satista
    // stoktan duser ve sayim tutmaz. Arayuz gostermese de sunucu engeller.
    if (items.length > 0) {
      const equipment = await this.prisma.ingredient.findFirst({
        where: { id: { in: items.map((item) => item.ingredientId) }, kind: 'EQUIPMENT' },
        select: { name: true },
      });
      if (equipment) {
        throw new BadRequestException(
          `${equipment.name} bir demirbas; receteye eklenemez. Kirilan demirbasi fire olarak dusun.`,
        );
      }
    }

    await this.prisma.recipeItem.deleteMany({ where: { productId } });
    if (items.length === 0) return [];
    await this.prisma.recipeItem.createMany({
      data: items.map((item) => ({ productId, ...item })),
    });
    return this.prisma.recipeItem.findMany({
      where: { productId },
      include: { ingredient: { select: { name: true, unit: true } } },
    });
  }

  getRecipe(productId: string) {
    return this.prisma.recipeItem.findMany({
      where: { productId },
      include: { ingredient: { select: { id: true, name: true, unit: true } } },
    });
  }

  categories(channel: 'CAFE' | 'STORE' = 'CAFE') {
    return this.prisma.category.findMany({
      where: { channel, active: true },
      orderBy: { sortOrder: 'asc' },
    });
  }
}
