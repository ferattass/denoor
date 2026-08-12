/**
 * Yedek dosyasi adlandirmasi.
 *
 * Ad, yerel saate (Europe/Istanbul) gore verilir: isletme sahibi dosyaya
 * bakinca "gecen sali gecesi" hangisiydi diye hesap yapmasin.
 */
export const BACKUP_FILE_PATTERN = /^denoor-\d{8}-\d{6}\.dump\.enc$/;

/** 11 Agustos 2026 03:00 -> 20260811-030000 */
export function stampFor(date: Date): string {
  const pad = (value: number): string => String(value).padStart(2, '0');
  return (
    `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}` +
    `-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`
  );
}

export function backupFileName(date: Date): string {
  return `denoor-${stampFor(date)}.dump.enc`;
}
