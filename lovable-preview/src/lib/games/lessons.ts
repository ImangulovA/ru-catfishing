import type { Lesson } from "@/lib/tutorial";

const KOTORYB: Lesson = {
  steps: [
    {
      bad: "Подсказка: там стоит Эйфелева башня.",
      good: "По категориям называют статью.",
      prompt: "О какой статье речь?",
      say: "Загадана статья Википедии. Даны её категории.",
      show: ["Столицы Франции", "Города на Сене", "Столицы летних Олимпийских игр"],
      task: { answers: ["Париж"], kind: "type", label: "Название статьи" },
    },
    {
      bad: "Второй попытки нет.",
      good: "Одна попытка на статью. Статью можно пропустить.",
      prompt: "Что будет, если ответить неверно?",
      say: "На каждую статью одна попытка.",
      task: {
        correct: 1,
        kind: "choice",
        options: ["Можно попробовать ещё раз", "Попытка сгорит, ответ откроется"],
      },
    },
    {
      bad: "«Питер» и Санкт-Петербург — один город.",
      good: "«Мой ответ верный» даёт полбалла.",
      prompt: "Вы ответили «Питер», а статья — «Санкт-Петербург». Что нажать?",
      say: "Ответ совпал по смыслу, но не засчитан — для этого есть кнопка.",
      task: {
        correct: 0,
        kind: "choice",
        options: ["Мой ответ верный", "Не это имелось в виду"],
      },
    },
  ],
};

const KRUGOZOR: Lesson = {
  steps: [
    {
      bad: "Такой планеты в списке нет. Пример: планета с кольцами.",
      good: "Верные ответы копят шары.",
      prompt: "Назовите любую планету Солнечной системы",
      say: "Четыре викторины в день.",
      task: {
        answers: ["Меркурий", "Венера", "Земля", "Марс", "Юпитер", "Сатурн", "Уран", "Нептун"],
        kind: "type",
        label: "Планета",
      },
    },
    {
      bad: "Ошибка стоит меньше.",
      good: "Ошибка — минус одно сердце. Повтор той же ошибки сердце не снимает.",
      prompt: "У викторины три сердца. Сколько стоит ошибка?",
      say: "У викторины три сердца.",
      task: { correct: 0, kind: "choice", options: ["Одно сердце", "Все три сразу"] },
    },
    {
      bad: "Для победы нужно меньше.",
      good: "Шесть шаров из двенадцати — день пройден.",
      prompt: "Сколько шаров нужно, чтобы взять день?",
      say: "В каждой викторине три шара, всего двенадцать.",
      task: { correct: 1, kind: "choice", options: ["Все 12", "6 из 12"] },
    },
  ],
};

const KUDA_LETIM: Lesson = {
  steps: [
    {
      bad: "",
      good: "",
      prompt: "Вылет из Москвы. Куда?",
      say: "Загадан город. После каждого перелёта — подсказка.",
      task: {
        correct: null,
        kind: "choice",
        options: ["Лондон", "Каир", "Токио"],
        replies: [
          "Лондон. Первая буква совпала: «Л».",
          "Каир. Буквы не совпали. Загаданный город западнее.",
          "Токио. Буквы не совпали. Загаданный город восточнее.",
        ],
      },
    },
    {
      bad: "Не этот город. Подсказки: на «Л», четыре буквы, Южная Америка.",
      good: "Город найден. В игре 15 перелётов.",
      prompt: "Город на «Л», четыре буквы, Южная Америка. Куда теперь?",
      say: "Подсказки складываются.",
      task: { correct: 0, kind: "choice", options: ["Лима", "Лион", "Лагос"] },
    },
  ],
};

const AKROSSTIH: Lesson = {
  steps: [
    {
      bad: "Подсказка: светит по ночам и вызывает приливы.",
      good: "Буквы ответа встают на свои номера в сетке.",
      prompt: "Спутник Земли, четыре буквы",
      say: "Сетку открывают ответы на подсказки.",
      task: { answers: ["Луна"], kind: "type", label: "Ответ" },
    },
    {
      bad: "Ключ — первые буквы ответов по порядку.",
      good: "Угаданный ключ открывает первую букву каждого ответа.",
      prompt: "Ответы: Луна, Ель, Сом. Какой получился ключ?",
      say: "Ключ складывается из первых букв ответов.",
      task: { correct: 0, kind: "choice", options: ["ЛЕС", "СОЛЬ", "ЛУЧ"] },
    },
  ],
};

const TRAIN_TRACKS: Lesson = {
  steps: [
    {
      bad: "В верхнем ряду и в правом столбце по три клетки с рельсами.",
      good: "Дорога построена. В игре поле больше, правило то же.",
      prompt: "Достройте дорогу между двумя отмеченными клетками",
      say: "Числа показывают, сколько клеток с рельсами в ряду и в столбце.",
      task: { cols: 3, fixed: [0, 8], kind: "cells", rails: true, rows: 3, target: [0, 1, 2, 5, 8] },
    },
    {
      bad: "Развилок нет.",
      good: "Одна дорога от входа до выхода, без развилок и пересечений.",
      prompt: "Может ли дорога ветвиться?",
      say: "Дорога одна.",
      task: { correct: 1, kind: "choice", options: ["Да, сколько угодно", "Нет, она одна"] },
    },
  ],
};

const BATTLESHIPS: Lesson = {
  steps: [
    {
      bad: "Корабль целиком в одном ряду: числа справа.",
      good: "Корабль найден. В игре их несколько.",
      prompt: "Найдите корабль из трёх клеток",
      say: "Числа показывают, сколько клеток кораблей в ряду и в столбце.",
      task: { cols: 3, fixed: [], kind: "cells", rows: 3, target: [3, 4, 5] },
    },
    {
      bad: "Корабли не касаются.",
      good: "Вокруг каждого корабля только вода, даже по диагонали.",
      prompt: "Могут ли корабли касаться друг друга?",
      say: "Корабли стоят отдельно.",
      task: { correct: 0, kind: "choice", options: ["Нет, даже углами", "Да, бортами"] },
    },
  ],
};

const ANAGRAMMA: Lesson = {
  steps: [
    {
      bad: "Подсказка: ловит мышей.",
      good: "Первое слово. В игре таких слов два.",
      prompt: "Домашний зверь, который мурлычет (3 буквы)",
      say: "Слово отгадывают по подсказке.",
      task: { answers: ["Кот"], kind: "type", label: "Слово" },
    },
    {
      bad: "Подсказка: слово начинается на «Т».",
      good: "Два слова по подсказкам, из их букв — третье.",
      prompt: "Соберите из этих букв то, что бежит по проводам",
      say: "Из тех же букв собирают новое слово.",
      task: { answer: "ток", kind: "tiles", letters: ["К", "О", "Т"] },
    },
  ],
};

const ANAGRAM_DAILY: Lesson = {
  steps: [
    {
      bad: "Hint: it chases mice.",
      good: "First word. The real game has two.",
      prompt: "A pet that purrs (3 letters)",
      say: "A word is solved from its clue.",
      task: { answers: ["Cat"], kind: "type", label: "Word" },
    },
    {
      bad: "Hint: it starts with A.",
      good: "Two clue words, then a third from their letters.",
      prompt: "Rearrange these letters into what a performer does on stage",
      say: "A new word is built from the same letters.",
      task: { answer: "act", kind: "tiles", letters: ["C", "A", "T"] },
    },
  ],
};

const LESSONS = new Map<string, Lesson>(
  Object.entries({
    akrosstih: AKROSSTIH,
    anagramma: ANAGRAMMA,
    "anagram-daily": ANAGRAM_DAILY,
    battleships: BATTLESHIPS,
    kotoryb: KOTORYB,
    krugozor: KRUGOZOR,
    "kuda-letim": KUDA_LETIM,
    "train-tracks": TRAIN_TRACKS,
  }),
);

/** Ids of the games that have an interactive lesson. */
export const LESSON_GAMES: ReadonlyArray<string> = [...LESSONS.keys()];

/**
 * Finds the interactive «Как играть» of a game.
 *
 * @param game - Game id, as on the hub.
 * @returns The lesson, or null when the game only has written rules.
 */
export function lessonOf(game: string): Lesson | null {
  return LESSONS.get(game) ?? null;
}
