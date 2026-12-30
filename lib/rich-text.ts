/* متن بندها: خروجی Lexical (JSON) یا متن ساده قالب‌های پیش‌فرض */
export type Node = {
  type: string
  text?: string
  marks?: { type: string }[]
  content?: Node[]
}

// شماره‌های قالب‌بندی در Lexical
const BOLD = 1
const UNDERLINE = 8

function inline(children: any[] = []): Node[] {
  return children.flatMap((child): Node[] => {
    if (child.type === 'linebreak') return [{ type: 'text', text: '\n' }]
    if (child.type === 'tab') return [{ type: 'text', text: ' ' }]
    if (typeof child.text === 'string') {
      const marks = []
      if (child.format & BOLD) marks.push({ type: 'bold' })
      if (child.format & UNDERLINE) marks.push({ type: 'underline' })
      return [{ type: 'text', text: child.text, marks }]
    }
    return inline(child.children) // مثلاً لینک
  })
}

function block(node: any): Node {
  if (node.type !== 'list') return { type: 'paragraph', content: inline(node.children) }

  return {
    type: node.listType === 'number' ? 'orderedList' : 'bulletList',
    content: (node.children ?? []).map((item: any) => {
      const lists = (item.children ?? []).filter((c: any) => c.type === 'list')
      const rest = (item.children ?? []).filter((c: any) => c.type !== 'list')
      return {
        type: 'listItem',
        content: [
          ...(rest.length ? [{ type: 'paragraph', content: inline(rest) }] : []),
          ...lists.map(block),
        ],
      }
    }),
  }
}

export const isLexical = (body?: string | null) => Boolean(body?.startsWith('{"root"'))

export function parseBody(body?: string | null): Node {
  try {
    if (isLexical(body)) {
      return { type: 'doc', content: JSON.parse(body!).root.children.map(block) }
    }
    // بندهایی که با ادیتور قبلی ذخیره شده‌اند
    if (body?.startsWith('{"type":"doc"')) return JSON.parse(body)
  } catch {
    // متن ساده در نظر گرفته می‌شود
  }
  return {
    type: 'doc',
    content: (body ?? '').split('\n').map((line) => ({
      type: 'paragraph',
      content: line ? [{ type: 'text', text: line }] : [],
    })),
  }
}

export function plainText(body?: string | null): string {
  const walk = (node: Node): string =>
    node.text ?? (node.content ?? []).map(walk).join(node.type === 'paragraph' ? '' : '\n')
  return walk(parseBody(body))
}
