import type { Metadata } from "next";
import { ThemeProvider } from "@/components/theme-provider";
import { UIPreferencesProvider } from "@/components/ui-preferences-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Taskflow — Bilingual UAE Task Workspace",
  description:
    "Professional bilingual English & Arabic full-stack Todo workspace powered by Next.js, shadcn/ui, FastAPI, and Supabase.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <body className="min-h-screen bg-[#F8FAFC] text-slate-900 dark:bg-[#0B0F17] dark:text-slate-100">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <UIPreferencesProvider>{children}</UIPreferencesProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
