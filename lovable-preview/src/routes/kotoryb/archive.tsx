import { createFileRoute } from "@tanstack/react-router";

import { ArchivePage } from "@/components/game/ArchivePage";

const TITLE = "Архив — Которыб";
const DESCRIPTION = "Все дни Которыба в календаре: выберите день и сыграйте его.";

export const Route = createFileRoute("/kotoryb/archive")({
  component: ArchivePage,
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
