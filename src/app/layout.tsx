import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Mono, Atkinson_Hyperlegible_Next } from "next/font/google";
import "./globals.css";

// Letra diseñada para distinguir caracteres parecidos; útil en usuarios y contraseñas.
const texto = Atkinson_Hyperlegible_Next({
  subsets: ["latin"],
  variable: "--fuente-texto",
});
const codigo = Atkinson_Hyperlegible_Mono({
  subsets: ["latin"],
  variable: "--fuente-codigo",
});

export const metadata: Metadata = {
  title: "Seguimiento de pedidos",
  description: "Registro de seguimiento de pedidos (proyecto académico).",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-MX" className={`${texto.variable} ${codigo.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
