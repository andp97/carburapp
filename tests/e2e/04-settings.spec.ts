import { test, expect } from '@playwright/test';

test.describe('Settings sheet', () => {
  test('gear icon opens settings sheet', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await page.getByRole('button', { name: 'Impostazioni' }).click();

    await expect(page.getByTestId('settings-sheet')).toHaveAttribute('data-open', 'true', { timeout: 5000 });
    await expect(page.getByText('Impostazioni').first()).toBeVisible();
  });

  test('settings sheet shows all sections', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: 'Impostazioni' }).click();

    await expect(page.getByTestId('settings-sheet')).toHaveAttribute('data-open', 'true', { timeout: 5000 });
    await expect(page.getByText('Veicoli')).toBeVisible();
    await expect(page.getByText('Account', { exact: true })).toBeVisible();
    await expect(page.getByText('Aggiorna app')).toBeVisible();
    await expect(page.getByText('Elimina account')).toBeVisible();
  });

  test('settings sheet closes on X button', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: 'Impostazioni' }).click();
    await expect(page.getByTestId('settings-sheet')).toHaveAttribute('data-open', 'true', { timeout: 5000 });

    await page.getByTestId('settings-sheet').getByRole('button', { name: 'Chiudi' }).click();

    await expect(page.getByTestId('settings-sheet')).toHaveAttribute('data-open', 'false', { timeout: 5000 });
  });

  test('Aggiungi veicolo opens sub-sheet', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: 'Impostazioni' }).click();
    await expect(page.getByTestId('settings-sheet')).toHaveAttribute('data-open', 'true', { timeout: 5000 });

    await page.getByText('Aggiungi veicolo').click();

    await expect(page.getByText('Nuovo veicolo')).toBeVisible({ timeout: 5000 });
    await expect(page.getByPlaceholder('es. Panda 1.2, Golf TDI…')).toBeVisible();
  });

  test('add vehicle form validates empty fields', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: 'Impostazioni' }).click();
    await page.getByText('Aggiungi veicolo').click();
    await expect(page.getByText('Nuovo veicolo')).toBeVisible({ timeout: 5000 });

    await page.getByRole('button', { name: 'Aggiungi veicolo' }).click();

    await expect(page.getByText('Compila tutti i campi')).toBeVisible({ timeout: 5000 });
  });

  test('back button returns to main settings', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: 'Impostazioni' }).click();
    await page.getByText('Aggiungi veicolo').click();
    await expect(page.getByText('Nuovo veicolo')).toBeVisible({ timeout: 5000 });

    await page.getByText('← Indietro').click();

    await expect(page.getByText('Impostazioni').first()).toBeVisible({ timeout: 5000 });
    await expect(page.getByText('Veicoli')).toBeVisible();
  });

  test('editing a vehicle updates name, plate and year', async ({ page, request }) => {
    const plate = `ED${Math.random().toString(36).slice(2, 5).toUpperCase()}IT`;
    const name = `Edit Car ${plate}`;
    const created = await request.post('/api/vehicles', {
      data: { name, plate, year: 2018 },
    });
    expect(created.ok()).toBeTruthy();
    const vehicle = await created.json();
    expect(vehicle.fuelType).toBeUndefined();

    const updatedName = `Updated ${plate}`;
    const updatedPlate = `UP${Math.random().toString(36).slice(2, 5).toUpperCase()}DT`;

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: 'Impostazioni' }).click();
    await expect(page.getByTestId('settings-sheet').getByText(name)).toBeVisible({ timeout: 5000 });

    await page.getByTestId('settings-sheet').getByText(name).locator('xpath=ancestor::div[2]').getByRole('button', { name: 'Modifica' }).click();
    await expect(page.getByText('Modifica veicolo')).toBeVisible({ timeout: 5000 });
    await expect(page.getByText('Tipo carburante')).toHaveCount(0);
    await expect(page.getByTestId('fuel-type-benzina')).toHaveCount(0);

    await page.getByPlaceholder('es. Panda 1.2, Golf TDI…').fill(updatedName);
    await page.getByPlaceholder('es. AB123CD').fill(updatedPlate);
    await page.getByPlaceholder(String(new Date().getFullYear())).fill('2020');
    await page.getByRole('button', { name: 'Salva modifiche' }).click();

    await expect(page.getByText('Impostazioni').first()).toBeVisible({ timeout: 5000 });
    await expect(page.getByTestId('settings-sheet').getByText(updatedName)).toBeVisible();
    await expect(page.getByTestId('settings-sheet').getByText(`${updatedPlate} · 2020`)).toBeVisible();

    const vehiclesRes = await request.get('/api/vehicles');
    expect(vehiclesRes.ok()).toBeTruthy();
    const vehicles = await vehiclesRes.json();
    const saved = vehicles.find((v: { id: string }) => v.id === vehicle.id);
    expect(saved).toMatchObject({ name: updatedName, plate: updatedPlate, year: 2020 });
    expect(saved.fuelType).toBeUndefined();
  });

  test('Modifica email opens sub-sheet', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: 'Impostazioni' }).click();
    await expect(page.getByTestId('settings-sheet')).toHaveAttribute('data-open', 'true', { timeout: 5000 });

    await page.getByTestId('settings-sheet').getByText('Email', { exact: true }).locator('xpath=ancestor::div[1]/following-sibling::span[1]').click();

    await expect(page.getByText('Modifica email')).toBeVisible({ timeout: 5000 });
    await expect(page.getByPlaceholder('nuova@email.it')).toBeVisible();
  });

  test('Cambia password opens sub-sheet', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: 'Impostazioni' }).click();
    await expect(page.getByTestId('settings-sheet')).toHaveAttribute('data-open', 'true', { timeout: 5000 });

    await page.getByText('Cambia').click();

    await expect(page.getByText('Cambia password')).toBeVisible({ timeout: 5000 });
    await expect(page.getByText('Password attuale').first()).toBeVisible();
  });

  test('Elimina account opens sub-sheet with warning', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: 'Impostazioni' }).click();
    await expect(page.getByTestId('settings-sheet')).toHaveAttribute('data-open', 'true', { timeout: 5000 });

    await page.getByText('Elimina account').click();

    await expect(page.getByText('irreversibile')).toBeVisible({ timeout: 5000 });
    await expect(page.getByText('Elimina account definitivamente')).toBeVisible();
  });
});
