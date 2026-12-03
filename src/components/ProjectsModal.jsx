import { useState } from 'react'
import {
  X,
  FolderKanban,
  Plus,
  Trash2,
  History,
  RotateCcw,
  BookmarkPlus,
  CheckCircle2,
  AlertTriangle,
  Loader2,
} from 'lucide-react'
import { formatMoney, formatPercent } from '../utils/finance'
import { useI18n } from '../i18n'

export default function ProjectsModal({
  open,
  onClose,
  projects,
  activeProjectId,
  snapshots,
  busy,
  onSelectProject,
  onCreateProject,
  onDeleteProject,
  onSaveSnapshot,
  onRestoreSnapshot,
  onDeleteSnapshot,
}) {
  const { t, locale } = useI18n()
  const [newName, setNewName] = useState('')
  const [snapshotLabel, setSnapshotLabel] = useState('')

  if (!open) return null

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!newName.trim()) return
    await onCreateProject(newName.trim())
    setNewName('')
  }

  const handleSaveSnap = async (e) => {
    e.preventDefault()
    await onSaveSnapshot(snapshotLabel.trim())
    setSnapshotLabel('')
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#081529]/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={t.proj.dialogLabel}
    >
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#DCE3EE] bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between bg-[#0F2342] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0D9468]">
              <FolderKanban className="h-4 w-4 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-bold">{t.proj.title}</h2>
              <p className="text-[11px] text-[#94A3B8]">{t.proj.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#94A3B8] transition hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label={t.auth.close}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 grid-cols-1 divide-y divide-[#E2E8F0] overflow-y-auto md:grid-cols-12 md:divide-x md:divide-y-0">
          {/* Left: Saved Projects List */}
          <div className="flex flex-col p-5 md:col-span-7">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#475569]">
                {t.proj.myProjects(projects.length)}
              </h3>
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0D9468]" />}
            </div>

            <form onSubmit={handleCreate} className="mb-4 flex gap-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder={t.proj.newPlaceholder}
                className="flex-1 rounded-xl border border-[#DCE3EE] px-3 py-2 text-xs text-[#0F2342] outline-none focus:border-[#0D9468] focus:ring-4 focus:ring-[#0D9468]/15"
              />
              <button
                type="submit"
                disabled={busy || !newName.trim()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#0D9468] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#059669] disabled:opacity-50 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{t.proj.addBtn}</span>
              </button>
            </form>

            <div className="fin-scroll space-y-2.5 overflow-y-auto pr-1">
              {projects.map((p) => {
                const isActive = p.id === activeProjectId
                return (
                  <div
                    key={p.id}
                    className={`rounded-xl border p-3.5 transition ${
                      isActive
                        ? 'border-[#0D9468] bg-[#ECFDF5]/60 shadow-2xs'
                        : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectProject(p.id)}
                        className="flex-1 text-left cursor-pointer"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-[#0F2342]">{p.name}</span>
                          <span className="rounded-md bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-bold text-[#475569]">
                            {p.currency}
                          </span>
                          {isActive && (
                            <span className="rounded-full bg-[#0D9468] px-2 py-0.5 text-[10px] font-bold text-white">
                              {t.proj.activeTag}
                            </span>
                          )}
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#64748B] tabular-nums">
                          <span>
                            {t.proj.netProfitLabel}{' '}
                            <strong className="text-[#059669]">
                              {formatMoney(p.summary?.monthlyNetProfit || 0, p.currency, locale)}
                            </strong>
                          </span>
                          <span>
                            ROI: <strong className="text-[#0F2342]">{formatPercent(p.summary?.roiPercent)}</strong>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            {p.summary?.isBalanced ? (
                              <>
                                <CheckCircle2 className="h-3 w-3 text-[#059669]" /> {t.proj.balanced}
                              </>
                            ) : (
                              <>
                                <AlertTriangle className="h-3 w-3 text-[#DC2626]" /> {t.proj.unbalanced}
                              </>
                            )}
                          </span>
                        </div>
                      </button>

                      {projects.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onDeleteProject(p.id)}
                          disabled={busy}
                          className="rounded-lg p-1.5 text-[#94A3B8] transition hover:bg-[#FEF2F2] hover:text-[#DC2626] cursor-pointer"
                          title={t.proj.deleteProjectTitle}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Right: Snapshots History for Active Project */}
          <div className="flex flex-col bg-[#F8FAFC] p-5 md:col-span-5">
            <div className="mb-3 flex items-center gap-1.5">
              <History className="h-4 w-4 text-[#0F2342]" />
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#475569]">
                {t.proj.historyTitle(snapshots.length)}
              </h3>
            </div>

            <form onSubmit={handleSaveSnap} className="mb-4 space-y-2">
              <input
                type="text"
                value={snapshotLabel}
                onChange={(e) => setSnapshotLabel(e.target.value)}
                placeholder={t.proj.snapshotPlaceholder}
                className="w-full rounded-xl border border-[#DCE3EE] bg-white px-3 py-2 text-xs text-[#0F2342] outline-none focus:border-[#0D9468]"
              />
              <button
                type="submit"
                disabled={busy || !activeProjectId}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0F2342] py-2 text-xs font-bold text-white transition hover:bg-[#17345E] disabled:opacity-50 cursor-pointer"
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
                <span>{t.proj.saveCurrentBtn}</span>
              </button>
            </form>

            {snapshots.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white px-4 py-8 text-center text-xs text-[#64748B]">
                {t.proj.noSnapshots}
              </div>
            ) : (
              <div className="fin-scroll space-y-2.5 overflow-y-auto pr-1">
                {snapshots.map((snap) => (
                  <div
                    key={snap.id}
                    className="rounded-xl border border-[#E2E8F0] bg-white p-3 text-xs shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-[#0F2342]">{snap.label}</div>
                        <div className="mt-0.5 text-[10px] text-[#94A3B8] tabular-nums">
                          {snap.createdAt} · {snap.currency}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onRestoreSnapshot(snap.id)}
                          disabled={busy}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#EFF6FF] px-2 py-1 text-[11px] font-bold text-[#17345E] transition hover:bg-[#DBEAFE] cursor-pointer"
                          title={t.proj.restoreTitle}
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>{t.proj.restoreBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSnapshot(snap.id)}
                          disabled={busy}
                          className="rounded-lg p-1 text-[#94A3B8] hover:bg-[#FEF2F2] hover:text-[#DC2626] cursor-pointer"
                          title={t.proj.deleteTitle}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-3 border-t border-[#F1F5F9] pt-2 text-[11px] text-[#64748B] tabular-nums">
                      <span>
                        {t.proj.profitShort}{' '}
                        <strong className="text-[#059669]">
                          {formatMoney(snap.summary?.monthlyNetProfit || 0, snap.currency, locale)}
                        </strong>
                      </span>
                      <span>
                        ROI: <strong className="text-[#0F2342]">{formatPercent(snap.summary?.roiPercent)}</strong>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
