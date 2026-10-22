import { createDecipheriv, createECDH, createPublicKey, hkdfSync, randomBytes, verify } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  deriveVapidKeys,
  encryptPayload,
  fromB64url,
  isAllowedPushEndpoint,
  vapidAuthorization,
} from './webpush';

/** Abone tarafi: tarayicinin yaptigi cozmeyi taklit eder (RFC 8291) */
function decrypt(body: Buffer, uaPrivate: Buffer, authSecret: Buffer): string {
  const salt = body.subarray(0, 16);
  const recordSize = body.readUInt32BE(16);
  const idLength = body.readUInt8(20);
  const asPublic = body.subarray(21, 21 + idLength);
  const ciphertext = body.subarray(21 + idLength);
  expect(recordSize).toBe(4096);

  const ua = createECDH('prime256v1');
  ua.setPrivateKey(uaPrivate);
  const uaPublic = ua.getPublicKey();
  const ecdhSecret = ua.computeSecret(asPublic);
  const keyInfo = Buffer.concat([Buffer.from('WebPush: info\0'), uaPublic, asPublic]);
  const ikm = Buffer.from(hkdfSync('sha256', ecdhSecret, authSecret, keyInfo, 32));
  const cek = Buffer.from(hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: aes128gcm\0'), 16));
  const nonce = Buffer.from(hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: nonce\0'), 12));

  const decipher = createDecipheriv('aes-128-gcm', cek, nonce);
  decipher.setAuthTag(ciphertext.subarray(ciphertext.length - 16));
  const padded = Buffer.concat([
    decipher.update(ciphertext.subarray(0, ciphertext.length - 16)),
    decipher.final(),
  ]);
  // Son kayit: veri + 0x02 + (istege bagli sifirlar)
  const end = padded.lastIndexOf(0x02);
  expect(end).toBeGreaterThanOrEqual(0);
  return padded.subarray(0, end).toString('utf8');
}

describe('web push sifreleme', () => {
  it('RFC 8291 Ek A ornek vektorunu birebir uretir', () => {
    const body = encryptPayload(
      Buffer.from('When I grow up, I want to be a watermelon'),
      {
        p256dh:
          'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',
        auth: 'BTBZMqHH6r4Tts7J_aSIgg',
      },
      {
        salt: fromB64url('DGv6ra1nlYgDCS1FRnbzlw'),
        serverPrivateKey: fromB64url('yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw'),
      },
    );
    expect(body.toString('base64url')).toBe(
      'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN',
    );
  });

  it('abone kendi ozel anahtariyla acabilir; her mesaj farkli sifrelenir', () => {
    const ua = createECDH('prime256v1');
    ua.generateKeys();
    const authSecret = randomBytes(16);
    const target = {
      p256dh: ua.getPublicKey().toString('base64url'),
      auth: authSecret.toString('base64url'),
    };
    const message = JSON.stringify({ title: '☀️ Mağaza kasası açıldı', body: 'Ayşe · 09:12' });

    const first = encryptPayload(Buffer.from(message), target);
    const second = encryptPayload(Buffer.from(message), target);
    expect(first.equals(second)).toBe(false);
    expect(decrypt(first, ua.getPrivateKey(), authSecret)).toBe(message);
    expect(decrypt(second, ua.getPrivateKey(), authSecret)).toBe(message);
  });

  it('bozuk abone anahtarini reddeder', () => {
    expect(() =>
      encryptPayload(Buffer.from('x'), { p256dh: 'AAAA', auth: randomBytes(16).toString('base64url') }),
    ).toThrow();
  });
});

describe('VAPID', () => {
  it('ayni sirdan her seferinde ayni anahtar cikar, farkli sirdan farkli', () => {
    const a = deriveVapidKeys('bir-uzun-jwt-sirri-123456');
    const b = deriveVapidKeys('bir-uzun-jwt-sirri-123456');
    const c = deriveVapidKeys('baska-bir-jwt-sirri-654321');
    expect(a.publicKeyText).toBe(b.publicKeyText);
    expect(a.publicKeyText).not.toBe(c.publicKeyText);
    expect(a.publicKey.length).toBe(65);
  });

  it('JWT imzasi genel anahtarla dogrulanir; aud servis kokenidir', () => {
    const keys = deriveVapidKeys('bir-uzun-jwt-sirri-123456');
    const now = Date.UTC(2026, 8, 16, 12, 0, 0);
    const header = vapidAuthorization(
      'https://fcm.googleapis.com/fcm/send/abc123',
      keys,
      'mailto:bildirim@denoor.app',
      now,
    );
    const match = /^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/.exec(header);
    expect(match).not.toBeNull();
    const [, head, payload, signature, k] = match!;
    expect(k).toBe(keys.publicKeyText);

    const claims = JSON.parse(fromB64url(payload).toString('utf8'));
    expect(claims.aud).toBe('https://fcm.googleapis.com');
    expect(claims.sub).toBe('mailto:bildirim@denoor.app');
    expect(claims.exp).toBe(now / 1000 + 12 * 3600);

    const pub = fromB64url(k);
    const publicKey = createPublicKey({
      key: {
        kty: 'EC',
        crv: 'P-256',
        x: pub.subarray(1, 33).toString('base64url'),
        y: pub.subarray(33, 65).toString('base64url'),
      },
      format: 'jwk',
    });
    const ok = verify(
      'sha256',
      Buffer.from(`${head}.${payload}`),
      { key: publicKey, dsaEncoding: 'ieee-p1363' },
      fromB64url(signature),
    );
    expect(ok).toBe(true);
  });
});

describe('bildirim adresi', () => {
  it('yalnizca bilinen https bildirim servislerine izin verir', () => {
    expect(isAllowedPushEndpoint('https://fcm.googleapis.com/fcm/send/x')).toBe(true);
    expect(isAllowedPushEndpoint('https://web.push.apple.com/QGx')).toBe(true);
    expect(isAllowedPushEndpoint('https://updates.push.services.mozilla.com/wpush/v2/x')).toBe(true);
    expect(isAllowedPushEndpoint('http://fcm.googleapis.com/fcm/send/x')).toBe(false);
    expect(isAllowedPushEndpoint('https://10.0.0.5/push')).toBe(false);
    expect(isAllowedPushEndpoint('https://evil.com/fcm.googleapis.com')).toBe(false);
    expect(isAllowedPushEndpoint('https://googleapis.com.evil.com/x')).toBe(false);
    expect(isAllowedPushEndpoint('https://fcm.googleapis.com:8443/x')).toBe(false);
    expect(isAllowedPushEndpoint('bozuk')).toBe(false);
  });
});
