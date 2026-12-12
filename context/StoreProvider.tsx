import { EcommerceProvider } from '@payloadcms/plugin-ecommerce/client/react'

const IRR = {
  code: 'IRR',
  decimals: 0,
  label: 'تومان',
  symbol: 'تومان',
}

export function StoreProvider({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <EcommerceProvider
      currenciesConfig={{
        supportedCurrencies: [IRR],
        defaultCurrency: 'IRR',
      }}

      paymentMethods={[
        {
          name: 'cod',
          label: 'پرداخت در محل',
          initiatePayment: true,
          confirmOrder: true,
        },
      ]}

      customersSlug="users"
      cartsSlug="carts"
      addressesSlug="addresses"

      enableVariants

      syncLocalStorage={{
        key: 'atlas-door-cart',
      }}

      api={{
        apiRoute: '/api',

        cartsFetchQuery: {
          depth: 4,
        
          populate: {
            users: {
              name: true,
              email: true,
            },
        
            products: {
              title: true,
              slug: true,
              gallery: true,
              priceInIRR: true,
              inventory: true,
            },
        
            variants: {
              title: true,
              priceInIRR: true,
              inventory: true,
              options: true,
              discountEnabled: true,
              discountValue: true,
              discountStartDate: true,
              discountEndDate: true,
              discountIsActive: true,
              discountedPrice: true,
            },
        
            variantOptions: {
              label: true,
              value: true,
            },
        
            media: {
              filename: true,
              url: true,
              thumbnailURL: true,
              alt: true,
              mimeType: true,
              filesize: true,
            },
          },
        },
      }}
    >
      {children}
    </EcommerceProvider>
  )
}