import { Injectable } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

export interface ModuleSettingsDto {
  superCategoryEnabled: boolean;
  categoryEnabled: boolean;
  seriesEnabled: boolean;
  variantEnabled: boolean;
  paymentEnabled: boolean;
  onlinePaymentEnabled: boolean;
  codEnabled: boolean;
  manualUpiEnabled: boolean;
  whatsappOrderEnabled: boolean;
  returnEnabled: boolean;
  couponsEnabled: boolean;
  wishlistEnabled: boolean;
  notificationsEnabled: boolean;
  notificationConfig: string | null;
  defaultCurrencyCode: string;
  currencyPrecision: number;
  reviewsEnabled: boolean;
  cmsEnabled: boolean;
  supportEnabled: boolean;
  taxEnabled: boolean;
  gstNumber: string | null;
  allowBackorders: boolean;
  lowStockThreshold: number;
  defaultReturnWindowDays: number;
  paymentConfig: string | null;
  variantTemplates: string | null;
  updatedAt: string;
}

export type UpdateModuleSettingsInput = Partial<Omit<ModuleSettingsDto, 'updatedAt'>>;

@Injectable()
export class SettingsService {
  async getSettings(prisma: PrismaClient): Promise<ModuleSettingsDto> {
    const row = await prisma.moduleSettings.upsert({
      where: { id: 1 },
      update: {},
      create: {
        id: 1,
        superCategoryEnabled: true,
        categoryEnabled: true,
        seriesEnabled: true,
        variantEnabled: true,
        paymentEnabled: true,
      },
    });
    return {
      superCategoryEnabled: row.superCategoryEnabled,
      categoryEnabled: row.categoryEnabled,
      seriesEnabled: row.seriesEnabled,
      variantEnabled: row.variantEnabled,
      paymentEnabled: row.paymentEnabled,
      onlinePaymentEnabled: row.onlinePaymentEnabled,
      codEnabled: row.codEnabled,
      manualUpiEnabled: row.manualUpiEnabled,
      whatsappOrderEnabled: row.whatsappOrderEnabled,
      returnEnabled: row.returnEnabled,
      couponsEnabled: row.couponsEnabled,
      wishlistEnabled: row.wishlistEnabled,
      notificationsEnabled: row.notificationsEnabled,
      notificationConfig: row.notificationConfig,
      defaultCurrencyCode: row.defaultCurrencyCode,
      currencyPrecision: row.currencyPrecision,
      reviewsEnabled: row.reviewsEnabled,
      cmsEnabled: row.cmsEnabled,
      supportEnabled: row.supportEnabled,
      taxEnabled: row.taxEnabled,
      gstNumber: row.gstNumber,
      allowBackorders: row.allowBackorders,
      lowStockThreshold: row.lowStockThreshold,
      defaultReturnWindowDays: row.defaultReturnWindowDays,
      paymentConfig: row.paymentConfig ?? null,
      variantTemplates: row.variantTemplates ?? null,
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  async updateSettings(prisma: PrismaClient, input: UpdateModuleSettingsInput): Promise<ModuleSettingsDto> {
    if (input.superCategoryEnabled === false) {
      const count = await prisma.superCategory.count();
      if (count > 0) {
        throw Object.assign(
          new Error(`Cannot disable Super Category: ${count} record(s) exist. Delete them first.`),
          { status: 409 },
        );
      }
    }
    if (input.categoryEnabled === false) {
      const count = await prisma.category.count();
      if (count > 0) {
        throw Object.assign(
          new Error(`Cannot disable Category: ${count} record(s) exist. Delete them first.`),
          { status: 409 },
        );
      }
    }
    if (input.seriesEnabled === false) {
      const count = await prisma.series.count();
      if (count > 0) {
        throw Object.assign(
          new Error(`Cannot disable Series: ${count} record(s) exist. Delete them first.`),
          { status: 409 },
        );
      }
    }
    if (input.variantEnabled === false) {
      const count = await prisma.variant.count();
      if (count > 0) {
        throw Object.assign(
          new Error(`Cannot disable Variant: ${count} record(s) exist. Delete them first.`),
          { status: 409 },
        );
      }
    }

    const data: UpdateModuleSettingsInput = {};
    if (typeof input.superCategoryEnabled === 'boolean') data.superCategoryEnabled = input.superCategoryEnabled;
    if (typeof input.categoryEnabled === 'boolean') data.categoryEnabled = input.categoryEnabled;
    if (typeof input.seriesEnabled === 'boolean') data.seriesEnabled = input.seriesEnabled;
    if (typeof input.variantEnabled === 'boolean') data.variantEnabled = input.variantEnabled;
    if (typeof input.paymentEnabled === 'boolean') data.paymentEnabled = input.paymentEnabled;
    if (typeof input.onlinePaymentEnabled === 'boolean') data.onlinePaymentEnabled = input.onlinePaymentEnabled;
    if (typeof input.codEnabled === 'boolean') data.codEnabled = input.codEnabled;
    if (typeof input.manualUpiEnabled === 'boolean') data.manualUpiEnabled = input.manualUpiEnabled;
    if (typeof input.whatsappOrderEnabled === 'boolean') data.whatsappOrderEnabled = input.whatsappOrderEnabled;
    if (typeof input.returnEnabled === 'boolean') data.returnEnabled = input.returnEnabled;
    if (typeof input.couponsEnabled === 'boolean') data.couponsEnabled = input.couponsEnabled;
    if (typeof input.wishlistEnabled === 'boolean') data.wishlistEnabled = input.wishlistEnabled;
    if (typeof input.notificationsEnabled === 'boolean') data.notificationsEnabled = input.notificationsEnabled;
    if (input.notificationConfig !== undefined) data.notificationConfig = input.notificationConfig;
    if (input.defaultCurrencyCode !== undefined) {
      const supported: Record<string, number> = { INR: 2, USD: 2, JPY: 0, KWD: 3 };
      const code = input.defaultCurrencyCode.trim().toUpperCase();
      if (!(code in supported)) {
        throw Object.assign(new Error(`Unsupported currency code: ${code}`), { status: 400 });
      }
      if (input.currencyPrecision !== undefined && input.currencyPrecision !== supported[code]) {
        throw Object.assign(new Error(`Invalid precision ${input.currencyPrecision} for ${code}`), { status: 400 });
      }
      data.defaultCurrencyCode = code;
      data.currencyPrecision = supported[code];
    }
    if (typeof input.reviewsEnabled === 'boolean') data.reviewsEnabled = input.reviewsEnabled;
    if (typeof input.cmsEnabled === 'boolean') data.cmsEnabled = input.cmsEnabled;
    if (typeof input.supportEnabled === 'boolean') data.supportEnabled = input.supportEnabled;
    if (typeof input.taxEnabled === 'boolean') data.taxEnabled = input.taxEnabled;
    if (input.gstNumber !== undefined) data.gstNumber = input.gstNumber?.trim() || null;
    if (typeof input.allowBackorders === 'boolean') data.allowBackorders = input.allowBackorders;
    if (typeof input.lowStockThreshold === 'number') data.lowStockThreshold = Math.max(0, Math.floor(input.lowStockThreshold));
    if (typeof input.defaultReturnWindowDays === 'number') data.defaultReturnWindowDays = Math.max(1, Math.floor(input.defaultReturnWindowDays));
    if (input.paymentConfig !== undefined) data.paymentConfig = input.paymentConfig;
    if (input.variantTemplates !== undefined) data.variantTemplates = input.variantTemplates;

    const row = await prisma.moduleSettings.upsert({
      where: { id: 1 },
      update: data,
      create: {
        id: 1,
        superCategoryEnabled: input.superCategoryEnabled ?? true,
        categoryEnabled: input.categoryEnabled ?? true,
        seriesEnabled: input.seriesEnabled ?? true,
        variantEnabled: input.variantEnabled ?? true,
        paymentEnabled: input.paymentEnabled ?? true,
      },
    });
    return {
      superCategoryEnabled: row.superCategoryEnabled,
      categoryEnabled: row.categoryEnabled,
      seriesEnabled: row.seriesEnabled,
      variantEnabled: row.variantEnabled,
      paymentEnabled: row.paymentEnabled,
      onlinePaymentEnabled: row.onlinePaymentEnabled,
      codEnabled: row.codEnabled,
      manualUpiEnabled: row.manualUpiEnabled,
      whatsappOrderEnabled: row.whatsappOrderEnabled,
      returnEnabled: row.returnEnabled,
      couponsEnabled: row.couponsEnabled,
      wishlistEnabled: row.wishlistEnabled,
      notificationsEnabled: row.notificationsEnabled,
      notificationConfig: row.notificationConfig,
      defaultCurrencyCode: row.defaultCurrencyCode,
      currencyPrecision: row.currencyPrecision,
      reviewsEnabled: row.reviewsEnabled,
      cmsEnabled: row.cmsEnabled,
      supportEnabled: row.supportEnabled,
      taxEnabled: row.taxEnabled,
      gstNumber: row.gstNumber,
      allowBackorders: row.allowBackorders,
      lowStockThreshold: row.lowStockThreshold,
      defaultReturnWindowDays: row.defaultReturnWindowDays,
      paymentConfig: row.paymentConfig ?? null,
      variantTemplates: row.variantTemplates ?? null,
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}
