import type { Metadata } from 'next';
import type { ReactNode } from 'react';
export const metadata: Metadata = { title: { default: 'Administração', template: '%s | Administração' }, robots: { index: false } };
export default function Raiz({ children }: { children: ReactNode }) { return children; }
