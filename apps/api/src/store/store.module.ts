import { Module } from '@nestjs/common';
import { PaymentsModule } from '../payments/payments.module';
import { StoreController } from './store.controller';
import { StoreService } from './store.service';

@Module({
  imports: [PaymentsModule],
  controllers: [StoreController],
  providers: [StoreService],
  exports: [StoreService],
})
export class StoreModule {}
