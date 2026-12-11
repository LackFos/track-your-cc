import type { GmailMessagePart } from '@/services/google-api-service';

export function extractAmount(message: string): number | null {
  const pattern = /(?:Total Payment|Total Bayar|Sejumlah).*?(?:IDR|RP)\s*(?<amount>\d{1,3}(?:[,.]\d{3})*(?<cents>[,.]\d{2})?)(?!\d)/is;
  const matched = message.match(pattern);

  const amount = matched?.groups?.amount;
  if (!amount) return null;

  const normalized = Number(amount.replace(/[,.]/g, ''));

  const hasCent = matched?.groups?.cents;
  return hasCent ? normalized : Number(normalized + '00');
}

export function recursiveDecode(part: GmailMessagePart): string {
  let message = part.body?.data ? decodeBase64(part.body.data) : '';

  for (const p of part.parts ?? []) {
    message += recursiveDecode(p);
  }

  return message;
}

function decodeBase64(data: string): string {
  const bytes = Buffer.from(data, 'base64');
  return bytes.toString('utf8');
}
