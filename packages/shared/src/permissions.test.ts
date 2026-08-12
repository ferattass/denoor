import { describe, expect, it } from 'vitest';
import { DeviceType, Role } from './enums';
import { Permission, can, effectivePermissions } from './permissions';

describe('yetki kesisimi', () => {
  it('garson tabletinden ADMIN bile odeme alamaz', () => {
    // Kural cihazdan geliyor: tablette kasa ve yazarkasa yok.
    for (const role of [Role.ADMIN, Role.MANAGER, Role.STAFF]) {
      expect(can({ role, deviceType: DeviceType.WAITER_TABLET }, Permission.PAYMENT_TAKE)).toBe(false);
    }
  });

  it('personel kafe kasasinda gun sonu (Z) alamaz, mudur alir', () => {
    const device = DeviceType.CAFE_REGISTER;
    expect(can({ role: Role.STAFF, deviceType: device }, Permission.REPORT_Z)).toBe(false);
    expect(can({ role: Role.MANAGER, deviceType: device }, Permission.REPORT_Z)).toBe(true);
  });

  it('personel iskonto ve ikram yapamaz', () => {
    const context = { role: Role.STAFF, deviceType: DeviceType.CAFE_REGISTER } as const;
    expect(can(context, Permission.ORDER_DISCOUNT)).toBe(false);
    expect(can(context, Permission.ORDER_TREAT)).toBe(false);
  });

  it('maas bilgisi varsayilan olarak yalnizca yonetim panelinde ve adminde gorunur', () => {
    expect(
      can({ role: Role.MANAGER, deviceType: DeviceType.ADMIN_PANEL }, Permission.STAFF_SALARY_VIEW),
    ).toBe(false);
    expect(
      can({ role: Role.ADMIN, deviceType: DeviceType.ADMIN_PANEL }, Permission.STAFF_SALARY_VIEW),
    ).toBe(true);
  });

  it('ayar acilirsa mudur finans raporunu gorebilir', () => {
    expect(
      can(
        { role: Role.MANAGER, deviceType: DeviceType.ADMIN_PANEL, managerCanSeeFinance: true },
        Permission.REPORT_FINANCE,
      ),
    ).toBe(true);
  });

  it('mutfak telefonunda siparis girilemez, stok dusulebilir', () => {
    const context = { role: Role.STAFF, deviceType: DeviceType.KITCHEN_PHONE } as const;
    expect(can(context, Permission.ORDER_CREATE)).toBe(false);
    expect(can(context, Permission.KITCHEN_CONSUME)).toBe(true);
  });

  it('her cihazda personel mesai baslatabilir', () => {
    for (const deviceType of [
      DeviceType.CAFE_REGISTER,
      DeviceType.STORE_REGISTER,
      DeviceType.WAITER_TABLET,
      DeviceType.KITCHEN_PHONE,
    ]) {
      expect(effectivePermissions({ role: Role.STAFF, deviceType }).has(Permission.STAFF_CLOCK)).toBe(true);
    }
  });
});
