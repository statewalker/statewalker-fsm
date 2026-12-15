// The page's themes (statewalker/statewalker-fsm#363): light and dark from the same tokens, dark
// as the `.dark` class on <html>, following the system's colour scheme unless the person picks one
// in the header's Theme select. Shared by the explorer's and the debugger's end-to-end tests.
import { expect, type Page } from "playwright/test";

/** The page's background and text colours, as the browser computes them from the tokens. */
export const colours = (page: Page) =>
  page.evaluate(() => {
    const style = getComputedStyle(document.body);
    return { background: style.backgroundColor, text: style.color };
  });

const LIGHT = { background: "oklch(1 0 0)", text: "oklch(0.145 0 0)" };
const DARK = { background: "oklch(0.145 0 0)", text: "oklch(0.985 0 0)" };
const html = (page: Page) => page.locator("html");

/** In a light colour scheme: no `.dark`, the light tokens. */
export async function expectLightTheme(page: Page) {
  await page.emulateMedia({ colorScheme: "light" });
  await page.reload();
  await expect(html(page)).not.toHaveClass(/(^|\s)dark(\s|$)/);
  expect(await colours(page)).toEqual(LIGHT);
}

/** In a dark colour scheme: `.dark`, the dark tokens; the light pick overrides it, after a reload
 * too, and the system pick follows the scheme again. */
export async function expectDarkTheme(page: Page) {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.reload();
  await expect(html(page)).toHaveClass(/(^|\s)dark(\s|$)/);
  expect(await colours(page)).toEqual(DARK);
  const theme = page.getByRole("combobox", { name: "Theme" });
  await theme.selectOption("light");
  await expect(html(page)).not.toHaveClass(/(^|\s)dark(\s|$)/);
  expect(await colours(page)).toEqual(LIGHT);
  await page.reload();
  await expect(html(page)).not.toHaveClass(/(^|\s)dark(\s|$)/);
  await page.getByRole("combobox", { name: "Theme" }).selectOption("system");
  await expect(html(page)).toHaveClass(/(^|\s)dark(\s|$)/);
}
