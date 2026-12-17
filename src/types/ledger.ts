export type PaymentMethod = 'cash' | 'transfer';

export type BusinessColorId =
  | 'cobalt'
  | 'emerald'
  | 'amber'
  | 'plum'
  | 'rose'
  | 'teal'
  | 'indigo'
  | 'copper';

export interface BusinessColorTheme {
  id: BusinessColorId;
  label: string;
  hex: string;
  softBg: string;
  borderTint: string;
  textAccent: string;
  barFill: string;
}

export const BUSINESS_COLORS: Record<BusinessColorId, BusinessColorTheme> = {
  cobalt: {
    id: 'cobalt',
    label: 'Cobalt Blue',
    hex: '#2563EB',
    softBg: 'bg-blue-50/70',
    borderTint: 'border-blue-200',
    textAccent: 'text-blue-700',
    barFill: 'bg-blue-600',
  },
  emerald: {
    id: 'emerald',
    label: 'Forest Emerald',
    hex: '#059669',
    softBg: 'bg-emerald-50/70',
    borderTint: 'border-emerald-200',
    textAccent: 'text-emerald-700',
    barFill: 'bg-emerald-600',
  },
  amber: {
    id: 'amber',
    label: 'Amber Gold',
    hex: '#D97706',
    softBg: 'bg-amber-50/70',
    borderTint: 'border-amber-200',
    textAccent: 'text-amber-700',
    barFill: 'bg-amber-600',
  },
  plum: {
    id: 'plum',
    label: 'Royal Plum',
    hex: '#7C3AED',
    softBg: 'bg-violet-50/70',
    borderTint: 'border-violet-200',
    textAccent: 'text-violet-700',
    barFill: 'bg-violet-600',
  },
  rose: {
    id: 'rose',
    label: 'Crimson Rose',
    hex: '#E11D48',
    softBg: 'bg-rose-50/70',
    borderTint: 'border-rose-200',
    textAccent: 'text-rose-700',
    barFill: 'bg-rose-600',
  },
  teal: {
    id: 'teal',
    label: 'Deep Teal',
    hex: '#0D9488',
    softBg: 'bg-teal-50/70',
    borderTint: 'border-teal-200',
    textAccent: 'text-teal-700',
    barFill: 'bg-teal-600',
  },
  indigo: {
    id: 'indigo',
    label: 'Slate Indigo',
    hex: '#4F46E5',
    softBg: 'bg-indigo-50/70',
    borderTint: 'border-indigo-200',
    textAccent: 'text-indigo-700',
    barFill: 'bg-indigo-600',
  },
  copper: {
    id: 'copper',
    label: 'Warm Copper',
    hex: '#B45309',
    softBg: 'bg-orange-50/70',
    borderTint: 'border-orange-200',
    textAccent: 'text-orange-800',
    barFill: 'bg-amber-700',
  },
};

export const BUSINESS_COLOR_LIST: BusinessColorTheme[] = Object.values(BUSINESS_COLORS);

export type CurrencyRegion = 'African' | 'European' | 'Asian' | 'Americas';

export interface CurrencyOption {
  symbol: string;
  code: string;
  label: string;
  region: CurrencyRegion;
}

export const DEFAULT_CURRENCY = '₦';

export const CURRENCY_REGIONS: CurrencyRegion[] = [
  'African',
  'European',
  'Asian',
  'Americas',
];

export const CURRENCIES: CurrencyOption[] = [
  // African
  { symbol: '₦', code: 'NGN', label: 'Nigerian Naira (₦)', region: 'African' },
  { symbol: '₵', code: 'GHS', label: 'Ghanaian Cedi (₵)', region: 'African' },
  { symbol: 'KSh', code: 'KES', label: 'Kenyan Shilling (KSh)', region: 'African' },
  { symbol: 'R', code: 'ZAR', label: 'South African Rand (R)', region: 'African' },
  { symbol: 'E£', code: 'EGP', label: 'Egyptian Pound (E£)', region: 'African' },
  { symbol: 'CFA', code: 'XOF', label: 'West African CFA (CFA)', region: 'African' },
  { symbol: 'MAD', code: 'MAD', label: 'Moroccan Dirham (MAD)', region: 'African' },
  { symbol: 'Br', code: 'ETB', label: 'Ethiopian Birr (Br)', region: 'African' },

  // European
  { symbol: '€', code: 'EUR', label: 'Euro (€)', region: 'European' },
  { symbol: '£', code: 'GBP', label: 'British Pound (£)', region: 'European' },
  { symbol: 'CHF', code: 'CHF', label: 'Swiss Franc (CHF)', region: 'European' },
  { symbol: 'zł', code: 'PLN', label: 'Polish Złoty (zł)', region: 'European' },
  { symbol: 'kr', code: 'SEK', label: 'Swedish Krona (kr)', region: 'European' },

  // Asian
  { symbol: '₹', code: 'INR', label: 'Indian Rupee (₹)', region: 'Asian' },
  { symbol: 'CN¥', code: 'CNY', label: 'Chinese Yuan (CN¥)', region: 'Asian' },
  { symbol: 'JP¥', code: 'JPY', label: 'Japanese Yen (JP¥)', region: 'Asian' },
  { symbol: 'AED', code: 'AED', label: 'UAE Dirham (AED)', region: 'Asian' },
  { symbol: 'SAR', code: 'SAR', label: 'Saudi Riyal (SAR)', region: 'Asian' },
  { symbol: 'S$', code: 'SGD', label: 'Singapore Dollar (S$)', region: 'Asian' },
  { symbol: '₩', code: 'KRW', label: 'South Korean Won (₩)', region: 'Asian' },

  // Americas
  { symbol: '$', code: 'USD', label: 'US Dollar ($)', region: 'Americas' },
  { symbol: 'CA$', code: 'CAD', label: 'Canadian Dollar (CA$)', region: 'Americas' },
  { symbol: 'R$', code: 'BRL', label: 'Brazilian Real (R$)', region: 'Americas' },
  { symbol: 'MX$', code: 'MXN', label: 'Mexican Peso (MX$)', region: 'Americas' },
  { symbol: 'J$', code: 'JMD', label: 'Jamaican Dollar (J$)', region: 'Americas' },
];

/** Money out of the business: a sale or an expense. Older saved books may
 *  still hold the detailed categories below; they are read as Expenses. */
export type DebitCategory =
  | 'sale'
  | 'expense'
  | 'transfer'
  | 'salaries'
  | 'taxes'
  | 'miscellaneous'
  | 'shortage';

export const DEBIT_CATEGORIES: { id: 'sale' | 'expense'; label: string }[] = [
  { id: 'sale', label: 'Sales' },
  { id: 'expense', label: 'Expense' },
];

/** Older detailed categories all fold into Expense now. */
export function normalizeDebitCategory(category: DebitCategory | undefined): 'sale' | 'expense' {
  return category === 'sale' ? 'sale' : 'expense';
}

export function debitCategoryLabel(category: DebitCategory | undefined): string {
  if (category === 'sale') return 'Sales';
  if (category === 'transfer') return 'Stock Transfer';
  return 'Expense';
}

/** Stock rows keep one continuous book. A price change revalues the units still on hand. */
export type StockKind = 'opening' | 'added' | 'transfer-in' | 'price-change';

export interface SaleRecord {
  id: string;
  date: string; // YYYY-MM-DD
  amount: number; // Debit
  method: PaymentMethod; // Cash or Bank Transfer for every debit
  confirmed: boolean;
  note: string;
  createdAt: number;
  category?: DebitCategory; // older records are treated as Sales
  transferPairId?: string;
  transferToId?: string;
  transferFromId?: string;
  transferUnits?: number; // units removed from the sending book
}

export interface JournalEntry {
  id: string;
  date: string; // YYYY-MM-DD
  unitPrice: number;
  units: number;
  itemNote: string;
  sales: SaleRecord[]; // Debit rows recorded against this book
  createdAt: number;
  stockKind?: StockKind; // older records are treated as Opening Stock
  transferPairId?: string;
  transferFromId?: string;
}

export interface Business {
  id: string;
  name: string;
  colorId: BusinessColorId;
  currency: string;
  entries: JournalEntry[];
  createdAt: number;
}

export interface ComputedSaleRow {
  sale: SaleRecord;
  remainingAfter: number;
  surplusAfter: number;
}

export interface ComputedEntry {
  entry: JournalEntry;
  entryNumber: number;
  debitTotal: number;
  sortedSales: ComputedSaleRow[];
  totalConfirmedCredit: number;
  totalPendingCredit: number;
  confirmedSalesCount: number;
  pendingSalesCount: number;
  remainingBalance: number;
  surplus: number;
  isBalanced: boolean;
  progressPercent: number;
}

export interface BusinessSummary {
  totalInventoryDebit: number; // total stock value credited into the book
  totalUnits: number;
  totalConfirmedSales: number; // total confirmed debits
  totalPendingSales: number;
  totalSalesEntries: number;
  confirmedSalesCount: number;
  pendingSalesCount: number;
  remainingBalance: number;
  currentUnits: number; // Expected Remaining Units at the latest row
  totalSurplus: number;
  openEntriesCount: number;
  balancedEntriesCount: number;
  totalEntriesCount: number;
  progressPercent: number;
}

/** One flat, continuous line in the business book. No new notebook is ever opened. */
export interface LedgerLine {
  id: string;
  date: string;
  kind: 'stock' | 'debit';
  note: string;
  unitPrice: number | null;
  units: number | null;
  creditAmount: number; // Credit (B x C stock value)
  debitAmount: number; // Debit (sales, expenses, shortages, taxes, misc.)
  transferInAmount: number; // (Stock) Transfer In, in black, added to Credit
  transferOutAmount: number; // (Stock) Transfer Out, in red, removed from stock
  category: DebitCategory | null;
  stockKind: StockKind;
  method: PaymentMethod | null;
  confirmed: boolean;
  balanceAfter: number; // Remaining column
  eru: number; // Expected Remaining Units = balanceAfter / price at this row
  effectivePrice: number; // price used to value the balance on this row
  previousBalance: number; // balance before this row, used for revaluation notes
  revaluationFrom: number | null; // old stock value replaced by a price change
  transferUnits: number | null; // units moved in or out on a transfer row
  balancedMarker: boolean; // subtle double underline when the book reaches zero
  surplusAfter: number;
  entryId: string;
  saleId: string | null;
  transferTargetName: string | null;
}

export interface BusinessLedger {
  lines: LedgerLine[];
  totalCredit: number;
  totalDebit: number;
  totalTransferIn: number;
  totalTransferOut: number;
  totalRevaluation: number; // credit value written by price changes
  totalPending: number;
  remainingBalance: number;
  currentUnits: number;
  surplus: number;
  totalUnits: number;
  confirmedCount: number;
  pendingCount: number;
  debitCount: number;
  progressPercent: number;
  markerCount: number;
}

/** Saved company details used on printable/exportable reports. */
export interface BusinessDetails {
  companyName: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  region: string;
  country: string;
  phone: string;
  email: string;
  registrationNo: string;
}

export const EMPTY_BUSINESS_DETAILS: BusinessDetails = {
  companyName: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  region: '',
  country: '',
  phone: '',
  email: '',
  registrationNo: '',
};

export type ThemeMode = 'light' | 'dark' | 'system';

export interface DisplaySettings {
  theme: ThemeMode;
  fontId: string;
  sizeId: string;
}

/** Fonts that ship with Windows 10/11 and keep figures aligned in columns. */
export const FONT_CHOICES: { id: string; label: string; stack: string }[] = [
  { id: 'segui', label: 'Segoe UI', stack: "'Segoe UI', system-ui, sans-serif" },
  { id: 'consolas', label: 'Consolas', stack: "Consolas, 'Cascadia Mono', monospace" },
  { id: 'cascadia', label: 'Cascadia Mono', stack: "'Cascadia Mono', Consolas, monospace" },
  { id: 'calibri', label: 'Calibri', stack: 'Calibri, Carlito, sans-serif' },
  { id: 'aptos', label: 'Aptos', stack: 'Aptos, Calibri, sans-serif' },
  { id: 'verdana', label: 'Verdana', stack: 'Verdana, Geneva, sans-serif' },
  { id: 'tahoma', label: 'Tahoma', stack: 'Tahoma, Verdana, sans-serif' },
  { id: 'lucida', label: 'Lucida Console', stack: "'Lucida Console', 'Courier New', monospace" },
  { id: 'courier', label: 'Courier New', stack: "'Courier New', Consolas, monospace" },
];

export const FONT_SIZE_CHOICES: { id: string; label: string; px: number }[] = [
  { id: 'xs', label: 'Small', px: 14 },
  { id: 'sm', label: 'Compact', px: 15 },
  { id: 'md', label: 'Standard', px: 16 },
  { id: 'lg', label: 'Large', px: 17 },
  { id: 'xl', label: 'Extra Large', px: 18 },
];

export const DEFAULT_DISPLAY_SETTINGS: DisplaySettings = {
  theme: 'light',
  fontId: 'segui',
  sizeId: 'md',
};
