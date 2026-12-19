# Fuel Entry at the Pump Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a driver log a fill by typing total and price per litre (or kWh), with litres calculated in the add-fill panel and saved the way the app already saves them.

**Architecture:** Pure helpers in `lib/utils.ts` compute litres from total ÷ price and price from total ÷ litres. `SheetAddFuel` opens in pump mode, shows calculated litres read-only, and can switch to the existing total + litres pair. The POST body stays `{ liters, total, ... }`; the API, schema, history, dashboard, and statistics are unchanged.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-19-fuel-pump-entry-design.md`

## Global Constraints

- The fuel form opens in pump mode: **Totale (€)** and **Prezzo al litro** (or **Prezzo al kWh** for electric).
- Litres (or kWh) are calculated as total ÷ price, shown read-only, and saved.
- One control, **Usa i litri**, switches to the current pair: total and litres, with price derived as today.
- Switching keeps the total and carries the calculated litres across so they can be corrected.
- Electric uses the same pattern with kWh.
- Prices accept three decimals. Litres and kWh are stored to two decimals.
- Fuel saves still require litres (or kWh) and odometer.
- UI copy stays Italian.
- Do not store the typed price. Do not change the save API, schema, history, dashboard, or statistics.
- Do not rework the type picker, fuel type, odometer, full tank, station, or notes.
- Number inputs stay `type="number"` and are parsed with the same `parseFloat` path the panel uses today.
- E2E runs against the production server on `:3000` (`pnpm build` then `pnpm test:e2e`). Unit tests: `pnpm exec vitest run tests/unit/utils.test.ts`.

## Review Focus

- Price `0`, empty, or negative: save stays blocked and the panel shows `Compila tutti i campi obbligatori`. Covered in Task 2.
- `50` € at `1.789` €/L shows and saves `27,95 L`. Covered in Task 1 and Task 2.
- The calculated litres line is text, not an editable field. Covered in Task 2.
- Closing and reopening the panel returns to pump mode. Covered in Task 3.
- Choosing **Elettrico** shows **kWh** and **Prezzo al kWh**. Covered in Task 2.

## File Map

| Action | Path | Responsibility |
|--------|------|----------------|
| Modify | `lib/utils.ts` | `parsePositiveDecimal`, `litersFromTotalAndPrice`, `priceFromTotalAndLiters` |
| Modify | `tests/unit/utils.test.ts` | Unit tests for those helpers |
| Modify | `components/SheetAddFuel.tsx` | Pump mode, litres mode, switch, electric labels, save payload |
| Modify | `tests/e2e/02-refuels.spec.ts` | Pump-mode, switch, reset, and electric coverage |

---

### Task 1: Fuel quantity helpers

**Files:**
- Modify: `lib/utils.ts`
- Test: `tests/unit/utils.test.ts`

**Interfaces:**
- Consumes: nothing from later tasks
- Produces:
  - `parsePositiveDecimal(value: string): number | null` — `parseFloat(value)`; `null` if the string is empty or the number is not finite or is `<= 0`
  - `litersFromTotalAndPrice(total: number, pricePerUnit: number): number | null` — `null` if either input is not finite or is `<= 0`; otherwise `Math.round((total / pricePerUnit) * 100) / 100`
  - `priceFromTotalAndLiters(total: number, liters: number): number | null` — `null` if either input is not finite or `liters <= 0` or `total <= 0`; otherwise `total / liters`

- [ ] **Step 1: Write the failing tests**

Add to `tests/unit/utils.test.ts`:

```ts
import {
  parsePositiveDecimal,
  litersFromTotalAndPrice,
  priceFromTotalAndLiters,
} from '../../lib/utils';

describe('parsePositiveDecimal', () => {
  it('parses a dot decimal', () => {
    expect(parsePositiveDecimal('1.789')).toBe(1.789);
  });

  it('returns null for empty, zero, and negative', () => {
    expect(parsePositiveDecimal('')).toBeNull();
    expect(parsePositiveDecimal('0')).toBeNull();
    expect(parsePositiveDecimal('-1')).toBeNull();
  });
});

describe('litersFromTotalAndPrice', () => {
  it('rounds 50 / 1.789 to 27.95', () => {
    expect(litersFromTotalAndPrice(50, 1.789)).toBe(27.95);
  });

  it('returns null when price is zero', () => {
    expect(litersFromTotalAndPrice(50, 0)).toBeNull();
  });
});

describe('priceFromTotalAndLiters', () => {
  it('divides total by liters', () => {
    expect(priceFromTotalAndLiters(50, 27.95)).toBeCloseTo(1.7889, 4);
  });

  it('returns null when liters is zero', () => {
    expect(priceFromTotalAndLiters(50, 0)).toBeNull();
  });
});
```

Keep the existing imports from `../../lib/utils` and add the three new names to that import list.

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm exec vitest run tests/unit/utils.test.ts`

Expected: FAIL because `parsePositiveDecimal`, `litersFromTotalAndPrice`, and `priceFromTotalAndLiters` are not exported.

- [ ] **Step 3: Implement the three helpers in `lib/utils.ts`**

Add the three functions with the signatures in **Produces**. No other behaviour.

- [ ] **Step 4: Run tests to verify they pass**

Run: `pnpm exec vitest run tests/unit/utils.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add lib/utils.ts tests/unit/utils.test.ts
git commit -m "feat: add fuel quantity helpers for pump-mode entry"
```

---

### Task 2: Pump-mode fuel form

**Files:**
- Modify: `components/SheetAddFuel.tsx`
- Test: `tests/e2e/02-refuels.spec.ts`

**Interfaces:**
- Consumes: `parsePositiveDecimal`, `litersFromTotalAndPrice`, `priceFromTotalAndLiters` from Task 1; `formatLiters` from `lib/utils.ts`
- Produces: fuel form defaulting to pump mode; save still POSTs `liters` and `total` to `/api/expenses`

Pump-mode UI, in the existing two-column amount row:

- Left: label **Totale (€)**, input `aria-label="Totale (€)"`, `step="0.01"`
- Right: label **Prezzo al litro** (or **Prezzo al kWh** when `fuelType === 'elettrico'`), input `aria-label` matching that label, `step="0.001"`
- Below: read-only text, not an input. When litres can be calculated, show `{formatLiters(liters)} · calcolato` for liquid fuels, or `{kwh.toFixed(2).replace('.', ',')} kWh · calcolato` for electric. When they cannot, show nothing in that slot.
- Do not render the litres input in pump mode.
- Keep fuel type, odometer, full tank, station, notes, and submit as they are.

State: add `pricePerUnit` string state. Default mode is pump mode (`quantityMode: 'pump' | 'liters'`). On open and on close, reset `quantityMode` to `'pump'` and clear `pricePerUnit`.

Save in pump mode:

- Parse total, price, and odometer with `parsePositiveDecimal` / existing odometer parse.
- `liters = litersFromTotalAndPrice(total, price)`.
- If total, price, litres, or odometer is missing, set `Compila tutti i campi obbligatori` and do not POST.
- POST `liters` as that rounded number. Do not POST the typed price.

Litres mode is Task 3. Until Task 3 lands, the panel may stay in pump mode only; do not add the switch yet.

Give the existing total input `aria-label="Totale (€)"` so tests can find it. The current `Label` is a `div`, so visible text alone is not a reliable accessible name.

- [ ] **Step 1: Write the failing e2e tests**

In `tests/e2e/02-refuels.spec.ts`, keep `openFuelForm`. Add:

```ts
test('fuel form opens in pump mode with total and price per litre', async ({ page }) => {
  await openFuelForm(page);
  const sheet = page.getByTestId('sheet-add-fuel');
  await expect(sheet.getByLabel('Totale (€)')).toBeVisible();
  await expect(sheet.getByLabel('Prezzo al litro')).toBeVisible();
  await expect(sheet.getByLabel('Litri')).toHaveCount(0);
});

test('pump mode shows calculated litres for 50 euro at 1.789', async ({ page }) => {
  await openFuelForm(page);
  const sheet = page.getByTestId('sheet-add-fuel');
  await sheet.getByLabel('Totale (€)').fill('50');
  await sheet.getByLabel('Prezzo al litro').fill('1.789');
  await expect(sheet.getByText('27,95 L · calcolato')).toBeVisible();
  await expect(sheet.locator('input[aria-label="Litri"]')).toHaveCount(0);
});

test('pump mode blocks save when price is missing', async ({ page }) => {
  await openFuelForm(page);
  const sheet = page.getByTestId('sheet-add-fuel');
  await sheet.getByLabel('Totale (€)').fill('50');
  await sheet.getByLabel('Contachilometri (km)').fill('999001');
  await sheet.getByText('Salva rifornimento').click();
  await expect(page.getByText('Compila tutti i campi obbligatori')).toBeVisible();
});

test('pump mode blocks save when price is zero', async ({ page }) => {
  await openFuelForm(page);
  const sheet = page.getByTestId('sheet-add-fuel');
  await sheet.getByLabel('Totale (€)').fill('50');
  await sheet.getByLabel('Prezzo al litro').fill('0');
  await sheet.getByLabel('Contachilometri (km)').fill('999002');
  await sheet.getByText('Salva rifornimento').click();
  await expect(page.getByText('Compila tutti i campi obbligatori')).toBeVisible();
});

test('pump mode blocks save when price is negative', async ({ page }) => {
  await openFuelForm(page);
  const sheet = page.getByTestId('sheet-add-fuel');
  await sheet.getByLabel('Totale (€)').fill('50');
  await sheet.getByLabel('Prezzo al litro').fill('-1');
  await sheet.getByLabel('Contachilometri (km)').fill('999003');
  await sheet.getByText('Salva rifornimento').click();
  await expect(page.getByText('Compila tutti i campi obbligatori')).toBeVisible();
});

test('pump mode saves calculated litres', async ({ page }) => {
  await openFuelForm(page);
  const sheet = page.getByTestId('sheet-add-fuel');
  await sheet.getByLabel('Totale (€)').fill('50');
  await sheet.getByLabel('Prezzo al litro').fill('1.789');
  await sheet.getByLabel('Contachilometri (km)').fill(String(910000 + (Date.now() % 10000)));
  await sheet.getByText('Salva rifornimento').click();
  await expect(sheet).toHaveAttribute('data-open', 'false', { timeout: 5000 });

  await page.getByRole('button', { name: 'Storico' }).click();
  await expect(page.getByText('27,95 L').first()).toBeVisible({ timeout: 5000 });
});

test('electric pump mode uses kWh labels', async ({ page }) => {
  await openFuelForm(page);
  const sheet = page.getByTestId('sheet-add-fuel');
  await sheet.getByRole('button', { name: 'Elettrico' }).click();
  await expect(sheet.getByLabel('Prezzo al kWh')).toBeVisible();
  await sheet.getByLabel('Totale (€)').fill('20');
  await sheet.getByLabel('Prezzo al kWh').fill('0.500');
  await expect(sheet.getByText('40,00 kWh · calcolato')).toBeVisible();
});
```

Also give the odometer input `aria-label="Contachilometri (km)"` in the implementation step so these tests can fill it. Update the existing `'refuel form validates required fields'` test only if pump mode changes what empty submit shows; it should still show `Compila tutti i campi obbligatori`.

- [ ] **Step 2: Run e2e to verify the new tests fail**

Run: `pnpm build && pnpm exec playwright test tests/e2e/02-refuels.spec.ts`

Expected: FAIL — pump-mode labels and calculated litres are not on the form yet. Existing open/close tests may still pass.

- [ ] **Step 3: Implement pump mode in `components/SheetAddFuel.tsx`**

Wire Task 1 helpers. Replace the current total + litres row and the derived price banner with the pump-mode layout above. Keep the rest of the carburante block. Reset pump mode when the panel opens or closes.

- [ ] **Step 4: Run e2e to verify the new tests pass**

Run: `pnpm build && pnpm exec playwright test tests/e2e/02-refuels.spec.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add components/SheetAddFuel.tsx tests/e2e/02-refuels.spec.ts
git commit -m "feat: open fuel entry in pump mode with calculated litres"
```

---

### Task 3: Switch between pump mode and litres mode

**Files:**
- Modify: `components/SheetAddFuel.tsx`
- Test: `tests/e2e/02-refuels.spec.ts`

**Interfaces:**
- Consumes: Task 2 pump-mode state `quantityMode`, `pricePerUnit`, `total`, `liters`; Task 1 helpers
- Produces: **Usa i litri** / **Usa il prezzo** switch; litres mode matching today’s total + litres pair

Switch control: a text button under the quantity row.

- Pump mode button name: **Usa i litri**
- Litres mode button name: **Usa il prezzo**

Leaving pump mode:

- Keep `total`.
- If litres can be calculated, set the litres field to that value with two decimals (`27.95`).
- Set `quantityMode` to `'liters'`.

Litres mode UI:

- Left: **Totale (€)** as today
- Right: label **Litri** or **kWh**, input `aria-label` matching that label, `step="0.01"`
- Derived price banner as today: `Prezzo per litro` / `Prezzo per kWh` and `€` + price to three decimals with a comma. Use `priceFromTotalAndLiters`.
- Save requires total, litres, and odometer, same as today.

Returning to pump mode:

- Keep `total`.
- If total and litres are both positive, set `pricePerUnit` to `priceFromTotalAndLiters` formatted to three decimals (`1.789`).
- Set `quantityMode` to `'pump'`.

Closing the panel resets to pump mode (already required in Task 2; keep it).

- [ ] **Step 1: Write the failing e2e tests**

```ts
test('Usa i litri switches to litres mode and carries calculated litres', async ({ page }) => {
  await openFuelForm(page);
  const sheet = page.getByTestId('sheet-add-fuel');
  await sheet.getByLabel('Totale (€)').fill('50');
  await sheet.getByLabel('Prezzo al litro').fill('1.789');
  await sheet.getByRole('button', { name: 'Usa i litri' }).click();
  await expect(sheet.getByLabel('Litri')).toHaveValue('27.95');
  await expect(sheet.getByLabel('Totale (€)')).toHaveValue('50');
  await expect(sheet.getByText('Prezzo per litro:')).toBeVisible();
});

test('Usa il prezzo returns to pump mode and carries derived price', async ({ page }) => {
  await openFuelForm(page);
  const sheet = page.getByTestId('sheet-add-fuel');
  await sheet.getByRole('button', { name: 'Usa i litri' }).click();
  await sheet.getByLabel('Totale (€)').fill('50');
  await sheet.getByLabel('Litri').fill('27.95');
  await sheet.getByRole('button', { name: 'Usa il prezzo' }).click();
  await expect(sheet.getByLabel('Prezzo al litro')).toBeVisible();
  await expect(sheet.getByText('27,95 L · calcolato')).toBeVisible();
});

test('reopening the fuel form returns to pump mode', async ({ page }) => {
  await openFuelForm(page);
  const sheet = page.getByTestId('sheet-add-fuel');
  await sheet.getByRole('button', { name: 'Usa i litri' }).click();
  await expect(sheet.getByLabel('Litri')).toBeVisible();
  await sheet.getByRole('button', { name: 'Chiudi' }).click();
  await openFuelForm(page);
  await expect(page.getByTestId('sheet-add-fuel').getByLabel('Prezzo al litro')).toBeVisible();
  await expect(page.getByTestId('sheet-add-fuel').getByLabel('Litri')).toHaveCount(0);
});

test('litres mode still saves a fill', async ({ page }) => {
  await openFuelForm(page);
  const sheet = page.getByTestId('sheet-add-fuel');
  await sheet.getByRole('button', { name: 'Usa i litri' }).click();
  await sheet.getByLabel('Totale (€)').fill('40');
  await sheet.getByLabel('Litri').fill('20');
  await sheet.getByLabel('Contachilometri (km)').fill(String(920000 + (Date.now() % 10000)));
  await sheet.getByText('Salva rifornimento').click();
  await expect(sheet).toHaveAttribute('data-open', 'false', { timeout: 5000 });
});
```

- [ ] **Step 2: Run e2e to verify the new tests fail**

Run: `pnpm build && pnpm exec playwright test tests/e2e/02-refuels.spec.ts`

Expected: FAIL — **Usa i litri** is not on the form yet.

- [ ] **Step 3: Implement the mode switch in `components/SheetAddFuel.tsx`**

Add `quantityMode` and the two layouts. Carry values as specified. Litres-mode save uses the litres field; pump-mode save stays as in Task 2.

- [ ] **Step 4: Run unit and e2e tests**

Run: `pnpm exec vitest run tests/unit/utils.test.ts && pnpm build && pnpm exec playwright test tests/e2e/02-refuels.spec.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add components/SheetAddFuel.tsx tests/e2e/02-refuels.spec.ts
git commit -m "feat: switch fuel entry between pump mode and litres"
```

---

## Self-review notes

- Spec goals map to Tasks 2 and 3. Helpers map to Task 1.
- Non-goals are explicit: no API, schema, history, dashboard, statistics, landing, or invite work.
- Reverse switch copy **Usa il prezzo** is a builder call; the spec named only **Usa i litri**.
- `aria-label` on the quantity and odometer inputs is a builder call so Playwright can target fields whose visible labels are currently `div`s.
