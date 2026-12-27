import { FormattedText, appearanceStyle } from './Formatting.tsx'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { BookOpen, X } from 'lucide-react'
import { isEmpty, type Entry, type Translation, type Run, type VerseBlock, type TextBlock } from './library.ts'
import { Modal } from './controls.tsx'
import type { Scripture, Verse, Passage } from './references.ts'
import { SermonStopwatch } from './SermonStopwatch.tsx'
import { SermonProgress } from './SermonProgress.tsx'
import type { StopwatchAction, StopwatchState } from './stopwatch.ts'

function VerseText({ row, runs, offset }: { row: Verse; runs?: Run[]; offset: number }) {
  function segment(start: number, end: number) {
    const text = row.text.slice(start, end)
    if (!runs?.length) return text
    const clipped = runs.flatMap(run => {
      const from = Math.max(run.from - offset - start, 0)
      const to = Math.min(run.to - offset - start, text.length)
      return from < to ? [{ from, to, mask: run.mask }] : []
    })
    return <FormattedText block={{ text, runs: clipped }}/>
  }
  // Italics are positions in the original text. Do not inject HTML from either edition.
  let start = 0
  const parts = row.italicSpans.map(([from, to]) => {
    const normal = segment(start, from)
    start = to
    return <span key={from}>{normal}<i>{segment(from, to)}</i></span>
  })
  return <>{parts}{segment(start, row.text.length)}</>
}

type ReadingProps = { scripture: Scripture | null; translation: Translation }

export function Quotation({ block, scripture, translation }: ReadingProps & { block: VerseBlock }) {
  if (!scripture) return <div className="pending" role="status">Загружаем стих…</div>
  const verses = scripture.verses(block.ref)
  const languages = translation === 'both' ? ['ru', 'en'] as const : [translation]
  return <>{languages.map(language => {
    let offset = 0
    return <blockquote lang={language} key={language}>
      <div className="reference"><BookOpen size={19} aria-hidden/>
        {scripture.label(block.ref, language)}
        <span>{language === 'ru' ? 'БКИ' : 'KJV'}</span>
      </div>
      <p data-edition={language}>{verses.map(pair => {
        const row = pair[language]
        const start = offset + (verses.length > 1 ? String(row.verse).length : 0)
        offset = start + row.text.length + 1
        return <span key={row.verse}>
          {verses.length > 1 && <sup>{row.verse}</sup>}
          <VerseText row={row} runs={block.emphasis?.[language]} offset={start}/>{' '}
        </span>
      })}</p>
    </blockquote>
  })}</>
}

export function CitationDialog({ refValue, scripture, translation, close }: ReadingProps & { refValue: Passage; close: () => void }) {
  const title = scripture?.label(refValue, translation === 'en' ? 'en' : 'ru') ?? 'Ссылка на стих'
  return createPortal(<Modal title={title} close={close}>
    <div className="citation-reading quote">
      <Quotation block={{ id: 'inline', type: 'verse', ref: refValue }} scripture={scripture} translation={translation}/>
    </div>
  </Modal>, document.body)
}

function CitedText({ block, scripture, translation }: ReadingProps & { block: TextBlock }) {
  const [opened, setOpened] = useState<Passage | null>(null)
  function segment(from: number, to: number) {
    return <FormattedText block={{ text: block.text.slice(from, to), runs: block.runs?.flatMap(run => {
      const start = Math.max(run.from, from), end = Math.min(run.to, to)
      return start < end ? [{ from: start - from, to: end - from, mask: run.mask }] : []
    }) }}/>
  }
  let pos = 0
  const parts = block.citations?.map(({ from, to, ref }) => {
    const prefix = segment(pos, from)
    pos = to
    return <span key={from}>{prefix}<button type="button" className="inline-citation" aria-haspopup="dialog"
      onClick={e => { e.stopPropagation(); setOpened(ref) }}>{segment(from, to)}</button></span>
  })
  return <>{parts}{segment(pos, block.text.length)}{opened &&
    <CitationDialog refValue={opened} scripture={scripture} translation={translation} close={() => setOpened(null)}/>}</>
}

export function Preview({ entry, close, stopwatch, onStopwatchAction, ...reading }: ReadingProps & {
  entry: Entry; close: () => void; stopwatch: StopwatchState; onStopwatchAction: (action: StopwatchAction) => void
}) {
  const [visible, setVisible] = useState(true)
  const article = useRef<HTMLElement>(null)
  const timer = useRef<number | undefined>(undefined)
  function show() {
    setVisible(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setVisible(false), 2400)
  }
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' && !document.querySelector('dialog[open]')) close() }
    const hide = () => setVisible(false)
    show()
    window.addEventListener('keydown', onKey)
    window.addEventListener('scroll', hide)
    return () => {
      window.clearTimeout(timer.current)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', hide)
    }
  }, [close])

  return <main className={'preview' + (entry.kind === 'sermon' ? ' preview-sermon' : '')} onClick={show} onPointerMove={e => {
    if (e.pointerType === 'mouse') show()
  }}>
    <button className={'round exit-preview' + (visible ? '' : ' fade')} title="Выйти из превью (Esc)"
      aria-label="Выйти из превью" onClick={e => { e.stopPropagation(); close() }}>
      <X size={21}/>
    </button>
    {entry.kind === 'sermon' && <>
      <SermonStopwatch state={stopwatch} onAction={onStopwatchAction}/>
      {!isEmpty(entry) && <SermonProgress article={article}/>}
    </>}
    <article ref={article}>
      {entry.title.trim() && <h1>{entry.title}</h1>}
      {entry.blocks.map(block => {
        if (block.type === 'verse') return <div className="quote" style={appearanceStyle(block)} key={block.id}>
          <Quotation block={block} {...reading}/>
        </div>
        if (!block.text.trim()) return null
        const Tag = block.heading ? 'h2' : 'p'
        return <Tag key={block.id} className={block.background ? 'painted' : undefined} style={appearanceStyle(block)}>
          <CitedText block={block} {...reading}/>
        </Tag>
      })}
      {isEmpty(entry) && <div className="preview-empty">
        <p>Пока нет текста для чтения</p>
        <button className="pill subtle" onClick={close}>Вернуться в редактор</button>
      </div>}
    </article>
  </main>
}
