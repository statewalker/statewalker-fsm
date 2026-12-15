// The examples tests' form filler (example-forms.ts) against a card whose fields render late, as a
// request card does while React mounts it (statewalker/statewalker-fsm#308).
import { type Browser, expect, type Page } from "playwright/test";
import { afterAll, beforeAll, beforeEach, describe, inject, it } from "vitest";
import { fillRequest } from "./example-forms.ts";
import { connectBrowser } from "./shared-browser.ts";

let browser: Browser;
let page: Page;

beforeAll(async () => {
  browser = await connectBrowser(inject("browserEndpoint"));
});

afterAll(async () => {
  await browser?.close();
});

beforeEach(async () => {
  page = await (await browser.newContext()).newPage();
});

/** A request card whose `fields` render 150 ms after its Submit button, as React mounts them. */
async function lateCard(fields: string) {
  await page.setContent(`
    <section class="sw-surface" data-surface="s">
      <form id="f"></form>
      <button type="button" onclick="this.closest('section').dataset.sent =
        [...new FormData(document.querySelector('#f')).values()].join()">Submit</button>
    </section>
    <script>setTimeout(() => { document.querySelector('#f').innerHTML = ${JSON.stringify(fields)}; }, 150);</script>`);
  return page.locator("section.sw-surface");
}

describe("fillRequest", () => {
  it("waits for a choice's radio buttons before choosing", async () => {
    // The fieldset is labelled "Choice" before its radios are in: deciding on what was rendered
    // at once took it for a text field and filled the fieldset (#308).
    await page.setContent(`
      <section class="sw-surface" data-surface="s">
        <form id="f"><fieldset role="radiogroup" aria-label="Choice" id="g"></fieldset></form>
        <button type="button" onclick="this.closest('section').dataset.sent =
          [...new FormData(document.querySelector('#f')).values()].join()">Submit</button>
      </section>
      <script>setTimeout(() => {
        document.querySelector('#g').innerHTML =
          '<label><input type="radio" name="choice" value="a">A</label>' +
          '<label><input type="radio" name="choice" value="b">B</label>';
      }, 150);</script>`);
    const card = page.locator("section.sw-surface");
    await fillRequest(
      card,
      { action: "accept", value: { choice: "b" } },
      new Map([["choice", "Choice"]]),
    );
    await expect(card).toHaveAttribute("data-sent", "b");
  });

  it("waits for a text field that renders late", async () => {
    const card = await lateCard(`<label for="n">Name</label><input id="n" name="name">`);
    await fillRequest(
      card,
      { action: "accept", value: { name: "Ann" } },
      new Map([["name", "Name"]]),
    );
    await expect(card).toHaveAttribute("data-sent", "Ann");
  });
});
