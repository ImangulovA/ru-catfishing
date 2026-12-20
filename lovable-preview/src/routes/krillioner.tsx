import { createFileRoute } from "@tanstack/react-router";

import { KrillionerDemo } from "@/components/krillioner/KrillionerDemo";

const TITLE = "Кто хочет стать криллионером? — демонстрация анимаций";
const DESCRIPTION =
  "Креветка в студийном кресле реактивно улетает вправо в новые пространства: рывки между сценами, шкала сумм и финал.";

export const Route = createFileRoute("/krillioner")({
  component: KrillionerDemo,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
});
