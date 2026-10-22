import type { OkcState } from '@prisma/client';

/**
 * Gecerli sayilan mali belge durumlari.
 *
 * Bir odemenin "gercekten alinmis" sayilmasi tek bir yerden tanimlanir; cunku
 * ayni soruyu iki farkli yer soruyor:
 *
 *  - adisyonun kalan bakiyesi  (payments.service.ts -> paidAmount)
 *  - kasada olmasi gereken para (shifts.service.ts -> summary)
 *
 * Ikisi ayri liste kullanirsa gun sonunda kasa tutmaz: yazarkasa hata verip
 * belge FAILED olunca odeme bakiyeden dusmez (kasiyer tekrar tahsil eder) ama
 * kasa beklentisine girmeye devam ederdi; sayim o tutar kadar eksik cikardi.
 *
 * FAILED disaridadir: fis kesilmedi, tahsilat gecersiz, para kasada yok.
 * IN_PROGRESS de disaridadir: cihazdan cevap beklenirken sonuc belli degildir;
 * acilista `resolvePending` bu belgeleri COMPLETED ya da FAILED'a cevirir.
 */
export const SETTLED_DOCUMENT_STATES: readonly OkcState[] = [
  'COMPLETED',
  'OFFLINE',
  'PENDING',
] as const;

/** Prisma `where` icinde kullanilan hazir filtre */
export const settledDocumentFilter = {
  state: { in: SETTLED_DOCUMENT_STATES as OkcState[] },
} as const;
