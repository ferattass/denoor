import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Permission } from '@denoor/shared';
import { z } from 'zod';
import { RequirePermission } from '../common/auth.decorators';
import { zodBody } from '../common/zod-validation.pipe';
import { ProductsService } from './products.service';

const createSchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().min(2, 'Urun adi en az 2 karakter'),
  /** Urun kodu — mutfakta uretim girerken koduyla aranir */
  sku: z.string().trim().max(30).nullable().optional(),
  /** Kurus */
  price: z.number().int().positive('Fiyat sifirdan buyuk olmali'),
  vatRate: z.number().int().optional(),
  isKitchen: z.boolean().optional(),
  imageUrl: z.string().max(300).nullable().optional(),
  color: z.string().max(20).nullable().optional(),
  sortOrder: z.number().int().optional(),
});

const updateSchema = createSchema.partial().extend({
  active: z.boolean().optional(),
  imageUrl: z.string().max(300).nullable().optional(),
  color: z.string().max(20).nullable().optional(),
});

const categorySchema = z.object({
  name: z.string().min(2, 'Kategori adi en az 2 karakter'),
  channel: z.enum(['CAFE', 'STORE']).optional(),
  sortOrder: z.number().int().optional(),
  color: z.string().max(20).nullable().optional(),
  imageUrl: z.string().max(300).nullable().optional(),
});

const categoryUpdateSchema = categorySchema.partial().extend({
  active: z.boolean().optional(),
  color: z.string().max(20).nullable().optional(),
  imageUrl: z.string().max(300).nullable().optional(),
});

const recipeSchema = z.object({
  items: z.array(z.object({ ingredientId: z.string().min(1), quantity: z.number().positive() })),
});

@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  /** POS ekraninin menusu */
  @Get('menu')
  menu() {
    return this.products.cafeMenu();
  }

  /** Yonetim ekrani: pasifler dahil butun urunler */
  @Get('all')
  @RequirePermission(Permission.PRODUCT_MANAGE)
  listAll() {
    return this.products.listAll();
  }

  @Get('categories')
  categories(@Query('channel') channel?: 'CAFE' | 'STORE') {
    return this.products.categories(channel ?? 'CAFE');
  }

  @Post('categories')
  @RequirePermission(Permission.PRODUCT_MANAGE)
  createCategory(@Body(zodBody(categorySchema)) body: z.infer<typeof categorySchema>) {
    return this.products.createCategory(body);
  }

  @Patch('categories/:id')
  @RequirePermission(Permission.PRODUCT_MANAGE)
  updateCategory(
    @Param('id') id: string,
    @Body(zodBody(categoryUpdateSchema)) body: z.infer<typeof categoryUpdateSchema>,
  ) {
    return this.products.updateCategory(id, body);
  }

  @Post()
  @RequirePermission(Permission.PRODUCT_MANAGE)
  create(@Body(zodBody(createSchema)) body: z.infer<typeof createSchema>) {
    return this.products.create(body);
  }

  @Patch(':id')
  @RequirePermission(Permission.PRODUCT_MANAGE)
  update(@Param('id') id: string, @Body(zodBody(updateSchema)) body: z.infer<typeof updateSchema>) {
    return this.products.update(id, body);
  }

  @Get(':id/recipe')
  getRecipe(@Param('id') id: string) {
    return this.products.getRecipe(id);
  }

  @Post(':id/recipe')
  @RequirePermission(Permission.PRODUCT_MANAGE)
  setRecipe(@Param('id') id: string, @Body(zodBody(recipeSchema)) body: z.infer<typeof recipeSchema>) {
    return this.products.setRecipe(id, body.items);
  }
}
