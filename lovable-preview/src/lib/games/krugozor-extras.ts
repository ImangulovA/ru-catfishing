/** A link shown under the explanation of a card. */
export interface CardLink {
  /** Where it leads. */
  href: string;
  /** Link text. */
  label: string;
}

/** What Кругозор adds to one card of a sorting quiz once it is answered: a short explanation. */
export interface CardExtra {
  /** Explanation shown once the card is answered. */
  note?: string;
  /** Link shown with the explanation. */
  link?: CardLink;
}

interface QuizExtras {
  /** Where the facts come from, shown under the quiz. */
  source: string;
  cards: Record<string, CardExtra>;
}

const WATCH = "Победное выступление на YouTube";
const youtube = (id: string, who: string): CardLink => ({
  href: `https://www.youtube.com/watch?v=${id}`,
  label: `${WATCH}: ${who}`,
});

/* Participation counts and results: English Wikipedia, «<Country> in the Eurovision Song Contest», read in December 2026. */
const EXTRAS = new Map<string, QuizExtras>(
  Object.entries({
    eurovision: {
      cards: {
        Азербайджан: {
          link: youtube("_0tlQUW5X0U", "Ell & Nikki — Running Scared, 2011"),
          note: "Участвовал 18 раз с 2008 года. Единственная победа — Эльдар и Нигяр (Ell & Nikki) с песней «Running Scared» в 2011-м.",
        },
        Беларусь: {
          note: "Участвовала 16 раз с 2004 по 2019 год и не побеждала. Лучший результат — шестое место Дмитрия Колдуна в 2007-м.",
        },
        Венгрия: {
          note: "Участвовала 17 раз с 1994 года и не побеждала. Лучший результат — четвёртое место Фридерики Байер в дебютном 1994-м.",
        },
        Ирландия: {
          link: youtube("gl2yKH5zbyo", "Джонни Логан — Hold Me Now, 1987"),
          note: "Участвовала 58 раз с 1965 года и побеждала семь раз: Дана (1970), Джонни Логан (1980 и 1987), Линда Мартин (1992), Нив Кавана (1993), Пол Харрингтон и Чарли Макгеттиган (1994), Эймар Куинн (1996).",
        },
        Исландия: {
          note: "Участвовала 37 раз с 1986 года и не побеждала. Лучший результат — второе место: Сельма в 1999-м и Йоханна в 2009-м.",
        },
        Кипр: {
          note: "Участвовал 42 раза с 1981 года — больше всех среди стран без победы. Лучший результат — второе место Элени Фурейры с «Fuego» в 2018-м.",
        },
        Мальта: {
          note: "Участвовала 38 раз с 1971 года и не побеждала. Дважды была второй: Айра Лоско в 2002-м и Кьяра в 2005-м.",
        },
        Польша: {
          note: "Участвовала 28 раз с 1994 года и не побеждала. Лучший результат — второе место Эдиты Гурняк в дебютном 1994-м.",
        },
        Португалия: {
          link: youtube("Qotooj7ODCM", "Сальвадор Собрал — Amar pelos dois, 2017"),
          note: "Участвовала 57 раз с 1964 года и победила только с 49-й попытки: Сальвадор Собрал с песней «Amar pelos dois» в 2017-м.",
        },
        Россия: {
          link: youtube("-72s4WzUcKI", "Дима Билан — Believe, 2008"),
          note: "Участвовала 23 раза с 1994 по 2021 год. Единственная победа — Дима Билан с песней «Believe» в 2008-м.",
        },
        Сербия: {
          link: youtube("FSueQN1QvV4", "Мария Шерифович — Molitva, 2007"),
          note: "Участвовала 18 раз с 2007 года и победила с первой же попытки: Мария Шерифович с песней «Molitva» в 2007-м.",
        },
        Финляндия: {
          link: youtube("gAh9NRGNhUU", "Lordi — Hard Rock Hallelujah, 2006"),
          note: "Участвовала 59 раз с 1961 года. Единственная победа — группа Lordi с песней «Hard Rock Hallelujah» в 2006-м.",
        },
      },
      source:
        "Число участий и результаты — по Википедии, с учётом конкурса 2026 года.",
    },
  }),
);

/**
 * Finds the explanation of one card.
 *
 * @param quizId - Quiz id.
 * @param card - Card text.
 * @returns The extra, or null when the card has none.
 */
export function cardExtra(quizId: string, card: string): CardExtra | null {
  return EXTRAS.get(quizId)?.cards[card] ?? null;
}

/**
 * Says where the facts of a quiz come from.
 *
 * @param quizId - Quiz id.
 * @returns The line to show under the quiz, or null when the quiz has no extras.
 */
export function extrasSource(quizId: string): string | null {
  return EXTRAS.get(quizId)?.source ?? null;
}

/** One link a quiz shows, to be checked before a release. */
export interface MediaItem {
  /** Quiz id. */
  quiz: string;
  /** Card text. */
  card: string;
  /** Its address. */
  address: string;
}

/**
 * Lists every link the quizzes add, for the release check.
 *
 * @returns All links.
 */
export function mediaToCheck(): Array<MediaItem> {
  const items: Array<MediaItem> = [];
  for (const [quiz, extras] of EXTRAS) {
    for (const [card, extra] of Object.entries(extras.cards)) {
      if (extra.link !== undefined) {
        items.push({ address: extra.link.href, card, quiz });
      }
    }
  }
  return items;
}
