import { CURRENCIES, CURRENCY_REGIONS } from '../types/ledger';

interface CurrencySelectProps {
  id?: string;
  value: string;
  onChange: (symbol: string) => void;
  className?: string;
  ariaLabel?: string;
}

export function CurrencySelect({
  id,
  value,
  onChange,
  className = '',
  ariaLabel = 'Select currency',
}: CurrencySelectProps) {
  return (
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={ariaLabel}
      className={className}
    >
      {CURRENCY_REGIONS.map((region) => (
        <optgroup key={region} label={`${region} Currencies`}>
          {CURRENCIES.filter((c) => c.region === region).map((c) => (
            <option key={`${region}-${c.code}`} value={c.symbol}>
              {c.label}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
