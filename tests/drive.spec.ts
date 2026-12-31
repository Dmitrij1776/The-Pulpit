import { test, expect, type Page } from '@playwright/test'

test.use({ serviceWorkers: 'block' })

const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
test('OAuth, two browsers, update, offline retry and deletion', async ({ browser, page }) => {
  const files = new Map<string, { version: string; data: string }>()
  let offline = false
  async function setup(p: Page) {
    await p.route('https://accounts.google.com/gsi/client', route => route.fulfill({
      contentType: 'application/javascript',
      body: `window.google={accounts:{oauth2:{initTokenClient(o){
        if(o.scope!=='https://www.googleapis.com/auth/drive.appdata'||o.include_granted_scopes) throw Error()
        return {requestAccessToken(){o.callback({scope:o.scope,access_token:'test',expires_in:3600})}}
      }}}}`,
    }))
    await p.route('https://www.googleapis.com/**', async route => {
      const req = route.request()
      const url = new URL(req.url())
      const id = url.pathname.split('/').pop()!
      expect(req.headers().authorization).toBe('Bearer test')
      if (offline) return route.abort()
      if (id === 'about') return route.fulfill({ json: { user: { permissionId: 'owner', emailAddress: 'user@example.org' } } })
      if (req.method() === 'GET') {
        if (id !== 'files') return route.fulfill({ body: files.get(id)!.data })
        expect(url.searchParams.get('spaces')).toBe('appDataFolder')
        return route.fulfill({ json: { files: Array.from(files, ([id, f]) => ({ id, version: f.version })) } })
      }
      if (req.method() === 'PUT') {
        const version = String(Number(files.get(id)?.version ?? 0) + 1)
        files.set(id, { version, data: req.postData()! })
        return route.fulfill({ json: { id, version } })
      }
      if (req.method() === 'POST') expect(req.postDataJSON().parents).toEqual(['appDataFolder'])
      const target = id === 'files' ? String(files.size + 1) : id
      return route.fulfill({ headers: { Location: url.origin + '/session/' + target, 'Access-Control-Expose-Headers': 'Location' } })
    })
    await p.goto('/')
    await expect(button(p, 'Google Drive')).toBeVisible()
  }
  async function connect(p: Page) {
    await button(p, 'Google Drive').click()
    await button(p, 'Войти через Google').click()
    await expect(p.getByText('user@example.org')).toBeVisible()
    await button(p, 'Включить синхронизацию').click()
    await expect(p.getByText(/Синхронизировано в/)).toBeVisible()
    await button(p, 'Закрыть').click()
  }
  await setup(page)
  await button(page, 'Создать проповедь').click()
  await page.getByLabel('Название проповеди').fill('Надежда')
  await page.locator('.text-input').fill('Ин 3:16')
  await expect(page.locator('.insert-hint')).toBeVisible()
  await page.locator('.text-input').press('Enter')
  await button(page, 'Вернуться в библиотеку').click()
  await connect(page)
  expect(files.size).toBe(1)
  const other = await browser.newPage({ serviceWorkers: 'block' })
  await setup(other)
  await connect(other)
  await other.locator('.entry').click()
  await expect(other.locator('blockquote')).toContainText('возлюбил')
  offline = true
  await other.getByLabel('Название проповеди').fill('Вера')
  await button(other, 'Вернуться в библиотеку').click()
  await expect(other.locator('.drive.problem')).toBeVisible()
  offline = false
  await button(other, 'Google Drive').click()
  await button(other, 'Синхронизировать').click()
  await expect(other.getByText(/Синхронизировано в/)).toBeVisible()
  await button(page, 'Google Drive').click()
  await button(page, 'Синхронизировать').click()
  await expect(page.locator('.entry')).toContainText('Вера')
  await button(page, 'Закрыть').click()
  await page.locator('.entries .more').click()
  await button(page, 'Удалить').click()
  await page.getByRole('dialog').getByText('Удалить', { exact: true }).click()
  await expect.poll(() => JSON.parse(files.get('1')!.data).rows[0].entry).toBeNull()
  await button(other, 'Синхронизировать').click()
  await expect(other.locator('.entry')).toHaveCount(0)
  await other.close()
})
