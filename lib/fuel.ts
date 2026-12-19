import { DEFAULT_FUEL_TYPE, FUEL_TYPES, type FuelType } from './types';

export function isFuelType(value: unknown): value is FuelType {
  return typeof value === 'string' && (FUEL_TYPES as string[]).includes(value);
}

export interface FuelExpenseLike {
  expenseType?: string | null;
  fuelType?: string | null;
  date: string | Date;
  createdAt?: string | Date | null;
}

function toTime(value: string | Date | null | undefined): number {
  if (!value) return 0;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
}

/** Most recent carburante expense wins; ties break on createdAt. */
export function inferFuelTypeFromExpenses(expenses: FuelExpenseLike[]): FuelType | null {
  const fuelExpenses = expenses
    .filter((expense) => (expense.expenseType ?? 'carburante') === 'carburante' && isFuelType(expense.fuelType))
    .sort((a, b) => {
      const dateDiff = toTime(b.date) - toTime(a.date);
      if (dateDiff !== 0) return dateDiff;
      return toTime(b.createdAt) - toTime(a.createdAt);
    });

  const latest = fuelExpenses[0]?.fuelType;
  return isFuelType(latest) ? latest : null;
}

/** Fuel type to pre-select when adding a carburante expense. */
export function defaultFuelTypeFromExpenses(expenses: FuelExpenseLike[] = []): FuelType {
  return inferFuelTypeFromExpenses(expenses) ?? DEFAULT_FUEL_TYPE;
}
