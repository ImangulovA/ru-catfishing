import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { Flights } from "@/components/games/flights/Flights";
import { daySearchSchema } from "@/lib/game/calendar";

const TITLE = "Куда летим? — найдите загаданный город";
const DESCRIPTION =
  "Ежедневная игра: летайте между городами и по подсказкам найдите загаданный город за 15 перелётов.";

function Page(): ReactElement {
  const { day } = Route.useSearch();
  return <Flights key={day ?? "today"} {...(day === undefined ? {} : { requestedDay: day })} />;
}

export const Route = createFileRoute("/destination_unknown")({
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
