import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Showdownn 2.0 · MUKTI",
};

export default function ShowdownnLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
