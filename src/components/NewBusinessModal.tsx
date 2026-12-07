import { useRef, useState, useEffect, FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  BUSINESS_COLOR_LIST,
  Business,
  BusinessColorId,
  DEFAULT_CURRENCY,
} from '../types/ledger';
import { generateId, getTodayOSDate, round2, formatMoney } from '../utils/ledgerMath';
import { useModalAccessibility } from '../utils/modalAccessibility';
import { CurrencySelect } from './CurrencySelect';

interface NewBusinessModalProps {
  isOpen: boolean;
  existingCount: number;
  defaultCurrency?: string;
  onClose: () => void;
  onCreate: (business: Business) => void;
}

export function NewBusinessModal({
  isOpen,
  existingCount,
  defaultCurrency = DEFAULT_CURRENCY,
  onClose,
  onCreate,
}: NewBusinessModalProps) {
  const defaultColor = BUSINESS_COLOR_LIST[existingCount % BUSINESS_COLOR_LIST.length].id;

  const [name, setName] = useState('');
  const [colorId, setColorId] = useState<BusinessColorId>(defaultColor);
  const [currency, setCurrency] = useState(defaultCurrency);

  useEffect(() => {
    if (isOpen) {
      setCurrency(defaultCurrency);
    }
  }, [isOpen, defaultCurrency]);
  const [includeFirstEntry, setIncludeFirstEntry] = useState(true);
  const [date, setDate] = useState(getTodayOSDate());
  const [itemNote, setItemNote] = useState('');
  const [unitPrice, setUnitPrice] = useState('');
  const [units, setUnits] = useState('');
  const [error, setError] = useState('');
  const dialogRef = useRef<HTMLDivElement>(null);

  useModalAccessibility(isOpen, onClose, dialogRef);

  if (!isOpen) return null;

  const parsedPrice = parseFloat(unitPrice) || 0;
  const parsedUnits = parseFloat(units) || 0;
  const previewDebit = round2(Math.max(0, parsedPrice) * Math.max(0, parsedUnits));

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a business name.');
      return;
    }

    const entries = [];
    if (includeFirstEntry && (parsedPrice > 0 || parsedUnits > 0)) {
      if (parsedPrice <= 0 || parsedUnits <= 0) {
        setError('Please enter both Price per Unit and Units greater than 0, or uncheck starting inventory.');
        return;
      }
      entries.push({
        id: generateId('entry'),
        date: date || getTodayOSDate(),
        unitPrice: round2(parsedPrice),
        units: round2(parsedUnits),
        itemNote: itemNote.trim() || 'Opening Stock',
        sales: [],
        createdAt: Date.now(),
      });
    }

    const newBiz: Business = {
      id: generateId('biz'),
      name: trimmed,
      colorId,
      currency,
      entries,
      createdAt: Date.now(),
    };

    onCreate(newBiz);
    setName('');
    setItemNote('');
    setUnitPrice('');
    setUnits('');
    setError('');
    onClose();
  }

  return (
    <div
      ref={dialogRef}
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-biz-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-lg w-full max-w-lg max-h-[94vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 id="new-biz-title" className="font-display text-lg font-semibold text-slate-900">
            Create New Business
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="biz-name" className="block text-sm font-medium text-slate-800 mb-1.5">
              1. Business Name
            </label>
            <input
              id="biz-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              placeholder="e.g. Lemonade Stand, Bakery Shop"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900"
              data-autofocus
              autoFocus
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-800 mb-1.5">
                2. Distinct Color
              </label>
              <div className="flex flex-wrap gap-2">
                {BUSINESS_COLOR_LIST.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setColorId(c.id)}
                    title={c.label}
                    aria-label={c.label}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-transform ${
                      colorId === c.id
                        ? 'ring-2 ring-offset-2 ring-slate-900 scale-105'
                        : 'hover:scale-105 opacity-85 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  >
                    {colorId === c.id && (
                      <span className="w-2 h-2 rounded-full bg-white" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="biz-currency" className="block text-sm font-medium text-slate-800 mb-1.5">
                3. Currency
              </label>
              <CurrencySelect
                id="biz-currency"
                value={currency}
                onChange={setCurrency}
                ariaLabel="Business currency"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200">
            <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeFirstEntry}
                onChange={(e) => setIncludeFirstEntry(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
              />
              <span className="text-sm font-medium text-slate-800">
                Add first Inventory Entry now (optional)
              </span>
            </label>

            {includeFirstEntry && (
              <div className="mt-3 p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Date
                    </label>
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-mono-tabular"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Item Name
                    </label>
                    <input
                      type="text"
                      value={itemNote}
                      onChange={(e) => setItemNote(e.target.value)}
                      placeholder="e.g. Apples"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Price per Unit ({currency})
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={unitPrice}
                      onChange={(e) => setUnitPrice(e.target.value)}
                      placeholder="0.00"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-mono-tabular"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Units
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={units}
                      onChange={(e) => setUnits(e.target.value)}
                      placeholder="0"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-mono-tabular"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 text-sm">
                  <span className="text-slate-600">Opening Debit Total (Price × Units):</span>
                  <span className="font-mono-tabular font-semibold text-slate-900">
                    {formatMoney(previewDebit, currency)}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              Create Business
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
