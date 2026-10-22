import { describe, expect, it } from 'vitest';
import {
  exportFileName,
  kurusToExcelNumber,
  numberToExcel,
  reportToCsv,
  reportToPreview,
  type ExportReport,
} from './csv.util';

describe('csv disa aktarma', () => {
  it('dosyanin basina UTF-8 BOM koyar — Excel Turkce karakteri bunsuz bozar', () => {
    const report: ExportReport = {
      title: 'Test',
      sections: [{ columns: [{ key: 'a', label: 'Alan', type: 'text' }], rows: [{ a: 'deger' }] }],
    };
    const csv = reportToCsv(report);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
  });

  it('alan ayraci noktali virguldur', () => {
    const report: ExportReport = {
      title: 'Test',
      sections: [
        {
          columns: [
            { key: 'a', label: 'Ad', type: 'text' },
            { key: 'b', label: 'Soyad', type: 'text' },
          ],
          rows: [{ a: 'Ali', b: 'Veli' }],
        },
      ],
    };
    const csv = reportToCsv(report);
    const lines = csv.slice(1).split('\r\n');
    expect(lines[0]).toBe('Ad;Soyad');
    expect(lines[1]).toBe('Ali;Veli');
  });

  it('kurus tutarini Turkce ondalikla (virgul) yazar, Excel toplayabilsin diye', () => {
    // 123456 kurus = 1.234,56 TL
    expect(kurusToExcelNumber(123456)).toBe('1.234,56');
    expect(kurusToExcelNumber(-500)).toBe('-5,00');
    expect(kurusToExcelNumber(0)).toBe('0,00');
  });

  it('money sutunu CSV icinde metin degil sayi olarak (virgul ondalik) gorunur', () => {
    const report: ExportReport = {
      title: 'Test',
      sections: [
        { columns: [{ key: 'tutar', label: 'Tutar', type: 'money' }], rows: [{ tutar: 250075 }] },
      ],
    };
    const csv = reportToCsv(report);
    expect(csv).toContain('2.500,75');
    // Nokta ondalik (Ingilizce bicim) kesinlikle uretilmemeli
    expect(csv).not.toContain('2500.75');
  });

  it('Turkce karakterleri oldugu gibi birakir (bozmaz, kacirmaz)', () => {
    const report: ExportReport = {
      title: 'Test',
      sections: [
        { columns: [{ key: 'urun', label: 'Urun', type: 'text' }], rows: [{ urun: 'Çığ Öğütülmüş Şeker' }] },
      ],
    };
    const csv = reportToCsv(report);
    expect(csv).toContain('Çığ Öğütülmüş Şeker');
  });

  it('alan icinde ayrac (;) varsa hucreyi tirnaga alir', () => {
    const report: ExportReport = {
      title: 'Test',
      sections: [
        { columns: [{ key: 'not', label: 'Not', type: 'text' }], rows: [{ not: 'Nakit; kart karisik' }] },
      ],
    };
    const csv = reportToCsv(report);
    expect(csv).toContain('"Nakit; kart karisik"');
  });

  it('alan icinde tirnak varsa ikiye katlar ve hucreyi tirnaga alir', () => {
    const report: ExportReport = {
      title: 'Test',
      sections: [
        { columns: [{ key: 'not', label: 'Not', type: 'text' }], rows: [{ not: '12" pizza' }] },
      ],
    };
    const csv = reportToCsv(report);
    expect(csv).toContain('"12"" pizza"');
  });

  it('birden fazla bolumu bos satirla ve baslikla ayirir', () => {
    const report: ExportReport = {
      title: 'Test',
      sections: [
        {
          heading: 'Birinci Bolum',
          columns: [{ key: 'a', label: 'A', type: 'text' }],
          rows: [{ a: '1' }],
        },
        {
          heading: 'Ikinci Bolum',
          columns: [{ key: 'b', label: 'B', type: 'text' }],
          rows: [{ b: '2' }],
        },
      ],
    };
    const csv = reportToCsv(report);
    const lines = csv.slice(1).split('\r\n');
    expect(lines).toEqual(['Birinci Bolum', 'A', '1', '', 'Ikinci Bolum', 'B', '2', '']);
  });

  it('toplam satirinda metin degeri (orn. TOPLAM) tarih olarak bicimlendirilmeye calisilmaz', () => {
    const report: ExportReport = {
      title: 'Test',
      sections: [
        {
          columns: [
            { key: 'tarih', label: 'Tarih', type: 'date' },
            { key: 'tutar', label: 'Tutar', type: 'money' },
          ],
          rows: [
            { tarih: new Date(2026, 7, 21), tutar: 10000 },
            { tarih: 'TOPLAM', tutar: 10000 },
          ],
        },
      ],
    };
    const csv = reportToCsv(report);
    expect(csv).toContain('21.08.2026;100,00');
    expect(csv).toContain('TOPLAM;100,00');
  });

  it('bos/null hucreyi bos birakir, "Invalid Date" gibi cop yazmaz', () => {
    const report: ExportReport = {
      title: 'Test',
      sections: [
        {
          columns: [
            { key: 'a', label: 'A', type: 'text' },
            { key: 'b', label: 'B', type: 'money' },
          ],
          rows: [{ a: null, b: undefined }],
        },
      ],
    };
    const csv = reportToCsv(report);
    const lines = csv.slice(1).split('\r\n');
    expect(lines[1]).toBe(';');
  });

  it('numberToExcel ondalik basamak sayisini uygular', () => {
    expect(numberToExcel(12, 0)).toBe('12');
    expect(numberToExcel(1234.6, 0)).toBe('1.235');
    expect(numberToExcel(1.5, 3)).toBe('1,500');
  });

  it('on izlemede tutar formatTRY ile sembollu gosterilir, CSV ile karistirilmaz', () => {
    const report: ExportReport = {
      title: 'Test',
      sections: [
        { columns: [{ key: 'tutar', label: 'Tutar', type: 'money' }], rows: [{ tutar: 123456 }] },
      ],
    };
    const preview = reportToPreview(report);
    expect(preview.sections[0]?.rows[0]?.tutar).toBe('1.234,56 ₺');
  });

  it('dosya adi turu ve gunu icerir', () => {
    expect(exportFileName('gunluk', new Date(2026, 7, 21))).toBe('denoor-gunluk-2026-08-21.csv');

    // Tek gun: bitis baslangicla ayni gune denk gelir, tek tarih yazilir
    expect(
      exportFileName('gunluk', new Date(2026, 7, 21), new Date(2026, 7, 22)),
    ).toBe('denoor-gunluk-2026-08-21.csv');

    // Aralik: iki tarih de yazilir. Yalnizca baslangici yazmak
    // "22 Temmuz raporu" izlenimi verirdi, oysa 21 Agustos'a kadar.
    expect(
      exportFileName('gunluk', new Date(2026, 6, 22), new Date(2026, 7, 22)),
    ).toBe('denoor-gunluk-2026-07-22_2026-08-21.csv');
  });
});

describe('formul enjeksiyonu', () => {
  /**
   * Urun adini isletme yazar, raporu baskasi acar. `=` ile baslayan bir
   * hucre Excel'de FORMUL olarak calisir; bu yuzden metin hucreleri zararsiz
   * hale getirilmeli. Tirnak icine almak yetmez, basina tek tirnak gerekir.
   */
  const RISKLI = ['=1+1', '+1', '-1', '@SUM(A1)', '=cmd|\'/c calc\'!A1'];

  it('formulle baslayan urun adi Excel\'de CALISMAZ', () => {
    for (const ad of RISKLI) {
      const csv = reportToCsv({
        title: 'Test',
        sections: [
          {
            columns: [{ key: 'ad', label: 'Urun', type: 'text' }],
            rows: [{ ad }],
          },
        ],
      });

      const satir = csv.split('\r\n').find((line) => line.includes(ad));
      expect(satir, `${ad} satiri bulunamadi`).toBeDefined();
      // Hucre tek tirnakla baslamali (tirnaklanmis da olabilir)
      expect(
        satir!.startsWith("'") || satir!.startsWith('"\''),
        `zararsizlastirilmadi: ${satir}`,
      ).toBe(true);
    }
  });

  it('normal metin BOZULMAZ', () => {
    const csv = reportToCsv({
      title: 'Test',
      sections: [
        {
          columns: [{ key: 'ad', label: 'Urun', type: 'text' }],
          rows: [{ ad: 'San Sebastian Cheesecake' }, { ad: 'Turk Kahvesi' }],
        },
      ],
    });

    expect(csv).toContain('San Sebastian Cheesecake');
    expect(csv).not.toContain("'San Sebastian");
  });

  it('tutar ve tarih hucreleri etkilenmez', () => {
    const csv = reportToCsv({
      title: 'Test',
      sections: [
        {
          columns: [
            { key: 'tutar', label: 'Tutar', type: 'money' },
            { key: 'gun', label: 'Tarih', type: 'date' },
          ],
          // Eksi tutar `-` ile baslar ama SAYIDIR; tek tirnak eklenirse
          // Excel'de toplanamaz hale gelirdi.
          rows: [{ tutar: -12345, gun: new Date(2026, 7, 21) }],
        },
      ],
    });

    expect(csv).toContain('-123,45');
    expect(csv).not.toContain("'-123,45");
  });
});
