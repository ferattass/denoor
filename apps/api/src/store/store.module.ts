import { Module } from '@nestjs/common';
import { AccountsModule } from '../accounts/accounts.module';
import { PaymentsModule } from '../payments/payments.module';
import { ShiftsModule } from '../shifts/shifts.module';
import { StoreController } from './store.controller';
import { StoreImportService } from './store-import.service';
import { StoreService } from './store.service';

@Module({
  imports: [PaymentsModule, ShiftsModule, AccountsModule],
  controllers: [StoreController],
  providers: [StoreService, StoreImportService],
  exports: [StoreService, StoreImportService],
})
export class StoreModule {}
