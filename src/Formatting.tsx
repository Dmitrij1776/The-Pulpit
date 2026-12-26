import { Fragment, useState, type CSSProperties, type ReactNode } from 'react'
import { Bold, Italic, Underline, Strikethrough, Palette, Check, Minus, Plus, RotateCcw, Ban } from 'lucide-react'
import { Modal } from './controls.tsx'
import { colors, type Block, type Appearance, type TextBlock, type Color } from './library.ts'

export const formats = [
  { type: 'bold', tag: 'strong', bit: 1, title: 'Жирный', key: 'KeyB', Icon: Bold },
  { type: 'italic', tag: 'em', bit: 2, title: 'Курсив', key: 'KeyI', Icon: Italic },
  { type: 'underline', tag: 'u', bit: 4, title: 'Подчеркнутый', key: 'KeyU', Icon: Underline },
  { type: 'strike', tag: 's', bit: 8, title: 'Зачеркнутый', key: 'KeyX', Icon: Strikethrough },
] as const
export type Format = typeof formats[number]['type']
export type SelectionTools = { id: string; mask: number; toggle: (format: Format) => void }

export function shortcut(event: KeyboardEvent) {
  if (!(event.metaKey || event.ctrlKey) || event.altKey || event.isComposing) return
  return formats.find(f => f.key === event.code && event.shiftKey === (f.type === 'strike'))?.type
}

export function FormattedText({ block }: { block: Pick<TextBlock, 'text' | 'runs'> }) {
  let pos = 0
  const parts = block.runs?.map(({ from, to, mask }) => {
    const prefix = block.text.slice(pos, from)
    let content: ReactNode = block.text.slice(from, to)
    for (const { bit, tag: Tag } of formats) {
      if (mask & bit) content = <Tag>{content}</Tag>
    }
    pos = to
    return <Fragment key={from}>{prefix}{content}</Fragment>
  })
  return <>{parts}{block.text.slice(pos)}</>
}

export function appearanceStyle(look: Appearance): CSSProperties {
  return {
    '--scale': (look.scale ?? 100) / 100,
    ...(look.background && { backgroundColor: 'var(--paper-' + look.background + ')' }),
    ...(look.ink && { '--block-ink': 'var(--ink-' + look.ink + ')' }),
  } as CSSProperties
}

export function SizeButtons({ size, change }: { size: number; change: (value: number) => void }) {
  return <div className="block-size" role="group" aria-label="Размер блока">
    <button aria-label="Уменьшить блок" title="Уменьшить блок" disabled={size <= 70}
      onClick={() => change(size - 10)}><Minus size={17}/></button>
    <button className="percent" title="Сбросить размер" aria-label="Сбросить размер блока"
      onClick={() => change(100)}>{size}%</button>
    <button aria-label="Увеличить блок" title="Увеличить блок" disabled={size >= 200}
      onClick={() => change(size + 10)}><Plus size={17}/></button>
  </div>
}

export function FormatBar({ block, selection, styleBlock, open }: {
  block: Block; selection: SelectionTools | null; styleBlock: (style: Appearance) => void; open: () => void
}) {
  const active = selection?.id === block.id ? selection : null
  return <div className="format-bar" role="group" aria-label="Форматирование блока"
    onMouseDown={e => e.preventDefault()}>
    {formats.map(({ type, title, bit, key, Icon }) =>
      <button key={type} title={title + ' · Ctrl/⌘+' + (type === 'strike' ? 'Shift+' : '') + key.slice(-1)}
        aria-label={title} aria-pressed={!!(active && active.mask & bit)} disabled={!active}
        onClick={() => active?.toggle(type)}><Icon size={18}/></button>)}
    <span className="separator"/>
    <button aria-label="Цвет и размер блока" title="Цвет и размер блока" onClick={open}
      style={{ color: block.ink || block.background ? 'var(--ink-' + (block.ink ?? block.background) + ')' : undefined }}>
      <Palette size={20}/>
    </button>
    <span className="separator"/>
    <SizeButtons size={block.scale ?? 100} change={scale => styleBlock({ scale })}/>
  </div>
}

export function AppearanceDialog({ block, apply, close }: {
  block: Block; apply: (look: Appearance) => void; close: () => void
}) {
  const [look, setLook] = useState<Appearance>({ ink: block.ink, background: block.background, scale: block.scale })
  return <Modal title="Цвет и размер блока" close={close}>
    <div className={'look-example ' + (block.type === 'verse' ? 'quote' : '')} style={appearanceStyle(look)}>
      {block.type === 'text' && block.text.trim() ? <FormattedText block={block}/> : 'Пример текста'}
    </div>
    {(['background', 'ink'] as const).map(field => {
      const title = field === 'ink' ? 'Цвет текста' : 'Цвет фона'
      return <section key={field}>
        <h3>{title}</h3>
        <div className="swatches" role="group" aria-label={title}>
          {([undefined, ...Object.keys(colors)] as (Color | undefined)[]).map(color => {
            const name = color ? colors[color] : 'По умолчанию'
            return <button key={name} title={name} aria-label={name}
              aria-pressed={look[field] === color} onClick={() => setLook({ ...look, [field]: color })}>
              <span style={color ? {
                background: 'var(--' + (field === 'ink' ? 'ink' : 'paper') + '-' + color + ')',
                color: field === 'ink' ? 'var(--panel)' : 'var(--ink-' + color + ')',
              } : undefined}>
                {!color ? <Ban size={16}/> : look[field] === color && <Check size={17}/>}
              </span>
            </button>
          })}
        </div>
      </section>
    })}
    <section className="size-title">
      <h3>Размер текста</h3>
      <SizeButtons size={look.scale ?? 100} change={scale => setLook({ ...look, scale })}/>
    </section>
    <div className="pair look-actions">
      <button className="pill soft" onClick={() => setLook({ ink: undefined, background: undefined, scale: 100 })}>
        <RotateCcw size={16}/>Сбросить</button>
      <button className="pill primary" onClick={() => { apply(look); close() }}>Применить</button>
    </div>
  </Modal>
}
