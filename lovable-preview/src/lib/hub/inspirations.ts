import type { GameRoute } from "./games";
import shot0 from "@/assets/inspirations/interoves-salad.jpg.asset.json";
import shot1 from "@/assets/inspirations/interoves-ladder.jpg.asset.json";
import shot2 from "@/assets/inspirations/interoves-alphabetty.jpg.asset.json";
import shot3 from "@/assets/inspirations/interoves-advent.jpg.asset.json";
import shot4 from "@/assets/inspirations/sporcle-acrostic-1.jpg.asset.json";
import shot5 from "@/assets/inspirations/sporcle-worldplay-1.jpg.asset.json";
import shot6 from "@/assets/inspirations/sporcle-steps.jpg.asset.json";
import shot7 from "@/assets/inspirations/dailyorbs.jpg.asset.json";
import shot8 from "@/assets/inspirations/catfishing.jpg.asset.json";
import shot9 from "@/assets/inspirations/cluesbysam.jpg.asset.json";
import shot10 from "@/assets/inspirations/kindahardgolf.jpg.asset.json";
import shot11 from "@/assets/inspirations/wordle.jpg.asset.json";
import shot12 from "@/assets/inspirations/midi.jpg.asset.json";
import shot13 from "@/assets/inspirations/connections.jpg.asset.json";

export interface Inspiration {
  title: string;
  author: string;
  url: string;
  image: string;
  description: string;
  tags: ReadonlyArray<string>;
  related: { name: string; to: GameRoute } | null;
}

export const INSPIRATIONS: ReadonlyArray<Inspiration> = [
  {
    title: "Салатик",
    author: "Interoves",
    url: "https://interoves.com/salad/",
    description:
      "Сетка 4×4 из букв и список слов одной темы. Слова собираются дорожками по соседним клеткам (и по диагонали), каждую клетку — один раз на слово.",
    tags: ["interoves", "words"],
    related: null,
    image: shot0.url,
  },
  {
    title: "Лесенка",
    author: "Interoves",
    url: "https://interoves.com/ladder/",
    description:
      "Цепочка слов от первого к последнему. Подсказки связывают соседние слова, но даны вперемешку — сначала надо понять, какая к какому шагу.",
    tags: ["interoves", "words"],
    related: null,
    image: shot1.url,
  },
  {
    title: "Алфавитка",
    author: "Interoves",
    url: "https://interoves.com/alphabetty/",
    description:
      "Загадано существительное. Вводишь любое слово — и узнаёшь, стоит ли ответ в алфавите до или после него. Диапазон сужается, пока не угадаешь.",
    tags: ["interoves", "words"],
    related: null,
    image: shot2.url,
  },
  {
    title: "New Year Advent Puzzle Hunt",
    author: "Interoves",
    url: "https://interoves.com/advent/",
    description:
      "Пазлхант-адвент на английском: с 1 по 25 декабря по пазлу в день. Инструкций нет — надо самому понять, как устроена задача; ответ — слово или фраза, часть пазлов — метапазлы.",
    tags: ["interoves", "puzzlehunt"],
    related: null,
    image: shot3.url,
  },
  {
    title: "Acrostic",
    author: "Sporcle",
    url: "https://www.sporcle.com/acrostic/",
    description:
      "Отгадываешь короткие подсказки, буквы ответов разлетаются по сетке и складываются в скрытый факт. Первые буквы ответов дают ещё одну подсказку.",
    tags: ["sporcle", "words"],
    related: {
      name: "Акросстих",
      to: "/acrosstikh",
    },
    image: shot4.url,
  },
  {
    title: "WorldPlay",
    author: "Sporcle",
    url: "https://www.sporcle.com/worldplay/",
    description:
      "Географическое путешествие: стартуешь в городе и «летаешь» по городам и странам. Каждый перелёт приносит подсказку о конечной точке маршрута.",
    tags: ["sporcle", "geography"],
    related: {
      name: "Куда летим?",
      to: "/destination_unknown",
    },
    image: shot5.url,
  },
  {
    title: "Steps",
    author: "Sporcle",
    url: "https://www.sporcle.com/steps/",
    description:
      "Словесная лесенка без подсказок: меняешь слово шаг за шагом, и по пройденным ступенькам проступает тема дня.",
    tags: ["sporcle", "words"],
    related: null,
    image: shot6.url,
  },
  {
    title: "Daily Orbs",
    author: "dailyorbs.com",
    url: "https://dailyorbs.com/",
    description:
      "Четыре тривиа-пазла в день на разные темы: сопоставить пары, разложить по двум группам, угадать слово. В каждом три орба и три сердца — ошибка стоит сердца.",
    tags: ["trivia"],
    related: {
      name: "Кругозор",
      to: "/krugozor",
    },
    image: shot7.url,
  },
  {
    title: "Catfishing",
    author: "catfishing.net",
    url: "https://catfishing.net/",
    description:
      "Угадай статью Википедии по её категориям. Десять статей в день — люди, места и вещи; отличная проверка кругозора и повод открыть что-то новое.",
    tags: ["trivia", "wikipedia"],
    related: {
      name: "Которыб",
      to: "/kotoryb",
    },
    image: shot8.url,
  },
  {
    title: "Clues by Sam",
    author: "cluesbysam.com",
    url: "https://cluesbysam.com/",
    description:
      "Логическая головоломка: двадцать персонажей в сетке, каждый — преступник или невиновный. Открываешь карточки только по точным выводам, и каждая даёт новую улику.",
    tags: ["logic"],
    related: null,
    image: shot9.url,
  },
  {
    title: "Kinda Hard Golf",
    author: "kindahardgolf.com",
    url: "https://kindahardgolf.com/",
    description:
      "Каждый день новая лунка: тянешь мяч, целишься, отпускаешь — и пытаешься забраться наверх за наименьшее число ударов. Просто, но действительно «kinda hard».",
    tags: ["skill"],
    related: null,
    image: shot10.url,
  },
  {
    title: "Wordle",
    author: "The New York Times",
    url: "https://www.nytimes.com/games/wordle/",
    description:
      "Шесть попыток угадать слово из пяти букв; цвета подсказывают, какие буквы есть и где они стоят. Игра, с которой началась мода на «одну задачу в день».",
    tags: ["nyt", "words"],
    related: null,
    image: shot11.url,
  },
  {
    title: "The Midi",
    author: "The New York Times",
    url: "https://www.nytimes.com/crosswords/game/midi",
    description:
      "Кроссворд среднего размера — между крошечным Mini и большим ежедневным. Больше простора, чем в Mini, но решается за одну чашку кофе.",
    tags: ["nyt", "crossword"],
    related: null,
    image: shot12.url,
  },
  {
    title: "Connections",
    author: "The New York Times",
    url: "https://www.nytimes.com/games/connections",
    description:
      "Шестнадцать слов надо разбить на четыре группы по четыре. Связи бывают коварными, а слова-ловушки подходят сразу в несколько групп; ошибок — максимум четыре.",
    tags: ["nyt", "words"],
    related: null,
    image: shot13.url,
  },
];
