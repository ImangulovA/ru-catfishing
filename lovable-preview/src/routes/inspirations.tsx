import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import type { ReactElement } from "react";

import { Button } from "@/design-system/reading-room/Button";
import { INSPIRATIONS } from "@/lib/hub/inspirations";

const TITLE = "Игры других авторов — Игры дня";
const DESCRIPTION =
  "Словесные, географические и логические ежедневные игры других авторов, которые вдохновляют Амаля Имангулова.";
const FILTERS = [
  { tag: "all", label: "Все" },
  { tag: "words", label: "Слова" },
  { tag: "geography", label: "География" },
  { tag: "trivia", label: "Викторины" },
  { tag: "logic", label: "Логика" },
  { tag: "crossword", label: "Кроссворды" },
  { tag: "puzzlehunt", label: "Пазлханты" },
  { tag: "skill", label: "Ловкость" },
];

function InspirationsPage(): ReactElement {
  const [filter, setFilter] = useState("all");
  const games = INSPIRATIONS.filter((game) => filter === "all" || game.tags.includes(filter));
  return (
    <div className="pb-root kr-hub">
      <header className="kr-hub__top kr-answer">
        <Link className="kr-link" to="/">
          ← Все игры
        </Link>
        <h1 className="pb-title">Игры других авторов</h1>
      </header>
      <main className="kr-hub__main">
        <div className="kr-row" aria-label="Категории игр">
          {FILTERS.map(({ tag, label }) => (
            <Button
              key={tag}
              variant="secondary"
              aria-pressed={filter === tag}
              className="kr-inspiration-filter"
              onClick={() => {
                setFilter(tag);
              }}
            >
              {label}
            </Button>
          ))}
        </div>
        <p className="pb-caption pb-muted" role="status">
          Игр: {games.length}
        </p>
        <ul className="kr-hub__grid kr-inspirations">
          {games.map((game) => (
            <li key={game.url} className="kr-card kr-inspiration">
              <img
                className="kr-inspiration__image"
                src={game.image}
                alt={game.title}
                loading="lazy"
              />
              <div className="kr-answer">
                <h2 className="kr-card__title">{game.title}</h2>
                <p className="pb-caption pb-muted">{game.author}</p>
              </div>
              <p className="pb-body">{game.description}</p>
              <div className="kr-row kr-inspiration__actions">
                <a
                  className="pb-btn pb-btn--secondary kr-solid kr-bubbles"
                  href={game.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${game.title}: открыть сайт (в новой вкладке)`}
                >
                  Открыть сайт ↗
                </a>
                {game.related === null ? null : (
                  <Link className="kr-link" to={game.related.to}>
                    {game.related.name}
                  </Link>
                )}
              </div>
            </li>
          ))}
        </ul>
      </main>
      <footer className="kr-hub__foot pb-body">Подборка Амаля Имангулова</footer>
    </div>
  );
}

export const Route = createFileRoute("/inspirations")({
  component: InspirationsPage,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});
