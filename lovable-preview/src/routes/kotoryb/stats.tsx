import { createFileRoute } from "@tanstack/react-router";

import { StatsPage } from "@/components/game/StatsPage";

const TITLE = "Статистика — Которыб";
const DESCRIPTION = "Ваша статистика в Которыбе: серии, средний результат, лучшие и худшие дни.";

export const Route = createFileRoute("/kotoryb/stats")({
  component: StatsPage,
  head: () => ({
    meta: [
      { title: TITLE },
      { content: DESCRIPTION, name: "description" },
      { content: TITLE, property: "og:title" },
      { content: DESCRIPTION, property: "og:description" },
      { content: "website", property: "og:type" },
      { content: "summary", name: "twitter:card" },
    ],
  }),
});
