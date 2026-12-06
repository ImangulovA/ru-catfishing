import { useQuery } from "@tanstack/react-query";
import type { ReactElement } from "react";

import { wikiImageQuery } from "@/lib/game/wiki-image";

export interface AnswerImageProps {
  /** Title of the answered article. */
  title: string;
}

/**
 * The Wikipedia picture of an answered article; shows nothing when the article has none.
 *
 * @param props - Component props.
 * @returns The picture, a placeholder while it loads, or null.
 */
export function AnswerImage(props: AnswerImageProps): ReactElement | null {
  const { title } = props;
  const { data, isPending } = useQuery(wikiImageQuery(title));
  if (isPending) {
    return (
      <div className="kr-answer-image" aria-hidden="true">
        <div className="kr-answer-image__frame" />
      </div>
    );
  }
  if (data === null || data === undefined) {
    return null;
  }
  return (
    <figure className="kr-answer-image">
      <div className="kr-answer-image__frame">
        <img
          src={data.source}
          width={data.width}
          height={data.height}
          alt={`Иллюстрация из статьи «${title}»`}
          decoding="async"
        />
      </div>
      <figcaption className="pb-caption pb-muted">Изображение: Википедия</figcaption>
    </figure>
  );
}
