import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { TrainTracks } from "@/components/games/boards/TrainTracks";
import { daySearchSchema } from "@/lib/game/calendar";

const TITLE = "Train Tracks — проложите железную дорогу от входа до выхода";
const DESCRIPTION =
  "Ежедневная головоломка: одна непрерывная дорога, числа у строк и столбцов говорят, сколько в них рельсов.";

function Page(): ReactElement {
  const { day } = Route.useSearch();
  return <TrainTracks key={day ?? "today"} {...(day === undefined ? {} : { requestedDay: day })} />;
}

export const Route = createFileRoute("/train-tracks")({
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
