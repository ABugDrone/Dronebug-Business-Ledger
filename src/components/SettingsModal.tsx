import { useRef, useState, ChangeEvent } from 'react';
import { FileText, RotateCcw, Upload, X } from 'lucide-react';
import {
  Business,
  BusinessDetails,
  DisplaySettings,
  FONT_CHOICES,
  FONT_SIZE_CHOICES,
} from '../types/ledger';
import { importBusinessesFromFile } from '../utils/importExport';
import { useModalAccessibility } from '../utils/modalAccessibility';
import { BrandMark } from './BrandMark';
import { CurrencySelect } from './CurrencySelect';

interface SettingsModalProps {
  isOpen: boolean;
  businesses: Business[];
  defaultCurrency: string;
  customLogoUrl: string | null;
  businessDetails: BusinessDetails;
  displaySettings: DisplaySettings;
  onClose: () => void;
  onChangeDefaultCurrency: (symbol: string) => void;
  onApplyCurrencyToAll: (symbol: string) => void;
  onUpdateLogo: (dataUrl: string | null) => void;
  onBusinessDetailsChange: (details: BusinessDetails) => void;
  onDisplaySettingsChange: (settings: DisplaySettings) => void;
  onOpenReport: () => void;
  onImportBusinesses: (imported: Business[]) => void;
  onResetSampleData: () => void;
}

export function SettingsModal({
  isOpen,
  businesses,
  defaultCurrency,
  customLogoUrl,
  businessDetails,
  displaySettings,
  onClose,
  onChangeDefaultCurrency,
  onApplyCurrencyToAll,
  onUpdateLogo,
  onBusinessDetailsChange,
  onDisplaySettingsChange,
  onOpenReport,
  onImportBusinesses,
  onResetSampleData,
}: SettingsModalProps) {
  const logoInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [isError, setIsError] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  useModalAccessibility(isOpen, onClose, dialogRef);

  if (!isOpen) return null;

  function showStatus(msg: string, error = false) {
    setStatusMessage(msg);
    setIsError(error);
  }

  function handleLogoFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showStatus('Please choose an image file (PNG, JPG, SVG, or WebP).', true);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateLogo(reader.result);
        showStatus('Custom logo saved.');
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleImportFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = await importBusinessesFromFile(file);
      onImportBusinesses(imported);
      showStatus(`Imported ${imported.length} business book(s) from ${file.name}.`);
    } catch (err) {
      showStatus(
        err instanceof Error ? err.message : 'Could not import file. Only PDF, XLSX, or CSV are supported.',
        true,
      );
    } finally {
      e.target.value = '';
    }
  }

  return (
    <div
      ref={dialogRef}
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-lg w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
          <h2 id="settings-modal-title" className="font-display text-lg font-semibold text-slate-900">
            Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto">
          {statusMessage && (
            <div
              role="status"
              aria-live="polite"
              className={`p-3 rounded-lg border text-xs font-medium ${
                isError
                  ? 'bg-red-50 border-red-200 text-red-700'
                  : 'bg-slate-100 border-slate-200 text-slate-800'
              }`}
            >
              {statusMessage}
            </div>
          )}

          {/* Default Currency / Denomination */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Default Currency Denomination
            </h3>
            <p className="text-xs text-slate-500">
              Default is Nigerian Naira (₦). Choose African, European, Asian, or Americas
              currencies for new businesses, or apply to all existing businesses.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <CurrencySelect
                value={defaultCurrency}
                onChange={(symbol) => {
                  onChangeDefaultCurrency(symbol);
                  showStatus(`Default currency set to ${symbol}.`);
                }}
                ariaLabel="Default app currency"
                className="flex-1 min-w-[220px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              <button
                type="button"
                onClick={() => {
                  onApplyCurrencyToAll(defaultCurrency);
                  showStatus(`Updated all businesses to ${defaultCurrency}.`);
                }}
                className="px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
              >
                Apply to All Businesses
              </button>
            </div>
          </div>

          {/* Import / Export (PDF, XLSX, CSV only) */}
          <div className="space-y-3 pt-4 border-t border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900">
              Import &amp; Export Records
            </h3>
            <p className="text-xs text-slate-500">
              Preview a dated report and save it as PDF or Excel, or bring back records from a PDF, Excel, or CSV file.
            </p>

            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={onOpenReport}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 whitespace-nowrap"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Choose Dates and Preview Report</span>
                </button>
              </div>

              <div>
                <input
                  ref={importInputRef}
                  type="file"
                  accept=".pdf,.xlsx,.csv"
                  onChange={handleImportFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => importInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-slate-50 text-xs font-medium text-slate-800 hover:bg-slate-100 whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Import File (PDF, XLSX, CSV)</span>
                </button>
              </div>
            </div>
          </div>

          {/* Business details for printed reports */}
          <div className="space-y-3 pt-4 border-t border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900">
              Business Details For Reports
            </h3>
            <p className="text-xs text-slate-500">
              These details appear at the top of every report you save or print. They stay on this device.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  ['companyName', 'Business name'],
                  ['addressLine1', 'Address line 1'],
                  ['addressLine2', 'Address line 2'],
                  ['city', 'City / Town'],
                  ['region', 'State / Region'],
                  ['country', 'Country'],
                  ['phone', 'Phone number'],
                  ['email', 'Email address'],
                  ['registrationNo', 'Registration number'],
                ] as [keyof BusinessDetails, string][]
              ).map(([key, label]) => (
                <label key={key} className="block">
                  <span className="block text-[11px] font-medium text-slate-500 mb-1">{label}</span>
                  <input
                    type="text"
                    value={businessDetails[key]}
                    onChange={(e) =>
                      onBusinessDetailsChange({ ...businessDetails, [key]: e.target.value })
                    }
                    className="field w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Display settings */}
          <div className="space-y-3 pt-4 border-t border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900">Display Settings</h3>
            <p className="text-xs text-slate-500">
              Choose how the app looks. Your choice stays on this device.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block">
                <span className="block text-[11px] font-medium text-slate-500 mb-1">Appearance</span>
                <select
                  value={displaySettings.theme}
                  onChange={(e) =>
                    onDisplaySettingsChange({
                      ...displaySettings,
                      theme: e.target.value as DisplaySettings['theme'],
                    })
                  }
                  className="field w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                >
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                  <option value="system">Follow my computer</option>
                </select>
              </label>
              <label className="block">
                <span className="block text-[11px] font-medium text-slate-500 mb-1">Lettering</span>
                <select
                  value={displaySettings.fontId}
                  onChange={(e) =>
                    onDisplaySettingsChange({ ...displaySettings, fontId: e.target.value })
                  }
                  className="field w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                >
                  {FONT_CHOICES.map((font) => (
                    <option key={font.id} value={font.id}>{font.label}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="block text-[11px] font-medium text-slate-500 mb-1">Text size</span>
                <select
                  value={displaySettings.sizeId}
                  onChange={(e) =>
                    onDisplaySettingsChange({ ...displaySettings, sizeId: e.target.value })
                  }
                  className="field w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                >
                  {FONT_SIZE_CHOICES.map((size) => (
                    <option key={size.id} value={size.id}>{size.label}</option>
                  ))}
                </select>
              </label>
            </div>
            <p className="text-[11px] text-slate-500" style={{ fontFamily: FONT_CHOICES.find((f) => f.id === displaySettings.fontId)?.stack }}>
              Sample figures: ₦1,250,000.00 · ₦98,450.75 · 1,024 units
            </p>
          </div>

          {/* Golden Kobo Plus Ledger Logo */}
          <div className="space-y-3 pt-4 border-t border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900">
              Golden Kobo Plus Ledger Logo
            </h3>
            <div className="flex items-center gap-4 p-4 rounded-lg bg-slate-50 border border-slate-200">
              <BrandMark customLogoUrl={customLogoUrl} size="xl" />
              <div className="space-y-2">
                <p className="text-xs text-slate-600">
                  Built by{' '}
                  <span className="font-semibold text-slate-900">
                    Dronebug Technologies and Services
                  </span>
                  .
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleLogoFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 hover:bg-slate-100 whitespace-nowrap"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Replace Logo</span>
                  </button>
                  {customLogoUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateLogo(null);
                        showStatus('Restored Golden Kobo Plus Ledger logo.');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Use Golden Kobo Logo</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Reset Sample Data */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
            <span className="text-xs text-slate-500">Reset to example Naira books</span>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="text-xs font-medium text-slate-700 hover:text-slate-900 underline"
              >
                Reset Sample Data
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetSampleData();
                    setConfirmReset(false);
                    showStatus('Sample books restored.');
                  }}
                  className="px-2.5 py-1 rounded bg-slate-900 text-white text-xs font-medium"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2 py-1 text-xs text-slate-600"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
