import { useState } from 'react'

function formatDisplay(val, allowDecimals = false) {
  if (val === '' || val === null || val === undefined) return ''
  const num = Number(val)
  if (!Number.isFinite(num)) return ''
  if (num === 0) return '0'
  return new Intl.NumberFormat('ru-RU', {
    maximumFractionDigits: allowDecimals ? 2 : 0,
  }).format(num)
}

export default function NumberField({
  id,
  label,
  hint,
  value,
  onChange,
  suffix,
  min = 0,
  max,
  step = 1,
  allowDecimals = false,
  accent = 'navy',
}) {
  const [focused, setFocused] = useState(false)
  const [rawText, setRawText] = useState('')

  const handleFocus = () => {
    setFocused(true)
    const num = Number(value)
    setRawText(!Number.isFinite(num) || num === 0 ? '' : String(num))
  }

  const handleChange = (e) => {
    const cleaned = e.target.value.replace(/\s+/g, '').replace(',', '.')
    if (cleaned === '') {
      setRawText('')
      onChange(0)
      return
    }
    const regex = allowDecimals ? /^\d*\.?\d*$/ : /^\d*$/
    if (!regex.test(cleaned)) return

    setRawText(cleaned)
    const parsed = Number(cleaned)
    if (Number.isFinite(parsed)) {
      let next = parsed
      if (min !== undefined && next < min) next = min
      if (max !== undefined && next > max) next = max
      onChange(next)
    }
  }

  const handleBlur = () => {
    setFocused(false)
    if (rawText === '') {
      onChange(0)
    }
  }

  const focusRing =
    accent === 'emerald'
      ? 'focus:border-[#0D9468] focus:ring-[#0D9468]/15'
      : 'focus:border-[#17345E] focus:ring-[#17345E]/15'

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-[13px] font-medium text-[#1E293B]">
          {label}
        </label>
        {hint && <span className="text-[11px] text-[#64748B] truncate">{hint}</span>}
      </div>
      <div className="relative flex items-center">
        <input
          id={id}
          type="text"
          inputMode={allowDecimals ? 'decimal' : 'numeric'}
          value={focused ? rawText : formatDisplay(value, allowDecimals)}
          onFocus={handleFocus}
          onChange={handleChange}
          onBlur={handleBlur}
          placeholder="0"
          step={step}
          className={`w-full rounded-xl border border-[#DCE3EE] bg-white px-3.5 py-2.5 pr-16 text-[14px] font-semibold text-[#0F2342] tabular-nums transition-all outline-none placeholder:text-[#94A3B8] hover:border-[#B6C4D9] focus:ring-4 ${focusRing}`}
        />
        {suffix && (
          <span className="pointer-events-none absolute right-3 rounded-md bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-semibold text-[#475569]">
            {suffix}
          </span>
        )}
      </div>
    </div>
  )
}
