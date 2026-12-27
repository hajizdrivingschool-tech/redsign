import { useEffect, useRef, useState } from 'react';
import { PaletteButton, RestartButton, Skip, SoundButton, ThemeButton } from './Header';
import { QuestionCard } from './QuestionCard';
import {
  allOf,
  best,
  count,
  fresh,
  isRight,
  Item,
  keep,
  link,
  nameOf,
  open,
  partSize,
  partCount,
  Place,
  saveBest,
  saveItems,
} from './quiz';
import { buzz } from './sound';
import { t } from './text';

export function Quiz({ place }: { place: Place }) {
  const { category, part } = place;
  const [items, setItems] = useState<Item[]>(() => open(place));
  // Only the wrong ones again. That round does not change the best result
  const [review, setReview] = useState(false);
  // A new round draws all the questions again
  const [round, setRound] = useState(0);
  const title = useRef<HTMLHeadingElement>(null);
  const sum = count(category, items);
  const left = sum.all - sum.done;
  const next = part + 1 < partCount(category) ? { category, part: part + 1 } : null;

  useEffect(() => {
    document.title = `${category.title.ar} ${nameOf({ category, part })} | ${t.title}`;
    keep('localStorage', 'dq-last', link({ category, part }));
  }, [category, part]);
  useEffect(() => {
    if (!review) saveItems({ category, part }, items);
  }, [review, items, category, part]);

  function pick(at: number, option: number) {
    if (items[at].pick !== null) return;
    const now = items.map((item, k) => (k === at ? { ...item, pick: option } : item));
    setItems(now);
    if (!review) saveBest(place, count(category, now).right);
    buzz(isRight(category, now[at]));
  }
  function begin(now: Item[], onlyWrong: boolean) {
    setItems(now);
    setReview(onlyWrong);
    setRound(round + 1);
    window.scrollTo(0, 0);
    title.current?.focus({ preventScroll: true });
  }
  const wrong = () => items.filter((item) => item.pick !== null && !isRight(category, item)).map((item) => item.i);

  return (
    <>
      <Skip />
      <header className="sky dashes pt-3 pb-9">
        <div className="wrap narrow">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <a
              className="inline-flex min-h-11 items-center gap-1.5 font-semibold underline underline-offset-[.3em]"
              href="#/"
            >
              <svg
                viewBox="0 0 20 20"
                className="w-5 fill-none stroke-current"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m8 4 6 6-6 6" />
              </svg>
              {t.home}
            </a>
            <span className="flex gap-2">
              <SoundButton />
              <ThemeButton />
            </span>
          </div>
          <h1 ref={title} tabIndex={-1} className="mt-3 text-3xl font-extrabold text-balance md:text-5xl">
            {category.title.ar}
          </h1>
          <div className="mt-3 flex flex-wrap gap-2">
            <RestartButton text={t.restart} ask={t.askRestart} onRestart={() => begin(allOf(place), false)} />
            <PaletteButton />
          </div>
        </div>
      </header>
      <main className="wrap narrow w-full flex-1">
        {partCount(category) > 1 && <Parts place={place} />}
        {review && <p className="mt-5 font-semibold">{t.review(items.length)}</p>}
        <div className="sticky top-0 z-2 -mx-4 mt-4 border-b border-hair bg-page px-4 pt-3 pb-2">
          <div className="h-3.5 rounded-full bg-asphalt px-1.5 py-[5px]" aria-hidden="true">
            <div className="lane h-1" style={{ width: `${(sum.done / sum.all) * 100}%` }} />
          </div>
          <p role="status" className="mt-1 flex flex-wrap justify-between gap-x-4 text-sm">
            <span>{t.answered(sum.done, sum.all)}</span>
            <span className="flex gap-4 font-bold">
              <b className="text-green">
                {t.right} {sum.right}
              </b>
              <b className="text-red">
                {t.wrong} {sum.wrong}
              </b>
            </span>
          </p>
        </div>
        <ol className="grid gap-5 pt-5">
          {items.map((item, at) => (
            <QuestionCard
              key={`${round}-${item.i}`}
              question={category.questions[item.i]}
              item={item}
              number={(review ? 0 : part * partSize) + at + 1}
              onPick={(option) => pick(at, option)}
            />
          ))}
        </ol>
        <section className="mt-6 mb-12 rounded-xl border-t-6 border-line bg-card px-5 py-6">
          <h2 className="text-2xl font-bold">{left ? t.left(left) : t.result(sum.right, sum.all)}</h2>
          {!left && <p>{sum.wrong ? t.mistakes : t.perfect}</p>}
          <div className="mt-4 flex flex-wrap gap-3 max-[30rem]:*:w-full">
            {sum.wrong > 0 && (
              <button type="button" className="button blue" onClick={() => begin(fresh(category, wrong()), true)}>
                {t.fix(sum.wrong)}
              </button>
            )}
            {next && !left && (
              <a className={`button gap-1.5 ${sum.wrong ? '' : 'blue'}`} href={link(next)}>
                {t.next} <bdi dir="ltr">{nameOf(next)}</bdi>
              </a>
            )}
            <button type="button" className="button" onClick={() => begin(allOf(place), false)}>
              {t.retry}
            </button>
            <a className="button" href="#/">
              {t.home}
            </a>
          </div>
        </section>
      </main>
    </>
  );
}

function Parts({ place: { category, part } }: { place: Place }) {
  return (
    <nav aria-label={t.parts}>
      <ul className="flex flex-wrap gap-2 pt-5">
        {Array.from({ length: partCount(category) }, (_, n) => {
          const place = { category, part: n };
          const here = n === part;
          return (
            <li key={n}>
              <a
                href={link(place)}
                aria-current={here ? 'page' : undefined}
                className={`block min-w-25 rounded-lg border-[1.5px] px-3 pt-1.5 pb-1 text-center leading-[1.4] font-semibold ${
                  here ? 'border-sign bg-sign text-white' : 'border-edge bg-card hover:border-link'
                }`}
              >
                <bdi dir="ltr">{nameOf(place)}</bdi>
                <small className={`block text-sm leading-[1.4] font-normal ${here ? '' : 'text-quiet'}`}>
                  {best(place) ? `${t.best} ${best(place)}` : '\u00a0'}
                </small>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
