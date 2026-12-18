export class Env {
  static readonly instance = new Env(Bun.env);

  readonly dbFileName: string;
  readonly telegramBotToken: string;
  readonly telegramChatId: string;
  readonly googleApiClientId: string;
  readonly googleApiClientSecret: string;
  readonly googleCloudProjectId: string;
  readonly billingCycleClosingDate: number;

  private constructor(env: Record<string, string | undefined>) {
    if (!env.DB_FILE_NAME) {
      throw new Error('Missing DB_FILE_NAME environment variable.');
    }

    if (!env.TELEGRAM_BOT_TOKEN) {
      throw new Error('Missing TELEGRAM_BOT_TOKEN environment variable.');
    }

    if (!env.TELEGRAM_CHAT_ID) {
      throw new Error('Missing TELEGRAM_CHAT_ID environment variable.');
    }

    if (!env.GOOGLE_API_CLIENT_ID) {
      throw new Error('Missing GOOGLE_API_CLIENT_ID environment variable.');
    }

    if (!env.GOOGLE_API_CLIENT_SECRET) {
      throw new Error('Missing GOOGLE_API_CLIENT_SECRET environment variable.');
    }

    if (!env.GOOGLE_CLOUD_PROJECT_ID) {
      throw new Error('Missing GOOGLE_CLOUD_PROJECT_ID environment variable.');
    }

    if (!env.BILLING_CYCLE_CLOSING_DATE) {
      throw new Error('Missing BILLING_CYCLE_CLOSING_DATE environment variable.');
    }

    const billingCycleClosingDate = Number(env.BILLING_CYCLE_CLOSING_DATE);
    if (!Number.isInteger(billingCycleClosingDate) || billingCycleClosingDate < 1 || billingCycleClosingDate > 31) {
      throw new Error('BILLING_CYCLE_CLOSING_DATE must be an integer from 1 to 31.');
    }

    this.dbFileName = env.DB_FILE_NAME;
    this.telegramBotToken = env.TELEGRAM_BOT_TOKEN;
    this.telegramChatId = env.TELEGRAM_CHAT_ID;
    this.googleApiClientId = env.GOOGLE_API_CLIENT_ID;
    this.googleApiClientSecret = env.GOOGLE_API_CLIENT_SECRET;
    this.googleCloudProjectId = env.GOOGLE_CLOUD_PROJECT_ID;
    this.billingCycleClosingDate = billingCycleClosingDate;
  }
}
