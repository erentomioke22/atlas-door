'use client'

import React, { useState } from 'react'
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  FORMAT_TEXT_COMMAND,
  REDO_COMMAND,
  UNDO_COMMAND,
} from '@payloadcms/richtext-lexical/lexical'
import {
  $createListItemNode,
  $createListNode,
  INSERT_ORDERED_LIST_COMMAND,
  INSERT_UNORDERED_LIST_COMMAND,
  ListItemNode,
  ListNode,
  REMOVE_LIST_COMMAND,
} from '@payloadcms/richtext-lexical/lexical/list'
import { LexicalComposer } from '@payloadcms/richtext-lexical/lexical/react/LexicalComposer'
import { useLexicalComposerContext } from '@payloadcms/richtext-lexical/lexical/react/LexicalComposerContext'
import { ContentEditable } from '@payloadcms/richtext-lexical/lexical/react/LexicalContentEditable'
import { LexicalErrorBoundary } from '@payloadcms/richtext-lexical/lexical/react/LexicalErrorBoundary'
import { HistoryPlugin } from '@payloadcms/richtext-lexical/lexical/react/LexicalHistoryPlugin'
import { ListPlugin } from '@payloadcms/richtext-lexical/lexical/react/LexicalListPlugin'
import { OnChangePlugin } from '@payloadcms/richtext-lexical/lexical/react/LexicalOnChangePlugin'
import { RichTextPlugin } from '@payloadcms/richtext-lexical/lexical/react/LexicalRichTextPlugin'
import { isLexical, parseBody, type Node } from '@/lib/rich-text'

const PLACEHOLDERS = [
  ['مبلغ', 'مبلغ کل'], ['مبلغ_حروف', 'مبلغ به حروف'], ['مالیات', 'مالیات'], ['مهلت', 'مدت اجرا'],
  ['گارانتی', 'مدت گارانتی'], ['محل', 'محل اجرا'], ['موضوع', 'موضوع'], ['جریمه', 'وجه التزام'],
  ['تضمین', 'تضمین'], ['ما', 'عنوان فروشنده / مجری'], ['طرف', 'عنوان خریدار / کارفرما'],
]

// متن ساده قالب‌ها به ساختار Lexical تبدیل می‌شود
function $fill(nodes: Node[]) {
  const text = (run: Node) => {
    const node = $createTextNode(run.text ?? '')
    if (run.marks?.some((m) => m.type === 'bold')) node.toggleFormat('bold')
    if (run.marks?.some((m) => m.type === 'underline')) node.toggleFormat('underline')
    return node
  }
  for (const item of nodes) {
    if (item.type === 'bulletList' || item.type === 'orderedList') {
      const list = $createListNode(item.type === 'orderedList' ? 'number' : 'bullet')
      for (const li of item.content ?? []) {
        const row = $createListItemNode()
        row.append(...(li.content ?? []).flatMap((p) => p.content ?? []).map(text))
        list.append(row)
      }
      $getRoot().append(list)
    } else {
      const paragraph = $createParagraphNode()
      paragraph.append(...(item.content ?? []).map(text))
      $getRoot().append(paragraph)
    }
  }
}

function Toolbar() {
  const [editor] = useLexicalComposerContext()
  const run = (command: any, payload?: any) => editor.dispatchCommand(command, payload)

  const tool = (label: string, title: string, onClick: () => void) => (
    <button type="button" title={title} aria-label={title} onMouseDown={(e) => e.preventDefault()} onClick={onClick}>
      {label}
    </button>
  )

  return (
    <div className="ie-tools">
      {tool('B', 'پررنگ', () => run(FORMAT_TEXT_COMMAND, 'bold'))}
      {tool('U', 'زیرخط', () => run(FORMAT_TEXT_COMMAND, 'underline'))}
      {tool('• فهرست', 'فهرست نقطه‌ای', () => run(INSERT_UNORDERED_LIST_COMMAND))}
      {tool('۱. فهرست', 'فهرست شماره‌دار', () => run(INSERT_ORDERED_LIST_COMMAND))}
      {tool('متن ساده', 'حذف فهرست', () => run(REMOVE_LIST_COMMAND))}
      {tool('↶', 'برگرداندن', () => run(UNDO_COMMAND))}
      {tool('↷', 'انجام دوباره', () => run(REDO_COMMAND))}
      <select
        aria-label="درج اطلاعات قرارداد"
        value=""
        onChange={(e) => {
          const key = e.target.value
          editor.focus(() => {
            editor.update(() => {
              const selection = $getSelection()
              if ($isRangeSelection(selection)) selection.insertText(`{${key}}`)
            })
          })
        }}
      >
        <option value="">درج خودکار…</option>
        {PLACEHOLDERS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
    </div>
  )
}

/** ادیتور متن بند با موتور Lexical همان Payload؛ فقط امکانات قابل چاپ */
export function ClauseEditor({ value, onChange }: { value?: string; onChange: (value: string) => void }) {
  // مقدار اولیه فقط هنگام ساخته شدن ادیتور خوانده می‌شود
  const [config] = useState(() => ({
    namespace: 'contract-clause',
    nodes: [ListNode, ListItemNode],
    theme: { text: { bold: 'ie-bold', underline: 'ie-underline' } },
    onError: (error: Error) => console.error(error),
    editorState: isLexical(value) ? value : () => $fill(parseBody(value).content ?? []),
  }))

  return (
    <LexicalComposer initialConfig={config}>
      <div className="ie-editor">
        <Toolbar />
        <RichTextPlugin
          contentEditable={<ContentEditable className="ie-rich" dir="rtl" ariaLabel="متن ماده" />}
          ErrorBoundary={LexicalErrorBoundary}
        />
        <HistoryPlugin />
        <ListPlugin />
        <OnChangePlugin
          ignoreSelectionChange
          onChange={(state) => onChange(JSON.stringify(state.toJSON()))}
        />
      </div>
    </LexicalComposer>
  )
}
