import { Module } from '@nestjs/common';
import { AccountsModule } from '../accounts/accounts.module';
import { InventoryModule } from '../inventory/inventory.module';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { TablesService } from '../tables/tables.service';

@Module({
  imports: [InventoryModule, AccountsModule],
  controllers: [OrdersController],
  providers: [OrdersService, TablesService],
  exports: [OrdersService, TablesService],
})
export class OrdersModule {}
