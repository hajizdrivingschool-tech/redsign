import { existsSync } from 'node:fs';
import { expect, test } from 'vitest';
import { categories } from '../src/data';
import { link, nameOf, parse, partCount, sizeOf, slug } from '../src/quiz';

test('every question can be answered, and its picture exists', () => {
  expect(categories.map((c) => c.questions.length)).toEqual([142, 161, 27, 24, 31, 60]);
  expect(new Set(categories.map(slug)).size).toBe(categories.length);
  for (const { title, image, questions } of categories) {
    expect(existsSync(`public${image}`), image).toBe(true);
    for (const { q, options, answer, image } of questions) {
      expect(q.trim(), title.en).not.toBe('');
      expect(options.length, q).toBeGreaterThan(1);
      expect(options[answer], q).toBeTruthy();
      if (image) expect(existsSync(`public${image}`), image).toBe(true);
    }
  }
});

test('the results of the first version keep their names', () => {
  expect(categories.map((c) => c.title.en)).toEqual([
    'Traffic signs',
    'Driving law',
    'Motorcycles',
    'Trucks',
    'Small buses',
    'Practical test',
  ]);
});

test('parts of 30, each with its own address', () => {
  const signs = categories[0];
  expect(partCount(signs)).toBe(5);
  const last = { category: signs, part: 4 };
  expect(sizeOf(last)).toBe(22);
  expect(nameOf(last)).toBe('121 - 142');
  expect(parse(link(last), categories)).toEqual(last);
  for (const wrong of ['', '#/', '#/signs/1', '#/traffic-signs/0', '#/traffic-signs/6', '#/traffic-signs/x'])
    expect(parse(wrong, categories), wrong).toBeNull();
});

test('the answers of the small buses are the ones marked in the file of the school', () => {
  const marked = 'CBABBACAAABCACCAAABBBACBCAACCAA';
  const { questions } = categories[4];
  expect(questions.map(({ answer }) => 'ABC'[answer]).join('')).toBe(marked);
  // All 31 are on one page
  expect(partCount(categories[4])).toBe(1);
  expect(sizeOf({ category: categories[4], part: 0 })).toBe(31);
});
