import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

const password = process.env.SPESE_PASSWORD ?? readFileSync(new URL("../../data/.dev-password", import.meta.url), "utf8").trim();
const SIGLA = "E2E CONAD";

async function entra(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Entra" }).click();
  await expect(page).toHaveURL("/");
}

// Pulizia via API (stessa sessione del browser): vale anche se il test fallisce a metà.
test.afterEach(async ({ page }) => {
  const d = new Date();
  const mese = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  const r = await page.request.get(`/api/movimenti?mese=${mese}`);
  if (!r.ok()) return;
  for (const m of (await r.json()) as { id: number; descrizione: string }[])
    if (m.descrizione === SIGLA) await page.request.delete(`/api/movimenti/${m.id}`);
});

test("login, panoramica, aggiunta e eliminazione di un movimento", async ({ page }) => {
  await entra(page);
  await expect(page.getByText(/Ti restano|Sei oltre di/)).toBeVisible();

  await page.getByRole("link", { name: "Movimenti", exact: true }).first().click();
  await page.getByRole("button", { name: "Nuovo" }).click();
  await page.getByLabel("Descrizione").fill(SIGLA);
  await page.getByLabel("Importo (€)").fill("1,23");
  await page.getByRole("button", { name: "Aggiungi" }).click();
  const riga = page.getByRole("button", { name: new RegExp(SIGLA) });
  await expect(riga).toBeVisible();
  await expect(riga).toContainText("Spesa");

  await riga.click();
  await page.getByRole("button", { name: "Elimina movimento" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Elimina", exact: true }).click();
  await expect(page.getByRole("button", { name: new RegExp(SIGLA) })).toHaveCount(0);
});

test("nessuno scroll orizzontale a 375×812", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await entra(page);
  for (const [percorso, titolo] of [["/", "Panoramica"], ["/movimenti", "Movimenti"], ["/importa", "Importa"], ["/andamento", "Andamento"], ["/impostazioni", "Impostazioni"]]) {
    await page.goto(percorso);
    await expect(page.getByRole("heading", { name: titolo, exact: true })).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(await page.locator("html").evaluate((e) => e.scrollWidth), percorso).toBeLessThanOrEqual(375);
  }
});

test("a 375×812 l'ultimo movimento non finisce sotto il pulsante +", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await entra(page);
  // il mese con più movimenti: la pagina deve davvero scorrere
  const mesi = (await (await page.request.get("/api/mesi")).json()) as string[];
  let scelto = mesi[0];
  let max = -1;
  for (const m of mesi) {
    const n = ((await (await page.request.get(`/api/movimenti?mese=${m}`)).json()) as unknown[]).length;
    if (n > max) [scelto, max] = [m, n];
  }
  await page.goto(`/movimenti?mese=${scelto}`);
  const ultimo = page.locator("main li").last();
  await expect(ultimo).toBeVisible();
  await page.evaluate("window.scrollTo(0, document.body.scrollHeight)");
  await page.waitForTimeout(300);
  const [a, fab] = [await ultimo.boundingBox(), await page.getByRole("link", { name: "Nuovo movimento" }).boundingBox()];
  expect(a && fab).toBeTruthy();
  const sovrapposti = a!.x < fab!.x + fab!.width && a!.x + a!.width > fab!.x && a!.y < fab!.y + fab!.height && a!.y + a!.height > fab!.y;
  expect(sovrapposti, `ultimo ${JSON.stringify(a)} fab ${JSON.stringify(fab)}`).toBe(false);
});

test("import: un doppione saltato si può aggiungere comunque", async ({ page }) => {
  await entra(page);
  const d = new Date();
  const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const riga = { data: iso, descrizione: SIGLA, tipo: "", importo_cent: -123, categoria: "Spesa" };
  const r = await page.request.post("/api/movimenti", { data: { movimenti: [riga], forza: false } });
  expect(r.ok()).toBeTruthy();
  const csv = `Data;Descrizione;Tipo;Importo (EUR);Categoria\n${iso.split("-").reverse().join("/")};${SIGLA};;-1,23;Spesa\n`;
  await page.goto("/importa");
  await page.locator("#file-csv").setInputFiles({ name: "doppione.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
  await expect(page.getByText("1 doppione saltato:")).toBeVisible();
  await page.getByRole("button", { name: /Aggiungi comunque/ }).click();
  await expect(page.getByText(`Aggiunto: ${SIGLA}`)).toBeVisible();
  await expect(page.getByText("1 doppione saltato:")).toHaveCount(0);
  const tutti = (await (await page.request.get(`/api/movimenti?mese=${iso.slice(0, 7)}`)).json()) as { descrizione: string }[];
  expect(tutti.filter((m) => m.descrizione === SIGLA)).toHaveLength(2);
});
