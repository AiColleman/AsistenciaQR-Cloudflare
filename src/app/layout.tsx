import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AsisControl v3 — Sistema de Asistencia Escolar y Control de Ingreso en Tiempo Real',
  description:
    'Control de ingreso ágil en puerta y pase de lista en aula para instituciones educativas. Notificaciones en tiempo real a costo $0 sin depender de WhatsApp.',
  keywords: [
    'asistencia escolar',
    'control de ingreso',
    'colegio',
    'puerta escolar',
    'asistencia en aula',
    'tiempo real',
    'web push',
    'educacion peru',
  ],
  authors: [{ name: 'AsisControl Team' }],
  robots: 'index, follow',
  openGraph: {
    title: 'AsisControl v3 — Sistema de Asistencia Escolar y Control de Ingreso',
    description:
      'Control de ingreso y asistencia escolar en tiempo real. 0 costo de mensajería, 100% privacidad de menores y trazabilidad auditada.',
    type: 'website',
    locale: 'es_PE',
  },
};

export const viewport: Viewport = {
  themeColor: '#07090e',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>{children}</body>
    </html>
  );
}
