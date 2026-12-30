import { Font } from '@react-pdf/renderer'

Font.register({
  family: 'Vazirmatn',
  fonts: [
    {
      src: '/fonts/Vazirmatn-Regular.ttf',
      fontWeight: 400,
    },
    {
      src: '/fonts/Vazirmatn-Bold.ttf',
      fontWeight: 700,
    },
  ],
})
