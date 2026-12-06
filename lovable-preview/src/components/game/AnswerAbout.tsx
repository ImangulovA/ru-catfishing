import { useQuery } from "@tanstack/react-query";
import type { ReactElement } from "react";

import { wikiAboutQuery } from "@/lib/game/wiki-image";

/**
 * What the answered article is, in a few plain words from Wikipedia; nothing when Wikipedia has no text.
 *
 * @param props - Title of the answered article.
 * @returns The short text, a placeholder while it loads, or null.
 */
export function AnswerAbout(props: { title: string }): ReactElement | null {
  const { data, isPending } = useQuery(wikiAboutQuery(props.title));
  if (isPending) {
    return <p className="kr-about kr-about--loading" aria-hidden="true" />;
  }
  if (data === null || data === undefined) {
    return null;
  }
  return (
    <div className="kr-about">
      {data.what === "" ? null : <p className="kr-about__what">{data.what}</p>}
      {data.text === "" ? null : <p className="pb-body">{data.text}</p>}
      <p className="pb-caption pb-muted">Текст: Википедия</p>
    </div>
  );
}
