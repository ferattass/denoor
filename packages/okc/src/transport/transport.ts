/**
 * Tasima katmani — cihaza baytlari nasil ulastirdigimiz.
 *
 * Protokol (ne soyledigimiz) ile tasima (nasil ilettigimiz) bilerek ayrildi:
 * ayni GMP-3 akisi TCP'den de seri porttan da yurur. Cihaz Ethernet yerine
 * USB ile baglanirsa yalnizca buradaki sinif degisir.
 */
export interface OkcTransport {
  readonly name: string;
  open(): Promise<void>;
  close(): Promise<void>;
  isOpen(): boolean;
  /**
   * Bir cerceve gonderir ve cevabin tamamini bekler.
   * Sure asiminda OkcError(TIMEOUT) firlatir — bu durumda belgenin akibeti
   * BILINMEZ kabul edilir.
   */
  request(payload: Buffer, timeoutMs: number): Promise<Buffer>;
}

export interface TcpTransportOptions {
  host: string;
  port: number;
  /** Baglanti kurma suresi */
  connectTimeoutMs?: number;
  /** Baglanti koptugunda otomatik yeniden baglan */
  autoReconnect?: boolean;
}

export interface SerialTransportOptions {
  /** Windows'ta "COM3", Linux'ta "/dev/ttyUSB0" */
  path: string;
  baudRate?: number;
}
