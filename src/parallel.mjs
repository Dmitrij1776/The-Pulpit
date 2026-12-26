import { loadBki } from './bki.mjs';
import { loadKjv } from './kjv.mjs';
export async function loadParallelBible({bkiUrl,kjvUrl} = {}) {
  const [ru,en] = await Promise.all([loadBki(bkiUrl),loadKjv(kjvUrl)]);
  return createParallelBible(ru,en);
}
export function createParallelBible(ru,en) {
  const getVerse = (book,chapter,verse) => {
    const russian = ru.getVerse(book,chapter,verse);
    const english = en.getVerse(book,chapter,verse);
    return russian && english ? {ru:russian,en:english} : undefined;
  };
  const getChapter = (book,chapter) => {
    const russian = ru.getChapter(book,chapter);
    const english = en.getChapter(book,chapter);
    if (!russian || !english) return undefined;
    if (russian.length !== english.length || russian.some((v,i)=>v.verse!==english[i].verse)) throw new Error('Parallel Bible coordinate mismatch');
    return russian.map((v,i)=>({ru:v,en:english[i]}));
  };
  const getPassage = (book,chapter,first,last=first) => {
    if(!Number.isInteger(first)||!Number.isInteger(last)||first<1||last<first) return [];
    return getChapter(book,chapter)?.filter(v=>v.ru.verse>=first&&v.ru.verse<=last) ?? [];
  };
  return Object.freeze({ru,en,getVerse,getChapter,getPassage});
}
