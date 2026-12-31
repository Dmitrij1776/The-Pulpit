import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { Cloud, CloudCheck, CloudAlert, RefreshCw } from 'lucide-react'
import { Modal } from './controls.tsx'
import { Expired, loadGoogle, signIn, synchronize, type Session } from './drive.ts'
import type { Entry, openLibrary } from './library.ts'
import type { Scripture } from './references.ts'

export function useDrive(db: ReturnType<typeof openLibrary>, bible: Scripture | null,
  setEntries: Dispatch<SetStateAction<Entry[]>>, editing: string | undefined, notify: (message: string) => void) {
  const [open, show] = useState(false)
  const [ready, setReady] = useState(false)
  const [session, connect] = useState<Session>()
  const [pending, confirm] = useState<Session>()
  const [busy, setBusy] = useState(false)
  const [error, fail] = useState('')
  const [status, report] = useState('')
  const [revision, bump] = useState(0)
  const active = useRef(false)
  const dirty = useRef(0)
  const changed = () => {
    dirty.current++
    bump(n => n + 1)
    if (session) report('Изменения ожидают отправки…')
  }

  useEffect(() => {
    if (!open || ready) return
    if (!isSecureContext) return fail('Для входа откройте https://pulpit.kingjames.ru')
    fail('')
    loadGoogle().then(() => setReady(true)).catch(e => fail(e.message))
  }, [open, ready])

  async function login() {
    setBusy(true)
    fail('')
    try { confirm(await signIn()) }
    catch (e) { fail(e instanceof Error ? e.message : 'Не удалось войти в Google.') }
    finally { setBusy(false) }
  }

  function expire() {
    connect(undefined)
    confirm(undefined)
    report('')
    fail('Срок доступа истёк. Войдите снова для синхронизации.')
  }

  async function sync() {
    if (!session || active.current || !bible) return
    if (Date.now() >= session.drive.expires) return expire()
    active.current = true
    const start = dirty.current
    setBusy(true)
    fail('')
    try {
      const run = async () => synchronize(session, await db, bible, rows => {
        if (dirty.current !== start) return
        setEntries(current => {
          const id = location.hash.split('/')[1]
          const editor = current.find(e => e.id === id)
          return editor ? [...rows.filter(e => e.id !== id), editor] : rows
        })
      })
      const result = await navigator.locks.request('pulpit-drive', run)
      if (result.conflicts) notify('Обе версии сохранены. Изменённые записи отмечены как копии.')
      if (start === dirty.current) report(result.deferred ? 'Изменения из облака появятся после выхода из редактора.' :
        'Синхронизировано в ' + new Date().toLocaleTimeString('ru'))
    } catch (e) {
      if (e instanceof Expired) expire()
      else fail(e instanceof Error && e.constructor === Error ? e.message :
        'Синхронизация не завершена. Проверьте подключение и повторите попытку.')
    } finally {
      active.current = false
      setBusy(false)
      if (start !== dirty.current) bump(n => n + 1)
    }
  }

  useEffect(() => {
    if (!session) return
    const resume = () => { if (!document.hidden) void sync() }
    const timer = setInterval(resume, 90000)
    const expiry = setTimeout(expire, Math.max(0, session.drive.expires - Date.now()))
    window.addEventListener('online', resume)
    document.addEventListener('visibilitychange', resume)
    return () => {
      clearInterval(timer)
      clearTimeout(expiry)
      window.removeEventListener('online', resume)
      document.removeEventListener('visibilitychange', resume)
    }
  }, [session, bible])

  useEffect(() => {
    if (!session) return
    const timer = setTimeout(sync, editing ? 2200 : 150)
    return () => clearTimeout(timer)
  }, [session, bible, revision, editing])

  const Icon = error ? CloudAlert : busy ? RefreshCw : session ? CloudCheck : Cloud
  const stop = () => { connect(undefined); confirm(undefined); fail(''); report('') }
  return { changed, control: <>
    <button className={'round drive ' + (error ? 'problem' : session ? 'connected' : '')}
      aria-label="Google Drive" title={error || status || 'Google Drive'} onClick={() => show(true)}>
      <Icon/><span>Google Drive</span>
    </button>
    {open && <Modal title="Google Drive" close={() => show(false)}>
      <section className="drive-panel">
        {(session || pending) && <h3>{(session || pending)?.label}</h3>}
        {session ? <>
          <p className="muted" role="status">{busy ? 'Синхронизация…' : status || 'Подключение…'}</p>
          <p className="muted">Изменения сохраняются автоматически, пока открыт сайт и действует доступ. При отключении обе копии останутся на месте.</p>
        </> : <p className="muted">Все заметки и проповеди этого браузера объединятся с библиотекой выбранного аккаунта. Изменения и удаления передаются на другие устройства. Pulpit получает доступ только к своей скрытой папке. Для другого аккаунта используйте отдельный профиль браузера.</p>}
        <p className="muted"><a href="./privacy.html" target="_blank" rel="noreferrer">Как используются данные</a><br/>
          <a href="mailto:support@kingjames.ru">support@kingjames.ru</a></p>
        {error && <p role="alert">{error}</p>}
        {!bible && <p className="muted">Для синхронизации нужна загруженная библиотека и Библия.</p>}
        {session ? <button className="pill primary" disabled={busy || !bible} onClick={sync}>Синхронизировать</button>
          : pending ? <button className="pill primary" disabled={!bible} onClick={() => {
            connect(pending); confirm(undefined)
          }}>Включить синхронизацию</button>
          : <button className="pill primary" disabled={busy || !ready || !bible} onClick={login}>
            {busy ? 'Вход…' : 'Войти через Google'}</button>}
        {(session || pending) && <button className="pill soft" disabled={busy} onClick={stop}>
          {session ? 'Отключить на этом устройстве' : 'Отмена'}</button>}
      </section>
    </Modal>}
  </> }
}
