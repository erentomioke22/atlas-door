export const editorCSS = `
@font-face { font-family: Vazirmatn; src: url('/fonts/Vazirmatn-Regular.ttf'); font-weight: 400; }
@font-face { font-family: Vazirmatn; src: url('/fonts/Vazirmatn-Bold.ttf'); font-weight: 700; }
.ie, .ie input, .ie select, .ie textarea, .ie button { font-family: Vazirmatn, sans-serif; }
.ie { padding: 16px 12px 80px; font-size: 14px; }
.ie button, .ie .ie-file { cursor: pointer; border: 1px solid #c9c9c0; background: #fff; color: #17171a; border-radius: 6px; padding: 6px 12px; font-size: 13px; }
.ie button:disabled { opacity: .5; cursor: wait; }
.ie .ie-primary { background: #0d9488; border-color: #0d9488; color: #fff; }
.ie-bar { position: sticky; top: var(--app-header-height, 0px); z-index: 20; display: flex; flex-wrap: wrap; align-items: center; gap: 10px; max-width: 820px; margin: 0 auto 12px; padding: 10px; background: var(--theme-elevation-50); border: 1px solid var(--theme-elevation-150); border-radius: 8px; }
.ie-status { margin-inline-end: auto; font-size: 12px; opacity: .75; }
.ie-errors { max-width: 794px; margin: 0 auto 12px; padding: 10px 28px; background: #fee2e2; color: #991b1b; border-radius: 8px; }
.ie-scroll { container-type: inline-size; }
.ie-paper { width: 794px; box-sizing: border-box; margin: 0 auto; padding: 44px 64px 28px; background: #f5f5f0; color: #000; box-shadow: 0 4px 24px rgba(0,0,0,.18); }
.ie-paper input:not([type=checkbox]), .ie-paper select, .ie-paper textarea { box-sizing: border-box; width: 100%; border: 0; border-bottom: 1px dashed #bbbbb0; background: transparent; color: #000; font-size: 14px; padding: 4px 2px; border-radius: 0; }
.ie-paper input:focus, .ie-paper select:focus, .ie-paper textarea:focus { outline: 2px solid #0d9488; background: #fff; }
.ie-paper input:disabled, .ie-paper select:disabled { border-bottom-color: transparent; opacity: .65; }
.ie-paper .ie-invalid { border-bottom: 2px solid #dc2626; }
.ie-paper textarea { border: 1px dashed #bbbbb0; resize: vertical; }
.ie-paper h3 { margin: 0 0 8px; font-size: 16px; color: #000; }
.ie-between { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; margin-bottom: 28px; }
.ie-logo { width: 92px; }
.ie-title { display: flex; flex-direction: column; align-items: center; width: 170px; }
.ie-title span { font-size: 40px; color: #555; line-height: 1.2; }
.ie-title strong { font-size: 46px; line-height: 1.3; }
.ie-block { width: 270px; }
.ie-block summary { cursor: pointer; font-size: 12px; color: #555; margin-top: 6px; }
.ie-meta { width: 220px; display: flex; flex-direction: column; gap: 6px; }
.ie-meta label { display: flex; align-items: center; gap: 8px; white-space: nowrap; }
.ie-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
.ie-table th { background: #e1e1d6; padding: 10px 4px; font-size: 13px; color: #000; }
.ie-table td { border-bottom: 1px solid #000; padding: 6px 4px; text-align: center; vertical-align: middle; position: relative; }
.ie-table td.ie-desc input { text-align: right; }
.ie-table td input { text-align: center; }
.ie-paper .ie-note { font-size: 12px !important; color: #555 !important; border-bottom-color: transparent !important; }
.ie .ie-remove { border: 0; background: transparent; color: #dc2626; font-size: 18px; padding: 0 4px; }
.ie .ie-add { margin-top: 8px; background: transparent; border: 1px dashed #0d9488; color: #0f766e; }
.ie-summary { display: flex; gap: 28px; align-items: flex-start; margin: 16px 0 36px; }
.ie-totals { width: 270px; flex: none; }
.ie-payments { flex: 1; min-width: 0; }
.ie-line { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 6px; padding: 4px 0; }
.ie-inline { display: flex; align-items: center; gap: 4px; }
.ie-paper input.ie-small { width: 100px !important; }
.ie-check { display: flex; align-items: center; gap: 5px; cursor: pointer; }
.ie-grand { border-top: 1px solid #000; font-size: 19px; margin-top: 6px; padding-top: 10px; }
.ie-payment { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 8px; border-bottom: 1px solid #c9c9c0; padding: 6px 0; }
.ie-payment .ie-remove { grid-column: 1 / -1; justify-self: end; font-size: 13px; }
.ie-sign { width: 220px; display: flex; flex-direction: column; align-items: center; gap: 8px; min-height: 130px; }
.ie-sign img { max-width: 180px; max-height: 80px; object-fit: contain; }
.ie-sign canvas { width: 220px; height: 100px; background: #fff; border: 1px solid #c9c9c0; touch-action: none; cursor: crosshair; }
.ie-sign-actions { display: flex; gap: 6px; }
.ie-sign small { color: #dc2626; }
.ie-paper footer { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; margin-top: 24px; font-size: 12px; }
.ie .ie-handle { border: 0; background: transparent; padding: 2px 4px; font-size: 17px; cursor: grab; touch-action: none; user-select: none; color: #555; }
.ie-table tr.ie-dragging { background: #d9f2ee; }
.ie-table td.ie-row-total { direction: ltr; }
.ie-table td.ie-index { white-space: nowrap; padding-inline: 0; }
.ie-mobile-actions { display: none; }

/* موبایل: برگه به‌جای اسکرول افقی، عمودی چیده می‌شود */
@media (max-width: 700px) {
  .ie { padding: 8px 0 90px; }
  .ie-bar { position: static; margin: 0 8px 10px; gap: 8px; }
  .ie-mobile-actions { display: flex; align-items: center; gap: 8px; position: fixed; inset-inline: 0; bottom: 0; z-index: 30; padding: 10px 12px calc(10px + env(safe-area-inset-bottom, 0px)); background: var(--theme-elevation-50); border-top: 1px solid var(--theme-elevation-150); }
}
@container (max-width: 640px) {
  .ie-paper { width: 100%; padding: 18px 12px; }
  .ie-paper input:not([type=checkbox]), .ie-paper select, .ie-paper textarea { font-size: 16px !important; }
  .ie-between { flex-wrap: wrap; gap: 16px; margin-bottom: 20px; }
  .ie-logo { width: 72px; }
  .ie-title { width: 150px; }
  .ie-title span { font-size: 28px; }
  .ie-title strong { font-size: 32px; }
  .ie-block, .ie-meta { width: 100%; }
  .ie-table, .ie-table tbody { display: block; }
  .ie-table thead { display: none; }
  .ie-table tr { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 12px; padding: 10px 0; border-bottom: 1px solid #000; }
  .ie-table td { display: block; min-width: 0; border: 0; padding: 0; text-align: right; }
  .ie-table td[data-label]::before { content: attr(data-label); display: block; font-size: 11px; color: #555; }
  .ie-table td.ie-index, .ie-table td.ie-desc { grid-column: 1 / -1; }
  .ie-table td.ie-index { display: flex; align-items: center; gap: 8px; background: #e1e1d6; padding: 2px 6px; }
  .ie-table td.ie-index .ie-remove { margin-inline-start: auto; }
  .ie .ie-handle { font-size: 22px; padding: 4px 10px; }
  .ie-table td.ie-row-total { grid-column: 1 / -1; text-align: left; font-weight: 700; }
  .ie-summary { flex-direction: column; align-items: stretch; }
  .ie-totals { width: 100%; }
  .ie-payments { width: 100%; }
  .ie-sign { width: calc(50% - 8px); }
  .ie-sign canvas { width: 100%; height: auto; }
  .ie-paper footer { align-items: center; text-align: center; }
}
`
