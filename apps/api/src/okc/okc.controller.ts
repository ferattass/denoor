import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { Permission } from '@denoor/shared';
import { z } from 'zod';
import { RequirePermission } from '../common/auth.decorators';
import { zodBody } from '../common/zod-validation.pipe';
import { BridgeDevicesService } from './bridge-devices.service';
import { OkcService } from './okc.service';
import { PrintingService } from './printing.service';

/** Sunucudan gonderilen cikti isi — bicimlendirme degil, ANLAM tasir */
const printJobSchema = z.object({
  /** Ayni referans ikinci kez gelirse kagit harcanmaz */
  jobRef: z.string().min(1, 'jobRef zorunlu'),
  role: z.enum(['RECEIPT', 'KITCHEN']).optional(),
  blocks: z
    .array(
      z.discriminatedUnion('type', [
        z.object({
          type: z.literal('text'),
          text: z.string().max(2_000),
          align: z.enum(['left', 'center', 'right']).optional(),
          bold: z.boolean().optional(),
          width: z.union([z.literal(1), z.literal(2)]).optional(),
          height: z.union([z.literal(1), z.literal(2)]).optional(),
        }),
        z.object({
          type: z.literal('columns'),
          left: z.string().max(200),
          right: z.string().max(200),
          bold: z.boolean().optional(),
        }),
        z.object({ type: z.literal('line'), char: z.string().max(1).optional() }),
        z.object({ type: z.literal('feed'), lines: z.number().int().min(0).max(16) }),
        z.object({
          type: z.literal('qr'),
          value: z.string().max(1_000),
          size: z.number().int().min(1).max(16).optional(),
        }),
      ]),
    )
    .min(1, 'Bos cikti gonderilemez')
    .max(500, 'Cikti cok uzun'),
  cut: z.boolean().optional(),
  openDrawer: z.boolean().optional(),
  copies: z.number().int().min(1).max(5).optional(),
});

/**
 * Cihaz ayari.
 *
 * Iki alan da istege baglidir; gonderilmeyen alan degismez. Boylece
 * yalnizca yaziciyi tanitan biri yazarkasa ayarini kazara silmez.
 */
const deviceConfigSchema = z
  .object({
    okc: z
      .object({
        driver: z.enum(['mock', 'gmp3-tcp', 'propay-tcp']),
        host: z.string().min(1).optional(),
        port: z.coerce.number().int().positive().optional(),
        timeoutMs: z.coerce.number().int().positive().optional(),
        paymentTimeoutMs: z.coerce.number().int().positive().optional(),
      })
      .refine(
        (value) => value.driver === 'mock' || Boolean(value.host),
        'Gercek yazarkasa icin host zorunlu',
      )
      .optional(),
    printer: z
      .object({
        host: z.string().min(1),
        port: z.coerce.number().int().positive().optional(),
        /** 80 mm kagit icin 42, 58 mm icin 32 */
        columns: z.coerce.number().int().min(20).max(80).optional(),
        useCodepage: z.boolean().optional(),
        supportsCut: z.boolean().optional(),
      })
      .nullable()
      .optional(),
  })
  .refine(
    (value) => value.okc !== undefined || value.printer !== undefined,
    'En az bir ayar gonderilmeli',
  );

@Controller('okc')
export class OkcController {
  constructor(
    private readonly okc: OkcService,
    private readonly printing: PrintingService,
    private readonly devices: BridgeDevicesService,
  ) {}

  /** Kasa ekranindaki yazarkasa rozeti bunu okur */
  @Get('status')
  async status() {
    const status = await this.okc.status(true);
    return {
      ...status,
      driver: await this.okc.driverName(),
      fiscal: await this.okc.isFiscal(),
      bridge: this.okc.isBridge,
      /** Kopru modunda: bu birime bagli kasa programlari */
      bridges: this.okc.bridges(),
    };
  }

  /**
   * Kopru tanisi.
   *
   * "Fis cikmiyor" cagrisi geldiginde ilk bakilacak yer: kafedeki program
   * bagli mi, hangi surumde, gercek yazarkasa mi gorunuyor.
   */
  @Get('bridge')
  @RequirePermission(Permission.DEVICE_MANAGE)
  bridge() {
    return { enabled: this.okc.isBridge, bridges: this.okc.bridges() };
  }

  /** Cihazlar, yazarkasa/yazici ayarlari ve koprunun bagli olup olmadigi */
  @Get('devices')
  @RequirePermission(Permission.DEVICE_MANAGE)
  deviceList() {
    return this.devices.list();
  }

  /**
   * Bir kasanin yazarkasa ve yazici adresini tanitir.
   *
   * Ayar cihaz kaydinda durur; bagli kopruye aninda bildirilir. IP degisince
   * kafeye gitmek gerekmez.
   */
  @Post('devices/:id/config')
  @RequirePermission(Permission.DEVICE_MANAGE)
  setDeviceConfig(
    @Param('id') id: string,
    @Body(zodBody(deviceConfigSchema)) body: z.infer<typeof deviceConfigSchema>,
  ) {
    return this.devices.setConfig(id, body);
  }

  @Post('drawer')
  @RequirePermission(Permission.CASH_DRAWER_OPEN)
  async openDrawer() {
    await this.okc.openDrawer();
    return { ok: true };
  }

  /** Yazici durumu — "kagit var mi" sorusunun cevabi */
  @Get('printer')
  printerStatus() {
    return this.printing.status();
  }

  /**
   * Mali OLMAYAN cikti basar (adisyon ozeti, mutfak fisi, kasa raporu).
   * Mali fis bu yoldan basilmaz; o yalnizca yazarkasadan cikar.
   */
  @Post('print')
  @RequirePermission(Permission.PAYMENT_TAKE)
  print(@Body(zodBody(printJobSchema)) body: z.infer<typeof printJobSchema>) {
    return this.printing.print(body);
  }
}
