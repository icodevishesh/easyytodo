import type { Metadata } from "next";
import { Playwrite_GB_S, Roboto } from "next/font/google";
import { Toaster } from "react-hot-toast";
import "./globals.css";

// "Cause" is not available in next/font/google, so it is loaded
// via @font-face in globals.css using a Google Fonts @import.
// Playwrite stays the "display" font for page titles and the app name (.font-display);
// Roboto is the app-wide default body font (see :root in globals.css).
const playwrite = Playwrite_GB_S({
  variable: "--font-playwrite",
  display: "swap",
});

const roboto = Roboto({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-roboto",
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
    <html lang="en" className={`${playwrite.variable} ${roboto.variable}`}>
      <body className={`${roboto.className} min-h-screen`}>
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
