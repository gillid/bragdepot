import { contentCases } from './content';
import { dateCases } from './dates';
import { lengthCases } from './length';
import { nothingCases } from './nothing';

export const pushCases = [
  ...nothingCases,
  ...dateCases,
  ...contentCases,
  ...lengthCases,
];
