import { createFileRoute } from "@tanstack/react-router";

import { Hub } from "@/components/hub/Hub";

const TITLE = "Игры дня — ежедневные головоломки";
const DESCRIPTION =
  "Которыб, Кругозор, Куда летим?, Акросстих и другие игры: по одной новой головоломке в день, серии и история.";

export const Route = createFileRoute("/")({
  component: Hub,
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
