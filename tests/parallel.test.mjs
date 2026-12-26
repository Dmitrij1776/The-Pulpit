import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {decodeBkiBytes} from '../src/bki.mjs';
import {decodeKjv} from '../src/kjv.mjs';
import {createParallelBible} from '../src/parallel.mjs';
const ru = await decodeBkiBytes(await readFile(new URL('../data/bki-2025.pulpit',import.meta.url)));
const en = decodeKjv(JSON.parse(await readFile(new URL('../data/kjv-1769.json',import.meta.url),'utf8')));
const bible = createParallelBible(ru,en);
test('all 31,102 verse coordinates match across both editions',()=>{
 let count=0;
 assert.equal(en.books.length,66);
 for (const book of ru.books){
  for(let n=1;n<=book.chapters;n++){
   const pairs=bible.getChapter(book.osis,n);
   for(const pair of pairs){assert.equal(pair.ru.verse,pair.en.verse);assert.equal(pair.ru.book,pair.en.book);assert.ok(pair.en.text.trim());assert.deepEqual(bible.getVerse(book.osis,n,pair.ru.verse),pair);count++}
  }
 }
 assert.equal(count,31102);
});
test('parallel passage and missing references',()=>{
 assert.equal(bible.getPassage('Luke',2,1,7).length,7);
 assert.equal(bible.getVerse('Luke',2,0),undefined);
 assert.equal(bible.getVerse('invalid',1,1),undefined);
});
