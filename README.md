# cypress-sms-florin

Cypress plugin that rents a real UK mobile number from [sms-florin](https://flo-voice1.com/qa) and waits for the SMS verification code. For testing **your own** signup and login flows, on services and accounts you are authorised to test.

Real UK SIM cards on UK networks (not VoIP). You pay per rental (roughly 0.80 to 1.80 EUR); if no code arrives before the rental expires, your balance is refunded automatically. No subscription.

## Install

```bash
npm i -D cypress-sms-florin
export SMS_FLORIN_API_KEY=sf_sandbox   # free sandbox: fake number, code 123456, no account needed
# for real UK numbers, create your own key at https://flo-voice1.com/api-access
```

The key is read in Node (a Cypress task), so it never reaches the browser.

```ts
// cypress.config.ts
import { defineConfig } from "cypress";
import { setupSmsFlorin } from "cypress-sms-florin";

export default defineConfig({
  e2e: { setupNodeEvents(on) { setupSmsFlorin(on); } },
});
```

```ts
// cypress/support/e2e.ts
import { registerSmsFlorinCommands } from "cypress-sms-florin";
registerSmsFlorinCommands();
```

## Use

```ts
it("signup sends an SMS code", () => {
  cy.rentSmsNumber("telegram").then(({ rentalId, phoneNumber }) => {
    cy.visit("https://your-app.example/signup");
    cy.get("[name=phone]").type(phoneNumber);
    cy.contains("button", "Send code").click();
    cy.waitForSmsCode(rentalId).then((code) => cy.get("[name=code]").type(code));
  });
});
```

Each `cy.rentSmsNumber()` debits your balance, so keep real-SIM tests for a small end-to-end check, not every commit.

Links: [QA page](https://flo-voice1.com/qa) · [API access](https://flo-voice1.com/api-access) · [SDK](https://www.npmjs.com/package/sms-florin)
