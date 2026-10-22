import { Body, Controller, Get, Param, Post, Patch, Query, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { Public } from '../common/auth.decorators';
import { zodBody } from '../common/zod-validation.pipe';
import { EN_COK_KOD_HAKKI } from '../devices/devices.service';
import { PavoTerminalsService } from '../okc/pavo-terminals.service';
import { FleetService } from './fleet.service';
import { MetricsService } from './metrics.service';
import {
  CurrentPlatformUser,
  PlatformPublic,
  RequirePlatformRole,
  type PlatformContext,
} from './platform.decorators';
import { PlatformAuthService } from './platform-auth.service';
import { PlatformGuard } from './platform.guard';
import { TenantsService } from './tenants.service';

const loginSchema = z.object({
  email: z.string().email('Gecerli bir e-posta girin'),
  password: z.string().min(6, 'Parola en az 6 karakter'),
});

const createTenantSchema = z.object({
  name: z.string().min(2, 'Isletme adi en az 2 karakter'),
  slug: z.string().optional(),
  city: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  plan: z.enum(['TRIAL', 'BASIC', 'PRO', 'ENTERPRISE']).optional(),
  monthlyFee: z.number().int().nonnegative().optional(),
  trialDays: z.number().int().min(0).max(90).optional(),
  ownerName: z.string().optional(),
  ownerPin: z.string().regex(/^\d{4,6}$/, 'PIN 4-6 haneli olmali').optional(),
  /** Isletmenin magazasi var mi — yoksa yalnizca kafe birimi acilir */
  withStore: z.boolean().optional(),
  cafeName: z.string().max(60).optional(),
  storeName: z.string().max(60).optional(),
  parentId: z.string().optional(),
  isGroup: z.boolean().optional(),
});

const updateTenantSchema = z.object({
  name: z.string().min(2).optional(),
  city: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  email: z.string().email().nullable().optional(),
  legalName: z.string().nullable().optional(),
  taxNumber: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  monthlyFee: z.number().int().nonnegative().optional(),
  deviceLimit: z.number().int().min(0).optional(),
  graceDays: z.number().int().min(0).max(90).optional(),
  notes: z.string().nullable().optional(),
});

const renewSchema = z.object({
  months: z.number().int().min(1).max(36),
  amount: z.number().int().nonnegative().optional(),
  plan: z.enum(['TRIAL', 'BASIC', 'PRO', 'ENTERPRISE']).optional(),
  note: z.string().optional(),
});

const reasonSchema = z.object({
  reason: z.string().min(3, 'Sebep yazilmali'),
});

const outletSchema = z.object({
  name: z.string().min(2, 'Birim adi en az 2 karakter').max(60),
  kind: z.enum(['CAFE', 'STORE']),
  code: z.string().max(12).optional(),
});

/** Eslestirme kodunun kac cihaz baglayacagi — DENOOR ekibi de belirleyebilir */
const pairingUsesSchema = z
  .number()
  .int('Kod hakki tam sayi olmali')
  .min(1, 'Kod en az 1 cihaz baglamali')
  .max(EN_COK_KOD_HAKKI, `Kod en cok ${EN_COK_KOD_HAKKI} cihaz baglayabilir`)
  .optional();

const deviceSchema = z.object({
  name: z.string().min(2).max(60),
  type: z.enum(['CAFE_REGISTER', 'STORE_REGISTER', 'WAITER_TABLET', 'KITCHEN_PHONE', 'ADMIN_PANEL']),
  outletId: z.string().min(1, 'Birim secilmeli'),
  pairingUses: pairingUsesSchema,
});

// Govde bos gelebilir — o durumda varsayilan hak verilir
const resetDeviceSchema = z.preprocess(
  (value) => value ?? {},
  z.object({ pairingUses: pairingUsesSchema }),
);

const pavoTerminalSchema = z.object({
  outletId: z.string().min(1, 'Birim secilmeli'),
  label: z.string().min(2).max(40),
  merchantUid: z.string().min(1, 'Pavo isyeri kimligi (MerchantUid) zorunlu').max(64),
  serialNo: z.string().regex(/^[A-Za-z0-9]{6,32}$/, 'Seri no harf ve rakamdan olusmali'),
});

const pinSchema = z.object({
  pin: z.string().regex(/^\d{4,6}$/, 'PIN 4-6 haneli olmali'),
});

/**
 * DENOOR ekibinin paneli.
 *
 * `@Public()` isletme AuthGuard'ini devre disi birakir; koruma
 * PlatformGuard'a devredilir — kasa token'i buraya giremez.
 */
@Controller('platform')
@Public()
@UseGuards(PlatformGuard)
export class PlatformController {
  constructor(
    private readonly auth: PlatformAuthService,
    private readonly tenants: TenantsService,
    private readonly fleet: FleetService,
    private readonly metrics: MetricsService,
    private readonly pavo: PavoTerminalsService,
  ) {}

  @PlatformPublic()
  @Post('login')
  login(@Body(zodBody(loginSchema)) body: z.infer<typeof loginSchema>) {
    return this.auth.login(body.email, body.password);
  }

  @Get('me')
  me(@CurrentPlatformUser() user: PlatformContext) {
    return user;
  }

  /** Ana ekran: butun kafeler tek tabloda + ozet + uyarilar */
  @Get('fleet')
  fleetOverview() {
    return this.fleet.overview();
  }

  @Get('tenants')
  list(@Query('status') status?: string, @Query('q') search?: string) {
    return this.tenants.list({
      status: status as never,
      ...(search ? { search } : {}),
    });
  }

  @Get('tenants/:id')
  detail(@Param('id') id: string) {
    return this.tenants.detail(id);
  }

  /** Kafenin ICI: birimler, personel, cihazlar */
  @Get('tenants/:id/inside')
  inside(@Param('id') id: string) {
    return this.tenants.inside(id);
  }

  /** Isletmeye yeni birim ac (ikinci magaza, yeni sube) */
  @Post('tenants/:id/outlets')
  @RequirePlatformRole('OWNER', 'BILLING')
  addOutlet(
    @Param('id') id: string,
    @CurrentPlatformUser() user: PlatformContext,
    @Body(zodBody(outletSchema)) body: z.infer<typeof outletSchema>,
  ) {
    return this.tenants.addOutlet(id, user, body);
  }

  /** Birime cihaz ekle — eslestirme kodu doner */
  @Post('tenants/:id/devices')
  @RequirePlatformRole('OWNER', 'BILLING')
  addDevice(
    @Param('id') id: string,
    @CurrentPlatformUser() user: PlatformContext,
    @Body(zodBody(deviceSchema)) body: z.infer<typeof deviceSchema>,
  ) {
    return this.tenants.addDevice(id, user, body);
  }

  /** Cihazi sifirla: yeni kod ver, eski anahtari dusur (kayip tablet) */
  @Post('tenants/:id/devices/:deviceId/reset')
  @RequirePlatformRole('OWNER', 'BILLING')
  resetDevice(
    @Param('id') id: string,
    @Param('deviceId') deviceId: string,
    @CurrentPlatformUser() user: PlatformContext,
    @Body(zodBody(resetDeviceSchema)) body: z.infer<typeof resetDeviceSchema>,
  ) {
    return this.tenants.resetDevice(id, user, deviceId, body.pairingUses);
  }

  /** Personelin PIN'ini sifirla — sahibi unuttugunda destek kullanir */
  @Post('tenants/:id/users/:userId/pin')
  @RequirePlatformRole('OWNER')
  resetPin(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @CurrentPlatformUser() user: PlatformContext,
    @Body(zodBody(pinSchema)) body: z.infer<typeof pinSchema>,
  ) {
    return this.tenants.resetPin(id, user, userId, body.pin);
  }

  @Post('tenants')
  @RequirePlatformRole('OWNER', 'BILLING')
  create(
    @CurrentPlatformUser() user: PlatformContext,
    @Body(zodBody(createTenantSchema)) body: z.infer<typeof createTenantSchema>,
  ) {
    return this.tenants.create(user, body);
  }

  @Patch('tenants/:id')
  @RequirePlatformRole('OWNER', 'BILLING')
  update(
    @Param('id') id: string,
    @CurrentPlatformUser() user: PlatformContext,
    @Body(zodBody(updateTenantSchema)) body: z.infer<typeof updateTenantSchema>,
  ) {
    return this.tenants.update(id, user, body);
  }

  /** Odeme alindi / abonelik uzatildi */
  @Post('tenants/:id/renew')
  @RequirePlatformRole('OWNER', 'BILLING')
  renew(
    @Param('id') id: string,
    @CurrentPlatformUser() user: PlatformContext,
    @Body(zodBody(renewSchema)) body: z.infer<typeof renewSchema>,
  ) {
    return this.tenants.renew(id, user, body);
  }

  @Post('tenants/:id/suspend')
  @RequirePlatformRole('OWNER', 'BILLING')
  suspend(
    @Param('id') id: string,
    @CurrentPlatformUser() user: PlatformContext,
    @Body(zodBody(reasonSchema)) body: z.infer<typeof reasonSchema>,
  ) {
    return this.tenants.suspend(id, user, body.reason);
  }

  @Post('tenants/:id/resume')
  @RequirePlatformRole('OWNER', 'BILLING')
  resume(@Param('id') id: string, @CurrentPlatformUser() user: PlatformContext) {
    return this.tenants.resume(id, user);
  }

  @Post('tenants/:id/cancel')
  @RequirePlatformRole('OWNER')
  cancel(
    @Param('id') id: string,
    @CurrentPlatformUser() user: PlatformContext,
    @Body(zodBody(reasonSchema)) body: z.infer<typeof reasonSchema>,
  ) {
    return this.tenants.cancel(id, user, body.reason);
  }

  // ------------------------------------------------------------ Pavo cihazlari

  @Get('tenants/:id/pavo')
  pavoTerminals(@Param('id') id: string) {
    return this.pavo.list(id);
  }

  /** Birime Pavo cihazi tanimla — eslestirme ayrica baslatilir */
  @Post('tenants/:id/pavo')
  @RequirePlatformRole('OWNER', 'BILLING')
  async addPavoTerminal(
    @Param('id') id: string,
    @CurrentPlatformUser() user: PlatformContext,
    @Body(zodBody(pavoTerminalSchema)) body: z.infer<typeof pavoTerminalSchema>,
  ) {
    const terminal = await this.pavo.create(id, body);
    await this.tenants.audit(user, id, 'pavo.create', { serialNo: terminal.serialNo, outletId: terminal.outletId });
    return terminal;
  }

  /** Eslestirme kodu uretir; kod Pavo cihazinin ekraninda onaylanir */
  @Post('tenants/:id/pavo/:terminalId/pair')
  @RequirePlatformRole('OWNER', 'BILLING')
  async pairPavoTerminal(
    @Param('id') id: string,
    @Param('terminalId') terminalId: string,
    @CurrentPlatformUser() user: PlatformContext,
  ) {
    const terminal = await this.pavo.startPairing(id, terminalId);
    await this.tenants.audit(user, id, 'pavo.pair', { serialNo: terminal.serialNo });
    return terminal;
  }

  /** Cihazda onay verildi mi — panel bunu birkac saniyede bir sorar */
  @Post('tenants/:id/pavo/:terminalId/check')
  checkPavoTerminal(@Param('id') id: string, @Param('terminalId') terminalId: string) {
    return this.pavo.checkPairing(id, terminalId);
  }

  @Post('tenants/:id/pavo/:terminalId/deactivate')
  @RequirePlatformRole('OWNER', 'BILLING')
  async deactivatePavoTerminal(
    @Param('id') id: string,
    @Param('terminalId') terminalId: string,
    @CurrentPlatformUser() user: PlatformContext,
  ) {
    const terminal = await this.pavo.deactivate(id, terminalId);
    await this.tenants.audit(user, id, 'pavo.deactivate', { serialNo: terminal.serialNo });
    return terminal;
  }

  /** Gecmis gunun ozetini elle yeniden hesaplar (veri duzeltme) */
  @Post('metrics/recompute')
  @RequirePlatformRole('OWNER')
  async recompute(@Body() body: { day?: string }) {
    const day = body.day ? new Date(body.day) : new Date();
    const count = await this.metrics.computeDay(day);
    return { day, tenants: count };
  }
}
