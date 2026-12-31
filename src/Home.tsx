import { useState } from 'react'
import { BookOpen, Download, FileUp, NotebookPen, Plus, Search, Trash2, X } from 'lucide-react'
import { Actions, Modal, PreferencesButton } from './controls.tsx'
import { displayTitle, download, kindName, type Entry, type Kind, type Translation } from './library.ts'
import type { Scripture } from './references.ts'
import empty from './assets/empty.webp'

// A single luminous object per action, with soft material shading and defined edges.
function CreateArtwork({ kind }: { kind: Kind }) {
  const id = 'create-art-' + kind
  return <svg className="object" viewBox="0 0 180 152" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={id + '-face'} x1=".2" y1="0" x2=".8" y2="1">
        <stop stopColor="var(--art-light)"/>
        <stop offset=".52" stopColor="var(--art-mid)"/>
        <stop offset="1" stopColor="var(--art-low)"/>
      </linearGradient>
      <linearGradient id={id + '-rim'} x1="0" y1="0" x2=".8" y2="1">
        <stop stopColor="var(--art-rim)"/>
        <stop offset=".52" stopColor="var(--art-rim)" stopOpacity=".62"/>
        <stop offset="1" stopColor="var(--art-low)"/>
      </linearGradient>
      <linearGradient id={id + '-shade'} x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="var(--art-mark)" stopOpacity=".3"/>
        <stop offset="1" stopColor="var(--art-mark)" stopOpacity=".77"/>
      </linearGradient>
    </defs>
    {kind === 'sermon' ? <>
      <g strokeLinejoin="round" strokeLinecap="round">
        {/* Wide, straight front and a visible side: a church pulpit, not a trophy. */}
        <path d="M39 119L115 130L147 112V121Q147 125 143 127L118 141Q116 142 112 141L36 129Q32 128 32 124V119Z" fill={`url(#${id}-shade)`}/>
        <path d="M36 116L114 128L147 109L147 118L114 137L36 125Z" fill={`url(#${id}-face)`} stroke={`url(#${id}-rim)`} strokeWidth="1.5"/>
        <path d="M114 52L139 37V112L114 129Z" fill={`url(#${id}-shade)`} stroke={`url(#${id}-rim)`} strokeWidth="1.5"/>
        <path d="M43 40L114 52V129L43 117Z" fill={`url(#${id}-face)`} stroke={`url(#${id}-rim)`} strokeWidth="1.5"/>
        <path d="M78 64V106M65 76L92 80" fill="none" stroke="var(--art-mark)" strokeOpacity=".7" strokeWidth="5"/>
        <path d="M32 37L119 51L151 29V38L119 60L32 46Z" fill={`url(#${id}-shade)`} stroke={`url(#${id}-rim)`} strokeWidth="1.3"/>
        <path d="M32 37L56 15L151 29L119 51Z" fill={`url(#${id}-face)`} stroke={`url(#${id}-rim)`} strokeWidth="1.7"/>
      </g>
    </> : <>
      <rect x="39" y="18" width="94" height="113" rx="20" fill={`url(#${id}-shade)`} transform="translate(0 5)"/>
      <rect x="38" y="16" width="94" height="113" rx="20" fill={`url(#${id}-face)`} stroke={`url(#${id}-rim)`} strokeWidth="1.7"/>
      <path d="M57 43H108M57 58H101M57 73H86" fill="none" stroke="var(--art-mark)" strokeOpacity=".64" strokeWidth="4.6" strokeLinecap="round"/>
      <g transform="translate(116 91) rotate(37)">
        <path d="M-9-33Q-9-41 0-41Q9-41 9-33V27L0 40L-9 27Z" fill={`url(#${id}-shade)`} stroke={`url(#${id}-rim)`} strokeWidth="1.5" strokeLinejoin="round"/>
        <path d="M-7 26H7L0 37Z" fill="var(--art-light)"/>
        <path d="M-6-30H6" stroke="var(--art-rim)" strokeWidth="1.8" strokeLinecap="round"/>
      </g>
    </>}
  </svg>
}

function CreateButton({ kind, create }: { kind: Kind; create: (kind: Kind) => void }) {
  const sermon = kind === 'sermon'
  return <button className={'create ' + kind} onClick={() => create(kind)}>
    <CreateArtwork kind={kind}/>
    <span className="create-plus"><Plus aria-hidden size={27} strokeWidth={2.2}/></span>
    <span className="create-name">Создать<br/>{sermon ? 'проповедь' : 'заметку'}</span>
  </button>
}

const filters = [['all', 'Все'], ['sermon', 'Проповеди'], ['note', 'Заметки']] as const

function formattedDate(updated: number) {
  const date = new Date(updated)
  const now = new Date()
  if (date.toDateString() === now.toDateString()) {
    return 'Сегодня, ' + date.toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' })
  }
  return date.toLocaleDateString('ru', {
    day: 'numeric', month: 'short', year: now.getFullYear() === date.getFullYear() ? undefined : 'numeric',
  })
}

type HomeProps = {
  drive: React.ReactNode
  entries: Entry[]
  scripture: Scripture | null
  translation: Translation
  create: (kind: Kind) => void
  open: (id: string) => void
  remove: (id: string) => void
  settings: () => void
  onImport: () => void
}

export function Home({ drive, entries, scripture, translation, create, open, remove, settings, onImport }: HomeProps) {
  const [filter, setFilter] = useState<Kind | 'all'>('all')
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState(false)
  const [deleting, setDeleting] = useState<Entry | null>(null)
  const searchTerm = query.toLowerCase().trim()
  const lang = translation === 'en' ? 'en' : 'ru'
  const matching = entries.filter(entry => {
    if (filter !== 'all' && entry.kind !== filter) return false
    if (!searchTerm || entry.title.toLowerCase().includes(searchTerm)) return true
    return entry.blocks.some(b => {
      if (b.type === 'text' && b.text.toLowerCase().includes(searchTerm)) return true
      if (!scripture) return false
      const refs = b.type === 'verse' ? [b.ref] : (b.citations ?? []).map(c => c.ref)
      return refs.some(ref => (['ru', 'en'] as const).some(l =>
        scripture.label(ref, l).toLowerCase().includes(searchTerm) ||
        scripture.verses(ref).some(pair => pair[l].text.toLowerCase().includes(searchTerm))))
    })
  }).sort((a, b) => b.updated - a.updated)
  function clearSearch() {
    setSearch(false)
    setQuery('')
  }
  return <main className="home shell">
    <header className="home-header">
      <h1><img src="./book.svg" width="46" height="44" alt=""/>Кафедра</h1>
      <div className="tools">
        {drive}
        <button aria-label="Поиск" title="Поиск" className="round" aria-expanded={search}
          onClick={() => search ? clearSearch() : setSearch(true)}><Search/></button>
        <PreferencesButton onClick={settings}/>
      </div>
    </header>
    <div className="new-actions">
      <CreateButton kind="sermon" create={create}/>
      <CreateButton kind="note" create={create}/>
    </div>
    <section className="library" aria-label="Сохраненные записи">
      <div className="library-head">
        <h2>Сохраненные</h2>
        <div className="filters" role="group" aria-label="Тип записи">
          {filters.map(([id, name]) => <button key={id} aria-pressed={filter === id}
            onClick={() => setFilter(id)}>{name}</button>)}
        </div>
      </div>
      {search && <div className="search-field">
        <Search size={21}/><input autoFocus aria-label="Поиск по записям" placeholder="Поиск по записям"
          value={query} onChange={e => setQuery(e.target.value)}
          onKeyDown={e => { if (e.key === 'Escape') clearSearch() }}/>
        <button className="round more" aria-label="Закрыть поиск" onClick={clearSearch}><X size={20}/></button>
      </div>}
      {matching.length === 0 ?
        <div className="empty surface" role="status">
          <div className="empty-art">
            <img src={empty} alt=""/>
            <span className="spark a"/><span className="spark b"/><span className="spark c"/>
          </div>
          {searchTerm ? <>
            <h3>Ничего не найдено</h3>
            <p>Попробуйте другие слова или измените фильтр.</p>
            <button className="pill subtle" onClick={clearSearch}>Сбросить поиск</button>
          </> : <>
            <h3>{filter === 'all' ? 'Здесь пока пусто' :
              filter === 'sermon' ? 'Пока нет проповедей' : 'Пока нет заметок'}</h3>
            <p>Ваши проповеди и заметки сохраняются автоматически.</p>
            <button className="pill subtle" onClick={onImport}><FileUp size={18}/>Импортировать</button>
          </>}
        </div> :
        <ul className="entries surface">
          {matching.map(entry => {
            const title = displayTitle(entry, scripture, translation)
            const excerpt = entry.blocks.flatMap(b => b.type === 'text'
              ? b.text.trim().split('\n', 2) : [scripture?.label(b.ref, lang)])
              .find(value => value && !value.startsWith(title))
            return <li key={entry.id} className={entry.kind}>
              <button className="entry" onClick={() => open(entry.id)}>
                <span className="type-icon" aria-label={kindName[entry.kind]}>
                  {entry.kind === 'sermon' ? <BookOpen/> : <NotebookPen/>}
                </span>
                <span className="entry-details">
                  <strong>{title}</strong>
                  <span>{excerpt || kindName[entry.kind]}</span>
                </span>
                <time dateTime={new Date(entry.updated).toISOString()}>{formattedDate(entry.updated)}</time>
              </button>
              <Actions label={'Действия с записью «' + title + '»'}>
                <button onClick={() => download([entry])}><Download/>Экспортировать</button>
                <button className="danger" onClick={() => setDeleting(entry)}><Trash2/>Удалить</button>
              </Actions>
            </li>
          })}
        </ul>}
    </section>
    {deleting && <Modal title="Удалить запись?" close={() => setDeleting(null)}>
      <p className="confirm-text">«{displayTitle(deleting, scripture, translation)}» исчезнет из библиотеки. При синхронизации она исчезнет и на других устройствах.</p>
      <div className="pair">
        <button className="pill soft" onClick={() => setDeleting(null)}>Отмена</button>
        <button className="pill destructive" onClick={() => { remove(deleting.id); setDeleting(null) }}>Удалить</button>
      </div>
    </Modal>}
  </main>
}
