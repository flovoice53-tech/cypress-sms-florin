/// <reference types="cypress" />
import { SmsFlorinClient } from "sms-florin";

export interface SmsFlorinConfig {
  /** API key; defaults to the SMS_FLORIN_API_KEY environment variable (read in Node, never in the browser). */
  apiKey?: string;
  /** Override the API base URL (self-hosted or local testing). */
  baseUrl?: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      /** Rent a real UK number for a service slug (debits your balance; refunded if no code arrives). */
      rentSmsNumber(service: string): Chainable<{ rentalId: number; phoneNumber: string }>;
      /** Wait for the SMS on a rental and return the first match of `pattern` (default: a 4-8 digit code). */
      waitForSmsCode(rentalId: number, pattern?: RegExp, timeoutMs?: number): Chainable<string>;
    }
  }
}

/** Call from `setupNodeEvents(on)` in cypress.config. Registers the Node-side tasks. */
export function setupSmsFlorin(on: Cypress.PluginEvents, config: SmsFlorinConfig = {}): void {
  const client = () => {
    const apiKey = config.apiKey ?? process.env.SMS_FLORIN_API_KEY;
    if (!apiKey) {
      throw new Error(
        "cypress-sms-florin: set SMS_FLORIN_API_KEY. Create a key at https://flo-voice1.com/api-access",
      );
    }
    return new SmsFlorinClient(apiKey, { baseUrl: config.baseUrl, userAgent: "cypress-sms-florin" });
  };
  on("task", {
    async "smsFlorin:rent"(service: string) {
      const c = client();
      const { rentalId } = await c.rentNumber(service);
      const rental = await c.getRental(rentalId);
      if (!rental.phoneNumber) throw new Error(`cypress-sms-florin: rental ${rentalId} has no phone number yet`);
      return { rentalId, phoneNumber: rental.phoneNumber };
    },
    async "smsFlorin:wait"({ rentalId, timeoutMs }: { rentalId: number; timeoutMs: number }) {
      const sms = await client().waitForSms(rentalId, { timeoutMs });
      return sms.body;
    },
  });
}

/** Call once in your support file (cypress/support/e2e.ts) to add the cy.* commands. */
export function registerSmsFlorinCommands(): void {
  Cypress.Commands.add("rentSmsNumber", (service: string) =>
    cy.task("smsFlorin:rent", service, { timeout: 60_000 }) as Cypress.Chainable<{ rentalId: number; phoneNumber: string }>,
  );
  Cypress.Commands.add("waitForSmsCode", (rentalId: number, pattern: RegExp = /\b\d{4,8}\b/, timeoutMs = 120_000) =>
    (cy.task("smsFlorin:wait", { rentalId, timeoutMs }, { timeout: timeoutMs + 15_000 }) as Cypress.Chainable<string>).then((body) => {
      const m = String(body).match(pattern);
      if (!m) throw new Error(`cypress-sms-florin: no match for ${pattern} in the SMS`);
      return m[0];
    }),
  );
}
