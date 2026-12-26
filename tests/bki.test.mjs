import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {decodeBkiBytes} from '../src/bki.mjs';
const bytes = await readFile(new URL('../data/bki-2025.pulpit', import.meta.url));
const bible = await decodeBkiBytes(bytes);
test('all 66 books, 1189 chapters, 31102 verses, 143 headings',()=>{
  let chapters=0,verses=0,headings=0;
  assert.equal(bible.books.length,66);
  for(const book of bible.books){
    chapters+=book.chapters;
    for(let n=1;n<=book.chapters;n++){
      const rows=bible.getChapter(book.osis,n);
      assert.ok(rows.length);
      headings+=bible.getHeadings(book.osis,n).length;
      for(const [i,row] of rows.entries()){
        assert.equal(row.verse,i+1);
        assert.ok(row.text.trim());
        assert.deepEqual(bible.getVerse(book.id,n,i+1),row);
      }
      verses+=rows.length;
    }
  }
  assert.deepEqual([chapters,verses,headings],[1189,31102,143]);
});
test('lookup passage and invalid reference',()=>{
  assert.equal(bible.getPassage('Luke',2,1,7).length,7);
  assert.equal(bible.getVerse('Luke',2,0),undefined);
  assert.equal(bible.getVerse('invalid',1,1),undefined);
});
test('tampered data cannot be decoded',async()=>{
  const modified=Uint8Array.from(bytes); modified[modified.length-30]^=1;
  await assert.rejects(decodeBkiBytes(modified));
});
