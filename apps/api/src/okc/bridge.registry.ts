import { Injectable, Logger } from '@nestjs/common';
import {
  OkcError,
  OkcErrorCode,
  isDocumentCommand,
  type BridgeCommand,
  type BridgeConfig,
  type BridgeHello,
  type BridgeResponse,
} from '@denoor/okc';

/**
 * Bagli koprulerin kayit defteri.
 *
 * Sunucu VPS'te, yazarkasa kafede. Aradaki tek yol, kafedeki kasa
 * programinin ACTIGI baglantidir. Bu sinif o baglantilari tutar, komutlari
 * dogru kafeye yollar ve cevaplari komutlariyla eslestirir.
 *
 * KRITIK SORUMLULUK: bir komut cevapsiz kaldiginda "olmadi" mi yoksa
 * "bilinmiyor" mu oldugunu SOYLEMEK. Yanlis cevap, ya musteriden iki kez
 * para almakla ya da fis kesilmis bir satisi kayip saymakla biter.
 */

export interface BridgeTarget {
  tenantId: string;
  outletId: string;
}

export interface BridgeConnection {
  socketId: string;
  deviceId: string;
  deviceName: string;
  tenantId: string;
  outletId: string;
  connectedAt: Date;
  /** Komutu sokete yazar */
  deliver: (command: BridgeCommand) => void;
  /** Yeni cihaz ayarini kopruye gonderir */
  sendConfig: (config: BridgeConfig) => void;
  /** Baglantiyi zorla kapatir (cihaz pasife alindiginda) */
  disconnect: () => void;
}

interface Pending {
  command: BridgeCommand;
  resolve: (response: BridgeResponse) => void;
  reject: (error: unknown) => void;
  timer: NodeJS.Timeout;
}

interface Entry extends BridgeConnection {
  hello: BridgeHello | null;
  lastSeenAt: Date;
  pending: Map<string, Pending>;
}

/** Kopru gelip gittiginde haber verilir (rozet guncellemek icin) */
export interface BridgeChange {
  kind: 'connected' | 'disconnected';
  tenantId: string;
  outletId: string;
  deviceId: string;
  deviceName: string;
}

/** Kopru ozeti — yonetim panelinde "kafe koprusu bagli mi" ekrani icin */
export interface BridgeSummary {
  deviceId: string;
  deviceName: string;
  tenantId: string;
  outletId: string;
  connectedAt: Date;
  agentVersion: string | null;
  okcDriver: string | null;
  printer: string | null;
  hostname: string | null;
  /** Su an cevabi beklenen komut sayisi */
  pendingCommands: number;
}

export function bridgeKey(target: BridgeTarget): string {
  return `${target.tenantId}:${target.outletId}`;
}

/**
 * Kopru kendi sure asimini uygular ve anlamli bir hata dondurur.
 * Sunucu biraz DAHA UZUN bekler ki koprunun aciklamali cevabi kaybolmasin.
 */
const RESPONSE_GRACE_MS = 3_000;

@Injectable()
export class BridgeRegistry {
  private readonly logger = new Logger(BridgeRegistry.name);
  private readonly connections = new Map<string, Entry>();
  /** Kopru baglanmasini bekleyenler (bkz. waitFor) */
  private readonly waiters = new Set<(entry: Entry) => void>();
  /** Baglanti degisikligini duymak isteyenler (bkz. onChange) */
  private readonly listeners = new Set<(change: BridgeChange) => void>();

  /** Kopru gelip gittiginde haber verir; donen fonksiyon aboneligi biter */
  onChange(listener: (change: BridgeChange) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private announce(change: BridgeChange): void {
    for (const listener of [...this.listeners]) {
      try {
        listener(change);
      } catch (error) {
        this.logger.warn(`Kopru bildirimi hatasi: ${(error as Error).message}`);
      }
    }
  }

  register(connection: BridgeConnection): void {
    const entry: Entry = {
      ...connection,
      hello: null,
      lastSeenAt: new Date(),
      pending: new Map(),
    };
    this.connections.set(connection.socketId, entry);
    this.logger.log(
      `Kopru baglandi: ${connection.deviceName} (birim ${connection.outletId})`,
    );

    const others = this.entriesFor({
      tenantId: connection.tenantId,
      outletId: connection.outletId,
    });
    if (others.length > 1) {
      // Iki kasa ayni birimde kopru calistiriyorsa hangi yazarkasaya
      // gidildigi belirsizlesir. Sessiz gecmek yerine uyariyoruz.
      this.logger.warn(
        `Ayni birimde ${others.length} kopru bagli (${others
          .map((item) => item.deviceName)
          .join(', ')}). Yazarkasasi tanimli olan tercih edilir.`,
      );
    }

    for (const waiter of [...this.waiters]) waiter(entry);
    this.announce({
      kind: 'connected',
      tenantId: entry.tenantId,
      outletId: entry.outletId,
      deviceId: entry.deviceId,
      deviceName: entry.deviceName,
    });
  }

  setHello(socketId: string, hello: BridgeHello): void {
    const entry = this.connections.get(socketId);
    if (!entry) return;
    entry.hello = hello;
    entry.lastSeenAt = new Date();
    this.logger.log(
      `Kopru tanitti: ${entry.deviceName} — yazarkasa ${hello.okcDriver}, ` +
        `yazici ${hello.printer ?? 'yok'} (surum ${hello.agentVersion})`,
    );
  }

  /**
   * Baglanti kapandi.
   *
   * Bekleyen komutlar burada karara baglanir. Belge ureten komutlarda
   * (satis/iade) cevap ALINAMADIGI icin fisin basilip basilmadigi
   * BILINMEZ; `indeterminate` ile isaretlenir ve odeme katmani kurtarma
   * sorgusuna gecer. "Baglanti yok" demek, basilmis bir fisi yok saymak
   * ve ayni satisi ikinci kez kesmek riskini dogururdu.
   */
  unregister(socketId: string, reason: string): void {
    const entry = this.connections.get(socketId);
    if (!entry) return;
    this.connections.delete(socketId);

    for (const pending of entry.pending.values()) {
      clearTimeout(pending.timer);
      const document = isDocumentCommand(pending.command.kind);
      pending.reject(
        new OkcError(
          document ? OkcErrorCode.TIMEOUT : OkcErrorCode.NOT_CONNECTED,
          `Kafedeki kopru baglantisi koptu (${reason})`,
          { indeterminate: document },
        ),
      );
    }
    entry.pending.clear();
    this.logger.warn(`Kopru ayrildi: ${entry.deviceName} — ${reason}`);
    this.announce({
      kind: 'disconnected',
      tenantId: entry.tenantId,
      outletId: entry.outletId,
      deviceId: entry.deviceId,
      deviceName: entry.deviceName,
    });
  }

  /** Kopruden gelen cevabi komutuyla eslestirir */
  settle(socketId: string, response: BridgeResponse): void {
    const entry = this.connections.get(socketId);
    if (!entry) return;
    entry.lastSeenAt = new Date();

    const pending = entry.pending.get(response.id);
    if (!pending) {
      // Gec gelen cevap: komut zaten sure asimina ugramis. Yok saymak
      // dogrudur; belgenin akibeti kurtarma ile zaten sorulacak.
      this.logger.debug(`Karsiligi olmayan kopru cevabi: ${response.id}`);
      return;
    }
    entry.pending.delete(response.id);
    clearTimeout(pending.timer);
    pending.resolve(response);
  }

  /** Komutu hedef birimin koprusune gonderir ve cevabini bekler */
  send(command: BridgeCommand, target: BridgeTarget | undefined): Promise<BridgeResponse> {
    const entry = this.resolve(target);
    if (!entry) {
      return Promise.reject(
        new OkcError(
          OkcErrorCode.NOT_CONNECTED,
          'Kafedeki kopru bagli degil; yazarkasaya ulasilamiyor.',
          // Komut yola CIKMADI: fis kesilmedi, cevrimdisi satis guvenli.
          { indeterminate: false },
        ),
      );
    }

    return new Promise<BridgeResponse>((resolve, reject) => {
      const timer = setTimeout(() => {
        entry.pending.delete(command.id);
        const document = isDocumentCommand(command.kind);
        reject(
          new OkcError(
            OkcErrorCode.TIMEOUT,
            `Kopru ${command.timeoutMs} ms icinde cevap vermedi (${command.kind})`,
            { indeterminate: document },
          ),
        );
      }, command.timeoutMs + RESPONSE_GRACE_MS);

      entry.pending.set(command.id, { command, resolve, reject, timer });

      try {
        entry.deliver(command);
      } catch (error) {
        entry.pending.delete(command.id);
        clearTimeout(timer);
        // Yazma bile basarisiz: komut kesinlikle gitmedi.
        reject(
          new OkcError(OkcErrorCode.NOT_CONNECTED, 'Komut kopruye gonderilemedi', {
            indeterminate: false,
            cause: error,
          }),
        );
      }
    });
  }

  isConnected(target: BridgeTarget | undefined): boolean {
    return this.resolve(target) !== null;
  }

  /**
   * Hedef birimin koprusunu bulur.
   *
   * Birim bilinmiyorsa (arka plan isleri, acilis kurtarmasi) isletmenin
   * TEK koprusu varsa o kullanilir. Birden fazlaysa tahmin YAPILMAZ:
   * yanlis kafeye fis kestirmektense hic kesmemek dogrudur.
   */
  resolve(target: BridgeTarget | undefined): Entry | null {
    if (!target) return null;

    const exact = this.entriesFor(target);
    if (exact.length > 0) return this.prefer(exact);

    if (target.outletId === '') {
      const sameTenant = [...this.connections.values()].filter(
        (entry) => entry.tenantId === target.tenantId,
      );
      if (sameTenant.length === 1) return sameTenant[0] ?? null;
      if (sameTenant.length > 1) {
        this.logger.warn(
          `Isletmede ${sameTenant.length} kopru var ama komutun birimi belli degil; ` +
            'komut gonderilmedi.',
        );
      }
    }
    return null;
  }

  /**
   * Kopru baglanana kadar (en fazla `timeoutMs`) bekler.
   *
   * Yalnizca OKUMA islemleri icin kullanilir — ozellikle sunucu acilisinda
   * askidaki belgelerin kurtarilmasi. Beklemek guvenlidir: kurtarma sorusu
   * cihazda hicbir sey degistirmez. Satis ASLA beklemez; kasiyeri ekranda
   * tutmaktansa cevrimdisi kaydetmek dogrudur.
   */
  waitFor(target: BridgeTarget | undefined, timeoutMs: number): Promise<boolean> {
    if (this.isConnected(target)) return Promise.resolve(true);
    if (!target || timeoutMs <= 0) return Promise.resolve(false);

    return new Promise<boolean>((resolve) => {
      const finish = (value: boolean): void => {
        clearTimeout(timer);
        this.waiters.delete(waiter);
        resolve(value);
      };
      const waiter = (): void => {
        if (this.isConnected(target)) finish(true);
      };
      const timer = setTimeout(() => finish(false), timeoutMs);
      this.waiters.add(waiter);
    });
  }

  /**
   * Cihaz ayari degisti: bagli kopruye HEMEN bildirilir.
   *
   * Aksi halde yazarkasanin yeni IP'si ancak program kapatilip acilinca
   * gecerli olurdu; kafede bunu yapacak biri olmayabilir.
   */
  pushConfig(deviceId: string, config: BridgeConfig): number {
    let sent = 0;
    for (const entry of this.connections.values()) {
      if (entry.deviceId !== deviceId) continue;
      try {
        entry.sendConfig(config);
        sent += 1;
      } catch (error) {
        this.logger.warn(`Kopruye ayar gonderilemedi: ${(error as Error).message}`);
      }
    }
    return sent;
  }

  /** Cihaz pasife alindiginda ya da anahtari iptal edildiginde */
  disconnectDevice(deviceId: string, reason: string): void {
    for (const entry of this.connections.values()) {
      if (entry.deviceId !== deviceId) continue;
      this.unregister(entry.socketId, reason);
      entry.disconnect();
    }
  }

  list(target?: BridgeTarget): BridgeSummary[] {
    const entries = target ? this.entriesFor(target) : [...this.connections.values()];
    return entries.map((entry) => ({
      deviceId: entry.deviceId,
      deviceName: entry.deviceName,
      tenantId: entry.tenantId,
      outletId: entry.outletId,
      connectedAt: entry.connectedAt,
      agentVersion: entry.hello?.agentVersion ?? null,
      okcDriver: entry.hello?.okcDriver ?? null,
      printer: entry.hello?.printer ?? null,
      hostname: entry.hello?.hostname ?? null,
      pendingCommands: entry.pending.size,
    }));
  }

  /** Bagli koprunun bildirdigi yazarkasa surucusu (mali fis kesiliyor mu) */
  okcDriverOf(target: BridgeTarget | undefined): string | null {
    return this.resolve(target)?.hello?.okcDriver ?? null;
  }

  private entriesFor(target: BridgeTarget): Entry[] {
    const key = bridgeKey(target);
    return [...this.connections.values()].filter((entry) => bridgeKey(entry) === key);
  }

  /**
   * Ayni birimde birden fazla kopru varsa: GERCEK yazarkasasi olan kazanir.
   * Ikisi de gercekse en once baglanan kullanilir; boylece secim, komuttan
   * komuta degisip belgelerin farkli cihazlara dagilmasi engellenir.
   */
  private prefer(entries: Entry[]): Entry | null {
    const sorted = [...entries].sort(
      (a, b) => a.connectedAt.getTime() - b.connectedAt.getTime(),
    );
    const fiscal = sorted.find((entry) => entry.hello && entry.hello.okcDriver !== 'mock');
    return fiscal ?? sorted[0] ?? null;
  }
}
