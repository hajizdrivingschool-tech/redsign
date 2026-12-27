import { useEffect, useState } from 'react';
import { PaletteButton, RestartButton, Skip, ThemeButton } from './Header';
import { bestOf, Category, forgetAll, link, nameOf, parse, read } from './quiz';
import { Road } from './Road';
import { brand, t } from './text';

export function Home({ categories }: { categories: Category[] }) {
  const total = categories.reduce((sum, c) => sum + c.questions.length, 0);
  const last = parse(read('localStorage', 'dq-last') ?? '', categories);
  const started = last || categories.some((category) => bestOf(category) > 0);
  // Draws the page again without the old results
  const [, setTimes] = useState(0);
  const restart = () => {
    forgetAll();
    setTimes((times) => times + 1);
  };
  useEffect(() => {
    document.title = t.title;
  }, []);

  return (
    <>
      <Skip />
      <header className="sky pt-5 md:pt-6">
        <div className="wrap">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="font-sign leading-[1.4] font-semibold text-brand" dir="ltr">
              {brand}
            </p>
            <span className="flex gap-2">
              <PaletteButton />
              <ThemeButton />
            </span>
          </div>
          <h1 tabIndex={-1} className="mt-3 max-w-[18em] text-3xl font-extrabold text-balance md:text-5xl">
            {t.headline}
          </h1>
          <p className="mt-2 mb-5 text-lg opacity-90">{t.lead(total)}</p>
          {started && (
            <div className="mb-5 flex flex-wrap items-center gap-3">
              {last && (
                <a className="button yellow" href={link(last)}>
                  {t.resume}
                  <span className="text-sm font-normal">
                    {last.category.title.ar}، <bdi dir="ltr">{nameOf(last)}</bdi>
                  </span>
                </a>
              )}
              <RestartButton text={t.restartAll} ask={t.askRestartAll} onRestart={restart} />
            </div>
          )}
        </div>
        <Road categories={categories} />
      </header>
      <main className="wrap w-full">
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,19.5rem),1fr))] gap-x-6 pt-8">
          {categories.map((category) => (
            <Sign key={category.title.en} category={category} />
          ))}
        </ul>
      </main>
      <footer className="road dashes from-top flex-1 pt-8 pb-8 text-center">
        <p className="wrap">
          {t.luck}
          <br />
          {t.kept}
        </p>
      </footer>
    </>
  );
}

// A section is a road sign on two posts, down to the road
function Sign({ category }: { category: Category }) {
  const all = category.questions.length;
  const right = bestOf(category);
  return (
    <li className="posts relative flex pb-9">
      <a
        href={link({ category, part: 0 })}
        className="sign relative z-1 flex min-h-33 w-full flex-wrap items-center gap-4 rounded-xl p-4 text-white"
      >
        <span className="ms-1 grid h-23 w-28 flex-none place-items-center rounded-md bg-white p-1.5">
          <img src={category.image} alt="" width="240" height="140" />
        </span>
        <span className="grid min-w-0 flex-[1_1_7.5rem]">
          <b className="font-sign text-xl leading-[1.4] font-bold wrap-break-word">{category.title.ar}</b>
          <span>
            {all} {t.question}
          </span>
          {right > 0 && (
            <span className="text-sm">
              <span className="mt-1.25 mb-0.5 block h-1.5 overflow-hidden rounded-full bg-white/28">
                <span className="block h-full bg-line" style={{ width: `${(right / all) * 100}%` }} />
              </span>
              {t.score(right, all)}
            </span>
          )}
        </span>
      </a>
    </li>
  );
}
