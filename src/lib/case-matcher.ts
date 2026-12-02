import { CANONICAL_CASES, CanonicalCase } from './case-catalog';
import { InterviewQuestion, RoleTrack } from './types';

export interface CaseQuickMatchResult {
  primary: CanonicalCase;
  backup: CanonicalCase;
  whyItFits: string;
  antiCollisionWarning?: string;
  howToAnswer: {
    intent: string;
    opening: string;
    guardrail: string;
  };
}

// Explicit high-precision overrides for known question IDs or exact signal patterns
const EXPLICIT_ID_MAP: Record<string, { primaryId: string; backupId: string; intent: string }> = {
  'pm-ab-testing': {
    primaryId: 'seller-onboarding',
    backupId: 'brazil-ctr',
    intent: 'Tests A/B rigor (North Star, counter-metrics, ITT, SRM, and preventing false positives).',
  },
  'pm-metrics-drop': {
    primaryId: 'brazil-ctr',
    backupId: 'mas-drop',
    intent: 'Tests structured root-cause diagnosis when a core metric drops unexpectedly.',
  },
  'fde-intro-yourself': {
    primaryId: 'bomie-os',
    backupId: 'labubu',
    intent: 'Tests 60–90s executive positioning connecting 0→1 AI execution with enterprise scale.',
  },
};

function scoreCase(text: string, c: CanonicalCase, role?: RoleTrack | 'all'): number {
  const lower = text.toLowerCase();
  let score = 0;

  if (role && role !== 'all' && c.roles.includes(role)) {
    score += 3;
  }

  for (const kw of c.keywords) {
    const k = kw.toLowerCase();
    if (lower.includes(k)) {
      // Multi-word exact phrases get higher weight
      score += k.includes(' ') ? 8 : 4;
    }
  }

  // Boost if title words appear
  const titleWords = c.shortTitle.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3);
  for (const w of titleWords) {
    if (lower.includes(w)) score += 3;
  }

  return score;
}

function inferIntent(text: string, primary: CanonicalCase): string {
  const t = text.toLowerCase();
  if (t.includes('disagree') && t.includes('commit')) {
    return 'Tests whether you can drop your backup plan and make the chosen path win after losing a debate.';
  }
  if (t.includes('vp') || t.includes('manager') || t.includes('backbone') || t.includes('push back')) {
    return 'Tests Have Backbone: quantifying business/platform risk and offering a viable Option B instead of just saying no.';
  }
  if (t.includes('fail') || t.includes('mistake') || t.includes('wrong')) {
    return 'Tests ego-free ownership, diagnosing the flawed assumption (not blaming Eng), and instituting a pre-launch gate.';
  }
  if (t.includes('eval') || t.includes('hallucinat') || t.includes('rag') || t.includes('safety')) {
    return 'Tests applied AI judgment: grounding, confidence thresholds, write-permission boundaries, and online-vs-offline evals.';
  }
  if (t.includes('latency') || t.includes('scale') || t.includes('p95') || t.includes('architecture')) {
    return 'Tests system-design trade-offs under hard latency/cost SLAs and graceful degradation under stress.';
  }
  if (t.includes('metric') || t.includes('north star') || t.includes('a/b') || t.includes('drop') || t.includes('roi')) {
    return 'Tests metric hierarchy (North Star + counter-metric), causal incrementality, and root-cause segmentation.';
  }
  if (t.includes('deploy') || t.includes('enterprise') || t.includes('pilot') || t.includes('fde') || t.includes('fdpm')) {
    return 'Tests Pilot-to-Production rigor: separating agent reliability from deployment-path productization.';
  }
  if (t.includes('zero') || t.includes('resource') || t.includes('budget') || t.includes('scrappy')) {
    return 'Tests Bias for Action and scrappy execution when engineering headcount and budget are zero.';
  }
  if (t.includes('conflict') || t.includes('stakeholder') || t.includes('align') || t.includes('influence')) {
    return 'Tests influence without authority: reframing competing KPIs around shared customer truth and structural cost.';
  }
  return `Tests L7 ownership and structured trade-offs—anchored best by ${primary.shortTitle}.`;
}

export function matchCasesForPrompt(
  promptText: string,
  role?: RoleTrack | 'all',
  questionId?: string
): CaseQuickMatchResult {
  const explicit = questionId ? EXPLICIT_ID_MAP[questionId] : undefined;
  if (explicit) {
    const primary = CANONICAL_CASES.find((c) => c.id === explicit.primaryId) ?? CANONICAL_CASES[0];
    const backup = CANONICAL_CASES.find((c) => c.id === explicit.backupId) ?? CANONICAL_CASES[1];
    return {
      primary,
      backup,
      whyItFits: `Matches core signal: ${primary.headlineMetric}.`,
      howToAnswer: {
        intent: explicit.intent,
        opening: primary.openingHook,
        guardrail: primary.guardrail,
      },
    };
  }

  const ranked = [...CANONICAL_CASES]
    .map((c) => ({ c, score: scoreCase(promptText, c, role) }))
    .sort((a, b) => b.score - a.score);

  const primary = ranked[0].c;
  // Prefer a backup that is NOT in the same antiCollisionGroup
  const backupEntry =
    ranked.find(
      (r) =>
        r.c.id !== primary.id &&
        (!primary.antiCollisionGroup || r.c.antiCollisionGroup !== primary.antiCollisionGroup)
    ) ?? ranked[1];
  const backup = backupEntry.c;

  const antiCollisionWarning = primary.antiCollisionGroup
    ? `同源防撞提醒：本故事属于「${primary.antiCollisionGroup}」同源组，同一场面试仅可使用一次。`
    : undefined;

  return {
    primary,
    backup,
    whyItFits:
      ranked[0].score > 3
        ? `High-signal match on ${primary.shortTitle} (${primary.headlineMetric}).`
        : `Best L7 role-fit match for ${role && role !== 'all' ? role.toUpperCase() : 'general'} track (${primary.headlineMetric}).`,
    antiCollisionWarning,
    howToAnswer: {
      intent: inferIntent(promptText, primary),
      opening: primary.openingHook,
      guardrail: primary.guardrail,
    },
  };
}

export function matchCasesForQuestion(q: InterviewQuestion): CaseQuickMatchResult {
  const combinedText = `${q.title} ${q.prompt} ${(q.tags ?? []).join(' ')} ${q.category ?? ''}`;
  return matchCasesForPrompt(combinedText, q.role, q.id);
}
