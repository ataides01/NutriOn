import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NutriOn",
  description: "Gestao de pacientes, avaliacoes e dietas para nutricionistas"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
