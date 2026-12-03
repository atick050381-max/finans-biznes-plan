import { useState } from 'react'
import { FileSpreadsheet, FileText, Download, Loader2 } from 'lucide-react'
import { exportSectionCsv, exportSectionExcel, exportSectionPdf } from '../utils/exportUtils'
import { useI18n } from '../i18n'

export default function ExportBar({ section, exportPayload, compact = false }) {
  const { t, locale } = useI18n()
  const [pdfBusy, setPdfBusy] = useState(false)

  const payloadWithLocale = { ...exportPayload, locale }

  const handleExcel = () => exportSectionExcel(section, payloadWithLocale)
  const handleCsv = () => exportSectionCsv(section, payloadWithLocale)
  const handlePdf = async () => {
    if (pdfBusy) return
    setPdfBusy(true)
    try {
      await exportSectionPdf(section, payloadWithLocale)
    } finally {
      setPdfBusy(false)
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleExcel}
        className={`inline-flex items-center gap-1.5 rounded-lg border border-[#D4E6DF] bg-[#ECFDF5] text-[#065F46] font-semibold transition hover:bg-[#D1FAE5] active:scale-[0.98] cursor-pointer ${
          compact ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-xs'
        }`}
        title={t.exportExcelTitle}
      >
        <FileSpreadsheet className="h-3.5 w-3.5" />
        <span>Excel (.xlsx)</span>
      </button>

      <button
        type="button"
        onClick={handleCsv}
        className={`inline-flex items-center gap-1.5 rounded-lg border border-[#DCE3EE] bg-white text-[#1E3A5F] font-semibold transition hover:bg-[#F1F5F9] active:scale-[0.98] cursor-pointer ${
          compact ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-xs'
        }`}
        title={t.exportCsvTitle}
      >
        <Download className="h-3.5 w-3.5" />
        <span>CSV</span>
      </button>

      <button
        type="button"
        onClick={handlePdf}
        disabled={pdfBusy}
        className={`inline-flex items-center gap-1.5 rounded-lg bg-[#0F2342] text-white font-semibold transition hover:bg-[#17345E] active:scale-[0.98] disabled:opacity-60 cursor-pointer ${
          compact ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-xs'
        }`}
        title={t.exportPdfTitle}
      >
        {pdfBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileText className="h-3.5 w-3.5" />}
        <span>{pdfBusy ? t.exportPdfPreparing : 'PDF'}</span>
      </button>
    </div>
  )
}
