import { useState } from 'react';
import { keep } from './quiz';
import { nowPalette, paintBar, palettes, setPalette } from './palette';
import { buzz, setSound, soundIsOn } from './sound';
import { t } from './text';

export function Skip() {
  return (
    <button
      type="button"
      className="button yellow absolute start-4 -top-24 z-10 focus:top-4"
      onClick={() => document.querySelector<HTMLElement>('main a, main button')?.focus()}
    >
      {t.skip}
    </button>
  );
}

export function ThemeButton() {
  // public/theme.js sets it before the page is drawn
  const [dark, setDark] = useState(document.documentElement.dataset.theme === 'dark');
  const change = () => {
    const next = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    paintBar();
    keep('localStorage', 'dq-theme', next);
    setDark(!dark);
  };
  return (
    <button type="button" className="chip" onClick={change}>
      <svg viewBox="0 0 20 20" className="size-4.5 fill-current" aria-hidden="true">
        <path
          d={
            dark
              ? 'M10 5.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9ZM9 0h2v3.5H9zM9 16.5h2V20H9zM0 9h3.5v2H0zM16.5 9H20v2h-3.5z'
              : 'M8 1a9 9 0 1 0 11 11A8 8 0 0 1 8 1Z'
          }
        />
      </svg>
      {dark ? t.light : t.dark}
    </button>
  );
}

export function SoundButton() {
  const [on, setOn] = useState(soundIsOn);
  const change = () => {
    setSound(!on);
    setOn(!on);
    if (!on) buzz(true);
  };
  return (
    <button type="button" className="chip" aria-pressed={on} onClick={change}>
      <svg viewBox="0 0 20 20" className="size-4.5 fill-current" aria-hidden="true">
        <path d="M2 7h4l5-4v14l-5-4H2z" />
        <path
          className="fill-none stroke-current"
          strokeWidth="1.8"
          strokeLinecap="round"
          d={on ? 'M13.5 6.5a5 5 0 0 1 0 7M16 4a8.5 8.5 0 0 1 0 12' : 'm13.5 7.5 5 5m0-5-5 5'}
        />
      </svg>
      {t.sound}
    </button>
  );
}

// Every press shows the next colors
export function PaletteButton() {
  const [at, setAt] = useState(nowPalette);
  const change = () => {
    const next = (at + 1) % palettes.length;
    setPalette(next);
    setAt(next);
  };
  return (
    <button type="button" className="chip" onClick={change}>
      <span className="flex overflow-hidden rounded-full border border-current" aria-hidden="true">
        <span className="h-4 w-2 bg-line" />
        <span className="h-4 w-2 bg-sign" />
      </span>
      {t.color}: {palettes[at].name}
    </button>
  );
}

// Asks first, so a wrong tap does not lose the answers
export function RestartButton({ text, ask, onRestart }: { text: string; ask: string; onRestart: () => void }) {
  return (
    <button type="button" className="chip" onClick={() => window.confirm(ask) && onRestart()}>
      <svg
        viewBox="0 0 20 20"
        className="size-4.5 fill-none stroke-current"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M4 10a6 6 0 1 0 2-4.5M6 2v4h4" />
      </svg>
      {text}
    </button>
  );
}
