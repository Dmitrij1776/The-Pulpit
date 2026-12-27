import { RichInput } from './RichInput.tsx'
import { appearanceStyle, type SelectionTools } from './Formatting.tsx'
import { useState } from 'react'
import { ArrowDown, ArrowUp, Palette, GripVertical, Heading2, Pencil, Pilcrow, Trash2 } from 'lucide-react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Actions, Modal } from './controls.tsx'
import { SelectableQuote } from './SelectableQuote.tsx'
import { type Block, type Translation } from './library.ts'
import { type Passage, type Scripture } from './references.ts'

type Props = {
  active: boolean
  activate: () => void
  select: (tools: SelectionTools | null) => void
  openStyle: () => void
  block: Block
  index: number
  count: number
  scripture: Scripture | null
  translation: Translation
  move: (offset: number) => void
  remove: () => void
  replace: (value: Block[], focus?: string, group?: string) => void
}

function ReferenceForm({ value, scripture, onSubmit, close }: {
  value: string; scripture: Scripture; onSubmit: (ref: Passage) => void; close: () => void
}) {
  const [input, setInput] = useState(value)
  const ref = scripture.parse(input)
  const valid = ref && scripture.isValid(ref)
  return <Modal title="Изменить ссылку" close={close}>
    <form className="edit-reference" onSubmit={e => {
      e.preventDefault()
      if (valid) onSubmit(ref)
    }}>
      <input autoFocus aria-label="Ссылка на стих" value={input} onChange={e => setInput(e.target.value)}/>
      <p className="muted">{valid ? scripture.label(ref) : 'Проверьте название книги, главу и номер стиха.'}</p>
      <button type="submit" className="pill primary" disabled={!valid}>Применить</button>
    </form>
  </Modal>
}

export function SortableBlock({ block, scripture, count, index, move, remove, replace, translation, active, activate, select, openStyle }: Props) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: block.id })
  const [edit, setEdit] = useState(false)
  const text = block.type === 'text'
  // Sortable provides scale ratios for differently sized targets. Reorder only
  // on the vertical axis; never stretch the card, its type, or the controls.
  const position = transform ? { ...transform, x: 0 } : null
  return <div ref={setNodeRef} className={'block ' + (text ? 'prose' : 'quote') + (isDragging ? ' dragging' : '')}
    onPointerDown={activate} onFocus={activate} data-active={active}
    style={{ ...appearanceStyle(block), transform: CSS.Translate.toString(position), transition }} data-block={block.id}>
    <button className="round handle" ref={setActivatorNodeRef}
      {...attributes} {...listeners} aria-label={'Переместить блок ' + (index + 1)}
      title="Перетащите блок или нажмите пробел и используйте стрелки">
      <GripVertical size={21}/></button>
    <div className="block-body">
      {text ? <RichInput select={select} block={block} count={count} index={index} scripture={scripture} translation={translation} replace={replace}/>
        : <SelectableQuote active={active} block={block} select={select} replace={replace}
          scripture={scripture} translation={translation}/>}
    </div>
    <Actions label={'Действия с блоком ' + (index + 1)}>
      <button onClick={openStyle}><Palette/>Цвет и размер</button>
      {text ? <button onClick={() => replace([{ ...block, heading: !block.heading }], block.id)}>
        {block.heading ? <><Pilcrow/>Обычный текст</> : <><Heading2/>Заголовок</>}
      </button> :
        <button disabled={!scripture} onClick={() => setEdit(true)}><Pencil/>Изменить ссылку</button>}
      <button disabled={index === 0} onClick={() => move(-1)}><ArrowUp/>Выше</button>
      <button disabled={index === count - 1} onClick={() => move(1)}><ArrowDown/>Ниже</button>
      <button className="danger" onClick={remove} disabled={count === 1 && text && !block.text && !block.heading}>
        <Trash2/>Удалить блок</button>
    </Actions>
    {edit && !text && scripture && <ReferenceForm scripture={scripture}
      value={scripture.label(block.ref, translation === 'en' ? 'en' : 'ru')}
      close={() => setEdit(false)} onSubmit={ref => { replace([{ ...block, ref, emphasis: undefined }]); setEdit(false) }}/>}
  </div>
}
