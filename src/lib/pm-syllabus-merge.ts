import { CourseLessonItem, CourseModuleSection, CourseSyllabus } from './types';

export interface AcedModuleTemplate {
  id: string;
  title: string;
  description: string;
  aliases?: string[];
  lessons: string[];
}

export const PM_ACED_SYLLABUS_TEMPLATE: AcedModuleTemplate[] = [
  {
    id: 'pm-mod-intro',
    title: 'Product Management Introduction',
    description:
      'Course orientation, how frontier AI labs and FAANG evaluate PMs, question types, leveling, and frameworks.',
    lessons: [
      'Welcome to the PM Course + How to Use It',
      'How the Frontier AI Labs and FAANG Evaluate PMs',
      'Types of PM Interview Questions',
      'Understanding Leveling',
      'PM Interview Framework',
      'Interview Glossary',
    ],
  },
  {
    id: 'pm-mod-strategy',
    title: 'Product Strategy Questions',
    description:
      'Market entry, pricing, growth, go-to-market, tech trends, and strategy rubrics.',
    lessons: [
      'Introduction to Product Strategy',
      'How to Answer Product Strategy Questions',
      'Staying Up to Date with Tech & Product Trends',
      'How to Answer Go-to-Market Questions',
      'How to Answer Pricing Questions',
      'How to Answer Growth Questions',
      'Rubric for Product Strategy Interviews',
      'Mock Interviews & Practice',
    ],
  },
  {
    id: 'pm-mod-sense',
    title: 'Product Sense Questions',
    description:
      'User segmentation, pain points, brainstorming, vibe coding in interviews, favorite product, and rubrics.',
    lessons: [
      'Introduction to Product Sense Questions',
      'How to Answer Product Sense Questions',
      'Deep Dive: User Types',
      'Identifying Pain Points',
      'Brainstorming Product Ideas',
      'How to Vibe Code in an Interview',
      'Rubric for Product Sense Interviews',
      'Favorite Product',
      'Mock Interviews & Practice',
    ],
  },
  {
    id: 'pm-mod-analytical',
    title: 'Analytical / Execution Questions',
    aliases: ['analytical/execution questions', 'execution & analytical questions'],
    description:
      'Metrics definition, root-cause diagnosis, experimentation, and execution trade-offs.',
    lessons: ['Overview', 'Mock Interviews & Practice'],
  },
  {
    id: 'pm-mod-leadership',
    title: 'Leadership & Drive Questions',
    description:
      'Cross-functional alignment, conflict resolution, ownership, and executive storytelling.',
    lessons: ['Overview', 'Mock Interviews & Practice'],
  },
  {
    id: 'pm-mod-takehome',
    title: 'Take-Home Assignments',
    description:
      'Structuring product take-home prompts, AI prompt toolkits, going above and beyond, and grading rubrics.',
    lessons: [
      'Introduction to Take-home Assignments',
      'AI Prompt Toolkit for Take-Home Prep',
      'Going Above and Beyond',
      'Rubric for Take-home Assignments',
    ],
  },
  {
    id: 'pm-mod-technical',
    title: 'Technical & AI Questions',
    description:
      'System architecture fluency for PMs, AI/LLM product trade-offs, and technical mock interviews.',
    lessons: ['Overview', 'Mock Interviews & Practice'],
  },
];

function normalizeSyllabusTitle(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s*\/\s*/g, '/')
    .replace(/\s+/g, ' ');
}

function slugifyId(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 48);
}

/**
 * Non-destructively merges missing Aced PM syllabus modules and lesson titles
 * into an existing PM CourseSyllabus. Existing modules, lessons, attached HTML pages,
 * videos, notes, and completion states are preserved untouched.
 */
const PM_ACED_MERGE_CUTOFF_MS = Date.parse('2026-12-03T00:00:00.000Z');

export function mergePmAcedSyllabus(existingPm: CourseSyllabus): {
  merged: CourseSyllabus;
  addedModulesCount: number;
  addedLessonsCount: number;
} {
  const existingMs = existingPm.updatedAt ? Date.parse(existingPm.updatedAt) : NaN;
  if (Number.isFinite(existingMs) && existingMs >= PM_ACED_MERGE_CUTOFF_MS) {
    return {
      merged: existingPm,
      addedModulesCount: 0,
      addedLessonsCount: 0,
    };
  }

  let addedModulesCount = 0;
  let addedLessonsCount = 0;

  const nextModules: CourseModuleSection[] = existingPm.modules.map((mod) => ({
    ...mod,
    subSections: mod.subSections.map((sub) => ({
      ...sub,
      lessons: [...sub.lessons],
    })),
  }));

  for (const tpl of PM_ACED_SYLLABUS_TEMPLATE) {
    const candidateNames = [tpl.title, ...(tpl.aliases ?? [])].map(normalizeSyllabusTitle);
    let targetModule = nextModules.find((m) =>
      candidateNames.includes(normalizeSyllabusTitle(m.title))
    );

    if (!targetModule) {
      addedModulesCount += 1;
      const createdModule: CourseModuleSection = {
        id: tpl.id,
        title: tpl.title,
        description: tpl.description,
        titleStyle: { fontFamily: 'sans', fontSize: 'lg' },
        subSections: [
          {
            id: `${tpl.id}-sub-overview`,
            title: 'Overview',
            titleStyle: { fontFamily: 'sans', fontSize: 'base' },
            lessons: [],
          },
        ],
      };
      nextModules.push(createdModule);
      targetModule = createdModule;
    }

    if (targetModule.subSections.length === 0) {
      targetModule.subSections.push({
        id: `${targetModule.id}-sub-overview`,
        title: 'Overview',
        titleStyle: { fontFamily: 'sans', fontSize: 'base' },
        lessons: [],
      });
    }

    const existingTitlesInModule = new Set<string>();
    for (const sub of targetModule.subSections) {
      for (const lesson of sub.lessons) {
        existingTitlesInModule.add(normalizeSyllabusTitle(lesson.title));
      }
    }

    const targetSub = targetModule.subSections[0];
    for (const lessonTitle of tpl.lessons) {
      const normalized = normalizeSyllabusTitle(lessonTitle);
      if (existingTitlesInModule.has(normalized)) {
        continue;
      }
      existingTitlesInModule.add(normalized);
      addedLessonsCount += 1;
      const newLesson: CourseLessonItem = {
        id: `${tpl.id}-${slugifyId(lessonTitle)}`,
        title: lessonTitle,
        kind: 'lesson',
        published: true,
      };
      targetSub.lessons.push(newLesson);
    }
  }

  if (addedModulesCount === 0 && addedLessonsCount === 0) {
    return {
      merged: existingPm,
      addedModulesCount: 0,
      addedLessonsCount: 0,
    };
  }

  return {
    merged: {
      ...existingPm,
      modules: nextModules,
      updatedAt: new Date().toISOString(),
    },
    addedModulesCount,
    addedLessonsCount,
  };
}
