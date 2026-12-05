import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { Toaster } from "@/components/ui/sonner";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "PyJourney - Estudos de Python do zero aos sistemas",
    template: "%s | PyJourney",
  },
  description:
    "Plataforma pessoal para documentar e acompanhar a jornada de estudos de Python: roadmap, anotacoes, snippets, projetos, revisao espacada e mais.",
  applicationName: "PyJourney",
  keywords: [
    "Python",
    "estudos",
    "roadmap",
    "programacao",
    "FastAPI",
    "aprendizado",
    "revisao espacada",
  ],
  authors: [{ name: "PyJourney" }],
  openGraph: {
    type: "website",
    locale: "pt_BR",
    url: siteUrl,
    siteName: "PyJourney",
    title: "PyJourney - Estudos de Python do zero aos sistemas",
    description:
      "Roadmap, anotacoes, snippets, projetos e revisao espacada para sua jornada em Python.",
  },
  twitter: {
    card: "summary_large_image",
    title: "PyJourney",
    description: "Sua jornada de estudos de Python, organizada em um so lugar.",
  },
  icons: {
    icon: "/icon.svg",
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8fafc" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1220" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning className={inter.variable}>
      <body className="font-sans">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
