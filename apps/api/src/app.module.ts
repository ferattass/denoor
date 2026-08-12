import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthModule } from './auth/auth.module';
import { BackupModule } from './backup/backup.module';
import { AuthGuard } from './common/guards/auth.guard';
import { PermissionsGuard } from './common/guards/permissions.guard';
import { CommonModule } from './common/common.module';
import { EnvModule } from './config/env.module';
import { DevicesModule } from './devices/devices.module';
import { ExpensesModule } from './expenses/expenses.module';
import { HealthController } from './health/health.controller';
import { ReportsModule } from './reports/reports.module';
import { StaffModule } from './staff/staff.module';
import { StoreModule } from './store/store.module';
import { InventoryModule } from './inventory/inventory.module';
import { OkcModule } from './okc/okc.module';
import { OrdersModule } from './orders/orders.module';
import { PaymentsModule } from './payments/payments.module';
import { PrismaModule } from './prisma/prisma.module';
import { ProductsModule } from './products/products.module';
import { RealtimeModule } from './realtime/realtime.module';
import { SettingsModule } from './settings/settings.module';
import { ShiftsModule } from './shifts/shifts.module';
import { UploadsModule } from './uploads/uploads.module';

@Module({
  imports: [
    EnvModule,
    PrismaModule,
    CommonModule,
    SettingsModule,
    DevicesModule,
    AuthModule,
    RealtimeModule,
    OkcModule,
    ProductsModule,
    InventoryModule,
    OrdersModule,
    ShiftsModule,
    PaymentsModule,
    StoreModule,
    StaffModule,
    ExpensesModule,
    ReportsModule,
    UploadsModule,
    BackupModule,
  ],
  controllers: [HealthController],
  providers: [
    // Sira onemli: once kimlik dogrulanir, sonra yetki kontrol edilir.
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
  ],
})
export class AppModule {}
