import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { Anagram } from "@/components/games/anagram/Anagram";
import { ANAGRAM_EN } from "@/components/games/anagram/words";
import { daySearchSchema } from "@/lib/game/calendar";
import { hubGame } from "@/lib/hub/games";

const TITLE = "Anagram Daily — two clues, two words, one anagram";
const DESCRIPTION =
  "A daily word game: solve two clues, then anagram all their letters into a third word.";

function AnagramDailyPage(): ReactElement {
  const { day } = Route.useSearch();
  return (
    <Anagram
      key={day ?? "today"}
      game={hubGame("anagram-daily")}
      words={ANAGRAM_EN}
      {...(day === undefined ? {} : { requestedDay: day })}
    />
  );
}

export const Route = createFileRoute("/anagram-daily")({
  component: AnagramDailyPage,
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
