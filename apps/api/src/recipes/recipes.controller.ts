import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Permission } from '@denoor/shared';
import { z } from 'zod';
import { RequirePermission } from '../common/auth.decorators';
import { zodBody } from '../common/zod-validation.pipe';
import { RecipesService } from './recipes.service';

const componentSchema = z.object({
  title: z.string().max(80),
  items: z.array(z.string().max(200)).max(60),
  yield: z.string().max(80).nullable().optional(),
});

const createSchema = z.object({
  name: z.string().trim().min(2, 'Recete adi en az 2 karakter').max(80),
  group: z.string().trim().min(2).max(60),
  components: z.array(componentSchema).max(12),
  steps: z.array(z.string().max(600)).max(40),
  yieldNote: z.string().max(200).nullable().optional(),
  note: z.string().max(1000).nullable().optional(),
  sortOrder: z.number().int().optional(),
});

const updateSchema = createSchema.partial().extend({ active: z.boolean().optional() });

/**
 * Recete defteri: mutfak okur (kuyrugu goren herkes), mutfak ve isletme
 * sahibi duzenler (stok sayimi yetkisi olanlar).
 */
@Controller('recipes')
export class RecipesController {
  constructor(private readonly recipes: RecipesService) {}

  @Get()
  @RequirePermission(Permission.KITCHEN_QUEUE)
  list(@Query('all') all?: string) {
    return this.recipes.list(all === '1');
  }

  @Post()
  @RequirePermission(Permission.KITCHEN_COUNT)
  create(@Body(zodBody(createSchema)) body: z.infer<typeof createSchema>) {
    return this.recipes.create(body);
  }

  @Patch(':id')
  @RequirePermission(Permission.KITCHEN_COUNT)
  update(@Param('id') id: string, @Body(zodBody(updateSchema)) body: z.infer<typeof updateSchema>) {
    return this.recipes.update(id, body);
  }

  @Delete(':id')
  @RequirePermission(Permission.KITCHEN_COUNT)
  remove(@Param('id') id: string) {
    return this.recipes.remove(id);
  }
}
