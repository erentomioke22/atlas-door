// lib/InvoicePDF.tsx
import React from 'react'
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer'
import './pdf-fonts'
import type { InvoiceFormData } from './validation'
import { getInvoiceTitle } from './invoice-labels'

export const invoiceStyles = StyleSheet.create({
  page: { fontFamily: 'Vazirmatn', padding: 30, fontSize: 10 },
  header: { flexDirection: 'row-reverse', justifyContent: 'space-between', marginBottom: 20, borderBottomWidth: 1, borderBottomColor: '#0d9488', paddingBottom: 10 },
  title: { fontSize: 20, fontWeight: 700, textAlign: 'right', color: '#0d9488' },
  row: { flexDirection: 'row-reverse', marginBottom: 4 },
  label: { fontWeight: 700, marginLeft: 5 },
  th: { flexDirection: 'row-reverse', backgroundColor: '#f0fdfa', padding: 6, fontWeight: 700, borderBottomWidth: 1, borderBottomColor: '#0d9488' },
  tr: { flexDirection: 'row-reverse', padding: 6, borderBottomWidth: 0.5, borderBottomColor: '#e5e7eb' },
  cDesc: { flex: 3, textAlign: 'right' },
  cNotes: { flex: 3, textAlign: 'right', color: '#6b7280', fontSize: 9 },
  cQty: { flex: 1, textAlign: 'center' },
  cPrice: { flex: 1.5, textAlign: 'left' },
  totalRow: { flexDirection: 'row-reverse', marginTop: 15, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#0d9488' },
})

export const InvoicePage = ({
  data,
}: {
  data: InvoiceFormData & { total: number; invoiceNumber?: string }
}) => {
  const s = invoiceStyles
  return (
    <Page size="A4" style={s.page}>
      <View style={s.header}>
        <View>
          <Text style={s.title}>{getInvoiceTitle(data.type)}</Text>
          <Text style={{ textAlign: 'right' }}>شماره: {data.invoiceNumber || '—'}</Text>
        </View>
        <Text style={{ textAlign: 'right', fontWeight: 700 }}>فروشگاه شیشه سکوریت اطلس</Text>
      </View>
      <View style={s.row}><Text style={s.label}>طرف حساب:</Text><Text>{data.customerName}</Text></View>
      {data.customerPhone && <View style={s.row}><Text style={s.label}>تماس:</Text><Text>{data.customerPhone}</Text></View>}
      {data.date && <View style={s.row}><Text style={s.label}>تاریخ:</Text><Text>{data.date}</Text></View>}
      <View style={{ marginTop: 20 }}>
        <View style={s.th}>
          <Text style={s.cDesc}>شرح</Text>
          <Text style={s.cQty}>تعداد</Text>
          <Text style={s.cQty}>واحد</Text>
          <Text style={s.cPrice}>قیمت واحد</Text>
          <Text style={s.cPrice}>جمع</Text>
          <Text style={s.cNotes}>توضیحات</Text>
        </View>
        {data.items?.map((item, i) => (
          <View key={i} style={s.tr}>
            <Text style={s.cDesc}>{item.description}</Text>
            <Text style={s.cQty}>{item.quantity}</Text>
            <Text style={s.cQty}>{item.unit || '—'}</Text>
            <Text style={s.cPrice}>{item.unitPrice.toLocaleString('fa-IR')}</Text>
            <Text style={s.cPrice}>{(item.quantity * item.unitPrice).toLocaleString('fa-IR')}</Text>
            <Text style={s.cNotes}>{item.notes || '—'}</Text>
          </View>
        ))}
      </View>
      <View style={s.totalRow}>
        <Text style={s.label}>مبلغ کل:</Text>
        <Text style={{ fontWeight: 700, fontSize: 12, color: '#0d9488' }}>{data.total.toLocaleString('fa-IR')} ریال</Text>
      </View>
    </Page>
  )
}

export const InvoicePDF = ({
  data,
}: {
  data: InvoiceFormData & { total: number; invoiceNumber?: string }
}) => (
  <Document>
    <InvoicePage data={data} />
  </Document>
)