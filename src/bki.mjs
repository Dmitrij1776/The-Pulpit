// The bundled key is public: this is local data obfuscation, not access control.
const BUNDLE_KEY = '2f2aae30c219f6f377881072b3be4aeb62f243ec3df0788e1e18ac680f020e58';
const MAGIC = new TextEncoder().encode('PULPIT-BKI-1\0');
const IV_LENGTH = 12;
const toBytes = hex => Uint8Array.from(hex.match(/../g), x => Number.parseInt(x, 16));

/** Decode the authenticated, compressed Bible bundle in memory. */
export async function decodeBkiBytes(input) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (bytes.length <= MAGIC.length + IV_LENGTH + 16 ||
      !MAGIC.every((value, i) => bytes[i] === value)) {
    throw new Error('Unsupported BKI data bundle');
  }
  const start = MAGIC.length + IV_LENGTH;
  const iv = bytes.subarray(MAGIC.length, start);
  const payload = bytes.subarray(start);
  let compressed;
  if (globalThis.crypto?.subtle) {
    const key = await crypto.subtle.importKey('raw', toBytes(BUNDLE_KEY), 'AES-GCM', false, ['decrypt']);
    compressed = await crypto.subtle.decrypt({name:'AES-GCM', iv, additionalData:MAGIC, tagLength:128}, key, payload);
  } else {
    // A phone opening a development server over LAN HTTP has no SubtleCrypto.
    const { gcm } = await import('@noble/ciphers/aes.js');
    compressed = gcm(toBytes(BUNDLE_KEY), iv, MAGIC).decrypt(payload);
  }
  const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));
  const data = await new Response(stream).json();
  if (data.schema !== 1 || data.books?.length !== 66) throw new Error('Invalid BKI data');
  return createBible(data);
}

/** Load the packaged asset once, without any API or external service. */
export function loadBki(url = new URL('../data/bki-2025.pulpit', import.meta.url)) {
  const ref = String(url);
  if (!cache.has(ref)) {
    const request = fetch(url).then(response => {
      if (!response.ok) throw new Error(`BKI bundle: HTTP ${response.status}`);
      return response.arrayBuffer();
    }).then(decodeBkiBytes);
    cache.set(ref, request);
    request.catch(() => { if (cache.get(ref) === request) cache.delete(ref); });
  }
  return cache.get(ref);
}
const cache = new Map();

export function createBible(data) {
  const byBook = new Map(data.books.flatMap(book => [[book.osis, book],[book.id,book]]));
  const bookList = Object.freeze(data.books.map(({id,osis,names,testament,chapters}) => Object.freeze({id,osis,names:Object.freeze({...names}),testament,chapters:chapters.length})));
  const getBook = book => byBook.get(book);
  const toVerse = (book, chapter, row) => ({book:book.osis,bookId:book.id,bookName:book.names.display,chapter,verse:row[0],text:row[1],paragraphStart:!!row[2],italicSpans:row[3],markup:row[5]});
  return Object.freeze({
    translation:data.translation,
    books:bookList,
    getVerse(book,chapter,verse) {
      const target = getBook(book);
      const row = target?.chapters[chapter-1]?.find(v => v[0] === verse);
      return row ? toVerse(target,chapter,row) : undefined;
    },
    getChapter(book,chapter) {
      const target = getBook(book);
      return target?.chapters[chapter-1]?.map(row => toVerse(target,chapter,row));
    },
    getPassage(book,chapter,first,last=first) {
      if (!Number.isInteger(first)||!Number.isInteger(last)||first<1||last<first) return [];
      return this.getChapter(book,chapter)?.filter(v => v.verse>=first && v.verse<=last) ?? [];
    },
    getHeadings(book,chapter) {
      return (getBook(book)?.headings ?? []).filter(h => h.chapter === chapter);
    },
  });
}
