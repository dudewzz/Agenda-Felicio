import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  icons: { icon: '/agenda-felicio.svg' },
  title: "Agenda Felício | Gestão Escolar",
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
