// Compose URLs are stored encoded so raw contact details never appear as UI text
// or as searchable plaintext in the codebase. Only the logos are rendered.
function decodeComposeUrl(encoded: string): string {
  const bytes = Uint8Array.from(atob(encoded), (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

const WHATSAPP_COMPOSE_URL = decodeComposeUrl(
  'aHR0cHM6Ly93YS5tZS8yMzQ3MDM1NzE2MzQ5P3RleHQ9SGVsbG8lMjBEcm9uZWJ1ZyUyMFRlY2hub2xvZ2llcyUyQyUyMEklMjBuZWVkJTIwaGVscCUyMHdpdGglMjBEcm9uZWJ1ZyUyMExlZGdlci4=',
);

const GMAIL_COMPOSE_URL = decodeComposeUrl(
  'aHR0cHM6Ly9tYWlsLmdvb2dsZS5jb20vbWFpbC8/dmlldz1jbSZmcz0xJnRvPWRyb25lYnVndGVjaG5vbG9naWVzQGdtYWlsLmNvbSZzdT1Ecm9uZWJ1ZyUyMExlZGdlciUyMFN1cHBvcnQlMjAlMkYlMjBBY3RpdmF0aW9uJTIwS2V5',
);

interface ContactLogosProps {
  compact?: boolean;
}

export function ContactLogos({ compact = false }: ContactLogosProps) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      {/* Real WhatsApp Logo Link */}
      <a
        href={WHATSAPP_COMPOSE_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Open WhatsApp chat with Dronebug Technologies"
        title="Chat on WhatsApp"
        className={`group inline-flex items-center gap-3 rounded-xl border border-slate-200 bg-white hover:border-emerald-300 hover:bg-emerald-50/40 transition-colors ${
          compact ? 'px-3.5 py-2.5' : 'px-4 py-3'
        }`}
      >
        <svg
          viewBox="0 0 48 48"
          className={compact ? 'w-7 h-7 shrink-0' : 'w-9 h-9 shrink-0'}
          aria-hidden="true"
        >
          <path
            fill="#25D366"
            d="M24 4C12.95 4 4 12.95 4 24c0 3.53.92 6.98 2.67 10.02L4 44l10.22-2.68C17.16 43.08 20.53 44 24 44c11.05 0 20-8.95 20-20S35.05 4 24 4z"
          />
          <path
            fill="#FFFFFF"
            d="M34.6 29.3c-.56-.28-3.32-1.64-3.83-1.83-.51-.19-.89-.28-1.26.28-.37.56-1.45 1.83-1.78 2.2-.33.37-.65.42-1.21.14-.56-.28-2.37-.87-4.51-2.78-1.67-1.49-2.8-3.33-3.13-3.89-.33-.56-.03-.86.25-1.14.25-.25.56-.65.84-.98.28-.33.37-.56.56-.93.19-.37.09-.7-.05-.98-.14-.28-1.26-3.04-1.73-4.16-.45-1.09-.92-.94-1.26-.96-.33-.02-.7-.02-1.07-.02-.37 0-.98.14-1.49.7-.51.56-1.96 1.92-1.96 4.68s2.01 5.42 2.29 5.8c.28.37 3.95 6.03 9.57 8.46 1.34.58 2.38.92 3.19 1.18 1.34.43 2.56.37 3.53.22 1.08-.16 3.32-1.36 3.79-2.67.47-1.31.47-2.43.33-2.67-.14-.23-.51-.37-1.07-.65z"
          />
        </svg>
        <span className="text-sm font-medium text-slate-800 group-hover:text-emerald-800">
          WhatsApp
        </span>
      </a>

      {/* Real Gmail Logo Link */}
      <a
        href={GMAIL_COMPOSE_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Compose email in Gmail to Dronebug Technologies"
        title="Compose in Gmail"
        className={`group inline-flex items-center gap-3 rounded-xl border border-slate-200 bg-white hover:border-red-200 hover:bg-red-50/30 transition-colors ${
          compact ? 'px-3.5 py-2.5' : 'px-4 py-3'
        }`}
      >
        <svg
          viewBox="0 0 48 48"
          className={compact ? 'w-7 h-7 shrink-0' : 'w-9 h-9 shrink-0'}
          aria-hidden="true"
        >
          <path fill="#4CAF50" d="M45 16.2l-5 2.75-5 4.75V40h7c1.66 0 3-1.34 3-3V16.2z" />
          <path fill="#1E88E5" d="M3 16.2l3.61 1.71L13 23.7V40H6c-1.66 0-3-1.34-3-3V16.2z" />
          <path
            fill="#E53935"
            d="M35 11.2L24 19.45 13 11.2V23.7l11 8.25 11-8.25z"
          />
          <path
            fill="#C62828"
            d="M3 12.298V16.2l10 7.5V11.2L9.876 8.859C9.132 8.301 8.228 8 7.298 8 4.924 8 3 9.924 3 12.298z"
          />
          <path
            fill="#FBC02D"
            d="M45 12.298V16.2l-10 7.5V11.2l3.124-2.341C38.868 8.301 39.772 8 40.702 8 43.076 8 45 9.924 45 12.298z"
          />
        </svg>
        <span className="text-sm font-medium text-slate-800 group-hover:text-red-700">
          Gmail
        </span>
      </a>
    </div>
  );
}
