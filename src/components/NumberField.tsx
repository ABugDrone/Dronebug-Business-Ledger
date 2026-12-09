import { ChangeEvent, KeyboardEvent, useLayoutEffect, useRef } from 'react';

interface NumberFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

/** Keep only digits and one decimal point, then group the whole part in threes. */
export function cleanNumeric(raw: string): string {
  const stripped = raw.replace(/,/g, '').replace(/[^\d.]/g, '');
  const dot = stripped.indexOf('.');
  if (dot === -1) return stripped.replace(/^0+(?=\d)/, '');
  const whole = stripped.slice(0, dot).replace(/^0+(?=\d)/, '');
  const decimals = stripped.slice(dot + 1).replace(/\./g, '');
  return `${whole}.${decimals}`;
}

export function groupDigits(raw: string): string {
  if (!raw) return '';
  const dot = raw.indexOf('.');
  const whole = dot === -1 ? raw : raw.slice(0, dot);
  const decimals = dot === -1 ? '' : raw.slice(dot);
  return `${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}${decimals}`;
}

/**
 * Text-styled number input that inserts thousands separators as the user types.
 * Parent state always holds the plain numeric string (for example "1250000"),
 * while the visible value is grouped (for example "1,250,000").
 */
export function NumberField({ value, onChange, placeholder, className }: NumberFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const pendingCaret = useRef<{ digits: number; atEnd: boolean } | null>(null);

  useLayoutEffect(() => {
    const caret = pendingCaret.current;
    const input = inputRef.current;
    if (!caret || !input) return;
    pendingCaret.current = null;
    if (caret.atEnd) {
      input.setSelectionRange(input.value.length, input.value.length);
      return;
    }
    if (caret.digits === 0) {
      input.setSelectionRange(0, 0);
      return;
    }
    let seen = 0;
    let position = input.value.length;
    for (let i = 0; i < input.value.length; i += 1) {
      if (/\d/.test(input.value[i])) {
        seen += 1;
        if (seen === caret.digits) {
          position = i + 1;
          break;
        }
      }
    }
    input.setSelectionRange(position, position);
  }, [value]);

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const typed = e.target.value;
    const caretAt = e.target.selectionStart ?? typed.length;
    pendingCaret.current = {
      digits: (typed.slice(0, caretAt).match(/\d/g) || []).length,
      atEnd: caretAt === typed.length,
    };
    onChange(cleanNumeric(typed));
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== 'Backspace') return;
    const input = e.currentTarget;
    const caretAt = input.selectionStart ?? 0;
    if (caretAt > 0 && caretAt === input.selectionEnd && input.value[caretAt - 1] === ',') {
      e.preventDefault();
      const withoutDigit = input.value.slice(0, caretAt - 2) + input.value.slice(caretAt);
      pendingCaret.current = {
        digits: (withoutDigit.slice(0, caretAt - 2).match(/\d/g) || []).length,
        atEnd: false,
      };
      onChange(cleanNumeric(withoutDigit));
    }
  }

  return (
    <input
      ref={inputRef}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      spellCheck={false}
      value={groupDigits(value)}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      placeholder={placeholder}
      className={className}
    />
  );
}
