import { ArrowLeft } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { ContactLogos } from './ContactLogos';

interface AboutPageProps {
  customLogoUrl: string | null;
  onBackHome: () => void;
}

export function AboutPage({ customLogoUrl, onBackHome }: AboutPageProps) {
  return (
    <div className="max-w-4xl mx-auto px-6 lg:px-10 py-8 space-y-8">
      {/* Header */}
      <div className="space-y-2">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Home Dashboard</span>
        </button>

        <div className="flex items-center gap-4 pt-1">
          <BrandMark customLogoUrl={customLogoUrl} size="lg" />
          <div>
            <h1 className="font-display text-2xl lg:text-3xl font-bold tracking-tight text-slate-900">
              About Golden Kobo Plus Ledger
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Built by Dronebug Technologies and Services
            </p>
          </div>
        </div>
      </div>

      {/* App Summary */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-lg font-semibold text-slate-900">
          A Simple Book For Every Business
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Golden Kobo Plus Ledger keeps one continuous book for each business. Everything stays on
          this device, and no internet connection is needed. It is simple enough for anyone to use.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
            <div className="text-sm font-semibold text-slate-900">1. Debit · Money Out</div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Sales, salaries, taxes, shortages and other spending are written here on their own
              date. Add a short description so you always know what each amount was for.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
            <div className="text-sm font-semibold text-slate-900">2. Credit · Stock Value</div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Price × Units gives the value of stock added to the book. More stock can be added on
              any later date and it simply joins the same book. The ERU column shows the balance as
              units still on hand. When the balance reaches zero, a small rule marks the spot.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
            <div className="text-sm font-semibold text-slate-900">3. Moving Stock Between Businesses</div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Use the Moving Out and Moving In columns to send stock from one business to another.
              In the sending book the amount shows in red brackets with a decrease note. The
              receiving book shows the same stock in green with an increase note on the same date.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-violet-50 border border-violet-200 space-y-1.5">
            <div className="text-sm font-semibold text-violet-900">4. Price Change</div>
            <p className="text-xs text-violet-800 leading-relaxed">
              When a price rises or falls, the units still on hand are revalued at the new price.
              The row is marked with an asterisk so you can spot it at a glance. No stock is added
              or removed.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
            <div className="text-sm font-semibold text-slate-900">5. Completely Offline &amp; Reports</div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Everything stays on this device with no internet needed. Choose your dates, preview
              your report, then save it as PDF or Excel with your business details at the top.
            </p>
          </div>
        </div>
      </section>

      {/* Developer Contact Information (Logos Only, No Raw Info on UI) */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Get Help
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Need help? Click WhatsApp or Gmail below to send a message directly to
            Dronebug Technologies and Services.
          </p>
        </div>

        <ContactLogos />
      </section>
    </div>
  );
}
