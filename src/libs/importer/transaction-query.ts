import type { DateTime } from 'luxon';

export class TransactionQuery {
  constructor(public query: string = '') {}

  target(bank: string) {
    switch (bank) {
      case 'BCA':
        this.query += '(from:bca@bca.co.id "BCA KKI") OR (from:kartukreditbca@bca.co.id subject:"Credit Card Transaction Notification")';
        return this;
      default:
        throw new Error(`Unsupported target: ${bank}`);
    }
  }

  date(date: DateTime) {
    this.query += ` after:${date.toFormat('yyyy/MM/dd')} before:${date.plus({ days: 1 }).toFormat('yyyy/MM/dd')}`;
    return this;
  }

  build(): string {
    return this.query;
  }
}
