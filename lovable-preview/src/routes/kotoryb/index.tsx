import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { Game } from "@/components/game/Game";
import { daySearchSchema } from "@/lib/game/calendar";

const TITLE = "Которыб — угадайте статью Википедии по категориям";
const DESCRIPTION =
  "Ежедневная игра: десять статей Википедии, у каждой видны только категории. Одна попытка на статью.";

function KotorybPage(): ReactElement {
  const { day } = Route.useSearch();
  return <Game key={day ?? "today"} requestedDay={day} />;
}

export const Route = createFileRoute("/kotoryb/")({
  component: KotorybPage,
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
  validateSearch: daySearchSchema,
});
