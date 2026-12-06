import { describe, expect, it } from "vitest";

import { LESSON_GAMES, lessonOf } from "@/lib/games/lessons";
import { HUB_GAMES } from "@/lib/hub/games";
import { answerText, cellClues, checkTask } from "@/lib/tutorial";
import type { Task, TaskInput } from "@/lib/tutorial";

function solution(task: Task): TaskInput {
  if (task.kind === "choice") {
    return { kind: "choice", picked: task.correct ?? 0 };
  }
  if (task.kind === "type") {
    return { kind: "type", text: task.answers[0] ?? "" };
  }
  if (task.kind === "cells") {
    return { kind: "cells", on: task.target };
  }
  return { kind: "tiles", word: task.answer };
}

describe("интерактивное «Как играть»", () => {
  it("есть у каждой игры", () => {
    expect([...LESSON_GAMES].toSorted()).toEqual(HUB_GAMES.map((game) => game.id).toSorted());
  });

  it("каждый шаг можно пройти, и он не засчитывает пустой ответ", () => {
    for (const game of LESSON_GAMES) {
      for (const step of lessonOf(game)?.steps ?? []) {
        expect(checkTask(step.task, solution(step.task))).toBe(true);
        expect(checkTask(step.task, { kind: "type", text: "" })).toBe(false);
        expect(checkTask(step.task, { kind: "choice", picked: -1 })).toBe(false);
      }
    }
  });

  it("принимает ответ в любом регистре и с «ё»", () => {
    const task: Task = { answers: ["Орёл"], kind: "type", label: "Птица" };
    expect(checkTask(task, { kind: "type", text: "  ОРЕЛ " })).toBe(true);
    expect(checkTask(task, { kind: "type", text: "сокол" })).toBe(false);
  });

  it("на поле засчитывает только точное решение, в любом порядке", () => {
    const task: Task = { cols: 3, fixed: [], kind: "cells", rows: 3, target: [3, 4, 5] };
    expect(checkTask(task, { kind: "cells", on: [5, 3, 4] })).toBe(true);
    expect(checkTask(task, { kind: "cells", on: [3, 4] })).toBe(false);
    expect(checkTask(task, { kind: "cells", on: [3, 4, 5, 6] })).toBe(false);
    expect(cellClues(task)).toEqual({ cols: [1, 1, 1], rows: [0, 3, 0] });
  });

  it("буквы в задании-анаграмме дают загаданное слово", () => {
    for (const game of ["anagramma", "anagram-daily"]) {
      for (const step of lessonOf(game)?.steps ?? []) {
        if (step.task.kind === "tiles") {
          const bank = step.task.letters.map((letter) => letter.toLowerCase()).toSorted();
          expect(answerText(step.task).split("").toSorted()).toEqual(bank);
        }
      }
    }
  });
});
