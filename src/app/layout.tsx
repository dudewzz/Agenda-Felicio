import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  icons: { icon: '/kaavora-logo.svg' },
  title: "Kaavora | Plataforma Escolar",
  description:
    "Plataforma escolar para organização dos espaços e gestão da biblioteca da Escola Estadual Felício Pereira de Araújo.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
