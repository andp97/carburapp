export interface SessionUser {
  id: string;
  email: string;
}

export type FuelType = 'benzina' | 'diesel' | 'gpl' | 'metano' | 'elettrico';

export interface Vehicle {
  id: string;
  name: string;
  plate: string;
  year: number;
  fuelType?: FuelType | null;
  createdAt: string;
}

export type ExpenseType = 'carburante' | 'manutenzione' | 'altro';

export const EXPENSE_TYPE_LABELS: Record<ExpenseType, string> = {
  carburante: 'Carburante',
  manutenzione: 'Manutenzione',
  altro: 'Altro',
};

export const EXPENSE_TYPE_ICONS: Record<ExpenseType, string> = {
  carburante: 'fuel',
  manutenzione: 'wrench',
  altro: 'document',
};

export interface Expense {
  id: string;
  vehicleId: string;
  date: string;
  expenseType: ExpenseType;
  fuelType?: FuelType | null;
  liters?: number | null;
  total: number;
  odometer?: number | null;
  station?: string | null;
  notes?: string | null;
  isFull: boolean;
  createdAt: string;
}

export interface Deadline {
  id: string;
  vehicleId: string;
  title: string;
  subtitle?: string | null;
  dueDate: string;
  kind: 'assicurazione' | 'bollo' | 'revisione' | 'tagliando' | 'altro';
  amount?: number | null;
  createdAt: string;
}

export interface DashboardData {
  currentMonth: {
    total: number;
    fuel: number;
    maint: number;
    other: number;
  };
  prevMonth: {
    total: number;
  };
  avgConsumption: number | null;
  lastExpense: Expense | null;
  upcomingDeadlines: Deadline[];
}

export type DeadlineKind = 'assicurazione' | 'bollo' | 'revisione' | 'tagliando' | 'altro';
export type ThemeMode = 'notte' | 'giorno';

export const FUEL_TYPES: FuelType[] = ['benzina', 'diesel', 'gpl', 'metano', 'elettrico'];
export const DEFAULT_FUEL_TYPE: FuelType = 'benzina';

export interface ThemeColors {
  bg: string;
  surface: string;
  surfaceHi: string;
  surfaceLo: string;
  border: string;
  borderHi: string;
  text: string;
  textSec: string;
  textTer: string;
  textInv: string;
  scrim?: string;
  ok: string;
  warn: string;
  danger: string;
  info: string;
}

export const DARK_THEME: ThemeColors = {
  bg: '#0B0F17',
  surface: '#131A26',
  surfaceHi: '#1A2332',
  surfaceLo: '#0F1521',
  border: 'rgba(255,255,255,0.06)',
  borderHi: 'rgba(255,255,255,0.10)',
  text: '#F2F4F8',
  textSec: '#9AA3B5',
  textTer: '#5E6678',
  textInv: '#0B0F17',
  scrim: 'rgba(11,15,23,0.96)',
  ok: '#4ADE80',
  warn: '#F4B740',
  danger: '#F87171',
  info: '#6FA8FF',
};

export const LIGHT_THEME: ThemeColors = {
  bg: '#F4F6FA',
  surface: '#FFFFFF',
  surfaceHi: '#ECEFF5',
  surfaceLo: '#F8FAFC',
  border: 'rgba(15,21,33,0.07)',
  borderHi: 'rgba(15,21,33,0.13)',
  text: '#0B0F17',
  textSec: '#5A6478',
  textTer: '#98A0AE',
  textInv: '#FFFFFF',
  ok: '#16A34A',
  warn: '#D97706',
  danger: '#DC2626',
  info: '#2563EB',
};

export const ACCENT = '#FF7A3D';

/**
 * Fill colors modeled on Italian pump nozzles and labels.
 * Colors are not legally standardized; these follow the most cited convention.
 * Diesel is near-black, so markers also use FUEL_BORDERS for contrast on the dark theme.
 */
export const FUEL_COLORS: Record<FuelType, string> = {
  benzina: '#15803D',
  diesel: '#2A2F38',
  gpl: '#EA580C',
  metano: '#1D4ED8',
  elettrico: '#0E7490',
};

/** Label color on a filled fuel chip. Orange GPL needs dark text for contrast. */
export const FUEL_ON_COLORS: Record<FuelType, string> = {
  benzina: '#FFFFFF',
  diesel: '#F9FAFB',
  gpl: '#1C1008',
  metano: '#FFFFFF',
  elettrico: '#FFFFFF',
};

/** Visible edge for dark fills, especially diesel on the notte theme. */
export const FUEL_BORDERS: Record<FuelType, string> = {
  benzina: 'transparent',
  diesel: '#D1D5DB',
  gpl: 'transparent',
  metano: 'transparent',
  elettrico: 'transparent',
};

/** Theme-aware ink for fuel labels, icons, and prices. Defined in globals.css. */
export const FUEL_INK: Record<FuelType, string> = {
  benzina: 'var(--fuel-benzina-ink)',
  diesel: 'var(--fuel-diesel-ink)',
  gpl: 'var(--fuel-gpl-ink)',
  metano: 'var(--fuel-metano-ink)',
  elettrico: 'var(--fuel-elettrico-ink)',
};

export const FUEL_LABELS: Record<FuelType, string> = {
  benzina: 'Benzina',
  diesel: 'Diesel',
  gpl: 'GPL',
  metano: 'Metano',
  elettrico: 'Elettrico',
};

export const DEADLINE_LABELS: Record<DeadlineKind, string> = {
  assicurazione: 'Assicurazione',
  bollo: 'Bollo',
  revisione: 'Revisione',
  tagliando: 'Tagliando',
  altro: 'Altro',
};

export const MONTHS_IT = [
  'Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
  'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'
];

// Named PushSubscriptionRecord to avoid collision with the browser built-in PushSubscription type
export interface PushSubscriptionRecord {
  id: string;
  userId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  createdAt: string;
}
