export abstract class ChannelProvider {
  protected commandListeners: Map<string, () => Promise<void>> = new Map();

  command(command: string, callback: () => Promise<void>): void {
    this.commandListeners.set(command, callback);
  }

  abstract sendMessage(message: string): Promise<void>;
  abstract run(): void;
}
