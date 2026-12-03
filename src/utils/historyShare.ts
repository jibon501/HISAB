import { HistoryItem } from '../types';
import { debtTotal, fmtDate, fmtDateShort, tk } from './format';

export function buildHistoryCanvas(person: string, items: HistoryItem[]): HTMLCanvasElement {
  const width = 720;
  const pad = 40;
  const rowH = 72;
  const headH = 150;
  const footH = 110;
  const comments = items.filter((i) => i.comment.trim().length > 0);
  const height = Math.round(headH + rowH * items.length + footH + 40 * comments.length);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext('2d')!;

  c.fillStyle = '#FFFFFF';
  c.fillRect(0, 0, width, height);

  // Person title centered
  c.fillStyle = '#000000';
  c.font = 'bold 40px "Hind Siliguri", sans-serif';
  c.textAlign = 'center';
  c.fillText(person, width / 2, 85);

  c.strokeStyle = '#CBD5E1';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(pad, headH - 12);
  c.lineTo(width - pad, headH - 12);
  c.stroke();

  let y = headH + 40;
  let remaining = 0;
  const green = '#2E7D32';

  for (const h of items) {
    remaining += h.delta;
    c.textAlign = 'left';
    c.font = '26px "Hind Siliguri", sans-serif';
    c.fillStyle = h.payment ? green : '#64748B';
    c.fillText(fmtDate(h.date), pad, y);

    c.font = '30px "Hind Siliguri", sans-serif';
    c.fillStyle = h.payment ? green : '#0F172A';
    c.fillText(h.label, pad + 190, y);

    c.font = 'bold 30px "Hind Siliguri", sans-serif';
    c.fillStyle = h.payment ? green : '#0F172A';
    c.textAlign = 'right';
    c.fillText(tk(h.amount), width - pad, y);
    y += rowH;
  }

  c.strokeStyle = '#CBD5E1';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(pad, y - rowH + 28);
  c.lineTo(width - pad, y - rowH + 28);
  c.stroke();

  const [totalLabel, totalAmount] = debtTotal(remaining);
  const rest = Math.abs(remaining) <= 0.0001 ? 'সমস্ত দেনা-পাওনা ক্লিয়ার' : `${totalLabel}=${tk(totalAmount)}`;
  c.font = 'bold 32px "Hind Siliguri", sans-serif';
  c.fillStyle = '#0F172A';
  c.textAlign = 'right';
  c.fillText(rest, width - pad, y + 20);

  let cy = y + 70;
  c.textAlign = 'left';
  c.font = '24px "Hind Siliguri", sans-serif';
  c.fillStyle = '#64748B';
  for (const h of comments) {
    c.fillText(`${fmtDateShort(h.date)} - ${h.comment}`, pad, cy);
    cy += 40;
  }

  return canvas;
}

export async function saveHistoryImage(person: string, items: HistoryItem[]): Promise<boolean> {
  try {
    const canvas = buildHistoryCanvas(person, items);
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
    if (!blob) return false;
    const filename = `hisab_${person}_${Date.now()}.png`.replace(/\s+/g, '_');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}

export function buildHistoryText(person: string, items: HistoryItem[]): string {
  let remaining = 0;
  const lines: string[] = [person];
  for (const h of items) {
    remaining += h.delta;
    lines.push(`${fmtDate(h.date)}  ${h.label}  ${tk(h.amount)}`);
  }
  const [totalLabel, totalAmount] = debtTotal(remaining);
  lines.push(
    Math.abs(remaining) <= 0.0001 ? 'সমস্ত দেনা-পাওনা ক্লিয়ার' : `${totalLabel}=${tk(totalAmount)}`,
  );
  for (const h of items) {
    if (h.comment.trim()) {
      lines.push(`${fmtDateShort(h.date)} - ${h.comment}`);
    }
  }
  return lines.join('\n');
}

export async function shareHistory(
  person: string,
  items: HistoryItem[],
): Promise<'shared' | 'copied' | 'failed'> {
  try {
    const canvas = buildHistoryCanvas(person, items);
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
    const filename = `hisab_${person}.png`.replace(/\s+/g, '_');

    if (blob && typeof navigator !== 'undefined' && navigator.share) {
      const file = new File([blob], filename, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: person });
        return 'shared';
      }
      await navigator.share({ title: person, text: buildHistoryText(person, items) });
      return 'shared';
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(buildHistoryText(person, items));
      return 'copied';
    }
    return 'failed';
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') return 'shared';
    return 'failed';
  }
}
