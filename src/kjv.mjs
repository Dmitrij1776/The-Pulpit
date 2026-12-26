import { createBible } from './bki.mjs';
const cache = new Map();
/** Load the unencrypted KJV snapshot, using the same API as BKI. */
export function loadKjv(url = new URL('../data/kjv-1769.json', import.meta.url)) {
  const ref = String(url);
  if (!cache.has(ref)) {
    const request = fetch(url).then(response => {
      if (!response.ok) throw new Error(`KJV data: HTTP ${response.status}`);
      return response.json();
    }).then(decodeKjv);
    cache.set(ref, request);
    request.catch(() => { if (cache.get(ref) === request) cache.delete(ref); });
  }
  return cache.get(ref);
}
export function decodeKjv(data) {
  if (data.schema !== 1 || data.translation !== 'KJV 1769' || data.books?.length !== 66) throw new Error('Invalid KJV data');
  return createBible(data);
}
