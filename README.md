# Golden Kobo Plus Ledger

A private, offline ledger for small businesses. Keep one continuous book for each business, record stock and money on their own dates, move stock between businesses, and export clean dated reports. Built by Dronebug Technologies and Services.

![Golden Kobo Plus Ledger logo](public/assets/aistudio/golden-kobo-plus.png)

## What it does

- One ledger book per business, kept for the long term. Adding stock later continues the same book; it never opens a new notebook.
- Money out entries use two types: Sales and Expense. The person entering the record types the details themselves.
- Stock value is Price multiplied by Units and appears as Credit. Sales, expenses, shortages, taxes and other money out appear as Debit.
- Moving stock between businesses creates both sides at the same date. Moving In is green and increases stock; Moving Out is red, in brackets, and reduces stock. Each shows the number of units moved.
- The ERU column shows the balance as the number of units still on hand after each row.
- A Price Change row revalues the units still on hand at a new price, keeping the same unit count. It is marked in violet with an asterisk on every cell.
- When a running balance reaches zero, a small double rule marks the point and the book continues.
- Date-range report preview before saving, with PDF or Excel output, landscape A4 layout, and saved business details in the header.
- Multiple businesses with individual colours, currencies, and Nigerian Naira as the default.
- Light, dark, and follow-the-computer appearance, with Windows tabular fonts and five text sizes.
- Number fields add separators as you type, so 1000000 displays as 1,000,000 and large amounts are easier to check before saving.
- Everything stays on the device. No internet is needed and no account is required.

## How to run it locally

Prerequisites:

- Node.js 20 or newer
- Rust and the Tauri 2 prerequisites for Windows, only if building the desktop app

Install and run the web preview:

```bash
npm install
npm run dev
```

The preview opens at http://localhost:3000.

Run checks:

```bash
npm run lint
npm test
```

Build the desktop installer for Windows:

```bash
npm run build
cd src-tauri
npx @tauri-apps/cli@2 build --bundles nsis
```

The installer is written to `src-tauri/target/release/bundle/nsis/`.

## Where data is stored

The desktop app keeps its records in the Windows AppData folder under the application identifier `com.dronebugtechnologies.ledger`. The web preview uses the browser's local storage. No data is sent anywhere.

## Version history

### 1.4.0

Current release. Book columns, price changes and clearer stock movement.

- Added the ERU (Expected Remaining Units) column after Remaining. It shows Remaining divided by the price on that row, so the units still on hand are visible after every sale or expense.
- Added a fourth entry tab, Price Change. It brings the current ERU units into the form and asks for a new price and a reason. The new row replaces the stock valuation with New Price multiplied by those units. No units are created or destroyed, and no profit or loss is recorded.
- Price change rows are violet, with an asterisk before every cell including the description, in the book and in reports.
- Renamed the stock movement columns to Moving In and Moving Out. Moving In is green with an increase note; Moving Out is red, bracketed, with a decrease note. The wording "stock transfer in/out" is kept in descriptions instead.
- The transfer form previews both the decrease in this book and the increase in the receiving book before saving.
- ERU is included in PDF, Excel and the on-screen report preview.
- Added four tests for ERU, revaluation, transfer units and reading older saved books.

Upgrade safety: the application identifier, device storage location and record layout are unchanged. The only change to saved records is one extra optional transfer-units field, added without rewriting existing rows. Old books with no price changes or transfer units open exactly as before, and their ERU figures are calculated from their existing prices and balances.

### 1.3.1

Current release. Number entry and readability update.

- Number fields now insert a comma after every three digits as the value is typed, for example 1,000, 100,000 and 1,000,000. This reduces typing mistakes on large amounts.
- The separators are visual only. Values are still kept as plain numbers, so all calculations, saved records, and reports are unchanged.
- Decimal amounts, pasted values containing separators or currency symbols, and editing in the middle of a number are handled correctly.
- Applied to all ten number fields: money out amount, stock price and units, stock transfer price and units, the inline edit rows, and the new business form.
- Widened the main money and price fields slightly so grouped million-scale figures do not look cramped, keeping the existing clean layout.
- Added four automated checks covering digit grouping and input cleaning.
- Tidied installer packaging so only files from the current build are included. Old build output copied into `src/` and duplicate font files are no longer shipped, keeping the installer comfortably under the 5 MB target.
- Fixed the Windows installer automation on 10 December 2026. A committed npm lock file and a pinned Tauri command-line tool let the build run on every push to main; rapid successive pushes cancel superseded runs instead of sending repeated failure notices.

### 1.3.0

A substantial ledger and reporting update.

- Reworked the ledger around one continuous book per business. Stock added at any later date joins the same book instead of starting a new one.
- Confirmed the accounting meaning: Debit records money out, including sales, expenses, shortages, taxes and other spending. Credit is Price multiplied by Units, the stock value.
- Added Stock Transfer In and Stock Transfer Out columns. Transfer In is black and adds stock. Transfer Out is red, in brackets, and subtracts stock. A transfer writes both sides across the two businesses automatically.
- Added a dated report flow with an on-screen preview before export. Reports can be saved as PDF or Excel in a clean landscape A4 layout, with business name, address, contact details, the chosen date range, and totals.
- Removed technical wording from the interface. Descriptive text now says Completely Offline or No Internet. This plain-English rule applies to all present and future work.
- Improved number spacing in inputs, tables, and dashboard figures, especially values in the millions.
- Added light, dark, and follow-the-computer themes, Windows-friendly numeric fonts, and five text sizes under Display Settings.
- Removed letter labels such as Column A from the interface and from exported files. Older files with those labels can still be imported.
- Fixed PDF exports so the Naira symbol renders correctly and figures stay aligned. A small Unicode font is embedded in the PDF generator.
- Fixed Excel exports so every money cell carries a Naira number format while the values remain numbers for calculation.
- Simplified money-out entry to two types, Sales and Expense, with the details typed by the user.
- Renamed the entry tabs to Record Money(Dr) and Add stock (Cr).
- Documentation rule adopted: after every push, for every project, keep the README accurate and include the version notes. Descriptions use clean plain text with no emojis. Images are added only where they are genuinely needed.

### 1.0.2

- Removed the licence and trial registration feature entirely, including its saved settings.
- Renamed the application to Golden Kobo Plus Ledger.
- Replaced the desktop and in-app icon with the Golden Kobo logo.
- Kept the developer attribution as Dronebug Technologies and Services.
- Preserved the existing application identifier so saved records continue to load.
- Added the native report-saving command with a browser download fallback.
- Kept the installer under the 5 MB target at 3.79 MiB.

### 1.0.1

- Added a new activation key using salted digests only. No plaintext key was stored in the codebase.
- Strengthened checks around activation and kept the verification path in both JavaScript and Rust.
- Rebuilt the installer after the digest update at 3.89 MiB.

### 1.0.0

- First production release of the Dronebug Ledger desktop app.
- Audited and hardened the React and Tauri code.
- Added offline persistence with atomic file writes.
- Added strict import and export formats for PDF, Excel and CSV.
- Added accessible dialogs, numeric formatting, and keyboard support.
- Added a seven-day trial with cryptographic activation at the time. This feature was later removed in 1.0.2.
- Added modal accessibility, inline validation, and responsive layout.
- Built the first Windows NSIS installer at 3.89 MiB.

## Project layout

- `src/` - React and TypeScript application code
- `src/components/` - interface components
- `src/utils/` - ledger calculations, dates, money, import and export
- `src/db/` - offline saving
- `src-tauri/` - Rust backend, Tauri configuration, icons and Windows installer
- `public/assets/` - logo and embedded fonts
- `.github/workflows/` - Windows build workflow

## Notes

The application identifier is intentionally unchanged from the earlier Dronebug Ledger builds so that existing offline records remain available after upgrades.

Screenshots are intentionally kept minimal. The logo above identifies the application; the interface is best inspected through the local preview or the built desktop app.

## Repository

Source: https://github.com/ABugDrone/Dronebug-Business-Ledger

The current Windows installer is `Golden Kobo Plus Ledger_1.4.0_x64-setup.exe`, 3.59 MiB (3,765,235 bytes), under the 5 MB target. The earlier 1.3.1 installer was 3.59 MiB and the 1.3.0 installer was 4.89 MiB.

Documentation is updated with every push. Each push records the version notes above so the repository always explains what changed.

Release record: version 1.4.0 was built, documented and pushed on 17 December 2026, following version 1.3.1 on 9 December 2026. The repository carries the complete version history from 1.0.0 through 1.4.0.
