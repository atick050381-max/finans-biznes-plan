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
      ? 'focus:border-[#006C4A] focus:ring-[#006C4A]/15'
      : 'focus:border-[#0F2544] focus:ring-[#0F2544]/15'

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-[13px] font-semibold text-[#191C1E]">
          {label}
        </label>
        {hint && <span className="text-[11px] text-[#44474E] truncate">{hint}</span>}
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
          className={`w-full rounded-xl border border-[#C4C6CF] bg-white px-3.5 py-2.5 pr-16 font-mono text-[14px] font-medium text-[#0F2544] tabular-nums transition-colors duration-150 outline-none placeholder:text-[#74777E] hover:border-[#74777E] focus:ring-2 ${focusRing}`}
        />
        {suffix && (
          <span className="pointer-events-none absolute right-2.5 rounded-md bg-[#F2F4F6] px-2 py-0.5 font-mono text-[11px] font-medium text-[#44474E]">
            {suffix}
          </span>
        )}
      </div>
    </div>
  )
}
