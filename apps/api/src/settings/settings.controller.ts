import { Body, Controller, Get, Patch } from '@nestjs/common';
import { Permission } from '@denoor/shared';
import { z } from 'zod';
import { RequirePermission } from '../common/auth.decorators';
import { zodBody } from '../common/zod-validation.pipe';
import { SettingsService } from './settings.service';

const patchSchema = z
  .object({
    businessName: z.string().min(1),
    receiptFooter: z.array(z.string()),
    managerCanSeeFinance: z.boolean(),
    staffCanDiscount: z.boolean(),
    maxDiscountPercent: z.number().int().min(0).max(100),
    autoDeductRecipes: z.boolean(),
    cashDifferenceWarning: z.number().int().min(0),
  })
  .partial();

@Controller('settings')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  /** Ayarlar her cihazin acilista okudugu bilgidir; ozel yetki istemez */
  @Get()
  get() {
    return this.settings.get();
  }

  @Patch()
  @RequirePermission(Permission.SETTINGS_MANAGE)
  update(@Body(zodBody(patchSchema)) body: z.infer<typeof patchSchema>) {
    return this.settings.update(body);
  }
}
