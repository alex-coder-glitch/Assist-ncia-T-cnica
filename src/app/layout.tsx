import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "TechAssist — Gestão de assistência técnica",
  description:
    "Sistema interno de ordens de serviço, clientes, equipamentos e estoque para assistência técnica.",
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
      </body>
    </html>
  );
}