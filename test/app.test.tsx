// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { App } from '../src/App';
import { categories } from '../src/data';
import { palettes } from '../src/palette';

const bus = categories[6];
const open = (hash = '') => {
  cleanup();
  history.replaceState(null, '', `/${hash}`);
  return render(<App categories={categories} />);
};
const shown = () => screen.getAllByRole('group').map((group) => group.closest('li')!);
// The page mixes the questions. Here they are in the order of the file
const cards = () => shown().sort((a, b) => Number(a.dataset.question) - Number(b.dataset.question));
const pick = (at: number, right: boolean) => {
  const { options, answer } = bus.questions[at];
  const text = options[right ? answer : (answer + 1) % options.length];
  fireEvent.click(within(cards()[at]).getByRole('button', { name: text }));
};
const light = (at: number) => cards()[at].querySelector('.light')!.classList;

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  window.scrollTo = vi.fn();
  navigator.vibrate = vi.fn();
  // No 3D and no movement in the tests
  window.matchMedia = vi.fn(() => ({ matches: true })) as never;
});
afterEach(cleanup);

test('home shows every section, and the results people already had', () => {
  localStorage.setItem('dq-best:Traffic signs:0', '22');
  localStorage.setItem('dq-best:Traffic signs:1', '8');
  open();
  for (const { title } of categories) expect(screen.getByText(title.ar)).toBeTruthy();
  expect(screen.getByText('صح 30 من 142')).toBeTruthy();
});

test('an answer changes the light, buzzes and cannot be changed', () => {
  open('#/small-buses/1');
  expect(light(0).contains('wait')).toBe(true);
  pick(0, true);
  expect(light(0).contains('go')).toBe(true);
  expect(navigator.vibrate).toHaveBeenLastCalledWith(30);
  pick(1, false);
  expect(light(1).contains('stop')).toBe(true);
  expect(navigator.vibrate).toHaveBeenLastCalledWith([70, 50, 70]);
  const other = within(cards()[1]).getAllByRole('button')[2];
  fireEvent.click(other);
  expect(navigator.vibrate).toHaveBeenCalledTimes(2);
  expect(screen.getByText('جاوبت على 2 من 31')).toBeTruthy();
});

test('answers stay after a refresh, and damaged ones are thrown away', () => {
  open('#/small-buses/1');
  pick(0, true);
  open('#/small-buses/1');
  expect(screen.getByText('جاوبت على 1 من 31')).toBeTruthy();
  for (const broken of ['x', '[]', JSON.stringify(Array(31).fill({ i: 0, order: [0, 0, 9], pick: 7 }))]) {
    sessionStorage.setItem('dq-now:Small buses:0', broken);
    open('#/small-buses/1');
    expect(screen.getByText('جاوبت على 0 من 31')).toBeTruthy();
  }
});

test('only the wrong ones again, without changing the best result', () => {
  open('#/small-buses/1');
  for (let i = 0; i < 31; i++) pick(i, i > 1);
  expect(screen.getByRole('heading', { name: 'نتيجتك: 29 من 31' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'أعد الأسئلة الخطأ (2)' }));
  expect(cards()).toHaveLength(2);
  pick(0, true);
  pick(1, true);
  expect(screen.getByRole('heading', { name: 'نتيجتك: 2 من 2' })).toBeTruthy();
  expect(localStorage.getItem('dq-best:Small buses:0')).toBe('29');
  open('#/small-buses/1');
  // A finished part starts again when it is opened
  expect(screen.getByText('جاوبت على 0 من 31')).toBeTruthy();
});

test('going back shows home, with a way to go on', () => {
  open('#/traffic-signs/3');
  expect(cards()).toHaveLength(30);
  act(() => {
    history.replaceState(null, '', '/#/');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });
  const go = screen.getByRole('link', { name: /أكمل من حيث توقفت/ });
  expect(go.getAttribute('href')).toBe('#/traffic-signs/3');
  expect(document.activeElement?.tagName).toBe('H1');
});

test('the sign tells its meaning, also without 3D', () => {
  open();
  const says = () => screen.getByRole('status').textContent;
  expect(says()).toBe('شو معنى هالإشارة؟');
  fireEvent.click(screen.getByRole('button', { name: 'اقلبها' }));
  expect(says()).toBe('قف');
  fireEvent.click(screen.getByRole('button', { name: 'إشارة ثانية' }));
  expect(says()).toBe('شو معنى هالإشارة؟');
});

test('sound and night mode are remembered', () => {
  open('#/small-buses/1');
  fireEvent.click(screen.getByRole('button', { name: 'الصوت' }));
  expect(localStorage.getItem('dq-sound')).toBe('off');
  fireEvent.click(screen.getByRole('button', { name: 'ليلي' }));
  expect(document.documentElement.dataset.theme).toBe('dark');
  expect(localStorage.getItem('dq-theme')).toBe('dark');
});

test('question 22 of the small buses: only the first answer is right', () => {
  for (const option of [0, 1, 2]) {
    sessionStorage.clear();
    open('#/small-buses/1');
    fireEvent.click(within(cards()[21]).getByRole('button', { name: bus.questions[21].options[option] }));
    expect(light(21).contains(option === 0 ? 'go' : 'stop')).toBe(true);
    expect(cards()[21].querySelectorAll('.ok')).toHaveLength(1);
  }
});

test('every load mixes the questions and their options, but keeps what was answered', () => {
  const places = () => shown().map((card) => card.dataset.question);
  const options = () =>
    cards().map((card) =>
      within(card)
        .getAllByRole('button')
        .map((b) => b.textContent)
        .join(),
    );
  open('#/small-buses/1');
  const [first, firstOptions] = [places(), options()];
  expect(shown().map((card) => card.querySelector('.number')!.textContent)).toEqual(first.map((_, i) => `${i + 1}`));
  open('#/small-buses/1');
  expect(places()).not.toEqual(first);
  expect(options()).not.toEqual(firstOptions);
  expect([...places()].sort()).toEqual([...first].sort());
  // The answered ones come first and stay as they were
  pick(6, true);
  pick(2, false);
  const answered = places().filter((n) => n === '7' || n === '3');
  const before = options();
  open('#/small-buses/1');
  expect(places().slice(0, 2)).toEqual(answered);
  expect(light(6).contains('go') && light(2).contains('stop')).toBe(true);
  expect(options()[6].slice(0, 9)).toBe(before[6].slice(0, 9));
});

test('the color button goes through all the palettes and is remembered', () => {
  open();
  const button = () => screen.getByRole('button', { name: /اللون/ });
  const seen = palettes.map(() => {
    const name = button().textContent;
    fireEvent.click(button());
    return name;
  });
  expect(new Set(seen).size).toBe(palettes.length);
  expect(button().textContent).toBe(seen[0]);
  fireEvent.click(button());
  expect(localStorage.getItem('dq-palette')).toBe(palettes[1].id);
  open();
  expect(button().textContent).toBe(seen[1]);
});

test('restart at the start of the questions asks first, then clears this part only', () => {
  open('#/small-buses/1');
  pick(0, true);
  const press = () => fireEvent.click(screen.getByRole('button', { name: 'ابدأ من جديد' }));
  window.confirm = vi.fn(() => false);
  press();
  expect(screen.getByText('جاوبت على 1 من 31')).toBeTruthy();
  window.confirm = vi.fn(() => true);
  press();
  expect(screen.getByText('جاوبت على 0 من 31')).toBeTruthy();
  expect(localStorage.getItem('dq-best:Small buses:0')).toBe('1');
});

test('home can restart everything, and keeps the chosen colors', () => {
  open();
  expect(screen.queryByRole('button', { name: 'أعد كل الأسئلة' })).toBeNull();
  open('#/small-buses/1');
  pick(0, true);
  localStorage.setItem('dq-best:Traffic signs:0', '22');
  localStorage.setItem('dq-palette', 'shams');
  open();
  window.confirm = vi.fn(() => true);
  fireEvent.click(screen.getByRole('button', { name: 'أعد كل الأسئلة' }));
  expect(screen.queryByText(/^صح/)).toBeNull();
  expect(screen.queryByRole('link', { name: /أكمل/ })).toBeNull();
  expect(localStorage.getItem('dq-palette')).toBe('shams');
  open('#/small-buses/1');
  expect(screen.getByText('جاوبت على 0 من 31')).toBeTruthy();
});

test('a first visit starts with the bright morning colors', () => {
  const page = document.documentElement.dataset;
  const load = () => new Function(readFileSync('public/theme.js', 'utf8'))();
  load();
  expect([page.theme, page.palette]).toEqual(['light', palettes[0].id]);
  localStorage.setItem('dq-theme', 'dark');
  localStorage.setItem('dq-palette', 'road');
  load();
  expect([page.theme, page.palette]).toEqual(['dark', 'road']);
});

test('the name of the school and its phone number are at the top of the home page', () => {
  open('');
  const header = screen.getByRole('banner');
  expect(within(header).getByText('مدرسة حجازي للسواقة')).toBeTruthy();
  const call = within(header).getByRole('link', { name: 'اتصل بالمدرسة: +961 71 441 027' });
  expect(call.getAttribute('href')).toBe('tel:+96171441027');
});
