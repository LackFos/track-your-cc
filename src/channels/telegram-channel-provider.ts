import { ChannelProvider } from '@/channels/channel-provider';
import { Bot } from 'grammy';

export class TelegramChannelProvider extends ChannelProvider {
  private readonly bot: Bot;

  constructor() {
    super();

    const token = process.env.TELEGRAM_BOT_TOKEN;

    if (!token) {
      throw new Error('TELEGRAM_BOT_TOKEN environment variable is not set.');
    }

    this.bot = new Bot(token);
  }

  run() {
    this.commandListeners.forEach((callback, command) => {
      this.bot.command(command, callback);
    });

    this.bot.start();
  }
}
