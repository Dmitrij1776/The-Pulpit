import { FormatBar, AppearanceDialog, type SelectionTools } from './Formatting.tsx'
import { Fragment, useLayoutEffect, useRef, useState } from 'react'
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, arrayMove, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Check, ChevronLeft, Eye, Plus, Redo2, Undo2 } from 'lucide-react'
import { PreferencesButton } from './controls.tsx'
import { kindName, newText, type Block, type Entry, type Preferences } from './library.ts'
import type { Scripture } from './references.ts'
import { SortableBlock } from './Block.tsx'
import { Preview } from './Reading.tsx'
import { changeStopwatch, initialStopwatch, type StopwatchAction } from './stopwatch.ts'

type EditorProps = {
  entry: Entry
  prefs: Preferences
  scripture: Scripture | null
  onChange: (entry: Entry) => void
  saveError: boolean
  saving: boolean
  home: () => void
  settings: () => void
  preview: boolean
  togglePreview: () => void
}

export function Editor({ entry, prefs, scripture, onChange, saveError, saving, home, settings, preview, togglePreview }: EditorProps) {
  const { blocks } = entry
  const [selected, setSelected] = useState(blocks[0].id)
  const [selection, setSelection] = useState<SelectionTools | null>(null)
  const [styling, setStyling] = useState(false)
  const [stopwatch, setStopwatch] = useState(initialStopwatch)
  const active = blocks.find(b => b.id === selected) ?? blocks[0]
  const undo = useRef<Entry[]>([])
  const redo = useRef<Entry[]>([])
  const group = useRef<string | undefined>(undefined)
  const focus = useRef<string | undefined>(entry.updated ? undefined : blocks[0].id)
  const scroll = useRef(0)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  useLayoutEffect(() => {
    if (preview) setSelection(null)
    window.scrollTo(0, preview ? 0 : scroll.current)
  }, [preview])

  useLayoutEffect(() => {
    if (!focus.current || preview) return
    const node = document.getElementById('text-' + focus.current)
    focus.current = undefined
    if (!node) return
    node.focus({ preventScroll: true })
    node.scrollIntoView({ block: 'nearest' })
  }, [blocks, preview])

  function record(next: Entry, groupId?: string) {
    // Group uninterrupted typing, but give each structural change its own undo step.
    if (!groupId || groupId !== group.current || Date.now() - entry.updated > 950) {
      undo.current.push(entry)
      if (undo.current.length > 100) undo.current.shift()
    }
    group.current = groupId
    redo.current = []
    onChange({ ...next, updated: Date.now() })
  }

  function goBack(forward = false) {
    const next = (forward ? redo : undo).current.pop()
    if (!next) return
    group.current = undefined
    ;(forward ? undo : redo).current.push(entry)
    onChange({ ...next, updated: Date.now() })
  }

  function change(index: number, count: number, inserts: Block[], target?: string, groupId?: string) {
    const result = [...blocks]
    result.splice(index, count, ...inserts)
    if (!result.length) {
      result.push(newText())
      target = result[0].id
    }
    if (target) setSelected(target)
    else if (!result.some(b => b.id === selected)) setSelected(result[Math.min(index, result.length - 1)].id)
    focus.current = target
    record({ ...entry, blocks: result }, groupId)
  }

  function move(from: number, to: number) {
    if (from === to || to < 0 || from < 0 || to >= blocks.length) return
    record({ ...entry, blocks: arrayMove(blocks, from, to) })
  }

  function add(index: number) {
    const block = newText()
    change(index, 0, [block], block.id)
  }

  function divider(index: number) {
    const name = index === 0 ? 'Добавить блок сверху' :
      index === blocks.length ? 'Добавить блок снизу' : 'Добавить блок после блока ' + index
    return <div className="divider">
      <button className="add-block" aria-label={name} title={name} onClick={() => add(index)}>
        <Plus size={19} strokeWidth={2.2}/>
      </button>
    </div>
  }

  function stopwatchAction(action: StopwatchAction) {
    const now = Date.now()
    setStopwatch(state => changeStopwatch(state, action, now))
  }

  if (preview) return <Preview entry={entry} scripture={scripture} translation={prefs.translation} close={togglePreview}
    stopwatch={stopwatch} onStopwatchAction={stopwatchAction}/>
  const title = entry.kind === 'sermon' ? 'Название проповеди' : 'Название заметки'
  return <main className="editor" onKeyDown={e => {
    if (e.target instanceof Element && e.target.closest('dialog')) return
    if ((e.ctrlKey || e.metaKey) && (e.code === 'KeyZ' || e.code === 'KeyY')) {
      e.preventDefault()
      goBack(e.shiftKey || e.code === 'KeyY')
    }
  }}>
    <header className="editor-bar">
      <div className="shell">
        <button className="back" onClick={home} aria-label="Вернуться в библиотеку">
          <ChevronLeft size={23}/><span>Кафедра</span>
        </button>
        <div className="status">
          {kindName[entry.kind]}
          {entry.updated > 0 && !saveError && <span>{saving ? 'Сохранение…' : <><Check size={15}/>Сохранено</>}</span>}
        </div>
        <div className="tools">
          <button className="round" disabled={!undo.current.length} onClick={() => goBack()}
            title="Отменить" aria-label="Отменить"><Undo2/></button>
          <button className="round" disabled={!redo.current.length} onClick={() => goBack(true)}
            title="Повторить" aria-label="Повторить"><Redo2/></button>
          <PreferencesButton onClick={settings}/>
          <button className="pill primary" onClick={() => {
            scroll.current = window.scrollY
            togglePreview()
          }}><Eye size={20}/>Превью</button>
        </div>
      </div>
      <FormatBar block={active} selection={selection} open={() => setStyling(true)}
        styleBlock={style => change(blocks.indexOf(active), 1, [{ ...active, ...style }])}/>
    </header>
    {styling && <AppearanceDialog block={active} close={() => setStyling(false)}
      apply={style => change(blocks.indexOf(active), 1, [{ ...active, ...style }])}/>}
    <div className="workspace">
      <input placeholder={title} aria-label={title} className="entry-title" value={entry.title}
        onChange={e => record({ ...entry, title: e.target.value }, 'title')}
        onKeyDown={e => {
          if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
          e.preventDefault()
          if (blocks[0].type === 'text') document.getElementById('text-' + blocks[0].id)?.focus()
          else add(0)
        }}/>
      <div className="blocks">
        <DndContext sensors={sensors} collisionDetection={closestCenter}
          accessibility={{
            screenReaderInstructions: { draggable: 'Нажмите пробел, перемещайте блок стрелками. Пробел для завершения, Escape для отмены.' },
            announcements: {
              onDragStart: () => 'Блок выбран',
              onDragOver: ({ over }) => over ? 'Место ' + (blocks.findIndex(b => b.id === over.id) + 1) : undefined,
              onDragEnd: () => 'Перемещение завершено',
              onDragCancel: () => 'Отменено',
            },
          }}
          onDragEnd={({ active, over }) => {
            if (over) move(blocks.findIndex(b => b.id === active.id), blocks.findIndex(b => b.id === over.id))
          }}>
          <SortableContext items={blocks} strategy={verticalListSortingStrategy}>
            {divider(0)}
            {blocks.map((block, index) => <Fragment key={block.id}>
              <SortableBlock block={block} index={index} count={blocks.length} scripture={scripture}
                active={active.id === block.id} activate={() => setSelected(block.id)}
                select={setSelection} openStyle={() => { setSelected(block.id); setStyling(true) }}
                translation={prefs.translation} remove={() => change(index, 1, [])}
                move={by => move(index, index + by)}
                replace={(next, target, groupId) => change(index, 1, next, target, groupId)}/>
              {divider(index + 1)}
            </Fragment>)}
          </SortableContext>
        </DndContext>
      </div>
      {!blocks.some(b => b.type === 'verse') && <p className="hint">
        Введите <strong>1 Кор 1:1</strong> или <strong>John 3:16</strong> и нажмите <kbd>Enter</kbd> для отдельного блока или <kbd>Пробел</kbd> для ссылки внутри текста.
      </p>}
    </div>
  </main>
}
