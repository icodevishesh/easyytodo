import type { Metadata } from "next";
import { Playwrite_GB_S } from "next/font/google";
import { Toaster } from "react-hot-toast";
import "./globals.css";

// "Cause" is not available in next/font/google, so it is loaded
// via @font-face in globals.css using a Google Fonts @import.
const playwrite = Playwrite_GB_S({
  variable: "--font-playwrite",
  display: "swap",
});

export const metadata: Metadata = {
  title: "easyytodo",
  description: "Today's work, sorted.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${playwrite.variable}`}>
      <body className="min-h-screen">
        {children}
        <Toaster
          position="top-center"
          toastOptions={{
            duration: 3000,
            style: {
              background: "var(--app-panel, #18181b)",
              color: "#ffffff",
              border: "1px solid var(--app-line, #27272a)",
              fontFamily: "inherit",
              fontSize: "14px",
            },
          }}
        />
      </body>
    </html>
  );
}
