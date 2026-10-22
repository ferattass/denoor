import {
  createCipheriv,
  createECDH,
  createHmac,
  createPrivateKey,
  hkdfSync,
  randomBytes,
  sign,
  type KeyObject,
} from 'node:crypto';

/**
 * Web Push — tarayicinin bildirim servisine sifreli mesaj gonderir.
 *
 * `web-push` paketi yerine node:crypto ile yazildi: canliya guncelleme
 * betigi yalnizca derlenmis kodu tasir, yeni bir npm bagimliligini sunucuya
 * goturmez. Iki standart yeterli:
 *
 *   * RFC 8292 (VAPID) — sunucunun kimligi: ES256 imzali kisa bir JWT
 *   * RFC 8291 + 8188 (aes128gcm) — icerik yalnizca abonenin tarayicisinda
 *     acilabilir; Google/Apple/Mozilla mesaji okuyamaz
 */

export interface VapidKeys {
  /** Sikistirilmamis P-256 genel anahtar (65 bayt) — tarayiciya verilir */
  publicKey: Buffer;
  /** base64url; `applicationServerKey` ve `k=` alani */
  publicKeyText: string;
  privateKey: KeyObject;
}

export interface PushTarget {
  endpoint: string;
  /** Abonenin P-256 genel anahtari (base64url) */
  p256dh: string;
  /** Abonenin 16 baytlik dogrulama sirri (base64url) */
  auth: string;
}

const b64url = (buffer: Buffer): string => buffer.toString('base64url');
export const fromB64url = (text: string): Buffer => Buffer.from(text, 'base64url');

/** P-256 egrisinin mertebesi: ozel anahtar 1..n-1 araliginda olmali */
const P256_ORDER = BigInt('0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551');

/**
 * VAPID anahtar cifti — JWT_SECRET'tan deterministik turetilir.
 *
 * Anahtar ne .env'e ne veritabanina yazilir: sunucunun ayarlarina dokunmadan
 * kurulur ve her yeniden baslatmada ayni cikar (degisseydi butun telefonlar
 * aboneligini kaybederdi). JWT_SECRET degisirse anahtar da degisir; o zaman
 * telefonlar bildirimi panelden bir kez daha acar.
 */
export function deriveVapidKeys(secret: string): VapidKeys {
  for (let counter = 0; counter < 100; counter += 1) {
    const d = createHmac('sha256', secret).update(`denoor-vapid:${counter}`).digest();
    const value = BigInt(`0x${d.toString('hex')}`);
    // 2^-32 ihtimalle aralik disi cikar; o zaman sayac bir artirilir
    if (value === BigInt(0) || value >= P256_ORDER) continue;

    const ecdh = createECDH('prime256v1');
    ecdh.setPrivateKey(d);
    const publicKey = ecdh.getPublicKey();
    const privateKey = createPrivateKey({
      key: {
        kty: 'EC',
        crv: 'P-256',
        d: b64url(d),
        x: b64url(publicKey.subarray(1, 33)),
        y: b64url(publicKey.subarray(33, 65)),
      },
      format: 'jwk',
    });
    return { publicKey, publicKeyText: b64url(publicKey), privateKey };
  }
  throw new Error('VAPID anahtari turetilemedi');
}

/**
 * `Authorization: vapid t=<jwt>, k=<genel anahtar>` basligi (RFC 8292).
 *
 * `aud` bildirim servisinin kokenidir; token o servise ozeldir. `sub` gecerli
 * bir mailto/https olmali — Apple gecersiz `sub` iceren istegi reddeder.
 */
export function vapidAuthorization(
  endpoint: string,
  keys: VapidKeys,
  subject: string,
  now: number = Date.now(),
): string {
  const header = b64url(Buffer.from(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const payload = b64url(
    Buffer.from(
      JSON.stringify({
        aud: new URL(endpoint).origin,
        // En fazla 24 saat olabilir; 12 saat saat kaymasina pay birakir
        exp: Math.floor(now / 1000) + 12 * 3600,
        sub: subject,
      }),
    ),
  );
  const unsigned = `${header}.${payload}`;
  // JWT ES256 imzasi DER degil, 64 baytlik r||s olmali
  const signature = sign('sha256', Buffer.from(unsigned), {
    key: keys.privateKey,
    dsaEncoding: 'ieee-p1363',
  });
  return `vapid t=${unsigned}.${b64url(signature)}, k=${keys.publicKeyText}`;
}

/** Tek kayitlik mesajda sifreli govdenin ust siniri (rs) */
const RECORD_SIZE = 4096;

export interface EncryptOptions {
  /** Yalnizca test: RFC ornek vektorunu uretmek icin sabit tuz ve anahtar */
  salt?: Buffer;
  serverPrivateKey?: Buffer;
}

/**
 * Mesaji abonenin anahtariyla sifreler (RFC 8291, aes128gcm).
 *
 * Her mesajda yeni bir gecici ECDH anahtari ve tuz uretilir; ayni icerik iki
 * kez gonderilse bile sifreli hali farkli olur.
 */
export function encryptPayload(
  plaintext: Buffer,
  target: Pick<PushTarget, 'p256dh' | 'auth'>,
  options: EncryptOptions = {},
): Buffer {
  const uaPublic = fromB64url(target.p256dh);
  const authSecret = fromB64url(target.auth);
  if (uaPublic.length !== 65 || uaPublic[0] !== 0x04) {
    throw new Error('Gecersiz abone anahtari (p256dh)');
  }
  if (authSecret.length < 16) throw new Error('Gecersiz abone sirri (auth)');
  // Baslik (86 bayt) + dolgu ayraci (1) + GCM etiketi (16) tek kayda sigmali
  if (plaintext.length > RECORD_SIZE - 86 - 17) throw new Error('Bildirim metni cok uzun');

  const server = createECDH('prime256v1');
  if (options.serverPrivateKey) server.setPrivateKey(options.serverPrivateKey);
  else server.generateKeys();
  const asPublic = server.getPublicKey();
  const ecdhSecret = server.computeSecret(uaPublic);

  // HKDF(tuz=auth, ikm=ecdh, bilgi, L) RFC'deki iki HMAC adimiyla birebir aynidir
  const keyInfo = Buffer.concat([Buffer.from('WebPush: info\0'), uaPublic, asPublic]);
  const ikm = Buffer.from(hkdfSync('sha256', ecdhSecret, authSecret, keyInfo, 32));

  const salt = options.salt ?? randomBytes(16);
  const cek = Buffer.from(
    hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: aes128gcm\0'), 16),
  );
  const nonce = Buffer.from(
    hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: nonce\0'), 12),
  );

  const cipher = createCipheriv('aes-128-gcm', cek, nonce);
  // 0x02: son kaydin dolgu ayraci
  const encrypted = Buffer.concat([
    cipher.update(Buffer.concat([plaintext, Buffer.from([0x02])])),
    cipher.final(),
    cipher.getAuthTag(),
  ]);

  const header = Buffer.alloc(21);
  salt.copy(header, 0);
  header.writeUInt32BE(RECORD_SIZE, 16);
  header.writeUInt8(asPublic.length, 20);
  return Buffer.concat([header, asPublic, encrypted]);
}

export interface PushOptions {
  /** Telefon kapaliysa servisin mesaji kac saniye saklayacagi */
  ttlSeconds?: number;
  subject: string;
  timeoutMs?: number;
}

/** Gonderir ve bildirim servisinin HTTP durumunu dondurur (201 = tamam) */
export async function sendWebPush(
  target: PushTarget,
  message: unknown,
  keys: VapidKeys,
  options: PushOptions,
): Promise<number> {
  const body = encryptPayload(Buffer.from(JSON.stringify(message)), target);
  const response = await fetch(target.endpoint, {
    method: 'POST',
    headers: {
      Authorization: vapidAuthorization(target.endpoint, keys, options.subject),
      TTL: String(options.ttlSeconds ?? 86_400),
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      // Kasa bildirimi beklemesin: telefon uyku modundaysa da iletilsin
      Urgency: 'high',
    },
    body,
    signal: AbortSignal.timeout(options.timeoutMs ?? 10_000),
  });
  return response.status;
}

/**
 * Yalnizca bilinen bildirim servislerine gonderilir.
 *
 * Adresi tarayici verir; kontrol edilmezse panelden `http://10.0.0.5/...`
 * gibi bir adres kaydedilip sunucu ic aga istek attirilabilir (SSRF).
 */
const PUSH_HOST_SUFFIXES = [
  '.googleapis.com', // Chrome, Samsung Internet, Opera (FCM)
  '.mozilla.com', // Firefox
  '.push.apple.com', // Safari / iPhone
  '.notify.windows.com', // Edge (eski WNS)
];

export function isAllowedPushEndpoint(endpoint: string): boolean {
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    return false;
  }
  if (url.protocol !== 'https:' || url.port !== '') return false;
  const host = url.hostname.toLowerCase();
  return PUSH_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix));
}
