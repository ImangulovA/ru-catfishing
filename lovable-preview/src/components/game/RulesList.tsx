import type { ReactElement } from "react";

/**
 * The rules of the game, shared by the first-visit screen and the Rules dialog.
 *
 * @param props - Number of articles today.
 * @returns Ordered list of rules.
 */
export function RulesList(props: { total: number }): ReactElement {
  const { total } = props;
  return (
    <ol className="kr-rules pb-body">
      <li>Вы видите категории Википедии, к которым относится статья. Угадайте её название.</li>
      <li>
        Сегодня статей: <strong>{total}</strong>. На каждую — <strong>одна попытка</strong>, можно
        пропустить.
      </li>
      <li>
        Верно — 1 балл. Ответ не засчитали, но вы написали то же другими словами — нажмите «Мой
        ответ верный» и получите ½ балла.
      </li>
      <li>
        Засчитали, но вы имели в виду другое — нажмите «Не это имелось в виду», и балл снимется.
      </li>
    </ol>
  );
}
