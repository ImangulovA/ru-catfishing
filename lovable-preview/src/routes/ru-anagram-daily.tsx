import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { Anagram } from "@/components/games/anagram/Anagram";
import { ANAGRAM_RU } from "@/components/games/anagram/words";
import { daySearchSchema } from "@/lib/game/calendar";
import { hubGame } from "@/lib/hub/games";

const TITLE = "Анаграмма дня — соберите третье слово из букв двух";
const DESCRIPTION =
  "Ежедневная игра в слова: две подсказки, два слова, из всех их букв складывается третье.";

function RuAnagramPage(): ReactElement {
  const { day } = Route.useSearch();
  return (
    <Anagram
      key={day ?? "today"}
      game={hubGame("anagramma")}
      words={ANAGRAM_RU}
      {...(day === undefined ? {} : { requestedDay: day })}
    />
  );
}

export const Route = createFileRoute("/ru-anagram-daily")({
  component: RuAnagramPage,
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
