import { create as createQr } from 'qrcode/lib/core/qrcode.js';

const LOC_QR_PREFIX = 'memorybox://loc/';

export function encodeLocationQr(locationId: string): string {
  return `${LOC_QR_PREFIX}${locationId.trim()}`;
}

export type DecodedScanPayload =
  | { kind: 'location'; locationId: string }
  | { kind: 'barcode'; barcode: string }
  | { kind: 'text'; text: string };

export function decodeScanPayload(raw: string): DecodedScanPayload {
  const s = (raw || '').trim();
  if (s.startsWith(LOC_QR_PREFIX)) {
    const locationId = s.slice(LOC_QR_PREFIX.length).split(/[?#\s]/)[0].trim();
    if (locationId) return { kind: 'location', locationId };
  }
  // Standard retail barcodes: EAN-8, UPC-E, UPC-A, EAN-13, ITF-14
  if (/^\d{8,14}$/.test(s)) {
    return { kind: 'barcode', barcode: s };
  }
  return { kind: 'text', text: s };
}

export interface QrMatrix {
  size: number;
  rows: boolean[][];
}

export function buildQrMatrix(text: string, level: 'L' | 'M' | 'Q' | 'H' = 'M'): QrMatrix {
  const qr = createQr(text || 'memorybox', { errorCorrectionLevel: level });
  const size = qr.modules.size;
  const rows: boolean[][] = [];
  for (let r = 0; r < size; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < size; c++) {
      row.push(Boolean(qr.modules.get(r, c)));
    }
    rows.push(row);
  }
  return { size, rows };
}

export function buildQrSvg(
  text: string,
  sizePx = 180,
  fg = '#18181B',
  bg = '#FFFFFF',
  quietZone = 2
): string {
  const { size, rows } = buildQrMatrix(text);
  const total = size + quietZone * 2;
  const rects: string[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (rows[r][c]) {
        rects.push(`<rect x="${c + quietZone}" y="${r + quietZone}" width="1" height="1"/>`);
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${sizePx}" height="${sizePx}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="${bg}"/><g fill="${fg}">${rects.join('')}</g></svg>`;
}
