import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Permission, effectivePermissions, type Role } from '@denoor/shared';
import { AuditService } from '../common/audit.service';
import type { AuthContext } from '../common/auth.decorators';
import { hashPin } from '../common/crypto';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';

/**
 * Personel ve puantaj.
 *
 * Mesai kaydi personelin KENDI hesabindan acilir; boylece "kim ne zaman
 * geldi" bilgisi kasiyerin insafina kalmaz. Mudur duzeltme yapabilir ama
 * duzeltme ayri bir durum olarak (ADJUSTED) ve kim yaptigiyla birlikte durur.
 */
@Injectable()
export class StaffService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly audit: AuditService,
  ) {}

  /** Mesai baslat */
  async clockIn(auth: AuthContext, note?: string) {
    const open = await this.prisma.attendance.findFirst({
      where: { userId: auth.userId, status: 'OPEN' },
    });
    if (open) throw new ConflictException('Zaten acik mesainiz var');

    return this.prisma.attendance.create({
      data: {
        userId: auth.userId,
        clockInAt: new Date(),
        note: note ?? null,
      },
    });
  }

  /** Mesai bitir */
  async clockOut(auth: AuthContext, breakMinutes = 0) {
    const open = await this.prisma.attendance.findFirst({
      where: { userId: auth.userId, status: 'OPEN' },
      orderBy: { clockInAt: 'desc' },
    });
    if (!open) throw new NotFoundException('Acik mesai bulunamadi');

    return this.prisma.attendance.update({
      where: { id: open.id },
      data: { clockOutAt: new Date(), status: 'CLOSED', breakMinutes },
    });
  }

  /** Su an mesaide olanlar — kasada "kim iceride" gostergesi */
  activeNow() {
    return this.prisma.attendance.findMany({
      where: { status: 'OPEN' },
      include: { user: { select: { id: true, name: true, role: true } } },
      orderBy: { clockInAt: 'asc' },
    });
  }

  /** Kisinin kendi acik mesaisi */
  myCurrent(userId: string) {
    return this.prisma.attendance.findFirst({
      where: { userId, status: 'OPEN' },
      orderBy: { clockInAt: 'desc' },
    });
  }

  /**
   * Puantaj tablosu.
   * Ucret bilgisi yalnizca yetkisi olana gonderilir.
   */
  async timesheet(auth: AuthContext, input: { from: Date; to: Date; userId?: string }) {
    const settings = await this.settings.get();
    const allowed = effectivePermissions({
      role: auth.role,
      deviceType: auth.deviceType,
      managerCanSeeFinance: settings.managerCanSeeFinance,
    });
    const canSeeAll = allowed.has(Permission.STAFF_TIMESHEET_ALL);
    const canSeeSalary = allowed.has(Permission.STAFF_SALARY_VIEW);

    const records = await this.prisma.attendance.findMany({
      where: {
        clockInAt: { gte: input.from, lte: input.to },
        userId: canSeeAll ? (input.userId ?? undefined) : auth.userId,
      },
      include: { user: { select: { id: true, name: true, role: true, hourlyRate: true } } },
      orderBy: [{ clockInAt: 'desc' }],
    });

    const byUser = new Map<
      string,
      { userId: string; name: string; role: Role; minutes: number; days: Set<string>; cost: number }
    >();

    for (const record of records) {
      const end = record.clockOutAt ?? new Date();
      const minutes = Math.max(
        0,
        Math.round((end.getTime() - record.clockInAt.getTime()) / 60_000) - record.breakMinutes,
      );
      const entry = byUser.get(record.userId) ?? {
        userId: record.userId,
        name: record.user.name,
        role: record.user.role as Role,
        minutes: 0,
        days: new Set<string>(),
        cost: 0,
      };
      entry.minutes += minutes;
      entry.days.add(record.clockInAt.toISOString().slice(0, 10));
      entry.cost += Math.round(((record.user.hourlyRate ?? 0) * minutes) / 60);
      byUser.set(record.userId, entry);
    }

    return {
      records: records.map((record) => ({
        id: record.id,
        userId: record.userId,
        userName: record.user.name,
        clockInAt: record.clockInAt,
        clockOutAt: record.clockOutAt,
        breakMinutes: record.breakMinutes,
        status: record.status,
        note: record.note,
      })),
      summary: [...byUser.values()].map((entry) => ({
        userId: entry.userId,
        name: entry.name,
        role: entry.role,
        totalMinutes: entry.minutes,
        totalHours: Math.round((entry.minutes / 60) * 100) / 100,
        dayCount: entry.days.size,
        ...(canSeeSalary ? { laborCost: entry.cost } : {}),
      })),
      showsSalary: canSeeSalary,
    };
  }

  /** Mudur duzeltmesi — kayit silinmez, duzeltildi olarak isaretlenir */
  async adjust(
    auth: AuthContext,
    id: string,
    input: { clockInAt?: Date; clockOutAt?: Date; breakMinutes?: number; note?: string },
  ) {
    const existing = await this.prisma.attendance.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Mesai kaydi bulunamadi');

    const updated = await this.prisma.attendance.update({
      where: { id },
      data: {
        ...(input.clockInAt ? { clockInAt: input.clockInAt } : {}),
        ...(input.clockOutAt ? { clockOutAt: input.clockOutAt } : {}),
        ...(input.breakMinutes !== undefined ? { breakMinutes: input.breakMinutes } : {}),
        ...(input.note !== undefined ? { note: input.note } : {}),
        status: 'ADJUSTED',
        approvedById: auth.userId,
      },
    });

    await this.audit.record(auth, {
      action: 'staff.timesheet_adjust',
      entity: 'Attendance',
      entityId: id,
      before: {
        clockInAt: existing.clockInAt,
        clockOutAt: existing.clockOutAt,
        breakMinutes: existing.breakMinutes,
      },
      after: input,
    });
    return updated;
  }

  // ---------------------------------------------------------- kullanicilar

  listUsers() {
    return this.prisma.user.findMany({
      orderBy: [{ active: 'desc' }, { name: 'asc' }],
      select: {
        id: true,
        name: true,
        role: true,
        phone: true,
        active: true,
        hourlyRate: true,
        createdAt: true,
      },
    });
  }

  async createUser(
    auth: AuthContext,
    input: { name: string; role: Role; pin: string; phone?: string; hourlyRate?: number },
  ) {
    const { hash, salt } = hashPin(input.pin);
    const user = await this.prisma.user.create({
      data: {
        name: input.name,
        role: input.role,
        pinHash: hash,
        pinSalt: salt,
        phone: input.phone ?? null,
        hourlyRate: input.hourlyRate ?? null,
      },
      select: { id: true, name: true, role: true },
    });
    await this.audit.record(auth, { action: 'user.create', entity: 'User', entityId: user.id, after: { name: user.name, role: user.role } });
    return user;
  }

  async updateUser(
    auth: AuthContext,
    id: string,
    input: { name?: string; role?: Role; pin?: string; phone?: string; hourlyRate?: number; active?: boolean },
  ) {
    if (input.pin && !/^\d{4,6}$/.test(input.pin)) {
      throw new BadRequestException('PIN 4-6 haneli olmali');
    }
    const pin = input.pin ? hashPin(input.pin) : null;

    const user = await this.prisma.user.update({
      where: { id },
      data: {
        ...(input.name ? { name: input.name } : {}),
        ...(input.role ? { role: input.role } : {}),
        ...(input.phone !== undefined ? { phone: input.phone } : {}),
        ...(input.hourlyRate !== undefined ? { hourlyRate: input.hourlyRate } : {}),
        ...(input.active !== undefined ? { active: input.active } : {}),
        ...(pin ? { pinHash: pin.hash, pinSalt: pin.salt } : {}),
      },
      select: { id: true, name: true, role: true, active: true },
    });

    await this.audit.record(auth, {
      action: 'user.update',
      entity: 'User',
      entityId: id,
      after: { ...input, pin: input.pin ? '(degistirildi)' : undefined },
    });
    return user;
  }
}
