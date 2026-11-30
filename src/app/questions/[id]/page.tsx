'use client';

import React, { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  ExternalLink,
  Film,
  Loader2,
  Mic,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { QuestionModal } from '@/components/QuestionModal';
import { RichAnswerEditor } from '@/components/RichAnswerEditor';
import { TypographyPicker } from '@/components/TypographyPicker';
import { VideoPlayer } from '@/components/VideoPlayer';
import { VoiceCoachPanel } from '@/components/VoiceCoachPanel';
import { requestInterviewerTurn } from '@/lib/ai-client';
import { getQuestionById, getQuestionStatus, roleBadgeClasses } from '@/lib/helpers';
import { saveLocalMedia } from '@/lib/media-db';
import { ROLES_BY_ID, ROUND_LABELS } from '@/lib/roles';
import {
  DEFAULT_BODY_STYLE,
  DEFAULT_HERO_STYLE,
  DEFAULT_SUBSECTION_STYLE,
  getTypographyClasses,
  getTypographyStyle,
} from '@/lib/typography';
import {
  CustomAnswerBlock,
  QuestionStatus,
  QuestionUserNotes,
} from '@/lib/types';

function estimateSpeakingTime(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const cjkChars = (text.match(/[\u4e00-\u9fff]/g) ?? []).length;
  const totalUnits = words + cjkChars * 0.5;
  if (totalUnits === 0) return '0s';
  const secs = Math.round((totalUnits / 135) * 60);
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return m > 0 ? `~${m}m ${s}s` : `~${s}s`;
}

function QuestionStudyContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = typeof params?.id === 'string' ? decodeURIComponent(params.id) : '';

  const {
    state,
    mounted,
    updateQuestionNotes,
    updateCustomQuestion,
    deleteCustomQuestion,
    setQuestionProgress,
  } = useApp();

  const question = useMemo(() => getQuestionById(state, id), [state, id]);
  const [editingPrompt, setEditingPrompt] = useState(false);
  const [activeTab, setActiveTab] = useState<'model' | 'my' | 'pitch' | 'notes'>('model');
  const [sidebarTab, setSidebarTab] = useState<'framework' | 'stories' | 'probes'>('framework');

  const [showVideoAttach, setShowVideoAttach] = useState(false);
  const [showVoiceCoach, setShowVoiceCoach] = useState(false);
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [uploadingVideo, setUploadingVideo] = useState(false);

  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);
  const [uploadingBlockId, setUploadingBlockId] = useState<string | null>(null);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});
  const [autoSaveLabel, setAutoSaveLabel] = useState<'Saved' | 'Auto-saved'>('Auto-saved');

  if (!mounted) {
    return (
      <div className="flex h-[65vh] items-center justify-center text-sm text-[#848494]">
        Loading Question Studio...
      </div>
    );
  }

  if (!question) {
    return (
      <div className="mx-auto max-w-xl py-16 text-center">
        <h1 className="text-lg font-semibold text-[#111118]">Question Not Found</h1>
        <p className="mt-2 text-sm text-[#525260]">
          This question ID was not found in your bank.
        </p>
        <Link
          href="/questions"
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#6E32F5] px-4 py-2 text-xs font-semibold text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Question Bank
        </Link>
      </div>
    );
  }

  const roleCfg = ROLES_BY_ID[question.role];
  const status = getQuestionStatus(state, question.id);
  const notes: QuestionUserNotes = state.questionNotes[question.id] ?? {
    myAnswer: '',
    modelAnswer: question.modelAnswer ?? '',
    pitch60s: '',
    personalNotes: '',
    videoUrl: question.videoUrl ?? '',
    localMediaId: question.localMediaId,
    sourceUrl: question.sourceUrl,
    updatedAt: '',
  };

  const displayTitle = notes.customTitle?.trim() || question.title;
  const displayPrompt = notes.customPrompt?.trim() || question.prompt;
  const titleStyle = notes.titleStyle ?? DEFAULT_HERO_STYLE;
  const answerStyle = notes.answerStyle ?? DEFAULT_BODY_STYLE;
  const customBlocks = notes.customBlocks ?? [];
  const hasVideo = Boolean(notes.videoUrl || notes.localMediaId);
  const linkedStoryIds = notes.linkedStoryIds ?? [];

  const markAutoSaved = (patch: Partial<QuestionUserNotes>) => {
    updateQuestionNotes(question.id, patch);
    setAutoSaveLabel('Saved');
    window.setTimeout(() => setAutoSaveLabel('Auto-saved'), 1500);
  };

  const handleUploadLocalVideo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingVideo(true);
    try {
      const saved = await saveLocalMedia(file);
      updateQuestionNotes(question.id, {
        localMediaId: saved.id,
        localMediaName: saved.name,
        ...(saved.cloudUrl ? { videoUrl: saved.cloudUrl } : {}),
      });
      setShowVideoAttach(false);
    } finally {
      setUploadingVideo(false);
      e.target.value = '';
    }
  };

  const handleSaveVideoUrl = (e: React.FormEvent) => {
    e.preventDefault();
    updateQuestionNotes(question.id, { videoUrl: videoUrlInput.trim() });
    setShowVideoAttach(false);
  };

  const handleAddCustomBlock = (kind: CustomAnswerBlock['kind']) => {
    const labelMap: Record<CustomAnswerBlock['kind'], string> = {
      qa: 'Follow-Up Sub-Question',
      text: 'Key Takeaway / Written Note',
      video: 'Video Walkthrough',
    };
    const newId = `blk-${Date.now()}`;
    const newBlock: CustomAnswerBlock = {
      id: newId,
      kind,
      heading: labelMap[kind],
      body: '',
      videoUrl: '',
      headingStyle: DEFAULT_SUBSECTION_STYLE,
      bodyStyle: DEFAULT_BODY_STYLE,
      published: true,
      updatedAt: new Date().toISOString(),
    };
    updateQuestionNotes(question.id, {
      customBlocks: [...customBlocks, newBlock],
    });
    setEditingBlockId(newId);
  };

  const updateBlock = (blockId: string, patch: Partial<CustomAnswerBlock>) => {
    updateQuestionNotes(question.id, {
      customBlocks: customBlocks.map((b) =>
        b.id === blockId
          ? { ...b, ...patch, updatedAt: new Date().toISOString() }
          : b
      ),
    });
  };

  const moveBlock = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= customBlocks.length) return;
    const copy = [...customBlocks];
    const [picked] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, picked);
    updateQuestionNotes(question.id, { customBlocks: copy });
  };

  const handleUploadBlockVideo = async (
    blockId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBlockId(blockId);
    try {
      const saved = await saveLocalMedia(file);
      updateBlock(blockId, {
        localMediaId: saved.id,
        localMediaName: saved.name,
        ...(saved.cloudUrl ? { videoUrl: saved.cloudUrl } : {}),
      });
    } finally {
      setUploadingBlockId(null);
      e.target.value = '';
    }
  };

  const handleGenerateModelAnswer = async () => {
    if (generatingAi) return;
    setGeneratingAi(true);
    try {
      if (state.aiSettings.geminiApiKey.trim()) {
        const res = await requestInterviewerTurn(
          {
            question,
            persona: 'coach',
            messages: [
              {
                id: 'gen-req',
                sender: 'candidate',
                text: `Please write a crisp Strong Hire model answer outline covering all steps (${question.frameworkSteps.join(' | ')}) and key metrics/trade-offs for this ${roleCfg.shortLabel} prompt.`,
                timestamp: new Date().toISOString(),
              },
            ],
            scratchpad: notes.myAnswer || notes.personalNotes,
            diagramSummary: '',
          },
          state.aiSettings
        );
        const generated = `### Strong Hire Model Answer (${roleCfg.shortLabel})\n${res.data.reply}\n\n**Key Signals Covered:**\n${question.strongHireSignals.map((s) => `- ${s}`).join('\n')}`;
        updateQuestionNotes(question.id, { modelAnswer: generated, modelAnswerHtml: '' });
      } else {
        const template = `### Strong Hire Reference Structure (${roleCfg.shortLabel} · ${ROUND_LABELS[question.round].en})

**1. Upfront Scope & Constraints (First 30s)**
- ${question.frameworkSteps[0] ?? 'Clarify buyer, hard SLA, security boundary, and timeline.'}

**2. Core Architecture / Execution Plan**
${question.frameworkSteps.slice(1).map((st, idx) => `- **Step ${idx + 2}**: ${st}`).join('\n')}

**3. High-Signal Metrics & Guardrails**
${question.strongHireSignals.map((s) => `- ✓ ${s}`).join('\n')}

**4. Red Flags Avoided**
${question.redFlags.map((r) => `- Avoid: ${r}`).join('\n')}`;
        updateQuestionNotes(question.id, { modelAnswer: template, modelAnswerHtml: '' });
      }
      setActiveTab('model');
    } finally {
      setGeneratingAi(false);
    }
  };

  const handleDeleteCustom = () => {
    if (
      typeof window !== 'undefined' &&
      !window.confirm(`Delete custom question "${displayTitle}"?`)
    ) {
      return;
    }
    deleteCustomQuestion(question.id);
    router.push('/questions');
  };

  const activeSpeakingText =
    activeTab === 'model'
      ? notes.modelAnswer
      : activeTab === 'my'
        ? notes.myAnswer
        : activeTab === 'pitch'
          ? notes.pitch60s
          : notes.personalNotes;

  return (
    <div className="space-y-5">
      {/* Clean Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link
            href="/questions"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#ECECF2] bg-white px-3 py-1.5 text-xs font-medium text-[#525260] hover:text-[#111118]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Questions
          </Link>
          <Link
            href={`/courses/${question.role}`}
            className="inline-flex items-center gap-1 rounded-xl border border-[#ECECF2] bg-white px-3 py-1.5 text-xs font-medium text-[#5D26D9] hover:bg-[#F4EFFF]"
          >
            {roleCfg.shortLabel} Course
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Mastery Status Switcher */}
          <div className="flex rounded-xl border border-[#ECECF2] bg-white p-1">
            {(
              [
                { id: 'unpracticed', label: 'Unpracticed' },
                { id: 'needs_drill', label: 'Needs Drill' },
                { id: 'mastered', label: 'Mastered' },
              ] as { id: QuestionStatus; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  setQuestionProgress(question.id, {
                    status: opt.id,
                    lastPracticedAt: new Date().toISOString(),
                  })
                }
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                  status === opt.id
                    ? opt.id === 'mastered'
                      ? 'bg-emerald-600 text-white'
                      : opt.id === 'needs_drill'
                        ? 'bg-amber-500 text-white'
                        : 'bg-[#111118] text-white'
                    : 'text-[#525260] hover:text-[#111118]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setEditingPrompt((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              editingPrompt
                ? 'border-[#6E32F5] bg-[#F4EFFF] text-[#5D26D9]'
                : 'border-[#ECECF2] bg-white text-[#525260] hover:text-[#111118]'
            }`}
          >
            <Edit3 className="h-3.5 w-3.5" />
            {editingPrompt ? 'Done Prompt' : 'Edit Prompt'}
          </button>

          {question.isCustom && (
            <>
              <button
                type="button"
                onClick={() => setEditModalOpen(true)}
                className="inline-flex items-center gap-1 rounded-xl border border-[#ECECF2] bg-white px-3 py-1.5 text-xs font-medium text-[#111118] hover:bg-[#FAFAFC]"
              >
                Meta
              </button>
              <button
                type="button"
                onClick={handleDeleteCustom}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                title="Delete custom question"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          <Link
            href={`/practice/${question.id}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#111118] px-4 py-1.5 text-xs font-semibold text-white shadow-xs hover:opacity-90"
          >
            <Play className="h-3.5 w-3.5" />
            Mock Room
          </Link>
        </div>
      </div>

      {/* Main Answer-First Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left 8 cols: Prompt -> Answer Studio -> Compact Video/Voice -> Sub-Questions */}
        <div className="space-y-5 lg:col-span-8">
          {/* 1. Prompt Header Card */}
          <section className="rounded-2xl border border-[#ECECF2] bg-white p-5 shadow-2xs sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-md px-2.5 py-0.5 text-xs font-semibold ${roleBadgeClasses(
                  question.role
                )}`}
              >
                {roleCfg.label}
              </span>
              <span className="rounded-md bg-[#F4F4F8] px-2.5 py-0.5 text-xs text-[#525260]">
                {ROUND_LABELS[question.round].en}
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-[#848494]">
                <Clock className="h-3.5 w-3.5" />
                {question.timeLimitMin}m · {question.difficulty.toUpperCase()} ·{' '}
                {question.companyStyle}
              </span>
              {notes.sourceUrl && (
                <a
                  href={notes.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-md bg-[#F4EFFF] px-2 py-0.5 text-[11px] font-medium text-[#5D26D9] hover:underline"
                >
                  Lark Source <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>

            {editingPrompt ? (
              <div className="mt-4 space-y-3 rounded-xl border border-[#D4C5FD] bg-[#FAF9FF] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6E32F5]">
                    Custom Title &amp; Prompt
                  </span>
                  <TypographyPicker
                    value={titleStyle}
                    onChange={(st) => updateQuestionNotes(question.id, { titleStyle: st })}
                  />
                </div>
                <input
                  value={displayTitle}
                  onChange={(e) =>
                    updateQuestionNotes(question.id, { customTitle: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#ECECF2] bg-white px-3 py-2 text-sm font-bold focus:border-[#6E32F5] focus:outline-none"
                />
                <textarea
                  rows={3}
                  value={displayPrompt}
                  onChange={(e) =>
                    updateQuestionNotes(question.id, { customPrompt: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#ECECF2] bg-white p-3 text-xs leading-relaxed focus:border-[#6E32F5] focus:outline-none"
                />
              </div>
            ) : (
              <>
                <h1
                  style={getTypographyStyle(titleStyle)}
                  className={`mt-3 text-[#111118] ${getTypographyClasses(titleStyle, 'heading')}`}
                >
                  {displayTitle}
                </h1>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#525260]">
                  {displayPrompt}
                </p>
              </>
            )}

            {state.aiSettings.language !== 'en' && question.promptZhHint && (
              <p className="mt-3 rounded-xl bg-amber-50/75 px-3.5 py-2 text-xs leading-relaxed text-amber-950">
                {question.promptZhHint}
              </p>
            )}
          </section>

          {/* 2. Answer Studio FIRST (Above the fold!) */}
          <section className="rounded-2xl border border-[#ECECF2] bg-white p-5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECECF2] pb-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'model', label: 'Model Answer' },
                    { id: 'my', label: 'My Answer' },
                    { id: 'pitch', label: '60s Pitch' },
                    { id: 'notes', label: 'Notes' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      activeTab === tab.id
                        ? 'bg-[#111118] text-white'
                        : 'text-[#525260] hover:bg-[#F5F5FA] hover:text-[#111118]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {editingPrompt && (
                  <TypographyPicker
                    label="Answer"
                    value={answerStyle}
                    onChange={(st) => updateQuestionNotes(question.id, { answerStyle: st })}
                  />
                )}
                <span className="font-mono text-[11px] text-[#848494]">
                  {estimateSpeakingTime(activeSpeakingText)}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                  <CheckCircle2 className="h-3 w-3" />
                  {autoSaveLabel}
                </span>
                <button
                  type="button"
                  onClick={handleGenerateModelAnswer}
                  disabled={generatingAi}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4C5FD] bg-[#F9F6FF] px-3 py-1.5 text-xs font-semibold text-[#5D26D9] hover:bg-[#F3ECFF] disabled:opacity-50"
                >
                  {generatingAi ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  {notes.modelAnswer ? 'Regenerate Draft' : 'Generate AI Draft'}
                </button>
              </div>
            </div>

            <div className="mt-4">
              {activeTab === 'model' && (
                <RichAnswerEditor
                  htmlValue={notes.modelAnswerHtml}
                  textValue={notes.modelAnswer}
                  minHeightClass="min-h-[340px]"
                  syncTitle={`${question.title} (Model Answer)`}
                  syncModuleTitle="Question Bank"
                  placeholder="Click 'Generate AI Draft' above or write a structured model answer..."
                  onChange={({ html, text }) =>
                    markAutoSaved({
                      modelAnswer: text,
                      modelAnswerHtml: html,
                    })
                  }
                />
              )}

              {activeTab === 'my' && (
                <RichAnswerEditor
                  htmlValue={notes.myAnswerHtml}
                  textValue={notes.myAnswer}
                  minHeightClass="min-h-[300px]"
                  syncTitle={`${question.title} (My Answer)`}
                  syncModuleTitle="Question Bank"
                  placeholder="1. Clarifying assumptions and constraints..."
                  onChange={({ html, text }) =>
                    markAutoSaved({
                      myAnswer: text,
                      myAnswerHtml: html,
                    })
                  }
                />
              )}

              {activeTab === 'pitch' && (
                <RichAnswerEditor
                  htmlValue={notes.pitch60sHtml}
                  textValue={notes.pitch60s}
                  minHeightClass="min-h-[220px]"
                  syncTitle={`${question.title} (60s Pitch)`}
                  syncModuleTitle="Question Bank"
                  placeholder="Headline recommendation in sentence 1 -> 3 quantified pillars..."
                  onChange={({ html, text }) =>
                    markAutoSaved({
                      pitch60s: text,
                      pitch60sHtml: html,
                    })
                  }
                />
              )}

              {activeTab === 'notes' && (
                <RichAnswerEditor
                  htmlValue={notes.personalNotesHtml}
                  textValue={notes.personalNotes}
                  minHeightClass="min-h-[240px]"
                  syncTitle={`${question.title} (Notes)`}
                  syncModuleTitle="Question Bank"
                  placeholder="Personal debrief notes, company twists, or interviewer follow-ups..."
                  onChange={({ html, text }) =>
                    markAutoSaved({
                      personalNotes: text,
                      personalNotesHtml: html,
                    })
                  }
                />
              )}
            </div>
          </section>

          {/* 3. Compact Video & Voice Practice Bar */}
          <section className="rounded-2xl border border-[#ECECF2] bg-white p-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Video className="h-4 w-4 text-[#6E32F5]" />
                <span className="text-xs font-semibold text-[#111118]">
                  Video Walkthrough &amp; Voice Practice
                </span>
                {hasVideo && (
                  <span className="rounded-full bg-[#F4EFFF] px-2 py-0.5 text-[10px] font-semibold text-[#5D26D9]">
                    Attached
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setVideoUrlInput(notes.videoUrl || '');
                    setShowVideoAttach((v) => !v);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#ECECF2] bg-[#FAFAFC] px-3 py-1.5 text-xs font-medium text-[#111118] hover:border-[#6E32F5]"
                >
                  <Upload className="h-3.5 w-3.5 text-[#6E32F5]" />
                  {hasVideo ? 'Change Video' : '+ Attach Video / MP4'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowVoiceCoach((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    showVoiceCoach
                      ? 'border-[#111118] bg-[#111118] text-white'
                      : 'border-[#ECECF2] bg-[#FAFAFC] text-[#111118] hover:border-[#6E32F5]'
                  }`}
                >
                  <Mic className="h-3.5 w-3.5" />
                  {showVoiceCoach ? 'Hide Voice Coach' : 'Voice Coach'}
                </button>
              </div>
            </div>

            {showVideoAttach && (
              <div className="mt-3 space-y-3 rounded-xl border border-[#ECECF2] bg-[#FAFAFC] p-3.5">
                <form onSubmit={handleSaveVideoUrl} className="flex flex-wrap gap-2">
                  <input
                    value={videoUrlInput}
                    onChange={(e) => setVideoUrlInput(e.target.value)}
                    placeholder="Paste YouTube, Bilibili, Loom, Vimeo, or Lark Minutes URL..."
                    className="min-w-[220px] flex-1 rounded-lg border border-[#ECECF2] bg-white px-3 py-2 text-xs focus:border-[#6E32F5] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-[#6E32F5] px-3.5 py-2 text-xs font-semibold text-white"
                  >
                    Save URL
                  </button>
                </form>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#ECECF2] pt-2.5">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-[#D4C5FD] bg-white px-3 py-1.5 text-xs font-medium text-[#6E32F5]">
                    {uploadingVideo ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    Upload Local Video / Audio (.mp4 / .webm / .mov)
                    <input
                      type="file"
                      accept="video/*,audio/*"
                      onChange={handleUploadLocalVideo}
                      className="hidden"
                    />
                  </label>
                  {hasVideo && (
                    <button
                      type="button"
                      onClick={() =>
                        updateQuestionNotes(question.id, {
                          videoUrl: '',
                          localMediaId: undefined,
                          localMediaName: undefined,
                        })
                      }
                      className="text-xs text-rose-600 hover:underline"
                    >
                      Remove Video
                    </button>
                  )}
                </div>
              </div>
            )}

            {hasVideo && (
              <div className="mt-3.5">
                <VideoPlayer
                  videoUrl={notes.videoUrl}
                  localMediaId={notes.localMediaId}
                  localMediaName={notes.localMediaName}
                />
              </div>
            )}

            {showVoiceCoach && (
              <div className="mt-3.5">
                <VoiceCoachPanel questionTitle={question.title} compact />
              </div>
            )}
          </section>

          {/* 4. Collapsible Follow-Up Sub-Questions & Notes */}
          <section className="rounded-2xl border border-[#ECECF2] bg-white p-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#111118]">
                Follow-Up Sub-Questions &amp; Notes ({customBlocks.length})
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleAddCustomBlock('qa')}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#D4C5FD] bg-[#FAF9FF] px-2.5 py-1 text-[11px] font-semibold text-[#5D26D9] hover:bg-[#F3ECFF]"
                >
                  <Plus className="h-3 w-3" />
                  Sub-Question
                </button>
                <button
                  type="button"
                  onClick={() => handleAddCustomBlock('text')}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#ECECF2] bg-[#FAFAFC] px-2.5 py-1 text-[11px] font-semibold text-[#111118] hover:border-[#6E32F5]"
                >
                  <Plus className="h-3 w-3" />
                  Text Note
                </button>
                <button
                  type="button"
                  onClick={() => handleAddCustomBlock('video')}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#ECECF2] bg-[#FAFAFC] px-2.5 py-1 text-[11px] font-semibold text-[#111118] hover:border-[#6E32F5]"
                >
                  <Film className="h-3 w-3 text-[#6E32F5]" />
                  Video Note
                </button>
              </div>
            </div>

            {customBlocks.length > 0 && (
              <div className="mt-4 space-y-3">
                {customBlocks.map((blk, idx) => {
                  const isEditingThis = editingBlockId === blk.id;
                  return (
                    <div
                      key={blk.id}
                      className="rounded-xl border border-[#ECECF2] bg-[#FAFAFC]/80 p-4"
                    >
                      {isEditingThis ? (
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="rounded bg-[#F4EFFF] px-2 py-0.5 text-[10px] font-bold uppercase text-[#5D26D9]">
                              {blk.kind === 'qa'
                                ? 'Sub-Question'
                                : blk.kind === 'video'
                                  ? 'Video Note'
                                  : 'Text Note'}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => moveBlock(idx, -1)}
                                className="rounded border border-[#ECECF2] bg-white p-1 text-[#525260]"
                                title="Move up"
                              >
                                <ArrowUp className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveBlock(idx, 1)}
                                className="rounded border border-[#ECECF2] bg-white p-1 text-[#525260]"
                                title="Move down"
                              >
                                <ArrowDown className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuestionNotes(question.id, {
                                    customBlocks: customBlocks.filter((b) => b.id !== blk.id),
                                  })
                                }
                                className="rounded border border-rose-200 bg-rose-50 p-1 text-rose-600"
                                title="Delete block"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingBlockId(null)}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#111118] px-2.5 py-1 text-[11px] font-semibold text-white"
                              >
                                <Check className="h-3 w-3" />
                                Done
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <input
                              value={blk.heading}
                              onChange={(e) => updateBlock(blk.id, { heading: e.target.value })}
                              placeholder="Sub-question or section title..."
                              className="min-w-[200px] flex-1 rounded-lg border border-[#ECECF2] bg-white px-3 py-1.5 text-xs font-semibold focus:border-[#6E32F5] focus:outline-none"
                            />
                            <TypographyPicker
                              label="Title"
                              value={blk.headingStyle}
                              onChange={(st) => updateBlock(blk.id, { headingStyle: st })}
                            />
                          </div>

                          <textarea
                            rows={4}
                            style={getTypographyStyle(blk.bodyStyle)}
                            value={blk.body}
                            onChange={(e) => updateBlock(blk.id, { body: e.target.value })}
                            placeholder="Write your follow-up answer, trade-offs, or metrics..."
                            className={`w-full rounded-xl border border-[#ECECF2] bg-white p-3 text-[#111118] focus:border-[#6E32F5] focus:outline-none ${getTypographyClasses(
                              blk.bodyStyle,
                              'body'
                            )}`}
                          />

                          <div className="grid gap-2 sm:grid-cols-2">
                            <input
                              value={blk.videoUrl ?? ''}
                              onChange={(e) => updateBlock(blk.id, { videoUrl: e.target.value })}
                              placeholder="Video URL (YouTube / Bilibili / Loom / Lark)..."
                              className="rounded-lg border border-[#ECECF2] bg-white px-2.5 py-1.5 text-xs focus:border-[#6E32F5] focus:outline-none"
                            />
                            <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#D4C5FD] bg-white px-3 py-1.5 text-xs font-medium text-[#6E32F5]">
                              {uploadingBlockId === blk.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Upload className="h-3.5 w-3.5" />
                              )}
                              <span className="truncate">
                                {blk.localMediaName
                                  ? `Uploaded: ${blk.localMediaName}`
                                  : 'Upload Video (.mp4 / .webm)'}
                              </span>
                              <input
                                type="file"
                                accept="video/*,audio/*"
                                onChange={(e) => handleUploadBlockVideo(blk.id, e)}
                                className="hidden"
                              />
                            </label>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <h3
                              style={getTypographyStyle(blk.headingStyle)}
                              className={`text-[#111118] ${getTypographyClasses(
                                blk.headingStyle,
                                'heading'
                              )}`}
                            >
                              {blk.heading}
                            </h3>
                            <button
                              type="button"
                              onClick={() => setEditingBlockId(blk.id)}
                              className="shrink-0 rounded-lg border border-[#ECECF2] bg-white px-2.5 py-1 text-[11px] font-medium text-[#525260] hover:text-[#111118]"
                            >
                              Edit
                            </button>
                          </div>
                          {blk.body && (
                            <div
                              style={getTypographyStyle(blk.bodyStyle)}
                              className={`whitespace-pre-wrap text-[#2E2E3A] ${getTypographyClasses(
                                blk.bodyStyle,
                                'body'
                              )}`}
                            >
                              {blk.body}
                            </div>
                          )}
                          {(blk.videoUrl || blk.localMediaId) && (
                            <VideoPlayer
                              videoUrl={blk.videoUrl}
                              localMediaId={blk.localMediaId}
                              localMediaName={blk.localMediaName}
                            />
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right 4 cols: Unified Sticky Reference Sidebar */}
        <aside className="lg:sticky lg:top-6 lg:col-span-4">
          <div className="overflow-hidden rounded-2xl border border-[#ECECF2] bg-white shadow-2xs">
            <div className="grid grid-cols-3 border-b border-[#ECECF2] bg-[#FAFAFC] p-1.5">
              {(
                [
                  { id: 'framework', label: 'Framework' },
                  { id: 'stories', label: `Stories (${linkedStoryIds.length})` },
                  { id: 'probes', label: `Probes (${question.followUpProbes.length})` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSidebarTab(t.id)}
                  className={`rounded-xl py-1.5 text-xs font-semibold transition ${
                    sidebarTab === t.id
                      ? 'bg-[#111118] text-white shadow-xs'
                      : 'text-[#525260] hover:text-[#111118]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="max-h-[calc(100vh-8rem)] overflow-y-auto p-5">
              {sidebarTab === 'framework' && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#525260]">
                      Framework Checklist
                    </h3>
                    <div className="mt-2.5 space-y-2">
                      {question.frameworkSteps.map((st, idx) => {
                        const checked = Boolean(checkedSteps[idx]);
                        return (
                          <label
                            key={idx}
                            className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 text-xs transition ${
                              checked
                                ? 'border-emerald-200 bg-emerald-50/50 text-emerald-950'
                                : 'border-[#ECECF2] bg-[#FAFAFC] text-[#111118]'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setCheckedSteps((prev) => ({ ...prev, [idx]: !prev[idx] }))
                              }
                              className="mt-0.5 rounded"
                            />
                            <span className="leading-snug">{st}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div className="border-t border-[#F0F0F5] pt-4">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Strong Hire Signals
                    </div>
                    <ul className="mt-2 space-y-1.5 text-xs leading-snug text-emerald-950">
                      {question.strongHireSignals.map((sig, i) => (
                        <li key={i}>✓ {sig}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="border-t border-[#F0F0F5] pt-4">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-rose-800">
                      Red Flags to Avoid
                    </div>
                    <ul className="mt-2 space-y-1.5 text-xs leading-snug text-rose-950">
                      {question.redFlags.map((rf, i) => (
                        <li key={i}>✕ {rf}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {sidebarTab === 'stories' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#525260]">
                      Linked STAR+L Stories
                    </span>
                    <Link
                      href="/stories"
                      className="text-[11px] font-semibold text-[#6E32F5] hover:underline"
                    >
                      Story Bank →
                    </Link>
                  </div>

                  <select
                    value=""
                    onChange={(e) => {
                      const sid = e.target.value;
                      if (!sid) return;
                      if (!linkedStoryIds.includes(sid)) {
                        updateQuestionNotes(question.id, {
                          linkedStoryIds: [...linkedStoryIds, sid],
                        });
                      }
                    }}
                    className="w-full rounded-xl border border-[#ECECF2] bg-[#FAFAFC] px-3 py-2 text-xs text-[#111118] focus:border-[#6E32F5] focus:bg-white focus:outline-none"
                  >
                    <option value="">+ Link a STAR+L story...</option>
                    {state.stories
                      .filter((s) => !linkedStoryIds.includes(s.id))
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title}
                        </option>
                      ))}
                  </select>

                  {linkedStoryIds.length === 0 ? (
                    <p className="rounded-xl bg-[#FAFAFC] p-3 text-xs text-[#848494]">
                      No stories linked yet. Pick a story above to keep concrete metrics handy during drills.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {linkedStoryIds.map((sid) => {
                        const st = state.stories.find((item) => item.id === sid);
                        if (!st) return null;
                        return (
                          <div
                            key={sid}
                            className="rounded-xl border border-[#D4C5FD]/60 bg-[#F9F6FF]/60 p-3 text-xs"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="font-semibold text-[#111118]">{st.title}</div>
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuestionNotes(question.id, {
                                    linkedStoryIds: linkedStoryIds.filter((x) => x !== sid),
                                  })
                                }
                                className="shrink-0 text-[11px] text-[#848494] hover:text-rose-600"
                              >
                                Remove
                              </button>
                            </div>
                            {st.metrics.length > 0 && (
                              <div className="mt-1.5 flex flex-wrap gap-1">
                                {st.metrics.slice(0, 3).map((m, idx) => (
                                  <span
                                    key={idx}
                                    className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700"
                                  >
                                    {m}
                                  </span>
                                ))}
                              </div>
                            )}
                            <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-[#525260]">
                              <span className="font-semibold text-[#5D26D9]">Result:</span>{' '}
                              {st.result || st.action}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {sidebarTab === 'probes' && (
                <div className="space-y-2.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#525260]">
                    Likely Follow-Up Probes
                  </div>
                  <ul className="space-y-2 text-xs leading-relaxed text-[#525260]">
                    {question.followUpProbes.map((p, i) => (
                      <li
                        key={i}
                        className="rounded-xl border border-[#ECECF2] bg-[#FAFAFC] p-3"
                      >
                        &ldquo;{p}&rdquo;
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>

      <QuestionModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        initialQuestion={question}
        initialNotes={notes}
        onSave={(updatedQ, updatedNotes) => {
          updateCustomQuestion(updatedQ);
          if (updatedNotes) {
            updateQuestionNotes(updatedQ.id, updatedNotes);
          }
        }}
      />
    </div>
  );
}

export default function QuestionDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-[70vh] items-center justify-center text-sm text-[#848494]">
          Loading Question Studio...
        </div>
      }
    >
      <QuestionStudyContent />
    </Suspense>
  );
}
