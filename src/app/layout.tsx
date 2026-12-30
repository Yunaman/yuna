import type { Metadata, Viewport } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'ONICE — Live with intention', description: 'YUNA personal life OS. A quieter way to build a life you love.', manifest: '/manifest.json', icons: { icon: '/favicon.svg', apple: '/apple-touch-icon.png' } };
export const viewport: Viewport = { themeColor: '#090D14', width: 'device-width', initialScale: 1, viewportFit: 'cover' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
