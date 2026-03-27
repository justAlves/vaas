// Root layout — required by Next.js.
// html/body and locale setup live in app/[locale]/layout.tsx.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
