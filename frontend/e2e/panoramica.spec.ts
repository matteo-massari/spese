import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

const password = process.env.SPESE_PASSWORD ?? readFileSync(new URL("../../data/.dev-password", import.meta.url), "utf8").trim();

async function entra(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Entra" }).click();
  await expect(page).toHaveURL("/");
}

// Mese precedente a oggi, calcolato: nessun mese scritto a mano.
const d = new Date();
const precedente = new Date(d.getFullYear(), d.getMonth() - 1, 1).toLocaleDateString("it-IT", { month: "long", year: "numeric" });

test("cambio mese con le frecce: selettore e intestazione restano montati, nessuno skeleton", async ({ page }) => {
  await entra(page);
  await expect(page.getByText("Budget per categoria")).toBeVisible();
  const selettore = page.getByRole("combobox", { name: "Mese" });
  await selettore.evaluate((e: { setAttribute(k: string, v: string): void }) => e.setAttribute("data-marca", "si"));
  await expect(selettore).toHaveAttribute("data-marca", "si");
  await page.getByRole("button", { name: "Mese precedente" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("p", { hasText: new RegExp(`^${precedente}$`) })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Mese" })).toHaveAttribute("data-marca", "si");
  await expect(page.getByText("Budget per categoria")).toBeVisible();
});

test("se le impostazioni falliscono compare l'errore con Riprova", async ({ page }) => {
  await page.route("**/api/impostazioni", (r) => r.abort());
  await entra(page);
  await expect(page.getByText("Non riesco a caricare il mese")).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole("button", { name: "Riprova" })).toBeVisible();
});
