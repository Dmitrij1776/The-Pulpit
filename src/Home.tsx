import { useState } from 'react'
import { BookOpen, Download, FileUp, NotebookPen, Plus, Search, Trash2, X } from 'lucide-react'
import { Actions, Modal, PreferencesButton } from './controls.tsx'
import { displayTitle, download, kindName, type Entry, type Kind, type Translation } from './library.ts'
import type { Scripture } from './references.ts'
import book from './assets/sermon.webp'
import notebook from './assets/note.webp'
import empty from './assets/empty.webp'

function Waves({ kind }: { kind: Kind }) {
  const id = 'wave-' + kind
  return <svg className="waves" viewBox="0 0 540 240" fill="none" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
        <stop stopColor="white" stopOpacity="0" />
        <stop offset=".56" stopColor="white" stopOpacity=".52" />
        <stop offset="1" stopColor="white" stopOpacity=".28" />
      </linearGradient>
      <linearGradient id={id + '-deep'} x1="0" y1="0" x2=".95" y2=".38">
        <stop stopColor="currentColor" stopOpacity="0" />
        <stop offset=".72" stopColor="currentColor" stopOpacity=".18" />
        <stop offset="1" stopColor="currentColor" stopOpacity=".32" />
      </linearGradient>
    </defs>
    <path d="M75 240C324 150 372 248 550 16V250H75Z" fill={'url(#' + id + '-deep)'}/>
    <path d="M0 221C191 111 282 390 563 43V260H0Z" fill={'url(#' + id + ')'}/>
    <path d="M-25 173C130 92 238 349 575 134L570 280H-25Z" fill={'url(#' + id + '-deep)'}/>
    <path d="M-25 173C130 92 238 349 575 134" stroke={'url(#' + id + ')'} strokeWidth="1.7"/>
    <path d="M70 281C251 256 289 121 568 155V280Z" fill={'url(#' + id + ')'} opacity=".55"/>
    <path d="M70 281C251 256 289 121 568 155" stroke={'url(#' + id + ')'} strokeWidth="1.5"/>
  </svg>
}

function CreateButton({ kind, create }: { kind: Kind; create: (kind: Kind) => void }) {
  const sermon = kind === 'sermon'
  return <button className={'create ' + kind} onClick={() => create(kind)}>
    <Waves kind={kind}/>
    <span className="bubble b1"/><span className="bubble b2"/><span className="bubble b3"/>
    <img alt="" draggable="false" className="object" src={sermon ? book : notebook} />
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
  entries: Entry[]
  scripture: Scripture | null
  translation: Translation
  create: (kind: Kind) => void
  open: (id: string) => void
  remove: (id: string) => void
  settings: () => void
  onImport: () => void
}

export function Home({ entries, scripture, translation, create, open, remove, settings, onImport }: HomeProps) {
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
      <p className="confirm-text">«{displayTitle(deleting, scripture, translation)}» исчезнет из библиотеки. Восстановить запись можно будет только из файла.</p>
      <div className="pair">
        <button className="pill soft" onClick={() => setDeleting(null)}>Отмена</button>
        <button className="pill destructive" onClick={() => { remove(deleting.id); setDeleting(null) }}>Удалить</button>
      </div>
    </Modal>}
  </main>
}
