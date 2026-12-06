import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { Krugozor } from "@/components/games/krugozor/Krugozor";
import { daySearchSchema } from "@/lib/game/calendar";

const TITLE = "Кругозор — четыре короткие викторины в день";
const DESCRIPTION =
  "Ежедневная игра: четыре викторины, в каждой три сердца и три орба. Соберите 6 орбов из 12.";

function Page(): ReactElement {
  const { day } = Route.useSearch();
  return <Krugozor key={day ?? "today"} {...(day === undefined ? {} : { requestedDay: day })} />;
}

export const Route = createFileRoute("/krugozor")({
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
