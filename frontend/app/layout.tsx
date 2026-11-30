import type { Metadata } from 'next';
import './globals.css';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';

export const metadata: Metadata = {
  title: 'SmartFlood 3-Sensor AI — Pemantauan Banjir & Prediksi Luapan Real-Time',
  description:
    'Dashboard pemantauan ketinggian air 3-zona (ESP32 + HC-SR04 TDMA), Kembar Digital 3D, prediksi LSTM & kecepatan luapan Manning, serta Sitrep BNPB.',
  keywords: ['IoT', 'banjir', 'ESP32', 'HC-SR04', 'LSTM', 'Digital Twin 3D'],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#f8fafc" />
      </head>
      <body className="font-sans min-h-screen bg-background text-foreground antialiased selection:bg-primary/10 selection:text-primary">
        <TooltipProvider>
          {children}
          <Toaster position="top-right" richColors />
        </TooltipProvider>
      </body>
    </html>
  );
}
