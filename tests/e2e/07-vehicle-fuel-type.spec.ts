import { test, expect, Page } from '@playwright/test';
import { Client } from 'pg';

test.use({ viewport: { width: 390, height: 844 } });

const DATABASE_URL = process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/carburapp';

async function withDb<T>(fn: (client: Client) => Promise<T>): Promise<T> {
  const client = new Client({ connectionString: DATABASE_URL });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
}

async function openFuelForm(page: Page, { reload = true }: { reload?: boolean } = {}) {
  if (reload) {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  }

  const addTab = page.getByRole('button', { name: 'Aggiungi', exact: true });
  await expect(addTab).toBeVisible({ timeout: 10000 });
  await addTab.click();

  await expect(page.getByRole('heading', { name: 'Aggiungi spesa' })).toBeVisible({ timeout: 5000 });
  await page.getByTestId('sheet-add-fuel').getByRole('button', { name: /Carburante/ }).click();
  await expect(page.getByText('Tipo carburante')).toBeVisible({ timeout: 5000 });
}

async function selectVehicleByPlate(page: Page, plate: string) {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  const alreadySelected = await page.locator('button').filter({ hasText: plate }).count();
  if (!alreadySelected) {
    await page.locator('button').filter({ hasText: /[A-Z]{2}[A-Z0-9]{3}[A-Z]{2}/ }).first().click();
    await page.evaluate((p) => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes(p));
      (btn as HTMLButtonElement | undefined)?.click();
    }, plate);
    await page.waitForLoadState('networkidle');
  }
}

test.describe('Vehicle fuel type', () => {
  test('add vehicle form shows the fuel type selector', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: 'Impostazioni' }).click();
    await page.getByText('Aggiungi veicolo').click();

    await expect(page.getByText('Nuovo veicolo')).toBeVisible({ timeout: 5000 });
    await expect(page.getByText('Tipo carburante')).toBeVisible();
    await expect(page.getByTestId('fuel-type-benzina')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('fuel-type-diesel')).toBeVisible();
  });

  test('fuel chips use Italian pump colors and keep diesel readable in both themes', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const html = page.locator('html');
    if (await html.getAttribute('data-theme') !== 'notte') {
      await page.getByRole('button', { name: 'Cambia tema' }).click();
    }
    await expect(html).toHaveAttribute('data-theme', 'notte');

    await page.getByRole('button', { name: 'Impostazioni' }).click();
    await page.getByText('Aggiungi veicolo').click();
    await expect(page.getByText('Nuovo veicolo')).toBeVisible({ timeout: 5000 });

    const benzina = page.getByTestId('fuel-type-benzina');
    const diesel = page.getByTestId('fuel-type-diesel');
    const gpl = page.getByTestId('fuel-type-gpl');

    await expect(benzina).toHaveCSS('background-color', 'rgb(21, 128, 61)');
    await diesel.click();
    await expect(diesel).toHaveCSS('background-color', 'rgb(42, 47, 56)');
    await expect(diesel).toHaveCSS('border-top-color', 'rgb(209, 213, 219)');
    await gpl.click();
    await expect(gpl).toHaveCSS('background-color', 'rgb(234, 88, 12)');

    await page.getByRole('button', { name: '← Indietro' }).click();
    await page.getByTestId('settings-sheet').getByRole('button', { name: 'Chiudi' }).click();
    await page.getByRole('button', { name: 'Cambia tema' }).click();
    await expect(html).toHaveAttribute('data-theme', 'giorno');

    await page.getByRole('button', { name: 'Impostazioni' }).click();
    await page.getByText('Aggiungi veicolo').click();
    await expect(page.getByText('Nuovo veicolo')).toBeVisible({ timeout: 5000 });
    await page.getByTestId('fuel-type-diesel').click();
    await expect(page.getByTestId('fuel-type-diesel')).toHaveCSS('background-color', 'rgb(42, 47, 56)');
    await expect(page.getByTestId('fuel-type-diesel')).toHaveCSS('color', 'rgb(249, 250, 251)');
  });

  test('adding a vehicle stores the selected fuel type and shows it in settings', async ({ page }) => {
    const plate = `FT${Math.random().toString(36).slice(2, 5).toUpperCase()}DS`;
    const name = `Golf TDI ${plate}`;

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: 'Impostazioni' }).click();
    await page.getByText('Aggiungi veicolo').click();
    await expect(page.getByText('Nuovo veicolo')).toBeVisible({ timeout: 5000 });

    await page.getByPlaceholder('es. Panda 1.2, Golf TDI…').fill(name);
    await page.getByPlaceholder('es. AB123CD').fill(plate);
    await page.getByPlaceholder(String(new Date().getFullYear())).fill('2018');
    await page.getByTestId('fuel-type-diesel').click();
    await page.getByRole('button', { name: 'Aggiungi veicolo' }).click();

    await expect(page.getByText('Impostazioni').first()).toBeVisible({ timeout: 5000 });
    await expect(page.getByTestId('settings-sheet').getByText(name)).toBeVisible();
    await expect(page.getByTestId('settings-sheet').getByText(`${plate} · 2018 · Diesel`)).toBeVisible();
  });

  test('editing a vehicle can change its fuel type', async ({ page, request }) => {
    const plate = `ED${Math.random().toString(36).slice(2, 5).toUpperCase()}IT`;
    const name = `Edit Fuel Car ${plate}`;
    const created = await request.post('/api/vehicles', {
      data: { name, plate, year: 2020, fuelType: 'benzina' },
    });
    expect(created.ok()).toBeTruthy();

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: 'Impostazioni' }).click();
    await expect(page.getByTestId('settings-sheet').getByText(name)).toBeVisible({ timeout: 5000 });

    await page.getByTestId('settings-sheet').getByText(name).locator('xpath=ancestor::div[2]').getByRole('button', { name: 'Modifica' }).click();
    await expect(page.getByText('Modifica veicolo')).toBeVisible({ timeout: 5000 });
    await page.getByTestId('fuel-type-gpl').click();
    await page.getByRole('button', { name: 'Salva modifiche' }).click();

    await expect(page.getByText('Impostazioni').first()).toBeVisible({ timeout: 5000 });
    await expect(page.getByText(`${plate} · 2020 · GPL`)).toBeVisible();
  });

  test('fuel expense form preselects the vehicle fuel type and still allows changing it', async ({ page, request }) => {
    const plate = `PR${Math.random().toString(36).slice(2, 5).toUpperCase()}SL`;
    const created = await request.post('/api/vehicles', {
      data: { name: `Preselect Car ${plate}`, plate, year: 2021, fuelType: 'diesel' },
    });
    expect(created.ok()).toBeTruthy();

    await selectVehicleByPlate(page, plate);
    await expect(page.locator('button').filter({ hasText: plate }).first()).toBeVisible({ timeout: 5000 });
    await openFuelForm(page, { reload: false });

    await expect(page.getByTestId('sheet-add-fuel').getByTestId('fuel-type-diesel')).toHaveAttribute('aria-pressed', 'true');
    await page.getByTestId('sheet-add-fuel').getByTestId('fuel-type-gpl').click();
    await expect(page.getByTestId('sheet-add-fuel').getByTestId('fuel-type-gpl')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('sheet-add-fuel').getByTestId('fuel-type-diesel')).toHaveAttribute('aria-pressed', 'false');
  });

  test('existing vehicle without fuel type is inferred from the latest carburante expense', async ({ page, request }) => {
    const me = await request.get('/api/auth/me');
    expect(me.ok()).toBeTruthy();
    const meData = await me.json();
    const userId = meData.data?.id as string;
    expect(userId).toBeTruthy();

    const plate = `IN${Math.random().toString(36).slice(2, 5).toUpperCase()}FR`;
    const vehicleId = await withDb(async (client) => {
      const vehicle = await client.query(
        `INSERT INTO "Vehicle" (id, "userId", name, plate, year, "fuelType", "createdAt")
         VALUES ($1, $2, $3, $4, $5, NULL, NOW())
         RETURNING id`,
        [`inf-${Date.now()}`, userId, `Infer Fuel Car ${plate}`, plate, 2017],
      );
      const id = vehicle.rows[0].id as string;
      await client.query(
        `INSERT INTO "Expense" (id, "vehicleId", date, "expenseType", "fuelType", liters, total, odometer, "isFull", "createdAt")
         VALUES ($1, $2, $3, 'carburante', 'benzina', 30, 50, 10000, true, NOW())`,
        [`inf-exp-old-${Date.now()}`, id, '2024-01-10'],
      );
      await client.query(
        `INSERT INTO "Expense" (id, "vehicleId", date, "expenseType", "fuelType", liters, total, odometer, "isFull", "createdAt")
         VALUES ($1, $2, $3, 'carburante', 'metano', 12, 20, 11000, true, NOW())`,
        [`inf-exp-new-${Date.now()}`, id, '2024-06-15'],
      );
      return id;
    });

    const vehiclesRes = await request.get('/api/vehicles');
    expect(vehiclesRes.ok()).toBeTruthy();
    const vehicles = await vehiclesRes.json();
    const inferred = vehicles.find((v: { id: string }) => v.id === vehicleId);
    expect(inferred?.fuelType).toBe('metano');

    await selectVehicleByPlate(page, plate);
    await expect(page.locator('button').filter({ hasText: plate }).first()).toBeVisible({ timeout: 5000 });
    await openFuelForm(page, { reload: false });
    await expect(page.getByTestId('sheet-add-fuel').getByTestId('fuel-type-metano')).toHaveAttribute('aria-pressed', 'true');
  });

  test('existing vehicle with no fuel expenses keeps fuel type unset and defaults the expense form to benzina', async ({ page, request }) => {
    const me = await request.get('/api/auth/me');
    const meData = await me.json();
    const userId = meData.data?.id as string;

    const plate = `NO${Math.random().toString(36).slice(2, 5).toUpperCase()}EX`;
    const vehicleId = await withDb(async (client) => {
      const vehicle = await client.query(
        `INSERT INTO "Vehicle" (id, "userId", name, plate, year, "fuelType", "createdAt")
         VALUES ($1, $2, $3, $4, $5, NULL, NOW())
         RETURNING id`,
        [`nofuel-${Date.now()}`, userId, `No Fuel Car ${plate}`, plate, 2016],
      );
      return vehicle.rows[0].id as string;
    });

    const vehiclesRes = await request.get('/api/vehicles');
    const vehicles = await vehiclesRes.json();
    const unresolved = vehicles.find((v: { id: string }) => v.id === vehicleId);
    expect(unresolved?.fuelType ?? null).toBeNull();

    await selectVehicleByPlate(page, plate);
    await expect(page.locator('button').filter({ hasText: plate }).first()).toBeVisible({ timeout: 5000 });
    await openFuelForm(page, { reload: false });
    await expect(page.getByTestId('sheet-add-fuel').getByTestId('fuel-type-benzina')).toHaveAttribute('aria-pressed', 'true');
  });
});
