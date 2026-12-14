/**
 * Evidence-based quality score — pure.
 * Stage 2: actionable issues with paths.
 */
import type {
  Project,
  QualityIssue,
  QualityLevel,
  QualityReport,
  TestReport,
} from './types'
import { QA_KEYS } from './types'

const LEVEL_LABELS: Record<QualityLevel, { fa: string; en: string }> = {
  blocked: {
    fa: 'انتشار مسدود (مورد بحرانی)',
    en: 'Publish blocked (critical issues)',
  },
  needs_work: {
    fa: 'نیاز به کار بیشتر',
    en: 'Needs more work',
  },
  almost: {
    fa: 'نزدیک به آمادگی',
    en: 'Almost ready',
  },
  ready: {
    fa: 'آماده انتشار (با بررسی نهایی)',
    en: 'Ready to publish (final review)',
  },
}

/** Critical check ids that can block publish */
const CRITICAL_IDS = new Set([
  'noSecrets',
  'hasIndex',
  'notEmpty',
  'hasPackageJson',
])

export function buildQualityReport(
  project: Project,
  testReport: TestReport | undefined,
  qaDone: number,
  qaTotal: number = QA_KEYS.length,
): QualityReport {
  const critical: string[] = []
  const warnings: string[] = []
  const strengths: string[] = []
  const issues: QualityIssue[] = []

  const checks = testReport?.checks || []
  const failed = checks.filter(c => !c.ok)
  const passed = checks.filter(c => c.ok)

  for (const c of failed) {
    const isCritical =
      c.severity === 'critical' || CRITICAL_IDS.has(c.id)
    if (isCritical) {
      critical.push(c.id)
      issues.push({
        id: c.id,
        severity: 'critical',
        labelKey: c.labelKey,
        detail: c.detail,
        paths: c.paths || [],
      })
    } else if (c.severity !== 'info') {
      warnings.push(c.id)
      issues.push({
        id: c.id,
        severity: 'warning',
        labelKey: c.labelKey,
        detail: c.detail,
        paths: c.paths || [],
      })
    }
  }
  for (const c of passed) strengths.push(c.id)

  const testScore = checks.length ? (passed.length / checks.length) * 50 : 0
  const qaScore = qaTotal > 0 ? (qaDone / qaTotal) * 25 : 0

  const hasFiles = (project.files || []).some(f => f.kind === 'file')
  const hasSnap = (project.snapshots || []).length > 0
  const processScore =
    (hasFiles ? 10 : 0) +
    (hasSnap ? 10 : 0) +
    (project.stage === 'published' ? 5 : 0)

  let score = Math.round(testScore + qaScore + processScore)
  if (score > 100) score = 100
  if (score < 0) score = 0

  const publishBlocked = critical.length > 0 || score < 40

  let level: QualityLevel = 'needs_work'
  if (publishBlocked) level = 'blocked'
  else if (score >= 80) level = 'ready'
  else if (score >= 60) level = 'almost'
  else level = 'needs_work'

  return {
    score,
    level,
    levelLabelFa: LEVEL_LABELS[level].fa,
    levelLabelEn: LEVEL_LABELS[level].en,
    critical,
    warnings,
    strengths,
    publishBlocked,
    issues,
  }
}
