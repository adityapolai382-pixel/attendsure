import 'server-only';
import type { Executor } from './db';
import { outbox } from './db/schema';
import { maskEmail, maskPhone } from './crypto';
import { randomId } from '@/lib/protocol';

/**
 * Outgoing messages. Real providers (an email API for sign-in codes, an SMS gateway for
 * guardian summaries) plug in here; they need API keys, so until those are configured every
 * message is written to the `outbox` table and the server log instead of being sent.
 */
export interface Notifier {
  email(to: string, subject: string, text: string): Promise<void>;
  sms(to: string, text: string): Promise<void>;
}

export function devNotifier(db: Executor): Notifier {
  return {
    async email(to, subject, text) {
      await db.insert(outbox).values({ id: `msg_${randomId(12)}`, channel: 'email', toMasked: maskEmail(to), body: `${subject}\n\n${text}` });
    },
    async sms(to, text) {
      await db.insert(outbox).values({ id: `msg_${randomId(12)}`, channel: 'sms', toMasked: maskPhone(to), body: text });
    },
  };
}

export function notifier(db: Executor): Notifier {
  // Provider selection goes here once EMAIL_PROVIDER / SMS_PROVIDER credentials exist.
  return devNotifier(db);
}
