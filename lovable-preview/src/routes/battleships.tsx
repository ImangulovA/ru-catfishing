import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { Battleships } from "@/components/games/boards/Battleships";
import { daySearchSchema } from "@/lib/game/calendar";

const TITLE = "Battleships — найдите спрятанный флот";
const DESCRIPTION =
  "Ежедневная головоломка: числа у строк и столбцов подсказывают, где стоят корабли. Решается логикой, без угадывания.";

function Page(): ReactElement {
  const { day } = Route.useSearch();
  return <Battleships key={day ?? "today"} {...(day === undefined ? {} : { requestedDay: day })} />;
}

export const Route = createFileRoute("/battleships")({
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
