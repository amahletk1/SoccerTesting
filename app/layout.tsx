
import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Toaster } from "react-hot-toast";

export const metadata: Metadata = {
  title: "KIPIXI | Football Performance Intelligence",
  description:
    "Discover African football talent and connect players, scouts and agents through KIPIXI — Football Performance Intelligence.",
  icons: {
    icon: "/player-fynder-logo.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: true,
  themeColor: "#080808",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased bg-[#080808] text-white">
        {children}

        <Toaster
          position="top-center"
          toastOptions={{
            duration: 3500,
            style: {
              background: "#151515",
              color: "#FFFFFF",
              border: "1px solid rgba(255,255,255,0.10)",
              borderRadius: "12px",
              fontSize: "14px",
              fontWeight: "500",
              padding: "12px 16px",
              boxShadow: "0 12px 35px rgba(0, 0, 0, 0.45)",
            },
            success: {
              iconTheme: {
                primary: "#DC2626",
                secondary: "#FFFFFF",
              },
            },
            error: {
              iconTheme: {
                primary: "#EF4444",
                secondary: "#FFFFFF",
              },
            },
          }}
        />
      </body>
    </html>
  );
}
