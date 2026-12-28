import type { MetadataRoute } from 'next';
import { ENDERECO } from '@/servidor/config';
export const dynamic = 'force-dynamic';
export default function robots(): MetadataRoute.Robots { return { rules: { userAgent: '*', allow: '/', disallow: ['/painel', '/editor', '/admin', '/primeiro-acesso', '/api/', '/loja/'] }, sitemap: `${ENDERECO()}/sitemap.xml` }; }
