import type { RecurringTask } from '@/api'

export const WEEKDAY_LABELS = ['', '一', '二', '三', '四', '五', '六', '日']

export const LUNAR_MONTH_LABELS = [
  '',
  '正月',
  '二月',
  '三月',
  '四月',
  '五月',
  '六月',
  '七月',
  '八月',
  '九月',
  '十月',
  '冬月',
  '腊月',
]

export const LUNAR_DAY_LABELS = [
  '',
  '初一',
  '初二',
  '初三',
  '初四',
  '初五',
  '初六',
  '初七',
  '初八',
  '初九',
  '初十',
  '十一',
  '十二',
  '十三',
  '十四',
  '十五',
  '十六',
  '十七',
  '十八',
  '十九',
  '二十',
  '廿一',
  '廿二',
  '廿三',
  '廿四',
  '廿五',
  '廿六',
  '廿七',
  '廿八',
  '廿九',
  '三十',
]

export function getSolarMonthMaxDays(month: number): number {
  if (month === 2) return 29
  if (month === 4 || month === 6 || month === 9 || month === 11) return 30
  return 31
}

export function formatMonthlyDayToken(token: string, isLunar: boolean): string {
  const normalized = token.trim().toUpperCase()
  if (!normalized) return ''
  if (normalized === 'L') return '月末'
  const day = Number(normalized)
  if (!Number.isInteger(day) || day < 1) return ''
  if (isLunar) {
    return LUNAR_DAY_LABELS[day] || `${day}日`
  }
  return `${day}号`
}

export function formatYearlyDateToken(token: string, isLunar: boolean): string {
  const normalized = token.trim().toUpperCase()
  const parts = normalized.split('-')
  if (parts.length !== 2) return ''
  const month = Number(parts[0])
  if (!Number.isInteger(month) || month < 1 || month > 12) return ''
  const dayPart = parts[1].trim()

  if (isLunar) {
    const mLabel = LUNAR_MONTH_LABELS[month] || `${month}月`
    if (dayPart === 'L') return `${mLabel}月末`
    const day = Number(dayPart)
    const dLabel = LUNAR_DAY_LABELS[day] || `${day}日`
    return `${mLabel}${dLabel}`
  }

  if (dayPart === 'L') return `${month}月月末`
  const day = Number(dayPart)
  if (!Number.isInteger(day) || day < 1) return ''
  return `${month}月${day}日`
}

export function formatRecurringSummary(rule: RecurringTask): string {
  const interval = Math.max(1, Number(rule.repeatInterval) || 1)
  const isLunar = Number(rule.calendarType) === 1
  let repeatDesc = ''

  if (rule.repeatType === 1) {
    repeatDesc = interval === 1 ? '每天' : `每${interval}天`
  } else if (rule.repeatType === 2) {
    repeatDesc = rule.workdayMode === 0 ? '工作日(周一至周五)' : '法定工作日(含调休)'
  } else if (rule.repeatType === 3) {
    const days = (rule.repeatDays || '')
      .split(',')
      .map((d) => WEEKDAY_LABELS[Number(d.trim())] || '')
      .filter(Boolean)
      .map((d) => `周${d}`)
      .join('、')
    repeatDesc = interval === 1 ? `每${days}` : `每${interval}周(${days})`
  } else if (rule.repeatType === 4) {
    const parts = (rule.repeatDays || '')
      .split(',')
      .map((t) => formatMonthlyDayToken(t, isLunar))
      .filter(Boolean)
      .join('、')
    const prefix = isLunar ? '农历' : ''
    repeatDesc = interval === 1 ? `${prefix}每月${parts}` : `${prefix}每${interval}月(${parts})`
  } else if (rule.repeatType === 5) {
    const parts = (rule.repeatDays || '')
      .split(',')
      .map((t) => formatYearlyDateToken(t, isLunar))
      .filter(Boolean)
      .join('、')
    const prefix = isLunar ? '农历' : ''
    repeatDesc = interval === 1 ? `${prefix}每年${parts}` : `${prefix}每${interval}年(${parts})`
  }

  const cycleDesc =
    rule.generateCycle === 1
      ? '按天生成'
      : rule.generateCycle === 3
        ? '按月生成'
        : rule.generateCycle === 4
          ? '按年生成'
          : '按周生成'

  const pieces = [repeatDesc]
  if (rule.scheduleTimeOfDay) pieces.push(rule.scheduleTimeOfDay)
  pieces.push(cycleDesc)
  return pieces.filter(Boolean).join(' · ')
}
