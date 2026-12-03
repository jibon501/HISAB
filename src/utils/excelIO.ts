import * as XLSX from 'xlsx';
import { SheetData } from '../db/hisabDb';

const BACKUP_STORE_KEY = 'hisab_browser_backups';

export interface BrowserBackupItem {
  name: string;
  modified: number;
  base64: string;
}

export function buildXlsxBytes(sheets: SheetData[]): Uint8Array {
  const wb = XLSX.utils.book_new();
  for (const s of sheets) {
    const aoa: (string | number | null)[][] = [s.columns, ...s.rows];
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    XLSX.utils.book_append_sheet(wb, ws, s.name);
  }
  return XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as Uint8Array;
}

export function parseXlsxBytes(buffer: ArrayBuffer): Record<string, Record<string, string>[]> {
  const wb = XLSX.read(buffer, { type: 'array' });
  const result: Record<string, Record<string, string>[]> = {};
  for (const name of wb.SheetNames) {
    const ws = wb.Sheets[name];
    if (!ws) continue;
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, {
      defval: '',
      raw: false,
    });
    result[name] = rows.map((r) => {
      const rec: Record<string, string> = {};
      for (const [k, v] of Object.entries(r)) {
        rec[k.trim()] = v == null ? '' : String(v);
      }
      return rec;
    });
  }
  return result;
}

function uint8ToBase64(bytes: Uint8Array): string {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

export function base64ToArrayBuffer(b64: string): ArrayBuffer {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

export function exportXlsxDownload(sheets: SheetData[]): string {
  const bytes = buildXlsxBytes(sheets);
  const d = new Date();
  const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}_${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(
    2,
    '0',
  )}`;
  const filename = `hisab-backup-${stamp}.xlsx`;

  // Save in local browser backup history (up to 10 recent)
  try {
    const list = listBrowserBackups();
    const next: BrowserBackupItem[] = [
      { name: filename, modified: Date.now(), base64: uint8ToBase64(bytes) },
      ...list.filter((b) => b.name !== filename),
    ].slice(0, 10);
    localStorage.setItem(BACKUP_STORE_KEY, JSON.stringify(next));
  } catch {
    // Ignore localStorage quota error; download still proceeds
  }

  const blob = new Blob([bytes.buffer as ArrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}

export function listBrowserBackups(): BrowserBackupItem[] {
  try {
    const raw = localStorage.getItem(BACKUP_STORE_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw) as BrowserBackupItem[];
    return list.sort((a, b) => b.modified - a.modified);
  } catch {
    return [];
  }
}
