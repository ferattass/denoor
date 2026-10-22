import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { DeviceType, Permission } from '@denoor/shared';
import { z } from 'zod';
import { CurrentUser, Public, RequirePermission, type AuthContext } from '../common/auth.decorators';
import { zodBody } from '../common/zod-validation.pipe';
import { DevicesService, EN_COK_KOD_HAKKI, VARSAYILAN_KOD_HAKKI } from './devices.service';

const pairSchema = z.object({
  pairingCode: z.string().min(4, 'Eslestirme kodu gecersiz'),
});

/** Kodun kac cihaz baglayacagi — yonetim girer, girmezse varsayilan */
const pairingUsesSchema = z
  .number()
  .int('Kod hakki tam sayi olmali')
  .min(1, 'Kod en az 1 cihaz baglamali')
  .max(EN_COK_KOD_HAKKI, `Kod en cok ${EN_COK_KOD_HAKKI} cihaz baglayabilir`)
  .optional();

const createSchema = z.object({
  name: z.string().min(2, 'Cihaz adi en az 2 karakter'),
  type: z.nativeEnum(DeviceType),
  /** Cihazin hangi birimde duracagi — verilmezse ekleyen cihazin birimi */
  outletId: z.string().optional(),
  pairingUses: pairingUsesSchema,
});

// Govde bos gelebilir (eski arayuzler sayi gondermiyordu) — o durumda varsayilan
const regenerateSchema = z.preprocess(
  (value) => value ?? {},
  z.object({ pairingUses: pairingUsesSchema }),
);

@Controller('devices')
export class DevicesController {
  constructor(private readonly devices: DevicesService) {}

  /** Cihazi sisteme baglar; donen anahtar cihazda saklanir */
  @Public()
  @Post('pair')
  async pair(@Body(zodBody(pairSchema)) body: z.infer<typeof pairSchema>) {
    const { deviceToken, device } = await this.devices.pair(body.pairingCode);
    return {
      deviceToken,
      device: { id: device.id, name: device.name, type: device.type },
    };
  }

  @Get()
  @RequirePermission(Permission.DEVICE_MANAGE)
  list() {
    return this.devices.list();
  }

  @Post()
  @RequirePermission(Permission.DEVICE_MANAGE)
  create(
    @CurrentUser() auth: AuthContext,
    @Body(zodBody(createSchema)) body: z.infer<typeof createSchema>,
  ) {
    return this.devices.create({ ...body, outletId: body.outletId ?? auth.outletId });
  }

  @Post(':id/pairing-code')
  @RequirePermission(Permission.DEVICE_MANAGE)
  regenerate(
    @Param('id') id: string,
    @Body(zodBody(regenerateSchema)) body: z.infer<typeof regenerateSchema>,
  ) {
    return this.devices.regeneratePairingCode(id, body.pairingUses ?? VARSAYILAN_KOD_HAKKI);
  }

  @Post(':id/deactivate')
  @RequirePermission(Permission.DEVICE_MANAGE)
  deactivate(@Param('id') id: string) {
    return this.devices.deactivate(id);
  }

  @Post(':id/okc-config')
  @RequirePermission(Permission.DEVICE_MANAGE)
  setOkcConfig(@Param('id') id: string, @Body() config: unknown) {
    return this.devices.setOkcConfig(id, config);
  }
}
