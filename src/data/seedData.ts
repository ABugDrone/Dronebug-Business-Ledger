import { Business, DEFAULT_CURRENCY } from '../types/ledger';
import { getTodayOSDate } from '../utils/ledgerMath';

function offsetDate(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createInitialSeedBusinesses(currency = DEFAULT_CURRENCY): Business[] {
  const today = getTodayOSDate();
  const now = Date.now();

  return [
    {
      id: 'biz_sunny_snacks',
      name: 'Sunny Snacks Corner',
      colorId: 'emerald',
      currency,
      createdAt: now - 1000000,
      entries: [
        {
          id: 'entry_sunny_1',
          date: offsetDate(9),
          unitPrice: 500,
          units: 40,
          itemNote: 'Juice Packs (Batch 1)',
          createdAt: now - 900000,
          sales: [
            {
              id: 'sale_s1_1',
              date: offsetDate(8),
              amount: 8000,
              method: 'cash',
              confirmed: true,
              note: 'Morning cash sales',
              createdAt: now - 850000,
            },
            {
              id: 'sale_s1_2',
              date: offsetDate(6),
              amount: 12000,
              method: 'transfer',
              confirmed: true,
              note: 'School event transfer',
              createdAt: now - 800000,
            },
          ],
        },
        {
          id: 'entry_sunny_2',
          date: offsetDate(4),
          unitPrice: 1200,
          units: 30,
          itemNote: 'Snack Packs (Batch 2)',
          createdAt: now - 700000,
          sales: [
            {
              id: 'sale_s2_1',
              date: offsetDate(2),
              amount: 14400,
              method: 'cash',
              confirmed: true,
              note: 'Counter cash sales',
              createdAt: now - 650000,
            },
            {
              id: 'sale_s2_2',
              date: today,
              amount: 9600,
              method: 'transfer',
              confirmed: false,
              note: 'Pending bank alert',
              createdAt: now - 600000,
            },
          ],
        },
      ],
    },
    {
      id: 'biz_metro_prints',
      name: 'Metro Stationery Supply',
      colorId: 'cobalt',
      currency,
      createdAt: now - 500000,
      entries: [
        {
          id: 'entry_metro_1',
          date: offsetDate(5),
          unitPrice: 1500,
          units: 50,
          itemNote: 'Hardcover Notebooks',
          createdAt: now - 450000,
          sales: [
            {
              id: 'sale_m1_1',
              date: offsetDate(3),
              amount: 30000,
              method: 'transfer',
              confirmed: true,
              note: 'Office order transfer',
              createdAt: now - 400000,
            },
            {
              id: 'sale_m1_2',
              date: offsetDate(1),
              amount: 18500,
              method: 'cash',
              confirmed: true,
              note: 'Walk-in cash buyers',
              createdAt: now - 350000,
            },
          ],
        },
      ],
    },
  ];
}
