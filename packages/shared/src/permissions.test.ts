import { describe, expect, it } from 'vitest';
import { DeviceType, Role } from './enums';
import { Permission, can, effectivePermissions, loginRolesFor } from './permissions';

const HER_ROL = [Role.SAHIP, Role.KAFE, Role.MAGAZA, Role.MUTFAK] as const;

describe('yetki kesisimi', () => {
  it('garson tabletinden isletme sahibi bile odeme alamaz', () => {
    // Kural cihazdan geliyor: tablette kasa ve yazarkasa yok.
    for (const role of HER_ROL) {
      expect(can({ role, deviceType: DeviceType.WAITER_TABLET }, Permission.PAYMENT_TAKE)).toBe(false);
    }
  });

  it('kafe kasasi kendi gun sonunu (Z) alir — mudur beklemez', () => {
    expect(can({ role: Role.KAFE, deviceType: DeviceType.CAFE_REGISTER }, Permission.REPORT_Z)).toBe(true);
  });

  it('kafe kasasi iskonto ve ikram yapabilir', () => {
    // Kasada mudur yok; kasiyeri her iskontoda birini aramaya zorlamak
    // uygulamayi kullanilmaz yapardi. Denetim iz uzerinden saglanir.
    const context = { role: Role.KAFE, deviceType: DeviceType.CAFE_REGISTER } as const;
    expect(can(context, Permission.ORDER_DISCOUNT)).toBe(true);
    expect(can(context, Permission.ORDER_TREAT)).toBe(true);
  });

  it('mutfak paraya ve adisyona dokunamaz', () => {
    const context = { role: Role.MUTFAK, deviceType: DeviceType.KITCHEN_PHONE } as const;
    expect(can(context, Permission.ORDER_CREATE)).toBe(false);
    expect(can(context, Permission.PAYMENT_TAKE)).toBe(false);
    expect(can(context, Permission.KITCHEN_CONSUME)).toBe(true);
    expect(can(context, Permission.KITCHEN_WASTE)).toBe(true);
    expect(can(context, Permission.KITCHEN_COUNT)).toBe(true);
  });

  it('kafe hesabi mutfak stogunu dusuremez', () => {
    // Stok hareketi kime yazildigi onemli; kafe tek ortak hesaptir.
    const context = { role: Role.KAFE, deviceType: DeviceType.CAFE_REGISTER } as const;
    expect(can(context, Permission.KITCHEN_CONSUME)).toBe(false);
    expect(can(context, Permission.KITCHEN_WASTE)).toBe(false);
  });

  it('magaza kendi satisini yapar, kafe adisyonuna karismaz', () => {
    const context = { role: Role.MAGAZA, deviceType: DeviceType.STORE_REGISTER } as const;
    expect(can(context, Permission.STORE_SELL)).toBe(true);
    expect(can(context, Permission.STORE_RETURN)).toBe(true);
    expect(can(context, Permission.ORDER_CREATE)).toBe(false);
  });

  it('finans ve maas yalnizca isletme sahibinde', () => {
    for (const role of [Role.KAFE, Role.MAGAZA, Role.MUTFAK]) {
      expect(can({ role, deviceType: DeviceType.ADMIN_PANEL }, Permission.REPORT_FINANCE)).toBe(false);
      expect(can({ role, deviceType: DeviceType.ADMIN_PANEL }, Permission.STAFF_SALARY_VIEW)).toBe(false);
    }
    expect(
      can({ role: Role.SAHIP, deviceType: DeviceType.ADMIN_PANEL }, Permission.REPORT_FINANCE),
    ).toBe(true);
    expect(
      can({ role: Role.SAHIP, deviceType: DeviceType.ADMIN_PANEL }, Permission.STAFF_SALARY_VIEW),
    ).toBe(true);
  });

  it('kafe kasasi menuyu ve gorselleri duzenler, garson tableti duzenlemez', () => {
    // Fiyat/gorsel duzeltmesi tezgahta yapilir; tablette menu degistirilmez.
    expect(
      can({ role: Role.KAFE, deviceType: DeviceType.CAFE_REGISTER }, Permission.PRODUCT_MANAGE),
    ).toBe(true);
    expect(
      can({ role: Role.KAFE, deviceType: DeviceType.WAITER_TABLET }, Permission.PRODUCT_MANAGE),
    ).toBe(false);
    // Menu yetkisi kasaya sistem ayarlarini acmaz
    expect(
      can({ role: Role.KAFE, deviceType: DeviceType.CAFE_REGISTER }, Permission.USER_MANAGE),
    ).toBe(false);
  });

  it('sistem ayarlari kasada acilmaz, yalnizca yonetim panelinde', () => {
    // Kasada yanlislikla kullanici silinmesin / cihaz dusurulmesin.
    for (const permission of [
      Permission.SETTINGS_MANAGE,
      Permission.USER_MANAGE,
      Permission.DEVICE_MANAGE,
      Permission.AUDIT_VIEW,
    ]) {
      expect(can({ role: Role.SAHIP, deviceType: DeviceType.CAFE_REGISTER }, permission)).toBe(false);
      expect(can({ role: Role.SAHIP, deviceType: DeviceType.ADMIN_PANEL }, permission)).toBe(true);
    }
  });

  it('her istasyon kendi cihazinda mesai baslatabilir', () => {
    const eslesme = [
      [Role.KAFE, DeviceType.CAFE_REGISTER],
      [Role.KAFE, DeviceType.WAITER_TABLET],
      [Role.MAGAZA, DeviceType.STORE_REGISTER],
      [Role.MUTFAK, DeviceType.KITCHEN_PHONE],
    ] as const;
    for (const [role, deviceType] of eslesme) {
      expect(effectivePermissions({ role, deviceType }).has(Permission.STAFF_CLOCK)).toBe(true);
    }
  });
});

describe('giris ekraninda kim gorunur', () => {
  it('kafe kasasinda tek "Kafe" hesabi cikar', () => {
    expect(loginRolesFor(DeviceType.CAFE_REGISTER)).toEqual([Role.KAFE]);
    expect(loginRolesFor(DeviceType.WAITER_TABLET)).toEqual([Role.KAFE]);
  });

  it('mutfak ve magazada kisi secilir', () => {
    expect(loginRolesFor(DeviceType.KITCHEN_PHONE)).toEqual([Role.MUTFAK]);
    expect(loginRolesFor(DeviceType.STORE_REGISTER)).toEqual([Role.MAGAZA]);
  });

  it('isletme sahibi kasa cihazlarinda gorunmez', () => {
    // Sahiplik uzaktan bakma isidir; kasada oturan bir hesap degildir.
    for (const device of [
      DeviceType.CAFE_REGISTER,
      DeviceType.STORE_REGISTER,
      DeviceType.WAITER_TABLET,
      DeviceType.KITCHEN_PHONE,
    ]) {
      expect(loginRolesFor(device)).not.toContain(Role.SAHIP);
    }
    expect(loginRolesFor(DeviceType.ADMIN_PANEL)).toEqual([Role.SAHIP]);
  });
});
