'use client'

import React from 'react'

export const NumberCell = ({ cellData }: { cellData?: number | null }) => (
  <span dir="ltr">
    {typeof cellData === 'number' ? cellData.toLocaleString('en-US') : '—'}
  </span>
)
