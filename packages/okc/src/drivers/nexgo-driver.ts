import { PaymentMethod, type Kurus } from '@denoor/shared';
import { OkcError, OkcErrorCode } from '../errors';

export interface NexgoOptions {
  host: string;
  port: number;
  timeoutMs?: number;
}

export interface PaymentRequest {
  method: PaymentMethod;
  amount: Kurus;
  orderId: string;
}

export interface PaymentResponse {
  success: boolean;
  bank?: string;
  authCode?: string;
  maskedPan?: string;
  message?: string;
}

/**
 * NEXGO N86 Banka POS (Ödeme Terminali) Sürücüsü (İskelet).
 * 
 * Kasadan "Kredi Kartı" seçildiğinde tutarı otomatik olarak 
 * NEXGO cihaza göndermek için kullanılır. Bu sürücü, 
 * gerçek entegrasyon yapılana kadar stub olarak çalışır.
 */
export class NexgoDriver {
  private host: string;
  private port: number;
  private timeoutMs: number;

  constructor(options: NexgoOptions) {
    this.host = options.host;
    this.port = options.port;
    this.timeoutMs = options.timeoutMs ?? 60000;
  }

  /**
   * Tutarı cihaza gönderip müşterinin kartını okutmasını bekler.
   */
  async processPayment(request: PaymentRequest): Promise<PaymentResponse> {
    if (request.method !== PaymentMethod.CARD && request.method !== PaymentMethod.MEAL_CARD) {
      throw new OkcError(OkcErrorCode.INVALID_REQUEST, 'Sadece kartlı ödemeler terminale gönderilebilir.');
    }

    // TODO: Gerçek entegrasyonda burada TCP socket veya HTTP ile Nexgo'ya tutar (request.amount) gönderilecek
    // ve yanıt beklenecek. 
    
    // Şimdilik sahte bir başarılı yanıt dönüyoruz:
    return {
      success: true,
      bank: 'TEST BANK',
      authCode: '123456',
      maskedPan: '400012******3456',
    };
  }

  /**
   * Hatalı veya iptal edilecek işlemi cihaza bildirir.
   */
  async voidPayment(authCode: string): Promise<boolean> {
    // TODO: İptal komutu
    return true;
  }
}
