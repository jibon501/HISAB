import { jsPDF } from 'jspdf';
import { DEBT_CATS, Txn } from '../types';
import { fmtDate, tk } from './format';

/**
 * লগবুকের তালিকা PDF করে, স্ক্রিনে যেভাবে দেখায় সেভাবেই:
 * খাত (ও নোট/বাকি), নিচে তারিখ, ডানে জমা (সবুজ +) বা খরচ (লাল -); ক্লিয়ার লেনদেন ধূসর ও কাটা দাগে।
 * বাংলা অক্ষর সঠিকভাবে রেন্ডার করতে A4 ক্যানভাসে এঁকে PDF পেজ হিসেবে সেভ করা হয়।
 */
export function exportTransactionsPdf(title: string, subtitle: string, txns: Txn[], filename: string): void {
  const W = 595;
  const H = 842;
  const SCALE = 2;
  const M = 32;
  const ROW = 36;

  const GREEN = '#2E7D32';
  const RED = '#C62828';
  const ORANGE = '#FB8C00';
  const GRAY = '#757575';

  const pages: HTMLCanvasElement[] = [];

  const newPage = () => {
    const canvas = document.createElement('canvas');
    canvas.width = W * SCALE;
    canvas.height = H * SCALE;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(SCALE, SCALE);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);
    pages.push(canvas);
    return ctx;
  };

  let ctx = newPage();
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 18px "Hind Siliguri", sans-serif';
  ctx.fillText(title, M, M + 16);

  ctx.fillStyle = GRAY;
  ctx.font = '10px "Hind Siliguri", sans-serif';
  ctx.fillText(subtitle, M, M + 34);

  let y = M + 46;
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(M, y);
  ctx.lineTo(W - M, y);
  ctx.stroke();
  y += 6;

  if (txns.length === 0) {
    ctx.fillStyle = '#0F172A';
    ctx.font = '12px "Hind Siliguri", sans-serif';
    ctx.fillText('কোনো লেনদেন নেই', M, y + 24);
  }

  const drawStrike = (x1: number, x2: number, sy: number, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x1, sy);
    ctx.lineTo(x2, sy);
    ctx.stroke();
  };

  txns.forEach((t, i) => {
    if (y + ROW > H - M - 24) {
      ctx = newPage();
      y = M;
    }
    const credit = t.type === 'credit';
    const tint = t.cleared ? GRAY : credit ? GREEN : RED;
    const strike = t.cleared;

    if (i % 2 === 1) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
      ctx.fillRect(M - 6, y, W - 2 * M + 12, ROW);
    }

    ctx.font = 'bold 12px "Hind Siliguri", sans-serif';
    ctx.fillStyle = strike ? GRAY : '#0F172A';
    ctx.textAlign = 'left';
    ctx.fillText(t.category, M, y + 14);
    const catW = ctx.measureText(t.category).width;
    if (strike) drawStrike(M, M + catW, y + 10, GRAY);

    if (t.baki) {
      ctx.font = 'bold 10px "Hind Siliguri", sans-serif';
      ctx.fillStyle = strike ? GRAY : ORANGE;
      const bakiTxt = '  বাকি';
      ctx.fillText(bakiTxt, M + catW, y + 14);
      if (strike) drawStrike(M + catW, M + catW + ctx.measureText(bakiTxt).width, y + 10, GRAY);
    } else if (DEBT_CATS.has(t.category) && t.note.trim()) {
      ctx.font = '10px "Hind Siliguri", sans-serif';
      ctx.fillStyle = GRAY;
      const noteTxt = `  ${t.note}`;
      ctx.fillText(noteTxt, M + catW, y + 14);
      if (strike) drawStrike(M + catW, M + catW + ctx.measureText(noteTxt).width, y + 10, GRAY);
    }

    const note = t.note.trim() && !t.baki && !DEBT_CATS.has(t.category) ? ` • ${t.note}` : '';
    const bakiNote = t.baki && t.note.trim() ? ` • ${t.note}` : '';
    const subTxt = `${fmtDate(t.date)}${note}${bakiNote}`;
    ctx.font = '9.5px "Hind Siliguri", sans-serif';
    ctx.fillStyle = GRAY;
    ctx.fillText(subTxt, M, y + 28);
    if (strike) drawStrike(M, M + ctx.measureText(subTxt).width, y + 25, GRAY);

    const amtTxt = (credit ? '+' : '-') + tk(t.amount);
    ctx.font = 'bold 12px "Hind Siliguri", sans-serif';
    ctx.fillStyle = tint;
    ctx.textAlign = 'right';
    ctx.fillText(amtTxt, W - M, y + 20);
    if (strike) {
      const aw = ctx.measureText(amtTxt).width;
      drawStrike(W - M - aw, W - M, y + 16, tint);
    }
    ctx.textAlign = 'left';

    y += ROW;
  });

  if (txns.length > 0) {
    if (y + 30 > H - M) {
      ctx = newPage();
      y = M;
    }
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(M, y + 4);
    ctx.lineTo(W - M, y + 4);
    ctx.stroke();

    const net = txns.reduce((s, t) => s + (t.type === 'credit' ? t.amount : -t.amount), 0);
    ctx.font = 'bold 12px "Hind Siliguri", sans-serif';
    ctx.fillStyle = '#0F172A';
    ctx.textAlign = 'right';
    ctx.fillText(`মোট: ${tk(net)}`, W - M, y + 22);
    ctx.textAlign = 'left';
  }

  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  pages.forEach((canvas, idx) => {
    if (idx > 0) doc.addPage('a4', 'portrait');
    const dataUrl = canvas.toDataURL('image/png');
    doc.addImage(dataUrl, 'PNG', 0, 0, W, H);
  });
  doc.save(filename);
}
