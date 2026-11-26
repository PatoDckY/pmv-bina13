import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PMV Bina 13",
  description: "Registro de seguimiento de pedidos (proyecto académico).",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-MX" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
