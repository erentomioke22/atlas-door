import { Font } from '@react-pdf/renderer'
import path from 'node:path'
import fs from 'node:fs'

const fontsDirectory = path.join(
  process.cwd(),
  'public',
  'fonts',
)

const regularFontPath = path.join(
  fontsDirectory,
  'Vazirmatn-Regular.ttf',
)

const boldFontPath = path.join(
  fontsDirectory,
  'Vazirmatn-Bold.ttf',
)



if (!fs.existsSync(regularFontPath)) {
  throw new Error(
    `Regular font not found: ${regularFontPath}`,
  )
}

if (!fs.existsSync(boldFontPath)) {
  throw new Error(
    `Bold font not found: ${boldFontPath}`,
  )
}

Font.register({
  family: 'Vazirmatn',
  fonts: [
    {
      src: regularFontPath,
      fontWeight: 400,
    },
    {
      src: boldFontPath,
      fontWeight: 700,
    },
  ],
})
