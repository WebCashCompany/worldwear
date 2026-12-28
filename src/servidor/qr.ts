import 'server-only';
import QR from 'qrcode';
export const qrSvg = (t: string) => QR.toString(t, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#111111', light: '#ffffff' } });
