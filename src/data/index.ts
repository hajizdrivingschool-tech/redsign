import type { Category } from '../quiz';
import { signs } from './signs';
import { law } from './law';
import { publicCar } from './public-car';
import { motorcycles } from './motorcycles';
import { trucks } from './trucks';
import { smallTruck } from './small-truck';
import { smallBus } from './small-bus';
import { practical } from './practical';

// The sections, in the order of the home page. New section: a new file here, and its name in this list.
// Never change title.en: the best results of the students are kept under it
export const categories: Category[] = [signs, law, publicCar, motorcycles, trucks, smallTruck, smallBus, practical];
