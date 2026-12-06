import { useId, useState } from "react";
import type { ReactElement } from "react";

const SHORT_LIST = 12;

/**
 * The Wikipedia categories of an article as a list read line by line (they are clues, not buttons).
 * A long list shows its first dozen and opens in full on request.
 *
 * @param props - Category names.
 * @returns The list with its count.
 */
export function Categories(props: { items: ReadonlyArray<string> }): ReactElement {
  const { items } = props;
  const [open, setOpen] = useState(false);
  const listId = useId();
  const long = items.length > SHORT_LIST;
  const shown = long && !open ? items.slice(0, SHORT_LIST) : items;
  return (
    <div className="kr-cats">
      <p className="pb-caption pb-muted">Категорий: {items.length}</p>
      <ul id={listId} className="kr-cats__list" aria-label="Категории статьи">
        {shown.map((item) => (
          <li key={item} className="kr-cats__item">
            {item}
          </li>
        ))}
      </ul>
      {long ? (
        <button
          type="button"
          className="pb-btn pb-btn--ghost kr-cats__more"
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => {
            setOpen(!open);
          }}
        >
          {open ? "Свернуть" : `Показать все ${String(items.length)}`}
        </button>
      ) : null}
    </div>
  );
}
