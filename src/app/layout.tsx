import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import PWARegister from "@/components/pwa-register";
import OfflineIndicator from "@/components/offline-indicator";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0b1220" },
    { media: "(prefers-color-scheme: light)", color: "#f4f6fa" },
  ],
};

export const metadata: Metadata = {
  title: "TechAssist — Gestão de assistência técnica",
  description:
    "Sistema interno de ordens de serviço, clientes, equipamentos e estoque para assistência técnica.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "TechAssist",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/pwa-192x192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('techassist-tema');if(t==='claro'||t==='escuro'){document.documentElement.dataset.tema=t;}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-fundo text-texto">
        {children}
        <PWARegister />
        <OfflineIndicator />
      </body>
    </html>
  );
}