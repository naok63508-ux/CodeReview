import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { auth } from "@/lib/auth";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { RealtimeProvider } from "@/components/realtime-provider";
import { Toaster } from "@/components/ui/sonner";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    template: "%s | Codeflow",
    default: "Codeflow - Code review colaborativo com IA",
  },
  description: "Plataforma de code review colaborativo assistida por IA inteligente.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();

  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
          <RealtimeProvider userId={session?.user?.id as string}>
            {children}
            <Toaster />
          </RealtimeProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
