import { loadParallelBible } from './parallel.mjs'

type Book = {
  osis: string
  names: { ru?: string; en?: string; short: string; display: string }
}

export type Verse = {
  bookName: string
  verse: number
  text: string
  italicSpans: [number, number][]
}
export type Edition = 'ru' | 'en'
type Bible = {
  ru: { books: readonly Book[] }
  en: { books: readonly Book[] }
  getVerse: (book: string, chapter: number, verse: number) => Record<Edition, Verse> | undefined
  getPassage: (book: string, chapter: number, first: number, last: number) => Record<Edition, Verse>[]
}

export type Passage = { book: string; chapter: number; first: number; last: number }

// OSIS, short names and full names in both editions are added from the actual books.
const aliases: Record<string, string> = {
  Gen: 'бытие быт ge gn', Exod: 'исход ex exo', Lev: 'lv le', Num: 'чсл nu nm',
  Deut: 'вт вз dt de', Josh: 'нав навин иисуснавин jos', Judg: 'судей judges jdg jg',
  Ruth: 'руфи ruth ru rt', '1Sam': '1см 1sa 1sm', '2Sam': '2см 2sa 2sm',
  '1Kgs': '1ki 1king 1цр 3цар 3царств', '2Kgs': '2ki 2king 2цр 4цар 4царств',
  '1Chr': '1пар 1паралипоменон 1ch', '2Chr': '2пар 2паралипоменон 2ch',
  Ezra: 'ездра 1езд езд ezr', Neh: 'неемии ne', Esth: 'эстер есфири es est', Job: 'иова jb',
  Ps: 'псалом псалмов псалтирь псалтырь psalm psa pss', Prov: 'притч притчи пр pr prvs',
  Eccl: 'еккл эккл экклезиаст екклезиаст ec ecc', Song: 'песня песнь песн пес песняпесней песньпесней songofsolomon songofsongs sos ss cant',
  Isa: 'исаии is', Jer: 'иеремии je jr', Lam: 'плачиремии плачиеpемии la lm', Ezek: 'иез иезекииля ezk',
  Dan: 'даниила da dn', Hos: 'осии ho', Joel: 'иоиля jl', Amos: 'амоса am', Obad: 'авдий ob',
  Jonah: 'ионы jon jnh', Mic: 'михея mi', Nah: 'наума na', Hab: 'аввакума hab hb',
  Zeph: 'соф софония zep zp', Hag: 'аггея hg', Zech: 'захарии zec zc', Mal: 'малахии ml',
  Matt: 'мат матфея матфею матф мт мф mt mat', Mark: 'мар марка марку мр марк mk mr mrk',
  Luke: 'лук луки луке лк lk lu luk', John: 'ио иоан иоанна иоанну ин jn joh jhn',
  Acts: 'деянияапостолов де дн ac act', Rom: 'римляне рим рм ro rm',
  '1Cor': '1коринфнам 1коринтянам 1коринфянам 1коринф 1кор 1кр 1co 1corinthians',
  '2Cor': '2коринфнам 2коринтянам 2коринфянам 2коринф 2кор 2кр 2co 2corinthians',
  Gal: 'галатам га ga', Eph: 'еф ефес ефесянам ep', Phil: 'фил филип филиппийцам php phl',
  Col: 'колоссянам коло cl', '1Thess': '1фесс 1тес 1th 1thes', '2Thess': '2фесс 2тес 2th 2thes',
  '1Tim': '1тимоф 1ти 1ti 1tm', '2Tim': '2тимоф 2ти 2ti 2tm', Titus: 'титу tit ti', Phlm: 'филим филимону philem phm',
  Heb: 'евреям he', Jas: 'иакова як jam jm', '1Pet': '1пет 1птр 1петра 1петру 1pe 1pt',
  '2Pet': '2пет 2птр 2петра 2петру 2pe 2pt', '1John': '1ио 1иоан 1иоанна 1ин 1jn 1joh 1jhn',
  '2John': '2ио 2иоан 2иоанна 2ин 2jn 2joh 2jhn', '3John': '3ио 3иоан 3иоанна 3ин 3jn 3joh 3jhn',
  Jude: 'иуд иуды jud', Rev: 'отк апокалипсис revelation re rv',
}

function normalize(name: string) {
  return name.trim().normalize('NFKC').toLowerCase().replace(/ё/g, 'е')
    .replace(/[\u0300\u0301]/g, '')
    .replace(/^(?:перв(?:ое|ая|ый)|first|i{1})(?=[\s.а-я])/u, '1')
    .replace(/^(?:втор(?:ое|ая|ой)|second|ii)(?=[\s.а-я])/u, '2')
    .replace(/^(?:треть(?:е|я|ий)|third|iii)(?=[\s.а-я])/u, '3')
    .replace(/^([123])\s*(?:[-‑–]?\s*(?:я|е|ое|ая)|st|nd|rd)(?=[\s.])/u, '$1')
    .replace(/^(а|the)\s+/u, '')
    .replace(/^(\d?)\s*(?:(?:послание|книга|евангелие)\s+)?(?:(?:согласно\s+св\.?|от|к)\s+)/u, '$1')
    .replace(/[\s.·'’\-‑–]/g, '')
}

function makeBookIndex(bible: Bible) {
  const exact = new Map<string, string>()
  const prefixes = new Map<string, string | null>()
  for (const { osis, names } of [...bible.ru.books, ...bible.en.books]) {
    const variants = [osis, names.display, names.short, names.ru, names.en, ...(aliases[osis]?.split(' ') ?? [])]
    for (const value of variants) {
      if (!value) continue
      const key = normalize(value)
      exact.set(key, osis)
      // Only a unique prefix of at least three letters can expand automatically.
      for (let i = /^\d/.test(key) ? 4 : 3; i < key.length; i++) {
        const part = key.slice(0, i)
        if (!prefixes.has(part)) prefixes.set(part, osis)
        else if (prefixes.get(part) !== osis) prefixes.set(part, null)
      }
    }
  }
  return (key: string) => exact.get(key) ?? prefixes.get(key)
}

export const addressPattern = /^(.*?)\s*(\d{1,3})\s*(?:[:：.,]|\s)\s*(\d{1,3})(?:\s*[-–—‑]\s*(\d{1,3}))?\s*\.?$/u

export function createScripture(bible: Bible) {
  const lookup = makeBookIndex(bible)
  const isValid = ({ book, chapter, first, last }: Passage) =>
    [chapter, first, last].every(n => Number.isInteger(n) && n > 0) &&
    first <= last && !!bible.getVerse(book, chapter, first) && !!bible.getVerse(book, chapter, last)

  function parse(input: string): Passage | null {
    if (input.length > 150) return null
    const stripped = input.trim().replace(/^\((.*)\)$/u, '$1').replace(/^\[(.*)\]$/u, '$1')
    const match = stripped.match(addressPattern)
    if (!match) return null
    const book = lookup(normalize(match[1]))
    if (!book) return null
    return { book, chapter: +match[2], first: +match[3], last: +(match[4] ?? match[3]) }
  }

  function identify(line: string) {
    // Prefer a whole reference, then an address at the end of an ordinary sentence.
    const tail = line.slice(-150)
    if (!/\d\s*\.?[)\]]?\s*$/.test(tail)) return null
    const starts = [...tail.matchAll(/(?:^|[\s:;«(])(?=\S)/gu)].slice(-10)
    for (const match of starts) {
      const offset = match.index + match[0].length
      if (offset === 0 && line.length > tail.length) continue
      const lead = tail.slice(0, offset)
      if (/\d[\s.‑-]*$/.test(lead)) continue
      const ref = parse(tail.slice(offset))
      if (ref) return { ref, start: line.length - tail.length + offset, valid: isValid(ref) }
    }
    return null
  }

  // Inline references can be plain, parenthesized or bracketed, at the end
  // of the text before the newly typed space. Never consume surrounding prose.
  function identifyInline(line: string) {
    if (!/\d\.?[)\]]?$/.test(line)) return null
    const open = Math.max(line.lastIndexOf('('), line.lastIndexOf('['))
    if (open >= 0) {
      const tail = line.slice(open)
      const close = tail[0] === '(' ? ')' : ']'
      if (!tail.slice(1, -1).includes(close)) {
        const ref = parse(tail.endsWith(close) ? tail : tail.slice(1))
        if (ref) return { ref, start: open, valid: isValid(ref) }
      }
    }
    const found = identify(line)
    if (!found) return null
    return { ...found, start: found.start > 0 && /[(\[]/.test(line[found.start - 1]) ? found.start - 1 : found.start }
  }

  function label({ book, chapter, first, last }: Passage, lang: Edition = 'ru') {
    const name = bible.getVerse(book, chapter, first)?.[lang].bookName ?? book
    return name + ' ' + chapter + ':' + first + (first === last ? '' : '–' + last)
  }

  return {
    parse, identify, identifyInline, isValid, label,
    verses: ({ book, chapter, first, last }: Passage) => bible.getPassage(book, chapter, first, last),
  }
}

export type Scripture = ReturnType<typeof createScripture>
export async function openScripture() {
  const bible: Bible = await loadParallelBible()
  return createScripture(bible)
}
