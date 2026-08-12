import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { DeviceType, Permission } from '@denoor/shared';
import { z } from 'zod';
import { Public, RequirePermission } from '../common/auth.decorators';
import { zodBody } from '../common/zod-validation.pipe';
import { DevicesService } from './devices.service';

const pairSchema = z.object({
  pairingCode: z.string().min(4, 'Eslestirme kodu gecersiz'),
});

const createSchema = z.object({
  name: z.string().min(2, 'Cihaz adi en az 2 karakter'),
  type: z.nativeEnum(DeviceType),
});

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
  create(@Body(zodBody(createSchema)) body: z.infer<typeof createSchema>) {
    return this.devices.create(body);
  }

  @Post(':id/pairing-code')
  @RequirePermission(Permission.DEVICE_MANAGE)
  regenerate(@Param('id') id: string) {
    return this.devices.regeneratePairingCode(id);
  }

  @Post(':id/deactivate')
  @RequirePermission(Permission.DEVICE_MANAGE)
  deactivate(@Param('id') id: string) {
    return this.devices.deactivate(id);
  }
}
