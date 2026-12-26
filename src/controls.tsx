import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Check, Download, Ellipsis, Moon, Plus, Minus, Settings, Sun, Upload, X } from 'lucide-react'
import type { Preferences, Translation, Theme } from './library.ts'

export function Modal({ title, children, close }: {
  title: string; children: ReactNode; close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const node = ref.current!
    node.showModal()
    return () => node.close()
  }, [])
  return <dialog ref={ref} aria-label={title} onCancel={e => { e.preventDefault(); close() }}
    onClick={e => { if (e.target === e.currentTarget) close() }}>
    <div className="dialog-content">
      <div className="dialog-header">
        <h2>{title}</h2>
        <button className="round soft" aria-label="Закрыть" onClick={close}><X size={21}/></button>
      </div>
      {children}
    </div>
  </dialog>
}

export function Actions({ label, children }: { label: string; children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  useLayoutEffect(() => {
    if (!open) return
    const close = () => panel.current?.hidePopover()
    window.addEventListener('scroll', close)
    window.addEventListener('resize', close)
    return () => {
      window.removeEventListener('scroll', close)
      window.removeEventListener('resize', close)
    }
  }, [open])
  function show() {
    const menu = panel.current!
    if (menu.matches(':popover-open')) return menu.hidePopover()
    const anchor = trigger.current!.getBoundingClientRect()
    menu.showPopover()
    const left = Math.max(12, Math.min(innerWidth - menu.offsetWidth - 12, anchor.right - menu.offsetWidth))
    const y = anchor.bottom + menu.offsetHeight + 16 > innerHeight
      ? anchor.top - menu.offsetHeight - 4 : anchor.bottom + 4
    Object.assign(menu.style, { left: left + 'px', top: Math.max(8, y) + 'px' })
    menu.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({ preventScroll: true })
  }
  return <>
    <button className="round more" aria-label={label} title={label} ref={trigger} aria-expanded={open}
      onClick={show}><Ellipsis size={22}/></button>
    <div popover="auto" className="actions" ref={panel} onToggle={e => setOpen(e.newState === 'open')}
      onClick={() => panel.current?.hidePopover()}>
      {children}
    </div>
  </>
}

const themes: [Theme, string][] = [['light', 'Светлая'], ['dark', 'Темная'], ['sepia', 'Сепия']]
const translations: [Translation, string][] = [
  ['ru', 'Русский БКИ'], ['en', 'Английский KJV'], ['both', 'БКИ и KJV под ним'],
]

type SettingsProps = {
  prefs: Preferences
  setPrefs: (value: Preferences) => void
  close: () => void
  onExport: () => void
  onImport: () => void
  hasEntries: boolean
}

export function SettingsPanel({ prefs, setPrefs, close, onExport, onImport, hasEntries }: SettingsProps) {
  function resize(value: number) {
    setPrefs({ ...prefs, fontSize: value })
  }
  return <Modal title="Настройки" close={close}>
    <section>
      <h3>Тема</h3>
      <div className="themes">
        {themes.map(([theme, title]) =>
          <button key={theme} aria-pressed={theme === prefs.theme}
            onClick={() => setPrefs({ ...prefs, theme })}>
            <span aria-hidden="true" className={'sample ' + theme}>
              {theme === 'light' ? <Sun/> : theme === 'dark' ? <Moon/> : <span>Аа</span>}
            </span>
            {title}
          </button>)}
      </div>
    </section>
    <section>
      <div className="size-title"><h3>Размер текста</h3><output>{prefs.fontSize} px</output></div>
      <div className="size-controls">
        <button className="round soft" aria-label="Уменьшить текст" disabled={prefs.fontSize <= 16}
          onClick={() => resize(prefs.fontSize - 1)}><Minus size={18}/></button>
        <input aria-label="Размер текста" type="range" min="16" max="36" step="1" value={prefs.fontSize}
          onChange={e => resize(+e.target.value)}/>
        <button className="round soft" aria-label="Увеличить текст" disabled={prefs.fontSize >= 36}
          onClick={() => resize(prefs.fontSize + 1)}><Plus size={18}/></button>
      </div>
      <div className="font-example">Пример текста</div>
    </section>
    <section>
      <h3>Перевод Библии</h3>
      <div className="translations">
        {translations.map(([value, name]) =>
          <button key={value} aria-pressed={prefs.translation === value}
            onClick={() => setPrefs({ ...prefs, translation: value })}>
            {name}{prefs.translation === value && <Check size={20}/>}
          </button>)}
      </div>
    </section>
    <section>
      <h3>Мои записи</h3>
      <p className="muted">Записи хранятся в этом браузере. Для переноса на другое устройство сохраните их в файл.</p>
      <div className="pair">
        <button className="pill soft" onClick={onImport}><Upload size={18}/>Импорт</button>
        <button className="pill soft" onClick={onExport} disabled={!hasEntries}><Download size={18}/>Экспорт</button>
      </div>
    </section>
  </Modal>
}

export function PreferencesButton({ onClick }: { onClick: () => void }) {
  return <button className="round" aria-label="Настройки" title="Настройки" onClick={onClick}><Settings/></button>
}
