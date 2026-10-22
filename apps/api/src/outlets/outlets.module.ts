import { Global, Module } from '@nestjs/common';
import { OutletsController } from './outlets.controller';
import { OutletsService } from './outlets.service';

/**
 * Birimler her yerden erisilir (stok, satis, rapor), bu yuzden global.
 */
@Global()
@Module({
  controllers: [OutletsController],
  providers: [OutletsService],
  exports: [OutletsService],
})
export class OutletsModule {}
