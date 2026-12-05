import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

const password = process.env.SPESE_PASSWORD ?? readFileSync(new URL("../../data/.dev-password", import.meta.url), "utf8").trim();

test("login porta alla panoramica, esci torna al login", async ({ page }) => {
  await page.goto("/movimenti");
  await expect(page).toHaveURL(/\/login\?da=%2Fmovimenti/);
  await page.getByLabel("Password").fill("sbagliata");
  await page.getByRole("button", { name: "Entra" }).click();
  await expect(page.getByText("Password errata")).toBeVisible();
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Entra" }).click();
  await expect(page).toHaveURL("/movimenti");
  await page.getByRole("link", { name: "Panoramica", exact: true }).first().click();
  await expect(page.getByRole("heading", { name: "Panoramica", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Esci" }).first().click();
  await expect(page).toHaveURL(/\/login/);
});
