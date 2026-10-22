import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service';
import { DevicesService, normalizePairingUses } from './devices.service';

/**
 * Eslestirme kodu tek kullanimlik degildir: kac cihaz baglayacagini yonetim
 * belirler. Buradaki testler kodun erken yanmadigini ve ikinci cihazin
 * birincisini dusurmedigini korur — ikisi de sahada kasayi durduran hatalar.
 */
function sahtePrisma() {
  return {
    device: {
      findUnique: vi.fn(),
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
        id: 'd-1',
        name: 'Garson Tableti',
        tenantId: 't-1',
        ...data,
      })),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({ id: 'd-2', ...data })),
      count: vi.fn(async () => 0),
    },
  };
}

const KOD_SAHIBI = {
  id: 'd-1',
  tenantId: 't-1',
  outletId: 'o-1',
  name: 'Garson Tableti',
  type: 'WAITER_TABLET',
  pairingCode: 'ABC123',
  pairingUsesLeft: 3,
  tokenHash: null as string | null,
  active: true,
};

describe('eslestirme kodu hakki', () => {
  let prisma: ReturnType<typeof sahtePrisma>;
  let devices: DevicesService;

  beforeEach(() => {
    prisma = sahtePrisma();
    devices = new DevicesService(prisma as unknown as PrismaService);
  });

  it('ilk kullanimda kodun sahibi baglanir, kod hakki azalir ama kod durur', async () => {
    prisma.device.findUnique.mockResolvedValue({ ...KOD_SAHIBI });

    const sonuc = await devices.pair('abc123');

    expect(sonuc.deviceToken).toBeTruthy();
    const yazilan = prisma.device.update.mock.calls[0][0].data;
    expect(yazilan.pairingUsesLeft).toBe(2);
    // Kod dusmez: sonraki cihaz da ayni kodu girebilmeli
    expect(yazilan.pairingCode).toBe('ABC123');
    expect(yazilan.tokenHash).toBeTruthy();
  });

  it('son hak kullanilinca kod duser', async () => {
    prisma.device.findUnique.mockResolvedValue({ ...KOD_SAHIBI, pairingUsesLeft: 1 });

    await devices.pair('ABC123');

    const yazilan = prisma.device.update.mock.calls[0][0].data;
    expect(yazilan.pairingUsesLeft).toBe(0);
    expect(yazilan.pairingCode).toBeNull();
  });

  it('kod ikinci cihazda kullanilinca yeni kayit acilir, ilk cihazin anahtari kalir', async () => {
    // Kodun sahibi zaten bagli: ikinci cihaz onun uzerine yazmamali
    prisma.device.findUnique.mockResolvedValue({ ...KOD_SAHIBI, tokenHash: 'eski-anahtar' });

    const sonuc = await devices.pair('ABC123');

    const acilan = prisma.device.create.mock.calls[0][0].data;
    expect(acilan.name).toBe('Garson Tableti 2');
    expect(acilan.pairedFromId).toBe('d-1');
    expect(acilan.type).toBe('WAITER_TABLET');
    expect(acilan.outletId).toBe('o-1');
    // Kopyanin kendi kodu olmaz; kod kodun sahibinde durur
    expect(acilan.pairingCode).toBeNull();
    expect(acilan.pairingUsesLeft).toBe(0);
    expect(sonuc.device.id).toBe('d-2');

    // Kodun sahibinde yalnizca hak ve kod guncellenir, anahtari elden gitmez
    const guncellenen = prisma.device.update.mock.calls[0][0].data;
    expect(guncellenen.pairingUsesLeft).toBe(2);
    expect(guncellenen.tokenHash).toBeUndefined();
  });

  it('ucuncu cihaz sirasini adindan alir', async () => {
    prisma.device.findUnique.mockResolvedValue({ ...KOD_SAHIBI, tokenHash: 'eski-anahtar' });
    prisma.device.count.mockResolvedValue(1);

    await devices.pair('ABC123');

    expect(prisma.device.create.mock.calls[0][0].data.name).toBe('Garson Tableti 3');
  });

  it('hakki bitmis kod baglamaz', async () => {
    prisma.device.findUnique.mockResolvedValue({ ...KOD_SAHIBI, pairingUsesLeft: 0 });

    await expect(devices.pair('ABC123')).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.device.update).not.toHaveBeenCalled();
    expect(prisma.device.create).not.toHaveBeenCalled();
  });
});

describe('kod hakki sayisi', () => {
  it('girilmezse varsayilani kullanir', () => {
    expect(normalizePairingUses(undefined)).toBe(10);
  });

  it('sifir ve eksi degerleri 1e ceker — kod hic kullanilamaz halde uretilmez', () => {
    expect(normalizePairingUses(0)).toBe(1);
    expect(normalizePairingUses(-5)).toBe(1);
  });

  it('ust siniri asamaz', () => {
    expect(normalizePairingUses(1000)).toBe(50);
  });

  it('ondalik gelirse asagi yuvarlar', () => {
    expect(normalizePairingUses(3.9)).toBe(3);
  });
});
