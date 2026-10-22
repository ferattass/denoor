import { Injectable } from '@nestjs/common';
import type { BridgeCommand, BridgeLink, BridgeResponse } from '@denoor/okc';
import { BridgeRegistry } from './bridge.registry';
import { currentOkcTarget } from './okc-context';

/**
 * Surucunun kanali: komutu, istegi yapan kasanin BIRIMINDEKI kopruye tasir.
 *
 * Tek bir surucu ornegi butun kafelere hizmet eder; hedef her komutta
 * yeniden hesaplanir. Boylece "hangi kafenin yazarkasasi" sorusu ayarda
 * degil, istegin baglaminda cevaplanir ve bir kafenin cihazina baska bir
 * kafenin fisi kestirilemez.
 */
@Injectable()
export class RoutedBridgeLink implements BridgeLink {
  readonly name = 'kopru';

  constructor(private readonly registry: BridgeRegistry) {}

  isConnected(): boolean {
    return this.registry.isConnected(currentOkcTarget());
  }

  send(command: BridgeCommand): Promise<BridgeResponse> {
    return this.registry.send(command, currentOkcTarget());
  }
}
