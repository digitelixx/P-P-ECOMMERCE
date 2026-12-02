import { Module } from '@nestjs/common';
import { PrismaService } from './database/prisma.service';
import { AuthService } from './modules/auth/auth.service';
import { SettingsService } from './modules/settings/settings.service';
import { CatalogueService } from './modules/catalogue/catalogue.service';

@Module({
  providers: [PrismaService, AuthService, SettingsService, CatalogueService],
})
export class AppModule {}
