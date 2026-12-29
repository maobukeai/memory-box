declare module 'qrcode/lib/core/qrcode.js' {
  export interface QrModules {
    size: number;
    data: Uint8Array;
    get(row: number, col: number): number;
  }
  export interface QrCodeData {
    modules: QrModules;
    version: number;
  }
  export function create(
    text: string,
    options?: { errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H' }
  ): QrCodeData;
}
