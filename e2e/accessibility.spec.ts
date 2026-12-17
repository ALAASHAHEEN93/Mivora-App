import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { chooseKoeln } from "./helpers";

const PAGES = [
  ["welcome", "/de/willkommen"],
  ["home", "/de"],
  ["explore", "/de/entdecken"],
  ["activity", "/de/aktivitaet/familien-yoga-ehrenfeld"],
  ["calendar", "/de/meine-woche"],
  ["sign in", "/de/anmelden"],
  ["arabic home", "/ar"],
  ["about", "/de/ueber"],
  ["for providers", "/de/fuer-anbieter"],
  ["arabic about", "/ar/ueber"],
  ["districts", "/de/stadtteil"],
  ["district", "/de/stadtteil/ehrenfeld"],
  ["holidays", "/de/ferien"],
  ["holiday", "/de/ferien/weihnachtsferien"],
  ["arabic holiday", "/ar/ferien/sommerferien"],
] as const;

for (const [name, path] of PAGES) {
  test(`no serious accessibility problems: ${name}`, async ({ page }) => {
    await chooseKoeln(page);
    await page.goto(path);
    await page.waitForTimeout(1800); // let the launch splash fade out
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length}× e.g. ${v.nodes[0]?.target.join(" ")})`)).toEqual([]);
  });
}

// Provider ids differ between demo data and the database, so reach the page through the activity page.
test("no serious accessibility problems: provider page", async ({ page }) => {
  await chooseKoeln(page);
  await page.goto("/de/aktivitaet/familien-yoga-ehrenfeld");
  await page.waitForTimeout(1800);
  await page.locator('a[href*="/anbieter/"]').first().click();
  await expect(page).toHaveURL(/\/de\/anbieter\//);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length}× e.g. ${v.nodes[0]?.target.join(" ")})`)).toEqual([]);
});
