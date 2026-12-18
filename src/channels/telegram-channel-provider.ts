import { ChannelProvider } from '@/channels/channel-provider';
import { Env } from '@/env';
import { Bot } from 'grammy';

export class TelegramChannelProvider extends ChannelProvider {
  private readonly bot: Bot;

  constructor() {
    super();

    this.bot = new Bot(Env.instance.telegramBotToken);
  }

  async sendMessage(message: string): Promise<void> {
    await this.bot.api.sendMessage(Env.instance.telegramChatId, message);
  }

  run() {
    this.commandListeners.forEach((callback, command) => {
      this.bot.command(command, callback);
    });

    this.bot.start();
  }
}
