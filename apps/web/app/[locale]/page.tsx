import { useTranslations } from "next-intl";

export default function HomePage() {
  const t = useTranslations("common");

  return (
    <main className="flex flex-1 flex-col items-center justify-center">
      <p className="text-zinc-500">{t("loading")}</p>
    </main>
  );
}
