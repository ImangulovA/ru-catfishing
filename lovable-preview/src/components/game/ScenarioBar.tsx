import type { ReactElement } from "react";

import { Button } from "@/design-system/reading-room/Button";
import type { Scenario } from "@/lib/game/player";

const SCENARIOS: ReadonlyArray<{ id: Scenario; label: string; note: string }> = [
  { id: "newcomer", label: "Новый игрок", note: "видит «Как играть», без приглашения войти" },
  { id: "third-day", label: "Третий день, игра впереди", note: "сразу попадает в игру" },
  {
    id: "third-day-finished",
    label: "Третий день, игра сыграна",
    note: "в итогах — приглашение войти",
  },
  {
    id: "signed-in",
    label: "Уже вошёл, играет месяц",
    note: "приглашения нет; архив и статистика заполнены",
  },
];

/**
 * Preview-only switcher between player situations, to review the onboarding rules and pages with history.
 *
 * @param props - Called with the chosen situation.
 * @returns The switcher.
 */
export function ScenarioBar(props: { onPick: (scenario: Scenario) => void }): ReactElement {
  const { onPick } = props;
  return (
    <aside className="pb-root kr-scenarios" aria-labelledby="scenarios-title">
      <div className="kr-scenarios__inner">
        <h2 id="scenarios-title" className="kr-card__title">
          Сценарии для просмотра
        </h2>
        <p className="pb-body pb-muted">
          Этого блока в игре не будет: он переключает состояние игрока, чтобы проверить правила
          онбординга и увидеть страницы с историей. Результаты других игроков на страницах —
          демонстрационные.
        </p>
        <ul className="kr-scenarios__list">
          {SCENARIOS.map((scenario) => (
            <li key={scenario.id}>
              <Button
                variant="secondary"
                onClick={() => {
                  onPick(scenario.id);
                }}
              >
                {scenario.label}
              </Button>
              <span className="pb-body pb-muted">{scenario.note}</span>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
