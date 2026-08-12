import { createHash, createHmac } from 'node:crypto';

/**
 * S3 uyumlu depoya yukleme (Backblaze B2, Wasabi, AWS S3, MinIO ...).
 *
 * Tek yaptigimiz is "bir dosyayi PUT etmek" oldugu icin koca bir SDK yerine
 * imzayi kendimiz uretiyoruz: kafedeki mini PC'de kurulum kucuk kalir ve
 * yedekleme, saglayici degistiginde tek satir ayarla tasinabilir olur.
 * Adresleme yol tipindedir (endpoint/bucket/key); B2 ve MinIO boyle calisir.
 */
export interface S3Config {
  /** Ornek: https://s3.eu-central-003.backblazeb2.com */
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
}

const ALGORITHM = 'AWS4-HMAC-SHA256';
const SERVICE = 's3';

function sha256(value: string | Buffer): string {
  return createHash('sha256').update(value).digest('hex');
}

function hmac(key: string | Buffer, value: string): Buffer {
  return createHmac('sha256', key).update(value, 'utf8').digest();
}

/** 2026-08-11T03:00:00Z -> { date: '20260811', stamp: '20260811T030000Z' } */
export function timestamps(now: Date): { date: string; stamp: string } {
  const stamp = `${now.toISOString().replace(/[-:]/g, '').split('.')[0]}Z`;
  return { date: stamp.slice(0, 8), stamp };
}

/** Anahtardaki her yol parcasi ayri kodlanir; '/' korunur */
function encodeKey(key: string): string {
  return key
    .split('/')
    .map((part) => encodeURIComponent(part).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`))
    .join('/');
}

export interface SignedRequest {
  url: string;
  headers: Record<string, string>;
  /** Testlerin ve hata ayiklamanin okuyabilmesi icin */
  canonicalRequest: string;
  stringToSign: string;
}

export function signPutObject(
  config: S3Config,
  key: string,
  body: Buffer,
  now: Date,
  contentType = 'application/octet-stream',
): SignedRequest {
  const endpoint = config.endpoint.replace(/\/+$/, '');
  const host = new URL(endpoint).host;
  const { date, stamp } = timestamps(now);
  const path = `/${config.bucket}/${encodeKey(key)}`;
  const payloadHash = sha256(body);

  const canonicalHeaders =
    `content-length:${body.length}\n` +
    `content-type:${contentType}\n` +
    `host:${host}\n` +
    `x-amz-content-sha256:${payloadHash}\n` +
    `x-amz-date:${stamp}\n`;
  const signedHeaders = 'content-length;content-type;host;x-amz-content-sha256;x-amz-date';

  const canonicalRequest = [
    'PUT',
    path,
    '',
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const scope = `${date}/${config.region}/${SERVICE}/aws4_request`;
  const stringToSign = [ALGORITHM, stamp, scope, sha256(canonicalRequest)].join('\n');

  const signingKey = hmac(
    hmac(hmac(hmac(`AWS4${config.secretAccessKey}`, date), config.region), SERVICE),
    'aws4_request',
  );
  const signature = createHmac('sha256', signingKey).update(stringToSign, 'utf8').digest('hex');

  return {
    url: `${endpoint}${path}`,
    headers: {
      Authorization: `${ALGORITHM} Credential=${config.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
      'Content-Length': String(body.length),
      'Content-Type': contentType,
      Host: host,
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': stamp,
    },
    canonicalRequest,
    stringToSign,
  };
}

/** Dosyayi buluta koyar; basarisiz olursa anlasilir bir hata firlatir */
export async function putObject(
  config: S3Config,
  key: string,
  body: Buffer,
  now: Date = new Date(),
): Promise<void> {
  const signed = signPutObject(config, key, body, now);
  // Host basligini fetch kendisi koyar; elle gonderilirse Node reddeder.
  const { Host: _host, ...headers } = signed.headers;

  const response = await fetch(signed.url, { method: 'PUT', headers, body: new Uint8Array(body) });
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 500);
    throw new Error(`Bulut yedegi reddedildi (${response.status}): ${detail}`);
  }
}
