import { normalizeEntryCitations, newId, type openLibrary, type Entry } from './library.ts'
import { decodeReplica, merge, same, type Replica } from './merge.ts'
import type { Scripture } from './references.ts'

export const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  '907133765993-m4c9fmh6pknnv0rsvcajqr7igi5vso4b.apps.googleusercontent.com'
const scope = 'https://www.googleapis.com/auth/drive.appdata'
const api = 'https://www.googleapis.com/drive/v3/'
const upload = 'https://www.googleapis.com/upload/drive/v3/files'
const name = 'pulpit-v1.json'
type Token = { access_token: string; expires_in: number; scope: string }
type Google = { accounts: { oauth2: {
  initTokenClient(options: {
    client_id: string; scope: string; include_granted_scopes: boolean
    callback: (token: Token) => void; error_callback: () => void
  }): { requestAccessToken(): void }
} } }
declare global { interface Window { google?: Google } }

export function loadGoogle() {
  if (window.google?.accounts.oauth2) return Promise.resolve()
  return new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Не удалось загрузить Google. Проверьте подключение.'))
    document.head.append(script)
  })
}

export async function signIn() {
  const token = await new Promise<Token>((resolve, reject) => {
    window.google!.accounts.oauth2.initTokenClient({
      client_id: clientId, scope, include_granted_scopes: false,
      callback: result => result.access_token && result.scope?.split(' ').includes(scope)
        ? resolve(result) : reject(new Error('Доступ к папке приложения не предоставлен.')),
      error_callback: () => reject(new Error('Вход отменён или браузер заблокировал окно Google.')),
    }).requestAccessToken()
  })
  const drive = new Drive(token)
  const { user } = await (await drive.request(api + 'about?fields=user(permissionId,emailAddress,displayName)')).json()
  if (!user?.permissionId) throw new Error('Не удалось определить аккаунт Google.')
  return { drive, account: String(user.permissionId), label: user.emailAddress || user.displayName || 'Google Drive' }
}

export class Expired extends Error {}
type FileInfo = { id: string; version: string }
type Library = Awaited<ReturnType<typeof openLibrary>>

class Drive {
  cache = new Map<string, { version: string; replica: Replica }>()
  expires: number
  token: string
  constructor(token: Token) {
    this.expires = Date.now() + Number(token.expires_in) * 1000
    this.token = token.access_token
  }

  async request(url: string, method = 'GET', body?: string, mime = 'application/json') {
    const headers = new Headers({ Authorization: 'Bearer ' + this.token })
    if (url.includes('uploadType=resumable')) headers.set('X-Upload-Content-Type', 'application/json')
    if (body !== undefined) headers.set('Content-Type', mime)
    const result = await fetch(url, { method, headers, body, cache: 'no-store', signal: AbortSignal.timeout(45000) })
    if (result.status === 401) throw new Expired()
    if (!result.ok) throw new Error('Google Drive отклонил запрос (' + result.status + '). Проверьте доступ и свободное место.')
    return result
  }

  async read(scripture: Scripture) {
    const files: FileInfo[] = []
    const params = new URLSearchParams({ spaces: 'appDataFolder', q: "trashed = false and name = '" + name + "'",
      fields: 'nextPageToken,files(id,version)' })
    do {
      const page = await (await this.request(api + 'files?' + params)).json()
      files.push(...page.files)
      if (!page.nextPageToken) break
      params.set('pageToken', page.nextPageToken)
    } while (true)
    return Promise.all(files.map(async file => {
      const cached = this.cache.get(file.id)
      if (cached?.version === file.version) return { file, replica: cached.replica }
      const data = await (await this.request(api + 'files/' + encodeURIComponent(file.id) + '?alt=media')).json()
      const replica = decodeReplica(data, scripture)
      this.cache.set(file.id, { version: file.version, replica })
      return { file, replica }
    }))
  }

  async write(replica: Replica, file?: FileInfo) {
    const path = upload + (file ? '/' + encodeURIComponent(file.id) : '')
    const metadata = file ? {} : { name, parents: ['appDataFolder'], mimeType: 'application/json' }
    const start = await this.request(path + '?uploadType=resumable&fields=id,version',
      file ? 'PATCH' : 'POST', JSON.stringify(metadata))
    const location = start.headers.get('Location')
    if (!location || new URL(location).origin !== new URL(upload).origin) throw new Error('Не удалось начать загрузку в Google Drive.')
    const saved: FileInfo = await (await this.request(location, 'PUT', JSON.stringify({ format: 'pulpit-1', ...replica }))).json()
    this.cache.set(saved.id, { version: saved.version, replica })
  }
}

export type Session = Awaited<ReturnType<typeof signIn>>

export async function synchronize({ drive, account }: Session, db: Library, bible: Scripture,
  apply: (entries: Entry[]) => void) {
  const remote = await drive.read(bible)
  const tx = db.transaction(['drive', 'entries'], 'readwrite')
  const store = tx.objectStore('entries')
  const state = tx.objectStore('drive')
  const key = clientId + '/' + account
  const [base, local, owner] = await Promise.all([state.get(key), store.getAll(), state.getAllKeys(undefined, 1)])
  if (owner.length && owner[0] !== key) {
    await tx.done
    throw new Error('Эта библиотека связана с другим аккаунтом. Отключитесь и выберите прежний аккаунт или используйте другой профиль браузера.')
  }
  const result = merge(base ?? { device: newId(), rows: [] }, local.map(normalizeEntryCitations),
    remote.map(r => r.replica), location.hash.split('/')[1])
  const { replica } = result
  const previous = new Map(local.map(e => [e.id, e]))
  const next: Entry[] = []
  const writes: Promise<unknown>[] = []
  for (const { id, entry } of replica.rows) {
    const old = previous.get(id)
    if (same(entry, old)) {
      if (old) next.push(old)
    } else if (entry) {
      next.push(entry)
      writes.push(store.put(entry))
    } else writes.push(store.delete(id))
  }
  await Promise.all([...writes, state.put(replica, key), tx.done])
  apply(next)
  const own = remote.find(r => r.replica.device === replica.device)
  const revisions = new Map(own?.replica.rows.map(r => [r.id, r.revision]))
  if (replica.rows.some(row => revisions.get(row.id) !== row.revision)) await drive.write(replica, own?.file)
  return result
}
