import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { Acrostic } from "@/components/games/acrostic/Acrostic";
import { daySearchSchema } from "@/lib/game/calendar";

const TITLE = "Акросстих — скрытый факт из ответов на подсказки";
const DESCRIPTION =
  "Ежедневная игра: отвечайте на подсказки, буквы ответов складываются в скрытый факт.";

function Page(): ReactElement {
  const { day } = Route.useSearch();
  return <Acrostic key={day ?? "today"} {...(day === undefined ? {} : { requestedDay: day })} />;
}

export const Route = createFileRoute("/acrosstikh")({
  component: Page,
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
