// lib/ContractPDF.tsx
import React from 'react'
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer'
import './pdf-fonts'
import { getContractTitle } from './invoice-labels'
import { InvoicePage } from './InvoicePDF'
import type { ContractFormData, InvoiceFormData } from './validation'

const s = StyleSheet.create({
  page: { fontFamily: 'Vazirmatn', padding: 30, fontSize: 10 },
  title: { fontSize: 18, fontWeight: 700, textAlign: 'center', marginBottom: 20, color: '#0d9488' },
  section: { marginBottom: 15 },
  label: { fontWeight: 700, marginBottom: 4, color: '#374151' },
  text: { lineHeight: 1.6, textAlign: 'right' },
  signRow: { marginTop: 40, flexDirection: 'row-reverse', justifyContent: 'space-between' },
})

export const ContractPDF = ({
  contract,
  invoice,
}: {
  contract: ContractFormData
  invoice?: (InvoiceFormData & { total: number; invoiceNumber?: string }) | null
}) => {
  const shouldPrintInvoice = contract.contractType !== 'guarantee' && !!invoice

  return (
    <Document>
      {shouldPrintInvoice && invoice && <InvoicePage data={invoice} />}

      <Page size="A4" style={s.page}>
        <Text style={s.title}>{getContractTitle(contract.contractType)}</Text>

        <View style={s.section}>
          <Text style={s.label}>شماره قرارداد</Text>
          <Text style={s.text}>{contract.contractNumber || '—'}</Text>
        </View>

        <View style={s.section}>
          <Text style={s.label}>طرفین قرارداد</Text>
          <Text style={s.text}>
            فروشنده: فروشگاه شیشه سکوریت اطلس{'\n'}
            طرف حساب: {contract.partyName}
            {contract.partyNationalId ? `\nکد ملی/شناسه ملی: ${contract.partyNationalId}` : ''}
            {contract.partyEconomicCode ? `\nکد اقتصادی: ${contract.partyEconomicCode}` : ''}
            {contract.partyPhone ? `\nتلفن: ${contract.partyPhone}` : ''}
            {contract.partyAddress ? `\nآدرس: ${contract.partyAddress}` : ''}
          </Text>
        </View>

        {contract.warrantyPeriod && (
          <View style={s.section}>
            <Text style={s.label}>مدت ضمانت</Text>
            <Text style={s.text}>{contract.warrantyPeriod}</Text>
          </View>
        )}

        {contract.guaranteeAmount != null && (
          <View style={s.section}>
            <Text style={s.label}>مبلغ ضمانت</Text>
            <Text style={s.text}>{contract.guaranteeAmount.toLocaleString('fa-IR')} ریال</Text>
          </View>
        )}

        {contract.customerObligations && (
          <View style={s.section}>
            <Text style={s.label}>تعهدات طرف حساب</Text>
            <Text style={s.text}>{contract.customerObligations}</Text>
          </View>
        )}

        {contract.contractTerms && (
          <View style={s.section}>
            <Text style={s.label}>شرایط و تعهدات</Text>
            <Text style={s.text}>{contract.contractTerms}</Text>
          </View>
        )}

        <View style={s.signRow}>
          <Text>امضای فروشنده</Text>
          <Text>امضای طرف حساب</Text>
        </View>
      </Page>
    </Document>
  )
}