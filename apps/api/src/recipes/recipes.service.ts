import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export interface RecipeComponent {
  title: string;
  items: string[];
  yield?: string | null;
}

export interface RecipeInput {
  name: string;
  group: string;
  components: RecipeComponent[];
  steps: string[];
  yieldNote?: string | null;
  note?: string | null;
  sortOrder?: number;
  active?: boolean;
}

/** Bos satirlari at, bosluklari toparla: ekranda net okunsun */
const clean = (text: string) => text.replace(/\s+/g, ' ').trim();

function normalize(input: Partial<RecipeInput>) {
  return {
    ...(input.name !== undefined ? { name: clean(input.name) } : {}),
    ...(input.group !== undefined ? { group: clean(input.group) } : {}),
    ...(input.components !== undefined
      ? {
          components: input.components
            .map((component) => ({
              title: clean(component.title),
              items: component.items.map(clean).filter(Boolean),
              yield: component.yield ? clean(component.yield) : null,
            }))
            .filter((component) => component.title || component.items.length > 0),
        }
      : {}),
    ...(input.steps !== undefined ? { steps: input.steps.map(clean).filter(Boolean) } : {}),
    ...(input.yieldNote !== undefined ? { yieldNote: input.yieldNote ? clean(input.yieldNote) : null } : {}),
    ...(input.note !== undefined ? { note: input.note?.trim() || null } : {}),
    ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
    ...(input.active !== undefined ? { active: input.active } : {}),
  };
}

/**
 * Mutfak recete defteri. Isletme genelidir (birime bagli degil): ayni
 * pasta her subede ayni tarifle yapilir.
 */
@Injectable()
export class RecipesService {
  constructor(private readonly prisma: PrismaService) {}

  list(includeInactive: boolean) {
    return this.prisma.kitchenRecipe.findMany({
      where: includeInactive ? {} : { active: true },
      orderBy: [{ group: 'asc' }, { sortOrder: 'asc' }, { name: 'asc' }],
    });
  }

  async create(input: RecipeInput) {
    try {
      return await this.prisma.kitchenRecipe.create({
        data: normalize(input) as Prisma.KitchenRecipeUncheckedCreateInput,
      });
    } catch (error) {
      throw this.mapError(error);
    }
  }

  async update(id: string, input: Partial<RecipeInput>) {
    const existing = await this.prisma.kitchenRecipe.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Recete bulunamadi');
    try {
      return await this.prisma.kitchenRecipe.update({ where: { id }, data: normalize(input) });
    } catch (error) {
      throw this.mapError(error);
    }
  }

  async remove(id: string) {
    const existing = await this.prisma.kitchenRecipe.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Recete bulunamadi');
    await this.prisma.kitchenRecipe.delete({ where: { id } });
    return { ok: true };
  }

  private mapError(error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return new ConflictException('Bu adla bir recete zaten var');
    }
    return error;
  }
}
