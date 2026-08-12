import { describe, expect, it } from 'vitest';
import { signPutObject, timestamps, type S3Config } from './s3';

/**
 * Bulut yuklemesinin imzasi elle uretiliyor; yanlis imza "yedek aliniyor
 * saniyorum ama hicbir yere gitmiyor" demek olurdu. Testler imzanin AWS
 * SigV4 kurallarina gore kuruldugunu ve girdi degisince degistigini dogrular.
 */
const config: S3Config = {
  endpoint: 'https://s3.eu-central-003.backblazeb2.com',
  region: 'eu-central-003',
  bucket: 'denoor-yedek',
  accessKeyId: 'ANAHTAR',
  secretAccessKey: 'GIZLI',
};

const at = new Date('2026-08-11T03:00:00.000Z');
const body = Buffer.from('yedek verisi');

describe('S3 imzasi', () => {
  it('zaman damgasini AWS bicimine cevirir', () => {
    expect(timestamps(at)).toEqual({ date: '20260811', stamp: '20260811T030000Z' });
  });

  it('kanonik istegi dogru kurar', () => {
    const signed = signPutObject(config, 'denoor/denoor-20260811-030000.dump.enc', body, at);
    const lines = signed.canonicalRequest.split('\n');

    expect(lines[0]).toBe('PUT');
    expect(lines[1]).toBe('/denoor-yedek/denoor/denoor-20260811-030000.dump.enc');
    expect(signed.canonicalRequest).toContain('host:s3.eu-central-003.backblazeb2.com');
    expect(signed.canonicalRequest).toContain(`content-length:${body.length}`);
    expect(signed.stringToSign.startsWith('AWS4-HMAC-SHA256\n20260811T030000Z\n')).toBe(true);
    expect(signed.stringToSign).toContain('20260811/eu-central-003/s3/aws4_request');
  });

  it('yetki basligi beklenen bicimde', () => {
    const signed = signPutObject(config, 'a.enc', body, at);
    expect(signed.headers.Authorization).toMatch(
      /^AWS4-HMAC-SHA256 Credential=ANAHTAR\/20260811\/eu-central-003\/s3\/aws4_request, SignedHeaders=content-length;content-type;host;x-amz-content-sha256;x-amz-date, Signature=[0-9a-f]{64}$/,
    );
    expect(signed.url).toBe('https://s3.eu-central-003.backblazeb2.com/denoor-yedek/a.enc');
  });

  it('ayni girdi ayni imzayi, farkli veri farkli imzayi uretir', () => {
    const first = signPutObject(config, 'a.enc', body, at);
    const same = signPutObject(config, 'a.enc', body, at);
    const other = signPutObject(config, 'a.enc', Buffer.from('baska veri'), at);
    const later = signPutObject(config, 'a.enc', body, new Date('2026-08-12T03:00:00.000Z'));

    expect(same.headers.Authorization).toBe(first.headers.Authorization);
    expect(other.headers.Authorization).not.toBe(first.headers.Authorization);
    expect(later.headers.Authorization).not.toBe(first.headers.Authorization);
  });

  it('adres sonundaki egik cizgi ikilenmez', () => {
    const signed = signPutObject({ ...config, endpoint: 'https://s3.example.com/' }, 'a.enc', body, at);
    expect(signed.url).toBe('https://s3.example.com/denoor-yedek/a.enc');
  });
});
