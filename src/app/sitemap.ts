import type { MetadataRoute } from 'next';
import { ENDERECO } from '@/servidor/config';
export const dynamic = 'force-dynamic';
export default function sitemap(): MetadataRoute.Sitemap { return ['', '/termos', '/privacidade', '/demo/essencial', '/demo/vitrine'].map(u => ({ url: ENDERECO() + u })); }
