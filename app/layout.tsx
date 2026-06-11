import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'מסלול CRM',
  description: 'מסלול CRM לניהול נסיעות, תשלומים וקבלות',
  appleWebApp: {
    capable: true,
    title: 'מסלול CRM',
    statusBarStyle: 'default',
  },
};

export const viewport: Viewport = {
  themeColor: '#123f38',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="he" dir="rtl"><body>
    {children}
    <script dangerouslySetInnerHTML={{ __html: `if('serviceWorker' in navigator&&location.hostname!=='localhost'){window.addEventListener('load',()=>{navigator.serviceWorker.register('/sw.js').catch(()=>{})})}` }} />
  </body></html>;
}
