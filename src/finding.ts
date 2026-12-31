const LONG = 5;

export function plain(words: string): string {
  return words.normalize('NFD').replaceAll(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

function slips(asked: string, word: string): boolean {
  let same = 0;
  while (same < asked.length && asked[same] === word[same]) same += 1;
  const [rest, other] = [asked.slice(same), word.slice(same)];
  return [[rest.slice(1), other.slice(1)], [rest.slice(1), other], [rest, other.slice(1)]].some(([left = '', right = '']) => right.startsWith(left));
}

export function finds(words: string, asked: string): boolean {
  return plain(asked).split(/\s+/u).every(word => words.includes(word) || (word.length >= LONG && words.split(/\s+/u).some(known => slips(word, known))));
}
