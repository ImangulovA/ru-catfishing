import { EN_WORDS, RU_WORDS } from "@/components/games/GameShell";

import type { AnagramWords } from "./Anagram";

const RU_LETTER = /^[А-ЯЁ]$/u;
const EN_LETTER = /^[A-Z]$/u;
const RU_NAMES = { a: "Слово А", b: "Слово Б", c: "Финальная" };
const EN_NAMES = { a: "Word A", b: "Word B", c: "Final" };

/** Russian strings of «Анаграмма дня», as on the live site. */
export const ANAGRAM_RU: AnagramWords = {
  accepts: (letter) => RU_LETTER.test(letter),
  boxLabel: (which, index) =>
    which === "c"
      ? `Финальная буква ${String(index + 1)}`
      : `${RU_NAMES[which]}, буква ${String(index + 1)}`,
  check: "Проверить −0.5",
  clean: "⭐ без подсказок",
  clue: (which) => (which === "a" ? "Подсказка 1" : "Подсказка 2"),
  clueHidden: "🔒 Подсказка скрыта: открыть за −4",
  copied: "Скопировано!",
  difficulty: "Сложность",
  final: "Финальный ответ",
  gaveUp: "Ответ открыт",
  giveUp: "Показать ответ → 0",
  giveUpConfirm: "Счёт станет 0 — подтвердить",
  help: "Помощь",
  incomplete: "Не все клетки заполнены",
  letters: "Буквы",
  lettersEmpty: "Буквы появятся после двух слов.",
  loadError: "День не загрузился.",
  lost: "💀 сдался",
  manual: "Скопируйте результат вручную:",
  next: "Новая игра через",
  opened: "Открыто",
  otherGames: "Сыграть в другие игры дня",
  revealClue: "Открыть подсказку −4",
  revealFinalLetter: "Открыть букву −1.5",
  revealLetter: "Открыть букву −1",
  revealWord: "Открыть слово −4",
  right: "✓ Верно",
  rules: [
    "Два слова отгадываются по подсказкам.",
    "Из всех их букв собирается третье слово — финальный ответ.",
    "На старте 20 очков. Помощь стоит очков: проверить слово −0.5, открыть букву −1, открыть слово — до −4.",
    "В финале: ошибка −1, буква −1.5, подсказка −4. Перемешать буквы — бесплатно.",
    "Верный финальный ответ завершает день. Сдаться — 0 очков.",
  ],
  score: "Очки",
  share: "Поделиться",
  shell: RU_WORDS,
  shuffle: "Перемешать — бесплатно",
  solved: "Разгадано",
  submit: "Ответить (−1 при ошибке)",
  tileLabel: (letter) => `Буква ${letter}`,
  words: "Слова дня",
  wrong: "✗ Неверно",
  wrongFinal: "Неверно (−1)",
};

/** English strings of Anagram Daily, as on the live site. */
export const ANAGRAM_EN: AnagramWords = {
  accepts: (letter) => EN_LETTER.test(letter),
  boxLabel: (which, index) => `${EN_NAMES[which]} letter ${String(index + 1)}`,
  check: "Check −0.5",
  clean: "⭐",
  clue: (which) => (which === "a" ? "Clue 1" : "Clue 2"),
  clueHidden: "🔒 Clue hidden — reveal for −4",
  copied: "Copied!",
  difficulty: "Difficulty",
  final: "Final answer",
  gaveUp: "Gave up",
  giveUp: "Give up → 0",
  giveUpConfirm: "Score becomes 0 — confirm",
  help: "Help used",
  incomplete: "Some boxes are empty",
  letters: "Letters",
  lettersEmpty: "Letters appear after the two words.",
  loadError: "This day did not load.",
  lost: "💀",
  manual: "Copy your result by hand:",
  next: "Next puzzle in",
  opened: "Revealed",
  otherGames: "Play the other daily games",
  revealClue: "Reveal clue −4",
  revealFinalLetter: "Reveal a letter −1.5",
  revealLetter: "Reveal a letter −1",
  revealWord: "Reveal word −4",
  right: "✓ Correct",
  rules: [
    "Two clues give two words.",
    "All their letters anagram into a third word — the final answer.",
    "The game starts with 20 points. Help costs points: check a word −0.5, reveal a letter −1, reveal a word up to −4.",
    "In the final: a wrong guess −1, a letter −1.5, the clue −4. Shuffling the letters is free.",
    "The right final answer ends the day. Giving up scores 0.",
  ],
  score: "Score",
  share: "Share",
  shell: EN_WORDS,
  shuffle: "Shuffle — free",
  solved: "Solved",
  submit: "Submit (−1 if wrong)",
  tileLabel: (letter) => `Letter ${letter}`,
  words: "Today's words",
  wrong: "✗ Wrong",
  wrongFinal: "Wrong (−1)",
};
