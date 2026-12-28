import Link from 'next/link';
import type { ReactNode } from 'react';
export default function Conta({ children }: { children: ReactNode }) {
  return <div className="cx"><aside><Link className="marca dis" href="/">cashwear</Link><img src="/fotos/grupo-1.webp" alt="" /><span /></aside><main>{children}</main></div>;
}
