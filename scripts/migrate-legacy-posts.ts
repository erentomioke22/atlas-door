// import fs from 'node:fs'
// import path from 'node:path'
// import { parse } from 'csv-parse/sync'
// import { JSDOM } from 'jsdom'
// import 'dotenv/config'

// import { Posts } from '@/collections/Posts'
// import { getPayload } from 'payload'
// import {
//   convertHTMLToLexical,
//   editorConfigFactory,
// } from '@payloadcms/richtext-lexical'

// import config from '@payload-config'
// import { generateSlug } from '@/utilities/generateSlug'

// // ======================================================
// // Configuration
// // ======================================================

// const APPLY = process.argv.includes('--apply')

// const LIMIT_ARG = process.argv.find((arg) =>
//   arg.startsWith('--limit='),
// )

// const LIMIT = LIMIT_ARG
//   ? Number(LIMIT_ARG.split('=')[1])
//   : Infinity

// if (
//   LIMIT_ARG &&
//   (!Number.isInteger(LIMIT) || LIMIT < 1)
// ) {
//   throw new Error('Invalid --limit value. Example: --limit=1')
// }

// const DATA_DIR = path.resolve(process.cwd(), 'migration-data')

// const POSTS_CSV = path.join(DATA_DIR, 'posts_rows.csv')
// const TAGS_CSV = path.join(DATA_DIR, 'tags_rows.csv')
// const POST_TAG_CSV = path.join(DATA_DIR, '_PostToTag_rows.csv')

// const databaseUrl = process.env.DATABASE_URL

// console.log('DATABASE_URL configured:', Boolean(databaseUrl))

// if (databaseUrl) {
//   try {
//     const parsedURL = new URL(databaseUrl)

//     console.log('Database host:', parsedURL.hostname)
//     console.log('Database port:', parsedURL.port || 'default')
//   } catch {
//     throw new Error('DATABASE_URL is not a valid URL.')
//   }
// }

// // ======================================================
// // Types
// // ======================================================

// type PayloadClient = Awaited<ReturnType<typeof getPayload>>

// // ======================================================
// // CSV helpers
// // ======================================================

// function readCSV<T = Record<string, string>>(
//   filePath: string,
// ): T[] {
//   if (!fs.existsSync(filePath)) {
//     throw new Error(`CSV file not found: ${filePath}`)
//   }

//   return parse(fs.readFileSync(filePath, 'utf8'), {
//     columns: true,
//     skip_empty_lines: true,
//     bom: true,
//     relax_quotes: true,
//   }) as T[]
// }

// function asString(value: unknown): string {
//   return value == null ? '' : String(value).trim()
// }

// function parseDate(value: unknown): string | undefined {
//   const text = asString(value)

//   if (!text) return undefined

//   const date = new Date(text)

//   return Number.isNaN(date.getTime())
//     ? undefined
//     : date.toISOString()
// }

// function parseBoolean(
//   value: unknown,
//   fallback = true,
// ): boolean {
//   const text = asString(value).toLowerCase()

//   if (!text) return fallback

//   if (['true', '1', 'yes'].includes(text)) return true

//   if (['false', '0', 'no'].includes(text)) return false

//   return fallback
// }

// // ======================================================
// // Tag helpers
// // ======================================================

// async function createOrFindTag(
//   payload: PayloadClient,
//   oldTag: any,
// ) {
//   const oldID = asString(oldTag.id)

//   // 1. Find by legacy ID.
//   const byLegacy = await payload.find({
//     collection: 'tags',
//     where: {
//       legacyId: {
//         equals: oldID,
//       },
//     },
//     limit: 1,
//     depth: 0,
//     overrideAccess: true,
//   })

//   if (byLegacy.docs[0]) {
//     return byLegacy.docs[0] as any
//   }

//   const name = asString(oldTag.name)

//   if (!name) {
//     throw new Error(
//       `Legacy tag ${oldID} has no name.`,
//     )
//   }

//   const baseSlug =
//     asString(generateSlug(name)) || `tag-${oldID}`

//   let slug = baseSlug
//   let suffix = 2

//   // 2. Find by slug.
//   while (true) {
//     const bySlug = await payload.find({
//       collection: 'tags',
//       where: {
//         slug: {
//           equals: slug,
//         },
//       },
//       limit: 1,
//       depth: 0,
//       overrideAccess: true,
//     })

//     const existing: any = bySlug.docs[0]

//     if (!existing) break

//     // Same tag already exists: attach legacy ID.
//     if (asString(existing.name) === name) {
//       return (await payload.update({
//         collection: 'tags',
//         id: existing.id,
//         data: {
//           legacyId: oldID,
//           info:
//             asString(oldTag.info) ||
//             existing.info ||
//             '',
//         },
//         overrideAccess: true,
//       })) as any
//     }

//     slug = `${baseSlug}-${suffix++}`
//   }

//   // 3. Create only if it does not exist.
//   return (await payload.create({
//     collection: 'tags',
//     data: {
//       name,
//       slug,
//       info: asString(oldTag.info) || undefined,
//       legacyId: oldID,
//     },
//     overrideAccess: true,
//   })) as any
// }

// // ======================================================
// // HTML -> Lexical
// // Images are removed before conversion.
// // No media lookup, download or upload is performed.
// // ======================================================

// async function convertPostHTML(
//   html: string,
//   editorConfig: any,
// ) {
//   const dom = new JSDOM(
//     `<body>${html || ''}</body>`,
//   )

//   const document = dom.window.document

//   // Count images only for logging.
//   const imageCount = document.querySelectorAll(
//     'img, picture, source',
//   ).length

//   console.log(
//     `  Images found in HTML: ${imageCount} (will be removed)`,
//   )

//   // --------------------------------------------------
//   // Remove figure wrappers containing images.
//   // Preserve their textual captions when available.
//   // --------------------------------------------------

//   const figures = Array.from(
//     document.querySelectorAll('figure'),
//   )

//   for (const figure of figures) {
//     const containsImage = figure.querySelector(
//       'img, picture, source',
//     )

//     if (containsImage) {
//       const caption = figure
//         .querySelector('figcaption')
//         ?.textContent
//         ?.trim()

//       if (caption) {
//         const paragraph = document.createElement('p')
//         paragraph.textContent = caption
//         figure.replaceWith(paragraph)
//       } else {
//         figure.remove()
//       }
//     } else {
//       // Preserve the contents of non-image figures.
//       figure.replaceWith(
//         ...Array.from(figure.childNodes),
//       )
//     }
//   }

//   // --------------------------------------------------
//   // Remove all remaining image elements.
//   // --------------------------------------------------

//   document
//     .querySelectorAll('img, picture, source')
//     .forEach((element) => element.remove())

//   // Remove empty links left behind by deleted images.
//   document.querySelectorAll('a').forEach((anchor) => {
//     const hasText = Boolean(anchor.textContent?.trim())
//     const hasElement = anchor.querySelector('*')

//     if (!hasText && !hasElement) {
//       anchor.remove()
//     }
//   })

//   // --------------------------------------------------
//   // Convert clean HTML to Lexical.
//   // --------------------------------------------------

//   const cleanHTML = document.body.innerHTML

//   const lexical = convertHTMLToLexical({
//     editorConfig,
//     html: cleanHTML,
//     JSDOM,
//   }) as any

//   // --------------------------------------------------
//   // Validate Lexical root.
//   // --------------------------------------------------

//   if (
//     !lexical ||
//     typeof lexical !== 'object' ||
//     !lexical.root ||
//     lexical.root.type !== 'root' ||
//     !Array.isArray(lexical.root.children)
//   ) {
//     throw new Error(
//       'HTML to Lexical conversion returned an invalid root structure.',
//     )
//   }

//   // Make sure no upload nodes remain.
//   function countUploadNodes(value: any): number {
//     if (!value || typeof value !== 'object') {
//       return 0
//     }

//     let count = 0

//     if (value.type === 'upload') {
//       count++
//     }

//     for (const child of Object.values(value)) {
//       if (child && typeof child === 'object') {
//         if (Array.isArray(child)) {
//           for (const item of child) {
//             count += countUploadNodes(item)
//           }
//         } else {
//           count += countUploadNodes(child)
//         }
//       }
//     }

//     return count
//   }

//   const uploadNodes = countUploadNodes(lexical)

//   if (uploadNodes > 0) {
//     throw new Error(
//       `Image removal failed: ${uploadNodes} upload node(s) remain in Lexical content.`,
//     )
//   }

//   console.log(
//     `  Lexical conversion successful. Root children: ${lexical.root.children.length}`,
//   )

//   console.log(
//     '  Image upload nodes: 0',
//   )

//   return lexical
// }

// // ======================================================
// // Main migration
// // ======================================================

// async function main() {
//   if (!APPLY) {
//     console.log('\nNo data was changed.')
//     console.log(
//       'Use --apply to perform the migration.',
//     )
//     console.log(
//       'Use --apply --limit=1 to migrate one article.',
//     )

//     console.log(
//       `\nExpected files:\n- ${POSTS_CSV}\n- ${TAGS_CSV}\n- ${POST_TAG_CSV}`,
//     )

//     return
//   }

//   if (!databaseUrl) {
//     throw new Error(
//       'DATABASE_URL is missing from environment variables.',
//     )
//   }

//   const posts = readCSV<any>(POSTS_CSV)
//   const tags = readCSV<any>(TAGS_CSV)
//   const postTagRows = readCSV<any>(POST_TAG_CSV)

//   console.log(
//     `\nLoaded ${posts.length} posts, ${tags.length} tags and ${postTagRows.length} post-tag relations.`,
//   )

//   console.log(
//     `Migration limit: ${LIMIT === Infinity ? 'ALL' : LIMIT}`,
//   )

//   console.log(
//     'Image migration: DISABLED',
//   )

//   let payload: PayloadClient | undefined

//   let createdPosts = 0
//   let skippedPosts = 0
//   let attemptedPosts = 0

//   try {
//     payload = await getPayload({
//       config,
//     })

//     // --------------------------------------------------
//     // Get actual Posts content editor configuration.
//     // --------------------------------------------------

//     const contentField = Posts.fields.find(
//       (field: any) => field.name === 'content',
//     )

//     if (
//       !contentField ||
//       contentField.type !== 'richText'
//     ) {
//       console.log(
//         'Posts fields:',
//         Posts.fields.map((field: any) => ({
//           name: field.name,
//           type: field.type,
//         })),
//       )

//       throw new Error(
//         'Content richText field was not found in Posts collection.',
//       )
//     }

//     const editorConfig = editorConfigFactory.fromField({
//       field: contentField as any,
//     })

//     console.log(
//       'Posts Lexical editor configuration loaded successfully.',
//     )

//     // --------------------------------------------------
//     // Tags
//     // --------------------------------------------------

//     const tagIDMap = new Map<
//       string,
//       string | number
//     >()

//     for (const oldTag of tags) {
//       const tag = await createOrFindTag(
//         payload,
//         oldTag,
//       )

//       tagIDMap.set(
//         asString(oldTag.id),
//         tag.id,
//       )
//     }

//     console.log(
//       `\nMapped ${tagIDMap.size} legacy tags.`,
//     )

//     // --------------------------------------------------
//     // Post-tag relations
//     // --------------------------------------------------

//     const tagIDsByPost = new Map<
//       string,
//       Array<string | number>
//     >()

//     for (const relation of postTagRows) {
//       const postID = asString(relation.A)
//       const oldTagID = asString(relation.B)

//       const newTagID = tagIDMap.get(oldTagID)

//       if (newTagID == null) {
//         console.warn(
//           `Tag relation skipped: unknown legacy tag ${oldTagID} for post ${postID}`,
//         )
//         continue
//       }

//       const ids =
//         tagIDsByPost.get(postID) || []

//       if (
//         !ids.some(
//           (id) =>
//             String(id) === String(newTagID),
//         )
//       ) {
//         ids.push(newTagID)
//       }

//       tagIDsByPost.set(postID, ids)
//     }

//     // --------------------------------------------------
//     // Posts
//     // --------------------------------------------------

//     for (const oldPost of posts) {
//       const oldID = asString(oldPost.id)
//       const title = asString(oldPost.title)

//       // Skip already migrated articles.
//       const existing = await payload.find({
//         collection: 'posts',
//         where: {
//           legacyId: {
//             equals: oldID,
//           },
//         },
//         limit: 1,
//         depth: 0,
//         overrideAccess: true,
//       })

//       if (existing.docs[0]) {
//         console.log(
//           `\nSkipped existing post: ${title} (${oldID})`,
//         )

//         skippedPosts++
//         continue
//       }

//       // Stop after the requested number of new articles.
//       if (attemptedPosts >= LIMIT) {
//         break
//       }

//       attemptedPosts++

//       console.log(
//         '\n========================================',
//       )

//       console.log(
//         `Post ${attemptedPosts}: ${title} (${oldID})`,
//       )

//       if (!title) {
//         throw new Error(
//           `Post ${oldID} has an empty title.`,
//         )
//       }

//       const slug = asString(oldPost.slug)

//       if (!slug) {
//         throw new Error(
//           `Post ${oldID} has no slug. Stopping to preserve old URLs.`,
//         )
//       }

//       // ------------------------------------------------
//       // HTML -> Lexical
//       // Images are removed and never migrated.
//       // ------------------------------------------------

//       const lexicalContent = await convertPostHTML(
//         asString(oldPost.content),
//         editorConfig,
//       )

//       console.log(
//         '\nLexical content preview:',
//       )

//       console.log(
//         JSON.stringify(
//           lexicalContent,
//           null,
//           2,
//         ).slice(0, 5000),
//       )

//       // ------------------------------------------------
//       // Post data
//       // No mainImage or images field is included.
//       // ------------------------------------------------

//       const data: Record<string, any> = {
//         legacyId: oldID,

//         title,

//         desc:
//           asString(oldPost.desc) || undefined,

//         // Preserve old slug exactly.
//         slug,

//         content: lexicalContent,

//         discussions: parseBoolean(
//           oldPost.discussions,
//           true,
//         ),

//         tags:
//           tagIDsByPost.get(oldID) || [],

//         // Old export uses createdAt.
//         publishedAt: parseDate(
//           oldPost.createdAt,
//         ),
//       }

//       console.log(
//         '\nSaving post to Payload...',
//       )

//       let created: any

//       try {
//         created = await payload.create({
//           collection: 'posts',
//           data,
//           overrideAccess: true,
//         })
//       } catch (error: any) {
//         console.error(
//           '\n========== PAYLOAD VALIDATION ERROR ==========',
//         )

//         console.dir(
//           {
//             name: error?.name,
//             message: error?.message,
//             data: error?.data,
//             errors: error?.errors,
//             cause: error?.cause,
//           },
//           {
//             depth: 20,
//             colors: true,
//           },
//         )

//         console.error(
//           '==============================================',
//         )

//         throw error
//       }

//       console.log(
//         '\nSUCCESS: Post created.',
//       )

//       console.log('Payload ID:', created.id)
//       console.log('Title:', title)
//       console.log('Slug:', slug)
//       console.log('Tags:', data.tags.length)
//       console.log('Images migrated: 0')

//       createdPosts++
//     }

//     // --------------------------------------------------
//     // Summary
//     // --------------------------------------------------

//     console.log(
//       '\n========================================',
//     )

//     console.log('Migration finished.')

//     console.log(`Posts attempted: ${attemptedPosts}`)
//     console.log(`Posts created: ${createdPosts}`)
//     console.log(`Posts skipped: ${skippedPosts}`)

//     console.log(`Tags mapped: ${tagIDMap.size}`)

//     console.log(
//       'Images migrated: 0',
//     )

//     console.log(
//       '\nOld author/userId was intentionally not migrated because user IDs belong to the old database.',
//     )

//     console.log(
//       'Old status/isHot/expiresAt were intentionally ignored.',
//     )

//     console.log(
//       'Images and mainImage were intentionally not migrated.',
//     )
//   } finally {
//     if (payload) {
//       console.log(
//         '\nClosing Payload connection...',
//       )

//       await payload.destroy()
//     }
//   }
// }

// // ======================================================
// // Execute
// // ======================================================

// main().catch((error) => {
//   console.error(
//     '\n========================================',
//   )

//   console.error('MIGRATION FAILED')

//   console.error(
//     error instanceof Error
//       ? error.stack || error.message
//       : error,
//   )

//   process.exitCode = 1
// })



import fs from 'node:fs'
import path from 'node:path'
import dotenv from 'dotenv'
import { parse } from 'csv-parse/sync'
import { JSDOM } from 'jsdom'

import { Posts } from '@/collections/Posts'
import { generateSlug } from '@/utilities/generateSlug'
import {
  convertHTMLToLexical,
  editorConfigFactory,
} from '@payloadcms/richtext-lexical'

// ======================================================
// Environment
// ======================================================

dotenv.config({
  path: path.resolve(process.cwd(), '.env.local'),
})

dotenv.config({
  path: path.resolve(process.cwd(), '.env'),
  override: false,
})

// ======================================================
// Configuration
// ======================================================

const APPLY = process.argv.includes('--apply')

const LIMIT_ARG = process.argv.find((arg) =>
  arg.startsWith('--limit='),
)

const LIMIT = LIMIT_ARG
  ? Number(LIMIT_ARG.split('=')[1])
  : Infinity

if (
  LIMIT_ARG &&
  (!Number.isInteger(LIMIT) || LIMIT < 1)
) {
  throw new Error('Invalid --limit value. Example: --limit=1')
}

const DATA_DIR = path.resolve(process.cwd(), 'migration-data')

const POSTS_CSV = path.join(DATA_DIR, 'posts_rows.csv')
const TAGS_CSV = path.join(DATA_DIR, 'tags_rows.csv')

// پشتیبانی از نام‌های مختلف فایل ارتباط پست و تگ
const RELATION_CSV_CANDIDATES = [
  '_PostToTag_rows.csv',
  'posts_rels_rows.csv',
  'posts_rels_rows(1).csv',
]

const databaseUrl = process.env.DATABASE_URL
const requestedAuthorID = process.env.MIGRATION_AUTHOR_ID?.trim()

console.log('DATABASE_URL configured:', Boolean(databaseUrl))

if (databaseUrl) {
  const parsedURL = new URL(databaseUrl)

  console.log('Database host:', parsedURL.hostname)
  console.log('Database port:', parsedURL.port || 'default')
}

// ======================================================
// CSV helpers
// ======================================================

function readCSV<T = Record<string, string>>(
  filePath: string,
): T[] {
  if (!fs.existsSync(filePath)) {
    throw new Error(`CSV file not found: ${filePath}`)
  }

  return parse(fs.readFileSync(filePath, 'utf8'), {
    columns: true,
    skip_empty_lines: true,
    bom: true,
    relax_quotes: true,
  }) as T[]
}

function findRelationCSV(): string {
  const file = RELATION_CSV_CANDIDATES
    .map((name) => path.join(DATA_DIR, name))
    .find((filePath) => fs.existsSync(filePath))

  if (!file) {
    throw new Error(
      `Relation CSV not found. Expected one of:\n${RELATION_CSV_CANDIDATES.join('\n')}`,
    )
  }

  return file
}

function asString(value: unknown): string {
  return value == null ? '' : String(value).trim()
}

function parseDate(value: unknown): string | undefined {
  const text = asString(value)

  if (!text) return undefined

  const date = new Date(text)

  return Number.isNaN(date.getTime())
    ? undefined
    : date.toISOString()
}

function parseBoolean(
  value: unknown,
  fallback = true,
): boolean {
  const text = asString(value).toLowerCase()

  if (!text) return fallback

  if (['true', '1', 'yes'].includes(text)) return true

  if (['false', '0', 'no'].includes(text)) return false

  return fallback
}

// ======================================================
// Normalization helpers
// ======================================================

function normalizeName(value: string): string {
  return String(value || '')
    .normalize('NFKC')
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ۀ/g, 'ه')
    .replace(/ة/g, 'ه')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

function getUniqueSlug(
  baseSlug: string,
  existingTags: any[],
): string {
  let slug = baseSlug
  let suffix = 2

  while (
    existingTags.some(
      (tag) => String(tag.slug) === slug,
    )
  ) {
    slug = `${baseSlug}-${suffix++}`
  }

  return slug
}

// ======================================================
// Lexical image cleanup
// ======================================================

const IMAGE_NODE_TYPES = new Set([
  'upload',
  'image',
  'imageupload',
  'image-upload',
])

function countImageNodes(value: any): number {
  if (!value || typeof value !== 'object') {
    return 0
  }

  let count = 0

  if (
    typeof value.type === 'string' &&
    IMAGE_NODE_TYPES.has(value.type.toLowerCase())
  ) {
    count++
  }

  for (const child of Object.values(value)) {
    if (Array.isArray(child)) {
      for (const item of child) {
        count += countImageNodes(item)
      }
    } else if (child && typeof child === 'object') {
      count += countImageNodes(child)
    }
  }

  return count
}

function removeImageNodes(value: any): any {
  if (Array.isArray(value)) {
    return value
      .map(removeImageNodes)
      .filter((item) => item !== null && item !== undefined)
  }

  if (!value || typeof value !== 'object') {
    return value
  }

  if (
    typeof value.type === 'string' &&
    IMAGE_NODE_TYPES.has(value.type.toLowerCase())
  ) {
    return null
  }

  const result: Record<string, any> = {}

  for (const [key, child] of Object.entries(value)) {
    const cleaned = removeImageNodes(child)

    if (cleaned !== null && cleaned !== undefined) {
      result[key] = cleaned
    }
  }

  return result
}

// ======================================================
// HTML fallback
// Used only if source content is not Lexical JSON.
// ======================================================

function convertHTMLWithoutImages(
  html: string,
  editorConfig: any,
) {
  const dom = new JSDOM(`<body>${html || ''}</body>`)
  const document = dom.window.document

  const figures = Array.from(
    document.querySelectorAll('figure'),
  )

  for (const figure of figures) {
    const containsImage = figure.querySelector(
      'img, picture, source',
    )

    if (containsImage) {
      const caption = figure
        .querySelector('figcaption')
        ?.textContent
        ?.trim()

      if (caption) {
        const paragraph = document.createElement('p')
        paragraph.textContent = caption
        figure.replaceWith(paragraph)
      } else {
        figure.remove()
      }
    } else {
      figure.replaceWith(
        ...Array.from(figure.childNodes),
      )
    }
  }

  document
    .querySelectorAll('img, picture, source')
    .forEach((element) => element.remove())

  document.querySelectorAll('a').forEach((anchor) => {
    const hasText = Boolean(anchor.textContent?.trim())
    const hasElement = anchor.querySelector('*')

    if (!hasText && !hasElement) {
      anchor.remove()
    }
  })

  const lexical = convertHTMLToLexical({
    editorConfig,
    html: document.body.innerHTML,
    JSDOM,
  }) as any

  return lexical
}

// ======================================================
// Convert source content
// Supports existing Lexical JSON and HTML.
// ======================================================

function prepareContent(
  source: unknown,
  editorConfig: any,
) {
  const raw = asString(source)

  if (!raw) {
    return {
      content: {
        root: {
          type: 'root',
          format: '',
          indent: 0,
          version: 1,
          children: [],
          direction: null,
        },
      },
      removedImages: 0,
    }
  }

  let parsed: any

  try {
    parsed = JSON.parse(raw)
  } catch {
    // Source is HTML, not Lexical JSON.
    const lexical = convertHTMLWithoutImages(
      raw,
      editorConfig,
    )

    const removedImages = countImageNodes(lexical)
    const cleanLexical = removeImageNodes(lexical)

    return {
      content: cleanLexical,
      removedImages,
    }
  }

  if (
    !parsed ||
    typeof parsed !== 'object' ||
    !parsed.root ||
    parsed.root.type !== 'root' ||
    !Array.isArray(parsed.root.children)
  ) {
    throw new Error(
      'Source JSON is not a valid Lexical document.',
    )
  }

  const removedImages = countImageNodes(parsed)
  const cleanLexical = removeImageNodes(parsed)

  if (
    !cleanLexical?.root ||
    cleanLexical.root.type !== 'root' ||
    !Array.isArray(cleanLexical.root.children)
  ) {
    throw new Error(
      'Lexical content became invalid after image cleanup.',
    )
  }

  const remainingImages = countImageNodes(cleanLexical)

  if (remainingImages > 0) {
    throw new Error(
      `${remainingImages} image node(s) remain after cleanup.`,
    )
  }

  return {
    content: cleanLexical,
    removedImages,
  }
}

// ======================================================
// Author selection
// ======================================================

async function findMigrationAuthor(payload: any) {
  const result = await payload.find({
    collection: 'users',
    limit: 1000,
    pagination: false,
    depth: 0,
    overrideAccess: true,
  })

  const users = result.docs as any[]

  if (users.length === 0) {
    throw new Error(
      'No users exist in the current Neon database.',
    )
  }

  // Explicit ID has priority.
  if (requestedAuthorID) {
    const selected = users.find(
      (user) => String(user.id) === requestedAuthorID,
    )

    if (!selected) {
      throw new Error(
        `User ID ${requestedAuthorID} was not found in the current database.`,
      )
    }

    return selected
  }

  // Otherwise, select the only admin.
  const admins = users.filter((user) => {
    return (
      user.role === 'admin' ||
      (Array.isArray(user.roles) &&
        user.roles.includes('admin'))
    )
  })

  if (admins.length === 1) {
    return admins[0]
  }

  // If there is only one user, use that user.
  if (users.length === 1) {
    return users[0]
  }

  throw new Error(
    'Multiple users found. Set MIGRATION_AUTHOR_ID in .env.local to select the author.',
  )
}

// ======================================================
// Main migration
// ======================================================

async function main() {
  if (!databaseUrl) {
    throw new Error(
      'DATABASE_URL is missing. Check your .env.local file.',
    )
  }

  const relationCSV = findRelationCSV()

  const oldPosts = readCSV<any>(POSTS_CSV)
  const oldTags = readCSV<any>(TAGS_CSV)
  const relations = readCSV<any>(relationCSV)

  console.log('\n======================================')
  console.log('Atlas Door - Posts migration')
  console.log('======================================')

  console.log('Mode:', APPLY ? 'APPLY' : 'DRY RUN')

  console.log('\nCSV data:')
  console.log('Posts:', oldPosts.length)
  console.log('Tags:', oldTags.length)
  console.log('Post-tag relations:', relations.length)

  console.log('\nImage migration: DISABLED')
  console.log('Legacy ID fields: DISABLED')

  // Validate relation CSV structure.
  if (
    !relations.every(
      (row) =>
        row.parent_id !== undefined &&
        row.tags_id !== undefined,
    )
  ) {
    throw new Error(
      'Relation CSV must contain parent_id and tags_id columns.',
    )
  }

  // Prevent duplicate source slugs.
  const sourceSlugs = oldPosts.map((post) =>
    asString(post.slug),
  )

  if (new Set(sourceSlugs).size !== sourceSlugs.length) {
    throw new Error(
      'Duplicate slugs found in source posts CSV.',
    )
  }

  // Load Payload only after environment variables are ready.
  const { getPayload } = await import('payload')
  const { default: config } = await import('@payload-config')

  const payload = await getPayload({ config })

  try {
    // --------------------------------------------------
    // Author
    // --------------------------------------------------

    const author = await findMigrationAuthor(payload)

    console.log('\nSelected author:')
    console.log('ID:', author.id)
    console.log('Name:', author.name || author.displayName || '-')
    console.log('Email:', author.email || '-')

    // --------------------------------------------------
    // Existing posts and tags
    // --------------------------------------------------

    const [existingPostsResult, existingTagsResult] =
      await Promise.all([
        payload.find({
          collection: 'posts',
          limit: 10000,
          pagination: false,
          depth: 0,
          overrideAccess: true,
        }),

        payload.find({
          collection: 'tags',
          limit: 10000,
          pagination: false,
          depth: 0,
          overrideAccess: true,
        }),
      ])

    const existingPosts = existingPostsResult.docs as any[]
    const existingTags = [
      ...(existingTagsResult.docs as any[]),
    ]

    const existingPostSlugs = new Set(
      existingPosts.map((post) => String(post.slug)),
    )

    // --------------------------------------------------
    // Select posts to migrate
    // --------------------------------------------------

    const newPosts = oldPosts.filter((post) => {
      const slug = asString(post.slug)

      if (!slug) {
        throw new Error(
          `Post ${post.id} has no slug.`,
        )
      }

      return !existingPostSlugs.has(slug)
    })

    const skippedPosts = oldPosts.length - newPosts.length

    const selectedPosts = newPosts.slice(
      0,
      LIMIT === Infinity ? undefined : LIMIT,
    )

    console.log('\nExisting posts:', skippedPosts)
    console.log('Posts to migrate:', selectedPosts.length)

    if (selectedPosts.length === 0) {
      console.log('\nNo new posts to migrate.')
      return
    }

    // --------------------------------------------------
    // Build relations only for selected posts
    // --------------------------------------------------

    const selectedPostIDs = new Set(
      selectedPosts.map((post) => asString(post.id)),
    )

    const tagIDsByPost = new Map<string, string[]>()
    const usedOldTagIDs = new Set<string>()

    for (const relation of relations) {
      const oldPostID = asString(relation.parent_id)
      const oldTagID = asString(relation.tags_id)

      if (!selectedPostIDs.has(oldPostID)) {
        continue
      }

      const ids = tagIDsByPost.get(oldPostID) || []

      if (!ids.includes(oldTagID)) {
        ids.push(oldTagID)
      }

      tagIDsByPost.set(oldPostID, ids)
      usedOldTagIDs.add(oldTagID)
    }

    // --------------------------------------------------
    // Prepare tag lookup
    // --------------------------------------------------

    const oldTagsByID = new Map<string, any>()

    for (const tag of oldTags) {
      oldTagsByID.set(asString(tag.id), tag)
    }

    const tagIDMap = new Map<string, string | number>()

    const findExistingTag = (oldTag: any) => {
      const normalizedName = normalizeName(
        asString(oldTag.name),
      )

      const oldSlug = asString(oldTag.slug)

      return existingTags.find((tag) => {
        return (
          normalizeName(asString(tag.name)) === normalizedName ||
          String(tag.slug) === oldSlug
        )
      })
    }

    let createdTags = 0
    let reusedTags = 0

    console.log('\nTags required:', usedOldTagIDs.size)

    for (const oldTagID of usedOldTagIDs) {
      const oldTag = oldTagsByID.get(oldTagID)

      if (!oldTag) {
        throw new Error(
          `Tag ID ${oldTagID} referenced by a post was not found in tags CSV.`,
        )
      }

      const name = asString(oldTag.name)

      if (!name) {
        throw new Error(
          `Tag ${oldTagID} has an empty name.`,
        )
      }

      const existing = findExistingTag(oldTag)

      if (existing) {
        tagIDMap.set(oldTagID, existing.id)
        reusedTags++

        console.log(`Reusing tag: ${name}`)
        continue
      }

      const baseSlug =
        asString(oldTag.slug) ||
        asString(generateSlug(name)) ||
        `tag-${oldTagID}`

      const slug = getUniqueSlug(
        baseSlug,
        existingTags,
      )

      if (APPLY) {
        const created = await payload.create({
          collection: 'tags',
          data: {
            name,
            slug,
          },
          overrideAccess: true,
        })

        tagIDMap.set(oldTagID, created.id)

        existingTags.push(created)
        createdTags++

        console.log(`Created tag: ${name}`)
      } else {
        // Temporary ID for dry-run planning only.
        const plannedTag = {
          id: `planned-${oldTagID}`,
          name,
          slug,
        }

        tagIDMap.set(oldTagID, plannedTag.id)
        existingTags.push(plannedTag)
        createdTags++

        console.log(`Would create tag: ${name}`)
      }
    }

    // --------------------------------------------------
    // Editor config for HTML fallback
    // --------------------------------------------------

    const contentField = Posts.fields.find(
      (field: any) => field.name === 'content',
    )

    if (
      !contentField ||
      contentField.type !== 'richText'
    ) {
      throw new Error(
        'Posts content richText field was not found.',
      )
    }

    const editorConfig = editorConfigFactory.fromField({
      field: contentField as any,
    })

    // --------------------------------------------------
    // Posts
    // --------------------------------------------------

    let createdPosts = 0
    let removedImageNodes = 0

    for (const oldPost of selectedPosts) {
      const oldID = asString(oldPost.id)
      const title = asString(oldPost.title)
      const slug = asString(oldPost.slug)

      if (!title) {
        throw new Error(
          `Post ${oldID} has an empty title.`,
        )
      }

      // Prepare Lexical content without images.
      const prepared = prepareContent(
        oldPost.content,
        editorConfig,
      )

      removedImageNodes += prepared.removedImages

      const oldTagIDs = tagIDsByPost.get(oldID) || []

      const newTagIDs = oldTagIDs
        .map((id) => tagIDMap.get(id))
        .filter(
          (id): id is string | number => id !== undefined,
        )

      const data: Record<string, any> = {
        title,
        desc: asString(oldPost.desc) || undefined,
        slug,
        content: prepared.content,
        author: author.id,
        tags: newTagIDs,
        discussions: parseBoolean(
          oldPost.discussions,
          true,
        ),
        publishedAt: parseDate(
          oldPost.published_at || oldPost.created_at,
        ),
      }

      console.log('\n--------------------------------------')
      console.log('Post:', title)
      console.log('Slug:', slug)
      console.log('Tags:', newTagIDs.length)
      console.log('Image nodes removed:', prepared.removedImages)

      if (!APPLY) {
        console.log('DRY RUN: post will not be created.')
        continue
      }

      const created = await payload.create({
        collection: 'posts',
        data,
        overrideAccess: true,
      })

      createdPosts++

      console.log('Created successfully. Payload ID:', created.id)
    }

    // --------------------------------------------------
    // Summary
    // --------------------------------------------------

    console.log('\n======================================')
    console.log('Migration summary')
    console.log('======================================')

    console.log('Mode:', APPLY ? 'APPLY' : 'DRY RUN')
    console.log('Source posts:', oldPosts.length)
    console.log('Already existing posts:', skippedPosts)
    console.log('Selected posts:', selectedPosts.length)
    console.log('Created posts:', createdPosts)

    console.log('Tags required:', usedOldTagIDs.size)
    console.log('Tags created:', APPLY ? createdTags : createdTags)
    console.log('Tags reused:', reusedTags)

    console.log('Image nodes removed:', removedImageNodes)

    console.log('Author ID:', author.id)
    console.log('Legacy ID fields: NOT USED')
    console.log('mainImage: NOT MIGRATED')
    console.log('metaImage: NOT MIGRATED')

    if (!APPLY) {
      console.log('\nNo data was changed.')
      console.log('Run with --apply to perform migration.')
    } else {
      console.log('\nMigration completed successfully.')
    }
  } finally {
    await payload.destroy()
  }
}

// ======================================================
// Execute
// ======================================================

main().catch((error) => {
  console.error('\n======================================')
  console.error('MIGRATION FAILED')
  console.error('======================================')

  console.error(
    error instanceof Error
      ? error.stack || error.message
      : error,
  )

  process.exitCode = 1
})
