import type { Metadata, Viewport } from "next";
import { Heebo } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Provider } from "@/components/provider";
import { appConfig } from "@/config/app.config";

const heebo = Heebo({
  variable: "--font-heebo",
  subsets: ["hebrew", "latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("app");
  return {
    title: t("name"),
    description: t("description"),
    // All made from public/logo.svg (spec 13). The manifest comes from app/manifest.ts.
    icons: {
      icon: [
        { url: "/logo.svg", type: "image/svg+xml" },
        { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      ],
      apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    },
    // On an iPhone, added to the home screen: opens without the browser's bar, named so.
    appleWebApp: { capable: true, title: t("name"), statusBarStyle: "default" },
  };
}

export const viewport: Viewport = {
  themeColor: appConfig.themeColor,
  // Lets an iPhone report its safe areas (env(safe-area-inset-*)): without it they are 0,
  // and the bottom navigation sat on the home indicator. The status bar style is "default",
  // so the page still starts below the status bar.
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang={appConfig.locale} dir={appConfig.direction} className={heebo.variable}>
      {/* Every page clear of a notch when the phone is held sideways (viewport-fit=cover).
          Fixed elements (the bottom navigation, toasts) add their own insets. */}
      <body
        style={{
          paddingLeft: "env(safe-area-inset-left)",
          paddingRight: "env(safe-area-inset-right)",
        }}
      >
        <NextIntlClientProvider>
          <Provider locale={appConfig.intlLocale}>{children}</Provider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
