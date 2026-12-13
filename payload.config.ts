import { buildConfig } from 'payload'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { uploadthingStorage } from '@payloadcms/storage-uploadthing'
import path from 'path'
import { fileURLToPath } from 'url'
import { payloadAuthOptions } from './lib/auth'
import { betterAuthPlugin } from 'payload-auth/better-auth'
import { editor } from './editor/editor'
import { Media } from './collections/Media'
import { Tags } from './collections/Tags'
import { Posts } from './collections/Posts'
import { Comments } from './collections/Comments'
import { Notifications } from './collections/Notifications'
import { Categories } from './collections/Categories'
import { payloadTheme } from 'payload-theme'
import { seoPlugin } from '@payloadcms/plugin-seo';
import { importExportPlugin } from '@payloadcms/plugin-import-export'
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { Invoices } from './collections/Invoices'
import { Contracts } from './collections/Contracts'
import { ecommercePlugin } from '@payloadcms/plugin-ecommerce'
import { isAdmin, isAuthenticated, isCustomer, isDocumentOwner, adminOrPublishedStatus, adminOnlyFieldAccess } from './lib/auth-utils'
import { discountFields } from './collections/discountFields'
import { productFields } from './collections/productFields'
import { orderFields } from './collections/orderFields'
import { addressFields } from './collections/addressFields'
import { codAdapter } from './lib/payment/cod-adapter'
import { validateCheckoutProduct } from './lib/validateCheckoutProduct'
import { syncOrderInventory,orderStatusOptions } from './hook/orderInventory'
// import { janitor } from '@seshuk/payload-plugin-janitor'
// import { Products } from './collections/Products'
// import { Orders } from './collections/Orders'
// import { payloadAiPlugin } from '@ai-stack/payloadcms'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)
console.log('========== VERCEL ENV CHECK ==========')

console.log({
  hasPayloadSecret: Boolean(process.env.PAYLOAD_SECRET),
  payloadSecretLength: process.env.PAYLOAD_SECRET?.length ?? 0,
  nodeEnv: process.env.NODE_ENV,
  vercelEnv: process.env.VERCEL_ENV,
})

console.log('=======================================')

const payloadSecret = process.env.PAYLOAD_SECRET

if (!payloadSecret) {
  throw new Error(
    'PAYLOAD_SECRET environment variable is required.',
  )
}


export default buildConfig({
  admin: {
    user: 'users',
    importMap: { baseDir: path.resolve(dirname) },
  },
  collections: [Media, Tags,Posts,Comments,Notifications,Categories,Invoices,Contracts],
  editor,
  secret: payloadSecret,
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL,
    },
  }),
  email: process.env.EMAIL_USER && process.env.EMAIL_PASS
  ? nodemailerAdapter({
      defaultFromAddress: process.env.EMAIL_USER,
      defaultFromName: 'Atlas Door',
      transportOptions: {
        host: 'smtp.gmail.com',
        service: 'gmail',
        port: 465,
        secure: true,
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
      },
    })
  : undefined,
  plugins: [
    betterAuthPlugin(payloadAuthOptions),
    uploadthingStorage({
      collections: {
        media: true, // 
      },
      options: {
        token: process.env.UPLOADTHING_TOKEN || '',
        acl: 'public-read',
      },
    }),
    payloadTheme({ accent: '#0d9488' }),
    seoPlugin({
      collections: [
        'posts',
      ],
      uploadsCollection: 'media',
      generateTitle: ({ doc }) => `${doc.title}`,
      generateDescription: ({ doc }) => doc.desc, 
      tabbedUI: true, 
    }),
    ecommercePlugin({
      access: {
        adminOnlyFieldAccess,
        adminOrPublishedStatus,
        isAdmin,
        isAuthenticated,
        isCustomer,
        isDocumentOwner,
      },
      customers: { slug: 'users' },
      carts: {
        allowGuestCarts: true,
      },
      currencies: {
        defaultCurrency: 'IRR',
        supportedCurrencies: [
          {
            code: 'IRR',
            decimals: 0,
            label: 'تومان',
            symbol: 'تومان',
          },
        ],
      },
      products: {
        validation: validateCheckoutProduct,
        variants: {
          variantsCollectionOverride: ({ defaultCollection }) => ({
            ...defaultCollection,
            versions: false,  
            access: {
              ...defaultCollection.access,
              read: () => true,
            },   
            fields: [
              ...defaultCollection.fields,
              ...discountFields,
            ],
          }),
        },
      
        productsCollectionOverride: ({ defaultCollection }) => {
          // فیلدهایی که خودمان تعریف کرده‌ایم
          const customFieldNames = new Set(
            productFields.flatMap((field) =>
              'name' in field && typeof field.name === 'string'
                ? [field.name]
                : [],
            ),
          )
        
          return {
            ...defaultCollection,
        
            admin: {
              ...defaultCollection.admin,
        
              useAsTitle: 'title',
        
              defaultColumns: [
                'title',
                'slug',
                'category',
                'createdAt',
                'updatedAt',
              ],
        
              listSearchableFields: ['title', 'slug'],
            },
        
            access: {
              ...defaultCollection.access,
            },
        
            fields: [
              // جلوگیری از تعریف دوباره فیلدهایی مثل title و slug
              ...defaultCollection.fields.filter(
                (field) =>
                  !(
                    'name' in field &&
                    typeof field.name === 'string' &&
                    customFieldNames.has(field.name)
                  ),
              ),
        
              ...productFields,
            ],
          }
        }},
      orders: {
        ordersCollectionOverride: ({ defaultCollection }) => ({
          ...defaultCollection,
      
          admin: {
            ...defaultCollection.admin,
            defaultColumns: [
              'id',
              'customer',
              'status',
              'createdAt',
            ],
          },
          hooks: {
            ...defaultCollection.hooks,
            beforeChange: [
              ...(defaultCollection.hooks?.beforeChange ?? []),
              syncOrderInventory,
            ],
          },
        
          fields: [
            ...defaultCollection.fields.map((field) =>
              field.type === 'select' && field.name === 'status'
                ? { ...field, options: orderStatusOptions }
                : field,
            ),
            ...orderFields,
          ],
        }),
      },     
      addresses: {
        supportedCountries: [
          {
            value: 'IR',
            label: 'ایران',
          },
        ],
        addressesCollectionOverride: addressFields,
      },    
      payments: {
        paymentMethods: [codAdapter],
      },
    }),
    importExportPlugin({
      collections: [{ slug: 'users' }, { slug: 'posts' },{ slug: 'products' },{slug:'orders'}],
    }),


    // janitor({
    //   collections: { media: true ,tags: true ,posts: true ,products: true ,categories: true },
    // }),
        // payloadAiPlugin({
    //   collections: {
    //     [Posts.slug]: true,
    //   },
    //   debugging: false,
    // }),
  ],
})