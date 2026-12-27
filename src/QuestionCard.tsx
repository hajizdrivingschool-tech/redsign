import { useId, useState } from 'react';
import type { Item, Question } from './quiz';
import { t } from './text';

type Props = { question: Question; item: Item; number: number; onPick: (option: number) => void };

export function QuestionCard({ question, item, number, onPick }: Props) {
  const id = useId();
  // Moves only when it is answered now, not after a refresh
  const [fresh, setFresh] = useState(false);
  const done = item.pick !== null;
  const right = item.pick === question.answer;

  return (
    <li
      data-question={item.i + 1}
      className={`question rounded-xl bg-card px-4 pt-6 pb-4 md:p-6 ${fresh && done && !right ? 'shake' : ''}`}
    >
      <h2 id={id} className="flex items-start gap-3 font-body text-lg leading-[1.7] font-semibold">
        <span className="number min-w-9 flex-none rounded-[5px] bg-sign px-1.5 text-center font-sign text-base leading-[1.9] font-bold text-white">
          {number}
        </span>
        <span>
          <span className="sr-only">{t.question}: </span>
          {question.q}
        </span>
        <Light state={done ? (right ? 'go' : 'stop') : 'wait'} fresh={fresh} />
      </h2>
      {question.image && (
        <img
          className="picture mx-auto mt-4 mb-1 h-36 object-contain"
          loading="lazy"
          src={question.image}
          alt={t.sign}
        />
      )}
      <div className="mt-4 grid gap-2.5" role="group" aria-labelledby={id}>
        {item.order.map((k) => {
          const mark = !done ? null : k === question.answer ? 'ok' : k === item.pick ? 'bad' : 'rest';
          return (
            <button
              key={k}
              type="button"
              data-pick={k}
              // Still in the page after the answer, so the keyboard does not lose its place
              aria-disabled={done || undefined}
              className={`flex min-h-13 w-full items-center justify-between gap-3 rounded-lg border-[1.5px] px-4 py-2.5 text-start leading-[1.7] ${looks[mark ?? 'open']}`}
              onClick={() => {
                if (done) return;
                setFresh(true);
                onPick(k);
              }}
            >
              <span>{question.options[k]}</span>
              {(mark === 'ok' || mark === 'bad') && (
                <span className={`flex-none text-xl leading-none font-semibold ${fresh ? 'pop' : ''}`}>
                  {mark === 'ok' ? '✓' : '✕'}
                  <span className="sr-only"> {mark === 'ok' ? t.correct : t.yours}</span>
                </span>
              )}
            </button>
          );
        })}
      </div>
    </li>
  );
}

const looks = {
  open: 'border-edge bg-card hover:border-link hover:bg-hover',
  ok: 'ok cursor-default border-green bg-green-bg font-semibold text-green',
  bad: 'bad cursor-default border-red bg-red-bg text-red',
  rest: 'cursor-default border-hair bg-card text-quiet',
};

// Yellow waits for an answer
function Light({ state, fresh }: { state: 'stop' | 'wait' | 'go'; fresh: boolean }) {
  const lamp = (mine: typeof state, y: number, color: string) => (
    <circle
      cx="13"
      cy={y}
      r="7.5"
      className={state === mine ? `${color} ${fresh && mine !== 'wait' ? 'lamp' : ''}` : 'fill-off'}
    />
  );
  return (
    <svg viewBox="0 0 26 62" className={`light ${state} ms-auto w-6.5 flex-none`} aria-hidden="true">
      <rect width="26" height="62" rx="8" className="fill-night stroke-edge" />
      {lamp('stop', 13, 'fill-lamp-red')}
      {lamp('wait', 31, 'fill-lamp-yellow')}
      {lamp('go', 49, 'fill-lamp-green')}
    </svg>
  );
}
