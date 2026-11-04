import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { TenantMiddleware } from './prisma/tenant.middleware';
import { AccountsModule } from './accounts/accounts.module';
import { AuthModule } from './auth/auth.module';
import { BackupModule } from './backup/backup.module';
import { AuthGuard } from './common/guards/auth.guard';
import { PermissionsGuard } from './common/guards/permissions.guard';
import { SubscriptionGuard } from './common/guards/subscription.guard';
import { IdempotencyInterceptor } from './common/idempotency.interceptor';
import { CommonModule } from './common/common.module';
import { EnvModule } from './config/env.module';
import { DevicesModule } from './devices/devices.module';
import { ExpensesModule } from './expenses/expenses.module';
import { HealthController } from './health/health.controller';
import { ReportsModule } from './reports/reports.module';
import { StaffModule } from './staff/staff.module';
import { StoreModule } from './store/store.module';
import { InventoryModule } from './inventory/inventory.module';
import { NotificationsModule } from './notifications/notifications.module';
import { OkcModule } from './okc/okc.module';
import { OrdersModule } from './orders/orders.module';
import { OutletsModule } from './outlets/outlets.module';
import { PaymentsModule } from './payments/payments.module';
import { PlatformModule } from './platform/platform.module';
import { PrismaModule } from './prisma/prisma.module';
import { ProductsModule } from './products/products.module';
import { RecipesModule } from './recipes/recipes.module';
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
    OutletsModule,
    DevicesModule,
    AuthModule,
    RealtimeModule,
    OkcModule,
    ProductsModule,
    RecipesModule,
    InventoryModule,
    OrdersModule,
    ShiftsModule,
    NotificationsModule,
    PaymentsModule,
    StoreModule,
    AccountsModule,
    StaffModule,
    ExpensesModule,
    ReportsModule,
    UploadsModule,
    BackupModule,
    PlatformModule,
  ],
  controllers: [HealthController],
  providers: [
    // Sira onemli: once kimlik dogrulanir, sonra yetki kontrol edilir.
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
    // Odemesi durmus isletmede yeni satis yapilmasini engeller.
    { provide: APP_GUARD, useClass: SubscriptionGuard },
    SubscriptionGuard,
    // Cevrimdisi kuyruk tekrar gonderim yapar; ayni islem iki kez yazilmasin.
    { provide: APP_INTERCEPTOR, useClass: IdempotencyInterceptor },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    // Isletme baglami guard'lardan ONCE kurulmali; AuthGuard'in kendi
    // sorgulari da dogru kafeyle sinirli olsun diye.
    consumer.apply(TenantMiddleware).forRoutes('*');
  }
}
