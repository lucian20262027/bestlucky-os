'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  Download,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { downloadOfflineFlashcardPack } from '@/lib/offline-export';
import { ROLE_LIST } from '@/lib/roles';
import { SELF_INTRO_COURSE_META } from '@/lib/seed-courses';
import { CourseTrackId } from '@/lib/types';

function plural(n: number, singular: string, pluralForm?: string): string {
  return `${n} ${n === 1 ? singular : (pluralForm ?? `${singular}s`)}`;
}

export default function CoursesDirectoryPage() {
  const router = useRouter();
  const { state, createCourse, deleteCourse, updateCourseNav } = useApp();

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newBadge, setNewBadge] = useState('Custom');
  const [newSubtitle, setNewSubtitle] = useState('');

  const { orderedRoles, hiddenCount } = useMemo(() => {
    const builtInIds = new Set<string>([
      ...ROLE_LIST.map((r) => r.id),
      SELF_INTRO_COURSE_META.id,
    ]);

    const customCourses = Object.entries(state.courses)
      .filter(([id]) => !builtInIds.has(id))
      .map(([id, c]) => ({
        id: id as CourseTrackId,
        shortLabel: c.editionBadge || 'Custom',
        label: c.heroTitle || 'Custom Course',
        tagline: c.heroSubtitle || 'Custom curriculum track',
        accentHex: '#6E32F5',
      }));

    const all = [
      ...ROLE_LIST.map((r) => ({
        id: r.id as CourseTrackId,
        shortLabel: r.shortLabel,
        label: r.label,
        tagline: r.tagline,
        accentHex: r.accentHex,
      })),
      {
        id: SELF_INTRO_COURSE_META.id as CourseTrackId,
        shortLabel: SELF_INTRO_COURSE_META.shortLabel,
        label: SELF_INTRO_COURSE_META.label,
        tagline: SELF_INTRO_COURSE_META.tagline,
        accentHex: '#6E32F5',
      },
      ...customCourses,
    ];

    const savedOrder = state.courseNavOrder ?? [];
    const hiddenSet = new Set(state.hiddenCourseTracks ?? []);

    const visible = [...all]
      .filter((entry) => !hiddenSet.has(entry.id))
      .sort((a, b) => {
        const ia = savedOrder.indexOf(a.id);
        const ib = savedOrder.indexOf(b.id);
        if (ia === -1 && ib === -1) return 0;
        if (ia === -1) return 1;
        if (ib === -1) return -1;
        return ia - ib;
      });

    return { orderedRoles: visible, hiddenCount: hiddenSet.size };
  }, [state.courses, state.courseNavOrder, state.hiddenCourseTracks]);

  const handleCreateCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const created = createCourse({
      title: newTitle.trim(),
      badge: newBadge.trim() || 'Custom',
      subtitle: newSubtitle.trim() || undefined,
    });
    setNewTitle('');
    setNewBadge('Custom');
    setNewSubtitle('');
    setAddModalOpen(false);
    router.push(`/courses/${created.role}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E4F0] bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#6E32F5]">
            <Sparkles className="h-3.5 w-3.5" />
            Personal Curriculum
          </div>
          <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[#111118] sm:text-3xl">
            Interview Courses &amp; Structured Guides
          </h1>
          <p className="mt-1 text-sm text-[#525260]">
            Structured modules and sub-sections across all tracks. Add new courses, remove tracks
            you don&apos;t need, or customize lessons inside any course.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {hiddenCount > 0 && (
            <button
              type="button"
              data-testid="restore-hidden-courses-btn"
              onClick={() => updateCourseNav(state.courseNavOrder ?? [], [])}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4C5FD] bg-[#F5F3FF] px-3.5 py-2 text-xs font-semibold text-[#5E1FE5] transition hover:bg-[#EBE5FF]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restore Hidden ({hiddenCount})
            </button>
          )}
          <button
            type="button"
            data-testid="export-offline-pack-btn"
            onClick={downloadOfflineFlashcardPack}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#ECECF2] bg-white px-3.5 py-2 text-xs font-semibold text-[#111118] transition hover:border-[#6E32F5] hover:text-[#6E32F5]"
          >
            <Download className="h-3.5 w-3.5 text-[#6E32F5]" />
            Offline Study Pack
          </button>
          <button
            type="button"
            data-testid="add-course-btn"
            onClick={() => setAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#6E32F5] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5B24D6]"
          >
            <Plus className="h-4 w-4" />
            Add Course
          </button>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {orderedRoles.map((role, idx) => {
          const course = state.courses[role.id];
          let totalLessons = 0;
          let videoCount = 0;
          let doneCount = 0;
          course?.modules.forEach((m) =>
            m.subSections.forEach((s) =>
              s.lessons.forEach((l) => {
                totalLessons++;
                if (l.kind === 'video' || l.videoUrl || l.localMediaId) videoCount++;
                if (l.completed) doneCount++;
              })
            )
          );
          const pct = totalLessons > 0 ? Math.round((doneCount / totalLessons) * 100) : 0;
          const isLead = idx === 0;

          return (
            <div
              key={role.id}
              data-testid={`course-card-${role.id}`}
              className="flex flex-col justify-between rounded-2xl border border-[#ECECF2] bg-white p-6 shadow-2xs transition hover:border-[#D4C5FD]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-[#ECECF2] bg-[#FAFAFC] px-2.5 py-0.5 text-[11px] font-semibold text-[#111118]">
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: role.accentHex }}
                    />
                    {course?.editionBadge || role.shortLabel}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#6B7280]">{pct}%</span>
                    <button
                      type="button"
                      data-testid={`delete-course-btn-${role.id}`}
                      onClick={() => deleteCourse(role.id)}
                      title="Remove course"
                      className="rounded-lg p-1 text-[#98A2B3] transition hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <h2 className="mt-3 text-lg font-semibold tracking-tight text-[#111118]">
                  {course?.heroTitle || role.label}
                </h2>
                <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-[#525260]">
                  {course?.heroSubtitle || role.tagline}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-[#848494]">
                  <span className="inline-flex items-center gap-1">
                    <BookOpen className="h-3.5 w-3.5" />
                    {plural(course?.modules.length ?? 1, 'module')} ·{' '}
                    {plural(totalLessons, 'lesson')}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Video className="h-3.5 w-3.5" />
                    {plural(videoCount, 'video')}
                  </span>
                </div>
              </div>

              <div className="mt-5 space-y-3 border-t border-[#F0F0F5] pt-4">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFEFF5]">
                  <div
                    className="h-full rounded-full bg-[#6E32F5] transition-all"
                    style={{ width: `${Math.max(4, pct)}%` }}
                  />
                </div>

                <Link
                  href={`/courses/${role.id}`}
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    isLead
                      ? 'bg-[#111118] text-white hover:bg-[#6E32F5]'
                      : 'border border-[#E5E7EB] bg-[#FAFAFC] text-[#111118] hover:border-[#6E32F5] hover:bg-[#6E32F5] hover:text-white'
                  }`}
                >
                  <span>{pct > 0 ? 'Continue learning' : 'Start course'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Course Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAddModalOpen(false);
          }}
        >
          <form
            onSubmit={handleCreateCourse}
            className="w-full max-w-md space-y-4 rounded-2xl border border-[#DCE0EA] bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#ECEEF4] pb-3">
              <div>
                <h2 className="text-base font-bold text-[#111118]">Add New Course</h2>
                <p className="text-xs text-[#667085]">
                  Create a custom course track and start adding HTML guides &amp; videos.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="rounded-lg p-1 text-[#667085] hover:bg-[#F3F4F8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#344054]">
                Course Title *
              </label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g., AI Agent Engineering & Evals"
                className="w-full rounded-xl border border-[#C5CBD9] bg-white px-3 py-2 text-xs text-[#111118] focus:border-[#6E32F5] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#344054]">
                Badge / Short Tag
              </label>
              <input
                type="text"
                value={newBadge}
                onChange={(e) => setNewBadge(e.target.value)}
                placeholder="e.g., AI Agents"
                className="w-full rounded-xl border border-[#C5CBD9] bg-white px-3 py-2 text-xs text-[#111118] focus:border-[#6E32F5] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#344054]">
                Description (optional)
              </label>
              <textarea
                rows={3}
                value={newSubtitle}
                onChange={(e) => setNewSubtitle(e.target.value)}
                placeholder="What does this course cover?"
                className="w-full rounded-xl border border-[#C5CBD9] bg-white px-3 py-2 text-xs text-[#111118] focus:border-[#6E32F5] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="rounded-xl border border-[#C5CBD9] bg-white px-4 py-2 text-xs font-medium text-[#475467]"
              >
                Cancel
              </button>
              <button
                type="submit"
                data-testid="submit-create-course-btn"
                className="rounded-xl bg-[#6E32F5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5B24D6]"
              >
                Create &amp; Open
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
