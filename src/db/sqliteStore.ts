import initSqlJs, { Database, SqlJsStatic } from 'sql.js';
import sqlWasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import {
  Business,
  BusinessColorId,
  BusinessDetails,
  DebitCategory,
  DEFAULT_CURRENCY,
  DEFAULT_DISPLAY_SETTINGS,
  DisplaySettings,
  EMPTY_BUSINESS_DETAILS,
  JournalEntry,
  PaymentMethod,
  SaleRecord,
  StockKind,
} from '../types/ledger';
import { createInitialSeedBusinesses } from '../data/seedData';

const IDB_NAME = 'dronebug_ledger_sqlite_idb';
const IDB_STORE = 'sqlite_store';
const IDB_KEY = 'ledger_db_binary';
const LEGACY_LOCAL_KEY = 'dronebug_ledger_businesses_v1';

let sqlModulePromise: Promise<SqlJsStatic> | null = null;
let dbInstance: Database | null = null;
// Serializes exports/writes so rapid edits cannot persist an older snapshot over a newer one.
let writeQueue: Promise<void> = Promise.resolve();

export interface LoadedLedgerState {
  businesses: Business[];
  defaultCurrency: string;
  customLogoUrl: string | null;
  businessDetails: BusinessDetails;
  displaySettings: DisplaySettings;
}

export type SettingKey =
  | 'default_currency'
  | 'custom_logo_url'
  | 'business_details'
  | 'display_settings';

function getSqlModule(): Promise<SqlJsStatic> {
  if (!sqlModulePromise) {
    sqlModulePromise = initSqlJs({
      locateFile: () => sqlWasmUrl,
      useOldExtensionFunctions: false,
    });
  }
  return sqlModulePromise;
}

interface TauriInternals {
  invoke?: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
}

function getTauriInvoke(): TauriInternals['invoke'] | null {
  if (typeof window === 'undefined') return null;
  const internals = (window as unknown as { __TAURI_INTERNALS__?: TauriInternals })
    .__TAURI_INTERNALS__;
  return typeof internals?.invoke === 'function' ? internals.invoke : null;
}

function openIndexedDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function readSqliteBytesFromIDB(): Promise<Uint8Array | null> {
  const tauriInvoke = getTauriInvoke();
  if (tauriInvoke) {
    try {
      const bytes = await tauriInvoke<number[] | null>('read_sqlite_file');
      if (Array.isArray(bytes) && bytes.length > 0) {
        return new Uint8Array(bytes);
      }
    } catch {
      // Fall back to IndexedDB if Tauri file read is unavailable
    }
  }

  try {
    const idb = await openIndexedDB();
    return await new Promise((resolve, reject) => {
      const tx = idb.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_KEY);
      req.onsuccess = () => {
        const res = req.result;
        if (res instanceof Uint8Array) {
          resolve(res);
        } else if (res instanceof ArrayBuffer) {
          resolve(new Uint8Array(res));
        } else {
          resolve(null);
        }
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function writeSqliteBytesToIDB(bytes: Uint8Array): Promise<void> {
  const tauriInvoke = getTauriInvoke();
  if (tauriInvoke) {
    try {
      await tauriInvoke('write_sqlite_file', { data: Array.from(bytes) });
    } catch {
      // Continue to IndexedDB mirror as backup
    }
  }

  try {
    const idb = await openIndexedDB();
    await new Promise<void>((resolve, reject) => {
      const tx = idb.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(bytes, IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Graceful fallback if IndexedDB is blocked in restricted contexts
  }
}

function readJsonSetting<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return { ...fallback, ...(JSON.parse(raw) as Partial<T>) };
  } catch {
    return fallback;
  }
}

/** Older saved books gain the new columns without losing a single row. */
function ensureColumn(db: Database, table: string, column: string, definition: string): void {
  const info = db.exec(`PRAGMA table_info(${table});`);
  const exists = info.length > 0 && info[0].values.some((row) => row[1] === column);
  if (!exists) {
    db.run(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition};`);
  }
}

function ensureSchema(db: Database): void {
  db.run(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS businesses (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      color_id TEXT NOT NULL,
      currency TEXT NOT NULL DEFAULT '₦',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS journal_entries (
      id TEXT PRIMARY KEY,
      business_id TEXT NOT NULL,
      date TEXT NOT NULL,
      unit_price REAL NOT NULL,
      units REAL NOT NULL,
      item_note TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL,
      FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS sales (
      id TEXT PRIMARY KEY,
      entry_id TEXT NOT NULL,
      date TEXT NOT NULL,
      amount REAL NOT NULL,
      method TEXT NOT NULL,
      confirmed INTEGER NOT NULL DEFAULT 1,
      note TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL,
      FOREIGN KEY (entry_id) REFERENCES journal_entries(id) ON DELETE CASCADE
    );
  `);

  ensureColumn(db, 'sales', 'category', "TEXT NOT NULL DEFAULT 'sale'");
  ensureColumn(db, 'sales', 'transfer_pair_id', 'TEXT');
  ensureColumn(db, 'sales', 'transfer_to_id', 'TEXT');
  ensureColumn(db, 'sales', 'transfer_from_id', 'TEXT');
  ensureColumn(db, 'sales', 'transfer_units', 'REAL');
  ensureColumn(db, 'journal_entries', 'stock_kind', "TEXT NOT NULL DEFAULT 'opening'");
  ensureColumn(db, 'journal_entries', 'transfer_pair_id', 'TEXT');
  ensureColumn(db, 'journal_entries', 'transfer_from_id', 'TEXT');
}

function writeAllBusinessesToDb(db: Database, businesses: Business[]): void {
  db.run('BEGIN TRANSACTION;');
  try {
    db.run('DELETE FROM sales;');
    db.run('DELETE FROM journal_entries;');
    db.run('DELETE FROM businesses;');

    const insertBiz = db.prepare(
      'INSERT INTO businesses (id, name, color_id, currency, created_at) VALUES (?, ?, ?, ?, ?);',
    );
    const insertEntry = db.prepare(
      'INSERT INTO journal_entries (id, business_id, date, unit_price, units, item_note, created_at, stock_kind, transfer_pair_id, transfer_from_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);',
    );
    const insertSale = db.prepare(
      'INSERT INTO sales (id, entry_id, date, amount, method, confirmed, note, created_at, category, transfer_pair_id, transfer_to_id, transfer_from_id, transfer_units) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);',
    );

    for (const biz of businesses) {
      insertBiz.run([biz.id, biz.name, biz.colorId, biz.currency, biz.createdAt]);
      for (const entry of biz.entries) {
        insertEntry.run([
          entry.id,
          biz.id,
          entry.date,
          entry.unitPrice,
          entry.units,
          entry.itemNote || '',
          entry.createdAt,
          entry.stockKind || 'opening',
          entry.transferPairId || null,
          entry.transferFromId || null,
        ]);
        for (const sale of entry.sales) {
          insertSale.run([
            sale.id,
            entry.id,
            sale.date,
            sale.amount,
            sale.method,
            sale.confirmed ? 1 : 0,
            sale.note || '',
            sale.createdAt,
            sale.category || 'sale',
            sale.transferPairId || null,
            sale.transferToId || null,
            sale.transferFromId || null,
            sale.transferUnits ?? null,
          ]);
        }
      }
    }

    insertBiz.free();
    insertEntry.free();
    insertSale.free();
    db.run('COMMIT;');
  } catch (err) {
    db.run('ROLLBACK;');
    throw err;
  }
}

function readStateFromDb(db: Database): LoadedLedgerState {
  const settingsMap = new Map<string, string>();
  const settingsStmt = db.prepare('SELECT key, value FROM app_settings;');
  while (settingsStmt.step()) {
    const row = settingsStmt.getAsObject() as { key: string; value: string };
    settingsMap.set(row.key, row.value);
  }
  settingsStmt.free();

  const businesses: Business[] = [];
  const bizMap = new Map<string, Business>();
  const entryMap = new Map<string, JournalEntry>();

  const bizStmt = db.prepare(
    'SELECT id, name, color_id, currency, created_at FROM businesses ORDER BY created_at ASC;',
  );
  while (bizStmt.step()) {
    const row = bizStmt.getAsObject() as {
      id: string;
      name: string;
      color_id: string;
      currency: string;
      created_at: number;
    };
    const biz: Business = {
      id: row.id,
      name: row.name,
      colorId: row.color_id as BusinessColorId,
      currency: row.currency || DEFAULT_CURRENCY,
      entries: [],
      createdAt: Number(row.created_at),
    };
    businesses.push(biz);
    bizMap.set(biz.id, biz);
  }
  bizStmt.free();

  const entryStmt = db.prepare(
    'SELECT id, business_id, date, unit_price, units, item_note, created_at, stock_kind, transfer_pair_id, transfer_from_id FROM journal_entries ORDER BY created_at ASC;',
  );
  while (entryStmt.step()) {
    const row = entryStmt.getAsObject() as {
      id: string;
      business_id: string;
      date: string;
      unit_price: number;
      units: number;
      item_note: string;
      created_at: number;
      stock_kind?: string;
      transfer_pair_id?: string;
      transfer_from_id?: string;
    };
    const entry: JournalEntry = {
      id: row.id,
      date: row.date,
      unitPrice: Number(row.unit_price),
      units: Number(row.units),
      itemNote: row.item_note || '',
      sales: [],
      createdAt: Number(row.created_at),
      stockKind: (row.stock_kind as StockKind) || 'opening',
      transferPairId: row.transfer_pair_id || undefined,
      transferFromId: row.transfer_from_id || undefined,
    };
    entryMap.set(entry.id, entry);
    const parentBiz = bizMap.get(row.business_id);
    if (parentBiz) {
      parentBiz.entries.push(entry);
    }
  }
  entryStmt.free();

  const saleStmt = db.prepare(
    'SELECT id, entry_id, date, amount, method, confirmed, note, created_at, category, transfer_pair_id, transfer_to_id, transfer_from_id, transfer_units FROM sales ORDER BY created_at ASC;',
  );
  while (saleStmt.step()) {
    const row = saleStmt.getAsObject() as {
      id: string;
      entry_id: string;
      date: string;
      amount: number;
      method: string;
      confirmed: number;
      note: string;
      created_at: number;
      category?: string;
      transfer_pair_id?: string;
      transfer_to_id?: string;
      transfer_from_id?: string;
      transfer_units?: number;
    };
    const sale: SaleRecord = {
      id: row.id,
      date: row.date,
      amount: Number(row.amount),
      method: row.method === 'transfer' ? 'transfer' : ('cash' as PaymentMethod),
      confirmed: Number(row.confirmed) === 1,
      note: row.note || '',
      createdAt: Number(row.created_at),
      category: (row.category as DebitCategory) || 'sale',
      transferPairId: row.transfer_pair_id || undefined,
      transferToId: row.transfer_to_id || undefined,
      transferFromId: row.transfer_from_id || undefined,
      transferUnits: row.transfer_units || undefined,
    };
    const parentEntry = entryMap.get(row.entry_id);
    if (parentEntry) {
      parentEntry.sales.push(sale);
    }
  }
  saleStmt.free();

  return {
    businesses,
    defaultCurrency: settingsMap.get('default_currency') || DEFAULT_CURRENCY,
    customLogoUrl: settingsMap.get('custom_logo_url') || null,
    businessDetails: readJsonSetting(settingsMap.get('business_details'), EMPTY_BUSINESS_DETAILS),
    displaySettings: readJsonSetting(settingsMap.get('display_settings'), DEFAULT_DISPLAY_SETTINGS),
  };
}

async function persistDb(): Promise<void> {
  if (!dbInstance) return;
  const bytes = dbInstance.export();
  await writeSqliteBytesToIDB(bytes);
}

function enqueuePersist(): Promise<void> {
  writeQueue = writeQueue.catch(() => undefined).then(() => persistDb());
  return writeQueue;
}

export async function initOfflineSqlite(): Promise<LoadedLedgerState> {
  const SQL = await getSqlModule();
  const savedBytes = await readSqliteBytesFromIDB();

  if (savedBytes && savedBytes.length > 0) {
    dbInstance = new SQL.Database(savedBytes);
    ensureSchema(dbInstance);

    // Drop license/trial settings left behind by older builds so the feature is
    // fully removed from persisted data as well as the UI.
    const legacyKeys = dbInstance.exec(
      "SELECT key FROM app_settings WHERE key IN ('license_token', 'trial_started_at');",
    );
    if (legacyKeys.length && legacyKeys[0].values.length) {
      dbInstance.run(
        "DELETE FROM app_settings WHERE key IN ('license_token', 'trial_started_at');",
      );
      await enqueuePersist();
    }

    return readStateFromDb(dbInstance);
  }

  // Fresh SQLite database
  dbInstance = new SQL.Database();
  ensureSchema(dbInstance);

  // Check if previous localStorage data exists to migrate seamlessly
  let initialBusinesses: Business[] | null = null;
  try {
    const legacyRaw = localStorage.getItem(LEGACY_LOCAL_KEY);
    if (legacyRaw) {
      const parsed = JSON.parse(legacyRaw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        initialBusinesses = parsed as Business[];
      }
    }
  } catch {
    initialBusinesses = null;
  }

  if (!initialBusinesses) {
    initialBusinesses = createInitialSeedBusinesses(DEFAULT_CURRENCY);
  }

  writeAllBusinessesToDb(dbInstance, initialBusinesses);
  dbInstance.run(
    "INSERT OR REPLACE INTO app_settings (key, value) VALUES ('default_currency', ?);",
    [DEFAULT_CURRENCY],
  );
  await enqueuePersist();

  return readStateFromDb(dbInstance);
}

export async function saveBusinessesToSqlite(businesses: Business[]): Promise<void> {
  if (!dbInstance) return;
  writeAllBusinessesToDb(dbInstance, businesses);
  await enqueuePersist();
}

export async function saveSettingToSqlite(
  key: SettingKey,
  value: string | null,
): Promise<void> {
  if (!dbInstance) return;
  if (value === null) {
    dbInstance.run('DELETE FROM app_settings WHERE key = ?;', [key]);
  } else {
    dbInstance.run('INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?);', [
      key,
      value,
    ]);
  }
  await enqueuePersist();
}

export function exportSqliteBinary(): Uint8Array | null {
  if (!dbInstance) return null;
  return dbInstance.export();
}

export async function importSqliteBinary(bytes: Uint8Array): Promise<LoadedLedgerState> {
  const SQL = await getSqlModule();
  const candidate = new SQL.Database(bytes);
  ensureSchema(candidate);
  const state = readStateFromDb(candidate);
  dbInstance = candidate;
  await enqueuePersist();
  return state;
}
