export type Question = {
  q: string;
  options: string[];
  // The place of the right option. Counting starts at 0
  answer: number;
  image?: string;
};
export type Category = { title: { ar: string; en: string }; image: string; questions: Question[] };

// A question on the page: its place in the category, the order of its options, and what was picked
export type Item = { i: number; order: number[]; pick: number | null };
export type Place = { category: Category; part: number };

export const partSize = 30;
// A few questions more stay in the last part, so nobody opens a part with one question
const spare = 5;

export function shuffle<T>(list: T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// The browser may refuse to keep things. The quiz works without it
export function read(store: 'localStorage' | 'sessionStorage', key: string) {
  try {
    return window[store].getItem(key);
  } catch {
    return null;
  }
}
export function keep(store: 'localStorage' | 'sessionStorage', key: string, value: string) {
  try {
    window[store].setItem(key, value);
  } catch {
    // Nothing to do
  }
}

export const slug = (category: Category) => category.title.en.toLowerCase().replace(/[^a-z0-9]+/g, '-');
export const link = ({ category, part }: Place) => `#/${slug(category)}/${part + 1}`;
export const partCount = (category: Category) => Math.max(1, Math.ceil((category.questions.length - spare) / partSize));
export const sizeOf = ({ category, part }: Place) =>
  part === partCount(category) - 1 ? category.questions.length - part * partSize : partSize;
export const nameOf = (place: Place) => `${place.part * partSize + 1} - ${place.part * partSize + sizeOf(place)}`;

export function parse(hash: string, categories: Category[]): Place | null {
  const match = /^#\/([a-z0-9-]+)\/(\d+)$/.exec(hash);
  const category = match && categories.find((c) => slug(c) === match[1]);
  const part = Number(match?.[2]) - 1;
  return category && part >= 0 && part < partCount(category) ? { category, part } : null;
}

// The same key as the first version of the site, so nobody loses a result
const bestKey = ({ category, part }: Place) => `dq-best:${category.title.en}:${part}`;
export const best = (place: Place) => Math.min(Number(read('localStorage', bestKey(place))) || 0, sizeOf(place));
export function saveBest(place: Place, right: number) {
  if (right > best(place)) keep('localStorage', bestKey(place), String(right));
}
export const bestOf = (category: Category) =>
  Array.from({ length: partCount(category) }, (_, part) => best({ category, part })).reduce((a, b) => a + b, 0);

export const isRight = (category: Category, item: Item) => item.pick === category.questions[item.i].answer;
export function count(category: Category, items: Item[]) {
  const done = items.filter((item) => item.pick !== null);
  const right = done.filter((item) => isRight(category, item)).length;
  return { all: items.length, done: done.length, right, wrong: done.length - right };
}

// "All of the above" only makes sense as the last option
const isAllAbove = (option: string) => /^كلّ? ما (ورد|سبق)/.test(option);
function mixOptions(options: string[]): number[] {
  const order = shuffle(options.map((_, k) => k));
  return [...order.filter((k) => !isAllAbove(options[k])), ...order.filter((k) => isAllAbove(options[k]))];
}

// Questions and options in a new order every time, so nobody learns only the places
export const fresh = (category: Category, places: number[]): Item[] =>
  shuffle(places).map((i) => ({ i, order: mixOptions(category.questions[i].options), pick: null }));
const placesOf = (place: Place) => Array.from({ length: sizeOf(place) }, (_, k) => place.part * partSize + k);
export const allOf = (place: Place) => fresh(place.category, placesOf(place));

// Forgets every answer and result. The colors and the sound stay as they were chosen
export function forgetAll() {
  for (const store of ['localStorage', 'sessionStorage'] as const) {
    try {
      Object.keys(window[store])
        .filter((key) => /^dq-(best:|now:|last$)/.test(key))
        .forEach((key) => window[store].removeItem(key));
    } catch {
      // Nothing was kept
    }
  }
}

// Answers stay after a refresh, until the browser tab is closed
const nowKey = ({ category, part }: Place) => `dq-now:${category.title.en}:${part}`;
export const saveItems = (place: Place, items: Item[]) => keep('sessionStorage', nowKey(place), JSON.stringify(items));

const sameNumbers = (a: unknown, b: number[]) => Array.isArray(a) && [...a].sort().join() === [...b].sort().join();
function answered(place: Place): Item[] {
  try {
    const saved = JSON.parse(read('sessionStorage', nowKey(place)) ?? '[]') as Item[];
    // Kept answers only count when they still fit the questions
    const fits =
      sameNumbers(
        saved.map((item) => item.i),
        placesOf(place),
      ) &&
      saved.every(({ i, order, pick }) => {
        const all = place.category.questions[i].options.map((_, k) => k);
        return sameNumbers(order, all) && (pick === null || all.includes(pick));
      });
    return fits ? saved.filter((item) => item.pick !== null) : [];
  } catch {
    return [];
  }
}

// What a page starts with: the answered questions as they were, then the others in a new order.
// A finished part starts again
export function open(place: Place): Item[] {
  const done = answered(place);
  if (done.length === sizeOf(place)) return allOf(place);
  const left = placesOf(place).filter((i) => !done.some((item) => item.i === i));
  return [...done, ...fresh(place.category, left)];
}
