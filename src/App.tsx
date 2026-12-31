import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { X, CloudOff } from 'lucide-react'
import { openScripture, type Scripture } from './references.ts'
import { displayTitle, download, newEntry, normalizeEntryCitations, openLibrary, preferences, preferencesKey, readBackup,
  type Entry, type Preferences } from './library.ts'
import { useDrive } from './DrivePanel.tsx'
import { Home } from './Home.tsx'
import { SettingsPanel } from './controls.tsx'
import { Editor } from './Editor.tsx'

const dbPromise = openLibrary()
const library = dbPromise.then(db => db.getAll('entries')).catch(() => null)
const themeColors = { light: '#f5f8ff', dark: '#11151f', sepia: '#f6efdf' }

function locationState() {
  const [, id, view] = location.hash.split('/')
  return { id, preview: view === 'preview' }
}

export default function App() {
  const [prefs, setPrefs] = useState(preferences)
  const [entries, setEntries] = useState<Entry[]>([])
  const [blocked, setBlocked] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [scripture, setScripture] = useState<Scripture | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const [saving, setSaving] = useState(false)
  const lastWrite = useRef(0)
  const [settings, setSettings] = useState(false)
  const [notice, setNotice] = useState('')
  const [route, setRoute] = useState(locationState)
  const file = useRef<HTMLInputElement>(null)
  const current = entries.find(entry => entry.id === route.id)
  const saved = entries.filter(entry => entry.updated > 0)

  const drive = useDrive(dbPromise, saveError ? null : scripture, setEntries, route.id, setNotice)

  function loadBible() {
    setLoadError(false)
    openScripture().then(setScripture).catch(() => setLoadError(true))
  }

  useEffect(() => {
    loadBible()
    library.then(rows => {
      if (!rows) setSaveError(true)
      else setEntries(rows.map(normalizeEntryCitations))
      setLoaded(true)
    })
    const sync = () => {
      setRoute(locationState())
      setSettings(false)
      setNotice('')
    }
    const blocked = () => setBlocked(true)
    window.addEventListener('kafedra-blocked', blocked)
    window.addEventListener('popstate', sync)
    return () => {
      window.removeEventListener('popstate', sync)
      window.removeEventListener('kafedra-blocked', blocked)
    }
  }, [])

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = prefs.theme
    document.documentElement.style.setProperty('--reading-size', prefs.fontSize + 'px')
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', themeColors[prefs.theme])
  }, [prefs])

  useEffect(() => {
    document.title = current ? displayTitle(current, scripture, prefs.translation) + ' · Кафедра' : 'Кафедра'
  }, [current, prefs.translation, scripture])

  useEffect(() => {
    if (!notice) return
    const id = setTimeout(() => setNotice(''), 4500)
    return () => clearTimeout(id)
  }, [notice])

  useEffect(() => {
    if (!saveError) return
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault() }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [saveError])

  function navigate(id?: string, preview = false) {
    const target = id ? '#/' + id + (preview ? '/preview' : '') : location.pathname + location.search
    if (history.state?.kafedra && (route.preview || !id)) {
      history.back()
      return
    }
    if (!id || (route.preview && !preview)) history.replaceState(null, '', target)
    else history.pushState({ kafedra: true }, '', target)
    setRoute(locationState())
    setNotice('')
  }

  function changePrefs(value: Preferences) {
    setPrefs(value)
    try { localStorage.setItem(preferencesKey, JSON.stringify(value)) }
    catch { setNotice('Браузер не смог сохранить настройки.') }
  }

  function update(entry: Entry) {
    setEntries(list => list.map(old => old.id === entry.id ? entry : old))
    const revision = ++lastWrite.current
    setSaving(true)
    dbPromise.then(async db => {
      const tx = db.transaction('entries', 'readwrite')
      const put = tx.store.put(entry)
      // Start committing now, even when the page is about to be reloaded.
      tx.commit?.()
      await Promise.all([put, tx.done])
      drive.changed()
    }).catch(() => setSaveError(true)).finally(() => {
      if (lastWrite.current === revision) setSaving(false)
    })
  }

  async function remove(id: string) {
    try {
      const db = await dbPromise
      await db.delete('entries', id)
      drive.changed()
      setEntries(list => list.filter(entry => entry.id !== id))
    } catch { setNotice('Не удалось удалить запись. Проверьте доступ к хранилищу браузера.') }
  }

  async function importFile(selected: File) {
    setSettings(false)
    try {
      const bible = scripture ?? await openScripture()
      const newItems = readBackup(await selected.text(), saved, bible)
      if (!newItems.length) return setNotice('В файле нет новых записей.')
      const db = await dbPromise
      const tx = db.transaction('entries', 'readwrite')
      await Promise.all([...newItems.map(item => tx.store.add(item)), tx.done])
      drive.changed()
      setEntries(list => [...newItems, ...list])
      setNotice('Добавлено записей — ' + newItems.length)
    } catch (error) {
      setNotice(error instanceof Error && error.constructor === Error
        ? error.message : 'Не удалось импортировать файл. Проверьте его и повторите попытку.')
    }
  }

  const chooseFile = () => file.current?.click()
  const showSettings = () => setSettings(true)
  return <>
    {saveError && <div role="alert" className="warning"><CloudOff size={20}/>
      <span>Браузер не сохраняет изменения. Скачайте записи перед выходом.</span>
      <button onClick={() => download(saved)} disabled={!saved.length}>Скачать</button>
    </div>}
    {loadError && <div role="alert" className="warning">
      Не удалось открыть Библию. Можно продолжать писать текст.
      <button onClick={loadBible}>Повторить</button>
    </div>}
    {!loaded ? <div className="loading" role="status">{blocked
      ? 'Закройте другие вкладки Кафедры, чтобы обновить библиотеку.' : 'Открываем библиотеку…'}</div> :
      current ? <Editor key={current.id} entry={current} prefs={prefs} onChange={update}
        scripture={scripture} saveError={saveError} saving={saving} home={() => navigate()} settings={showSettings}
        preview={route.preview} togglePreview={() => navigate(current.id, !route.preview)}/>
        : <Home drive={drive.control} entries={saved} scripture={scripture} translation={prefs.translation}
          open={id => navigate(id)} create={kind => {
            const draft = newEntry(kind)
            setEntries(list => [...list.filter(item => item.updated !== 0), draft])
            navigate(draft.id)
          }} settings={showSettings} onImport={chooseFile} remove={remove}/>}
    <input type="file" accept=".json,application/json" hidden ref={file} aria-label="Импортировать файл"
      onChange={e => {
        const selected = e.currentTarget.files?.[0]
        if (selected) void importFile(selected)
        e.currentTarget.value = ''
      }}/>
    {settings && <SettingsPanel prefs={prefs} setPrefs={changePrefs} close={() => setSettings(false)}
      onExport={() => download(saved)} onImport={chooseFile} hasEntries={!!saved.length}/>}
    {notice && <div className="notice" role="status">{notice}
      <button className="round more" aria-label="Скрыть сообщение" onClick={() => setNotice('')}><X size={18}/></button>
    </div>}
  </>
}
