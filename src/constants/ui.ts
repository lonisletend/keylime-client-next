export type BadgeTone = 'emerald' | 'blue' | 'amber' | 'rose' | 'slate'

export interface StatusMeta {
  label: string
  tone: BadgeTone
}

export const CHINESE_CALENDAR_LOCALE = {
  locale: 'zh-CN',
  weekStartsOn: 0 as const,
}

export const BADGE_TONE_CLASSES: Record<BadgeTone, string> = {
  emerald:
    'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
  blue:
    'bg-blue-50 text-blue-700 border-blue-200/80 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30',
  amber:
    'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  rose:
    'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
  slate:
    'bg-slate-100 text-slate-600 border-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
}

export const BADGE_DOT_CLASSES: Record<BadgeTone, string> = {
  emerald: 'bg-emerald-500',
  blue: 'bg-blue-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
  slate: 'bg-slate-400',
}

const CATEGORY_DOT_PALETTE = [
  'bg-emerald-500',
  'bg-blue-500',
  'bg-violet-500',
  'bg-amber-500',
  'bg-rose-500',
  'bg-cyan-500',
]

export function getCategoryDotClass(categoryId?: number | null): string {
  if (!categoryId || !Number.isFinite(categoryId)) return 'bg-slate-400'
  const index = Math.abs(Math.floor(categoryId) - 1) % CATEGORY_DOT_PALETTE.length
  return CATEGORY_DOT_PALETTE[index]
}

export function getTaskStatusMeta(status?: string | number): StatusMeta {
  switch (Number(status)) {
    case 1:
    case 5:
      return { label: '已完成', tone: 'emerald' }
    case 2:
      return { label: '日程中', tone: 'blue' }
    case 0:
      return { label: '未完成', tone: 'amber' }
    default:
      return { label: '未知状态', tone: 'slate' }
  }
}

export function getPlanStatusMeta(status?: string | number, fallbackName?: string): StatusMeta {
  switch (Number(status)) {
    case 5:
      return { label: fallbackName || '进行中', tone: 'blue' }
    case 0:
      return { label: fallbackName || '未开始', tone: 'amber' }
    case 15:
      return { label: fallbackName || '已完成', tone: 'emerald' }
    case 50:
      return { label: fallbackName || '已归档', tone: 'slate' }
    default:
      return { label: fallbackName || '未知', tone: 'slate' }
  }
}

export function getPriorityMeta(priority?: number | null): StatusMeta {
  if (priority === 0) return { label: 'P0', tone: 'rose' }
  if (priority === 1) return { label: 'P1', tone: 'amber' }
  return {
    label: priority !== null && priority !== undefined ? `P${priority}` : 'P2',
    tone: 'slate',
  }
}
