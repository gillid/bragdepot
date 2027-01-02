// Models write look-alike hyphens and spaces, and "rate-limiting" has to hold "rate limit".
const comparable = (text: string) =>
  text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\p{Pd}]+/gu, ' ')
    .replace(/(\d) %/g, '$1%');

// A number counts only whole, so that "24" is not found in "240".
export function has(text: string, words: string) {
  const wanted = comparable(words);
  const start = /^\d/.test(wanted) ? '(?<!\\d|\\d[.,])' : '';
  const end = /\d$/.test(wanted) ? '(?!\\d|[.,]\\d)' : '';
  const literal = wanted.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  return new RegExp(start + literal + end).test(comparable(text));
}
