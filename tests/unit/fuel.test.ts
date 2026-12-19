import { describe, it, expect } from 'vitest';
import {
  defaultFuelTypeForVehicle,
  inferFuelTypeFromExpenses,
  isFuelType,
  resolveVehicleFuelType,
} from '../../lib/fuel';

describe('isFuelType', () => {
  it('accepts known fuel types', () => {
    expect(isFuelType('diesel')).toBe(true);
    expect(isFuelType('elettrico')).toBe(true);
  });

  it('rejects unknown or empty values', () => {
    expect(isFuelType('idrogeno')).toBe(false);
    expect(isFuelType(null)).toBe(false);
    expect(isFuelType(undefined)).toBe(false);
  });
});

describe('inferFuelTypeFromExpenses', () => {
  it('returns the fuel type of the most recent carburante expense', () => {
    const result = inferFuelTypeFromExpenses([
      { expenseType: 'carburante', fuelType: 'benzina', date: '2024-01-10', createdAt: '2024-01-10T10:00:00Z' },
      { expenseType: 'carburante', fuelType: 'diesel', date: '2024-03-02', createdAt: '2024-03-02T10:00:00Z' },
      { expenseType: 'carburante', fuelType: 'gpl', date: '2024-02-01', createdAt: '2024-02-01T10:00:00Z' },
    ]);
    expect(result).toBe('diesel');
  });

  it('breaks ties on the same date using createdAt', () => {
    const result = inferFuelTypeFromExpenses([
      { expenseType: 'carburante', fuelType: 'benzina', date: '2024-03-02', createdAt: '2024-03-02T08:00:00Z' },
      { expenseType: 'carburante', fuelType: 'metano', date: '2024-03-02', createdAt: '2024-03-02T18:00:00Z' },
    ]);
    expect(result).toBe('metano');
  });

  it('ignores non-fuel expenses and invalid fuel types', () => {
    const result = inferFuelTypeFromExpenses([
      { expenseType: 'manutenzione', fuelType: null, date: '2024-04-01' },
      { expenseType: 'altro', fuelType: 'diesel', date: '2024-04-02' },
      { expenseType: 'carburante', fuelType: 'idrogeno', date: '2024-04-03' },
      { expenseType: 'carburante', fuelType: 'gpl', date: '2024-03-01' },
    ]);
    expect(result).toBe('gpl');
  });

  it('returns null when there are no carburante expenses', () => {
    expect(inferFuelTypeFromExpenses([])).toBeNull();
    expect(inferFuelTypeFromExpenses([
      { expenseType: 'manutenzione', fuelType: null, date: '2024-04-01' },
    ])).toBeNull();
  });
});

describe('resolveVehicleFuelType', () => {
  it('prefers an explicitly saved vehicle fuel type', () => {
    const result = resolveVehicleFuelType('elettrico', [
      { expenseType: 'carburante', fuelType: 'diesel', date: '2024-03-02' },
    ]);
    expect(result).toBe('elettrico');
  });

  it('falls back to the latest carburante expense when the vehicle has no saved type', () => {
    const result = resolveVehicleFuelType(null, [
      { expenseType: 'carburante', fuelType: 'benzina', date: '2024-01-10' },
      { expenseType: 'carburante', fuelType: 'diesel', date: '2024-03-02' },
    ]);
    expect(result).toBe('diesel');
  });

  it('returns null when the vehicle has no saved type and no fuel expenses', () => {
    expect(resolveVehicleFuelType(null, [])).toBeNull();
    expect(resolveVehicleFuelType(undefined, [
      { expenseType: 'manutenzione', date: '2024-04-01' },
    ])).toBeNull();
  });
});

describe('defaultFuelTypeForVehicle', () => {
  it('uses the vehicle fuel type when present', () => {
    expect(defaultFuelTypeForVehicle('gpl')).toBe('gpl');
  });

  it('defaults to benzina when the vehicle has no fuel type', () => {
    expect(defaultFuelTypeForVehicle(null)).toBe('benzina');
    expect(defaultFuelTypeForVehicle(undefined)).toBe('benzina');
  });
});
