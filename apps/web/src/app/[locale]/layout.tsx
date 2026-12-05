
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { notFound } from "next/navigation";

import ConsentManager from "@/components/privacy/ConsentManager";
import Navbar from "@/components/layout/navbar/Navbar";
import Footer from "@/components/layout/footer/Footer";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { NotificationProvider } from "@/components/notifications/NotificationProvider";

const locales = ["es", "en", "de"];

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!locales.includes(locale)) {
    notFound();
  }

  const messages = await getMessages();
  const preview = process.env.NEXT_PUBLIC_PRODUCTION_PREVIEW === "true";
  const previewLabel: Record<string, string> = {
    en: "Production preview · Read-only. Account actions are unavailable.",
    es: "Vista previa de producción · Solo lectura. Las acciones de cuenta no están disponibles.",
    de: "Produktionsvorschau · Schreibgeschützt. Kontofunktionen sind nicht verfügbar.",
  };


  return (
    <NextIntlClientProvider messages={messages}>
      <NotificationProvider>
        <AuthProvider>
          {preview ? (
            <aside className="fixed inset-x-0 bottom-0 z-[100] bg-veci-text px-4 py-2 text-center text-sm text-veci-canvas">
              {previewLabel[locale]}
            </aside>
          ) : <ConsentManager />}
          <Navbar />
          {children}
          <Footer />
        </AuthProvider>
      </NotificationProvider>
    </NextIntlClientProvider>
  );
}

