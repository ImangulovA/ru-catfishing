import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { ResultsPage } from "@/components/game/ResultsPage";
import { daySearchSchema } from "@/lib/game/calendar";

const TITLE = "Таблица дня — Которыб";
const DESCRIPTION = "Результаты игроков Которыба за день: места, баллы и улов по статьям.";

function ResultsRoute(): ReactElement {
  const { day } = Route.useSearch();
  return <ResultsPage key={day ?? "today"} requestedDay={day} />;
}

export const Route = createFileRoute("/kotoryb/results")({
  component: ResultsRoute,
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
