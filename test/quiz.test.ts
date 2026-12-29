import { existsSync } from 'node:fs';
import { expect, test } from 'vitest';
import { categories } from '../src/data';
import type { Category } from '../src/quiz';
import { smallBus } from '../src/data/small-bus';
import { smallTruck } from '../src/data/small-truck';
import { publicCar } from '../src/data/public-car';
import { allOf, link, nameOf, parse, partCount, sizeOf, slug } from '../src/quiz';

test('every question can be answered, and its picture exists', () => {
  expect(categories.map((c) => c.questions.length)).toEqual([142, 161, 87, 27, 24, 32, 31, 60]);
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
    'Public cars',
    'Motorcycles',
    'Trucks',
    'Small trucks',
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

test('the answers are the ones marked in the papers of the school', () => {
  const marked = (category: Category) => category.questions.map(({ answer }) => 'ABC'[answer]).join('');
  expect(marked(smallBus)).toBe('CBABBACAAABCACCAAABBBACBCAACCAA');
  expect(marked(smallTruck)).toBe('CACBACABCCABCABCACBACBABABBCAACC');
  expect(marked(publicCar)).toBe(
    'BCAAAABCACACACCBAACACAAAACCBBCABABBABAABAAAABBAABABAAABCBABBBBACBAABBBBCCBBBCCCCACCACCA',
  );
});

test('31 or 32 questions stay on one page, 87 are in 3 parts', () => {
  expect([smallBus, smallTruck, publicCar].map(partCount)).toEqual([1, 1, 3]);
  expect(sizeOf({ category: smallTruck, part: 0 })).toBe(32);
  expect(nameOf({ category: publicCar, part: 2 })).toBe('61 - 87');
});

test('"all of the above" is always the last option', () => {
  const law = categories[1];
  for (const category of [law, publicCar])
    for (let part = 0; part < partCount(category); part++)
      for (const { i, order } of allOf({ category, part })) {
        const options = order.map((k) => category.questions[i].options[k]);
        const at = options.findIndex((option) => /^كلّ? ما (ورد|سبق)/.test(option));
        if (at >= 0) expect(at, options.join()).toBe(options.length - 1);
        expect([...order].sort()).toEqual(options.map((_, k) => k));
      }
});
