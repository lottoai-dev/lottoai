// constants/storage-keys.ts
export const STORAGE_KEYS = {
    SAVED_COUPONS: 'savedCoupons',
    GENERATION_HISTORY: 'generationHistory',
    AI_GENERATION_HISTORY: 'aiGenerationHistory',
    NOTIFICATION_SETTINGS: 'notificationSettings_v3',
    ONBOARDING_COMPLETED: 'onboardingCompleted',
    USER_NAME: 'userName',
    THEME_PREF: 'themePref',
    BILDIRIMLER: 'bildirimler',
    LAST_DRAWS_CACHE: 'lastDrawsCache',
    /** Bugün Geçmiş'i açılmış kupon ID'leri ({ date, couponIds }) — userId ile birleştirilir. */
    VIEWED_HISTORY_TODAY: 'viewedHistoryToday',
    /**
     * Feature kota cache öneki. Tam anahtar: `featureQuotaCache:{feature}:{userId}`
     * Değer: JSON `{ day: YYYY-MM-DD, used: number }`.
     */
    FEATURE_QUOTA_CACHE_PREFIX: 'featureQuotaCache',
    /**
     * Sunucudaki (app_config) günlük ücretsiz hak sınırlarının son bilinen hali.
     * Değer: JSON `{ filtered_coupon: number, report: number, lota: number }`.
     */
    FEATURE_DAILY_LIMITS_CACHE: 'featureDailyLimitsCache',
    /**
     * Sunucudaki Pro durumunun (is_pro) son başarılı okuması. Tam anahtar:
     * `serverProCache:{userId}`. Değer: JSON `{ isPro: boolean, at: number }`.
     */
    SERVER_PRO_CACHE_PREFIX: 'serverProCache',
    /** Ölçüm: telefonda üretilen rastgele kurulum kimliği (hesaba bağlı değil). */
    ANALYTICS_INSTALL_ID: 'analyticsInstallId',
    /** Ölçüm: gönderilmeyi bekleyen olaylar (JSON dizi). */
    ANALYTICS_QUEUE: 'analyticsQueue',
    /** Kolonlarım'daki misafir "hesap oluştur" kartı kapatıldı mı ('1'). */
    GUEST_ACCOUNT_CARD_DISMISSED: 'guestAccountCardDismissed',
  } as const;