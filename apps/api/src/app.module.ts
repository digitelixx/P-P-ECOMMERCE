import { Module } from '@nestjs/common';
import { PrismaService } from './database/prisma.service';
import { AuthService } from './modules/auth/auth.service';
import { SettingsService } from './modules/settings/settings.service';
import { CatalogueService } from './modules/catalogue/catalogue.service';
import { OrdersService } from './modules/orders/orders.service';

@Module({
  providers: [PrismaService, AuthService, SettingsService, CatalogueService, OrdersService],
})
export class AppModule {}
