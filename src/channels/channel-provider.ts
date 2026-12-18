export abstract class ChannelProvider {
  protected commandListeners: Map<string, (ctx: unknown) => void> = new Map();

  command(command: string, callback: (ctx: unknown) => void): void {
    this.commandListeners.set(command, callback);
  }

  abstract sendMessage(message: string): void;
  abstract run(): void;
}
