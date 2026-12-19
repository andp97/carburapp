import { test, expect, Page } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 } });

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

async function createVehicle(request: Page['request'], plate: string, name: string) {
  const created = await request.post('/api/vehicles', {
    data: { name, plate, year: 2021 },
  });
  expect(created.ok()).toBeTruthy();
  return created.json() as Promise<{ id: string }>;
}

async function addRefuel(
  request: Page['request'],
  vehicleId: string,
  fuelType: string,
  date: string,
  odometer: number,
) {
  const created = await request.post('/api/expenses', {
    data: {
      vehicleId,
      expenseType: 'carburante',
      fuelType,
      liters: 30,
      total: 50,
      odometer,
      isFull: true,
      date,
    },
  });
  expect(created.ok()).toBeTruthy();
}

test.describe('Fuel type preselection', () => {
  test('add vehicle form has no fuel type selector', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: 'Impostazioni' }).click();
    await page.getByText('Aggiungi veicolo').click();

    await expect(page.getByText('Nuovo veicolo')).toBeVisible({ timeout: 5000 });
    await expect(page.getByText('Tipo carburante')).toHaveCount(0);
    await expect(page.getByTestId('fuel-type-benzina')).toHaveCount(0);
  });

  test('fuel chips use Italian pump colors and keep diesel readable in both themes', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const html = page.locator('html');
    if (await html.getAttribute('data-theme') !== 'notte') {
      await page.getByRole('button', { name: 'Cambia tema' }).click();
    }
    await expect(html).toHaveAttribute('data-theme', 'notte');

    await openFuelForm(page, { reload: false });

    const sheet = page.getByTestId('sheet-add-fuel');
    const benzina = sheet.getByTestId('fuel-type-benzina');
    const diesel = sheet.getByTestId('fuel-type-diesel');
    const gpl = sheet.getByTestId('fuel-type-gpl');

    await expect(benzina).toHaveCSS('background-color', 'rgb(21, 128, 61)');
    await diesel.click();
    await expect(diesel).toHaveCSS('background-color', 'rgb(42, 47, 56)');
    await expect(diesel).toHaveCSS('border-top-color', 'rgb(209, 213, 219)');
    await gpl.click();
    await expect(gpl).toHaveCSS('background-color', 'rgb(234, 88, 12)');

    await sheet.getByRole('button', { name: 'Chiudi' }).click();
    await page.getByRole('button', { name: 'Cambia tema' }).click();
    await expect(html).toHaveAttribute('data-theme', 'giorno');

    await openFuelForm(page, { reload: false });
    await page.getByTestId('sheet-add-fuel').getByTestId('fuel-type-diesel').click();
    await expect(page.getByTestId('sheet-add-fuel').getByTestId('fuel-type-diesel')).toHaveCSS('background-color', 'rgb(42, 47, 56)');
    await expect(page.getByTestId('sheet-add-fuel').getByTestId('fuel-type-diesel')).toHaveCSS('color', 'rgb(249, 250, 251)');
  });

  test('refuel form preselects the last fuel type for that vehicle and still allows changing it', async ({ page, request }) => {
    const plate = `PR${Math.random().toString(36).slice(2, 5).toUpperCase()}SL`;
    const vehicle = await createVehicle(request, plate, `Preselect Car ${plate}`);
    await addRefuel(request, vehicle.id, 'benzina', '2024-01-10', 10000);
    await addRefuel(request, vehicle.id, 'diesel', '2024-06-15', 11000);

    await selectVehicleByPlate(page, plate);
    await expect(page.locator('button').filter({ hasText: plate }).first()).toBeVisible({ timeout: 5000 });
    await openFuelForm(page, { reload: false });

    const sheet = page.getByTestId('sheet-add-fuel');
    await expect(sheet.getByTestId('fuel-type-diesel')).toHaveAttribute('aria-pressed', 'true');
    await sheet.getByTestId('fuel-type-gpl').click();
    await expect(sheet.getByTestId('fuel-type-gpl')).toHaveAttribute('aria-pressed', 'true');
    await expect(sheet.getByTestId('fuel-type-diesel')).toHaveAttribute('aria-pressed', 'false');
  });

  test('one vehicle last fuel type does not preselect another vehicle', async ({ page, request }) => {
    const dieselPlate = `DA${Math.random().toString(36).slice(2, 5).toUpperCase()}DS`;
    const gplPlate = `GP${Math.random().toString(36).slice(2, 5).toUpperCase()}PL`;
    const dieselVehicle = await createVehicle(request, dieselPlate, `Diesel Car ${dieselPlate}`);
    const gplVehicle = await createVehicle(request, gplPlate, `GPL Car ${gplPlate}`);
    await addRefuel(request, dieselVehicle.id, 'diesel', '2024-05-01', 20000);
    await addRefuel(request, gplVehicle.id, 'gpl', '2024-05-02', 30000);

    await selectVehicleByPlate(page, dieselPlate);
    await expect(page.locator('button').filter({ hasText: dieselPlate }).first()).toBeVisible({ timeout: 5000 });
    await openFuelForm(page, { reload: false });
    await expect(page.getByTestId('sheet-add-fuel').getByTestId('fuel-type-diesel')).toHaveAttribute('aria-pressed', 'true');
    await page.getByTestId('sheet-add-fuel').getByRole('button', { name: 'Chiudi' }).click();

    await selectVehicleByPlate(page, gplPlate);
    await expect(page.locator('button').filter({ hasText: gplPlate }).first()).toBeVisible({ timeout: 5000 });
    await openFuelForm(page, { reload: false });
    await expect(page.getByTestId('sheet-add-fuel').getByTestId('fuel-type-gpl')).toHaveAttribute('aria-pressed', 'true');
  });

  test('vehicle with no refuel expenses defaults the form to benzina', async ({ page, request }) => {
    const plate = `NO${Math.random().toString(36).slice(2, 5).toUpperCase()}EX`;
    await createVehicle(request, plate, `No Fuel Car ${plate}`);

    await selectVehicleByPlate(page, plate);
    await expect(page.locator('button').filter({ hasText: plate }).first()).toBeVisible({ timeout: 5000 });
    await openFuelForm(page, { reload: false });
    await expect(page.getByTestId('sheet-add-fuel').getByTestId('fuel-type-benzina')).toHaveAttribute('aria-pressed', 'true');
  });
});
