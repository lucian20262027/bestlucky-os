'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Square,
  Timer,
} from 'lucide-react';

export interface DrillTeleprompterProps {
  caseTitle: string;
  keywords: string[];
  headlineMetric: string;
  openingHook: string;
  guardrail: string;
  oneLiner?: string;
}

const TARGET_SEC = 90;

export function DrillTeleprompter({
  caseTitle,
  keywords,
  headlineMetric,
  openingHook,
  guardrail,
  oneLiner,
}: DrillTeleprompterProps) {
  const [elapsedSec, setElapsedSec] = useState(0);
  const [running, setRunning] = useState(false);
  const [peekHook, setPeekHook] = useState(false);

  // Browser audio recording state
  const [recording, setRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => {
        if (prev >= TARGET_SEC) {
          setRunning(false);
          return TARGET_SEC;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [audioUrl]);

  const handleReset = () => {
    setRunning(false);
    setElapsedSec(0);
  };

  const toggleRecording = async () => {
    setMicError(null);
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicError('Browser microphone recording is not supported here.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        setAudioUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      };

      recorder.start();
      setRecording(true);
      if (!running && elapsedSec === 0) {
        setRunning(true);
      }
    } catch {
      setMicError('Microphone permission denied or unavailable.');
    }
  };

  const remaining = Math.max(0, TARGET_SEC - elapsedSec);
  const pct = Math.min(100, (elapsedSec / TARGET_SEC) * 100);

  let phaseLabel = '0–30s: Context & 10s Hook';
  let phaseColor = 'bg-[#6E32F5]';
  let phaseTextColor = 'text-[#5D26D9]';
  if (elapsedSec >= 30 && elapsedSec < 75) {
    phaseLabel = '30–75s: Core Mechanism & Metrics';
    phaseColor = 'bg-indigo-600';
    phaseTextColor = 'text-indigo-700';
  } else if (elapsedSec >= 75) {
    phaseLabel = '75–90s: Guardrail & Secondary Failure!';
    phaseColor = 'bg-rose-600';
    phaseTextColor = 'text-rose-700';
  }

  const skeletonWords = keywords.slice(0, 3);

  return (
    <div
      data-testid="drill-teleprompter"
      className="rounded-xl border border-[#DFD6FE] bg-white p-3.5 shadow-2xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Timer className="h-4 w-4 text-[#6E32F5]" />
          <span className="text-xs font-semibold text-[#111118]">
            90s Off-Script Drill — {caseTitle}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className={`font-mono text-xs font-bold ${phaseTextColor}`}>
            {String(Math.floor(remaining / 60)).padStart(1, '0')}:
            {String(remaining % 60).padStart(2, '0')} left
          </span>
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="inline-flex items-center gap-1 rounded-lg bg-[#111118] px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-90"
          >
            {running ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            {running ? 'Pause' : elapsedSec > 0 && elapsedSec < TARGET_SEC ? 'Resume' : 'Start 90s'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-lg border border-[#ECECF2] bg-white px-2 py-1 text-[11px] font-medium text-[#525260] hover:text-[#111118]"
            title="Reset timer"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
          <button
            type="button"
            onClick={toggleRecording}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
              recording
                ? 'border-rose-300 bg-rose-600 text-white animate-pulse'
                : 'border-[#DFD6FE] bg-[#FAF8FF] text-[#5D26D9] hover:bg-[#F2EBFF]'
            }`}
          >
            {recording ? <Square className="h-3 w-3" /> : <Mic className="h-3 w-3" />}
            {recording ? 'Stop Rec' : 'Record Voice'}
          </button>
        </div>
      </div>

      {/* 90s Progress Bar with 30s & 75s markers */}
      <div className="mt-2.5 space-y-1">
        <div className="relative h-2 w-full overflow-hidden rounded-full bg-[#F1EFF8]">
          <div
            className={`h-full transition-all duration-300 ${phaseColor}`}
            style={{ width: `${pct}%` }}
          />
          <span
            className="absolute top-0 bottom-0 w-0.5 bg-white/90"
            style={{ left: '33.3%' }}
            title="30s: End Context"
          />
          <span
            className="absolute top-0 bottom-0 w-0.5 bg-white/90"
            style={{ left: '83.3%' }}
            title="75s: Guardrail & Failure Mode"
          />
        </div>
        <div className="flex items-center justify-between text-[10px] font-medium">
          <span className={phaseTextColor}>{phaseLabel}</span>
          <span className="text-[#848494]">30s Context • 75s Guardrail • 90s Close</span>
        </div>
      </div>

      {/* Skeleton Cue Card */}
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <div className="rounded-lg border border-[#ECECF2] bg-[#FAFAFC] p-2.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#848494]">
            3 Skeleton Cues
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {skeletonWords.map((kw) => (
              <span
                key={kw}
                className="rounded-md bg-[#F4EFFF] px-2 py-0.5 text-[11px] font-semibold text-[#5D26D9]"
              >
                {kw}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-[#ECECF2] bg-[#FAFAFC] p-2.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#848494]">
            Anchor Metric
          </div>
          <p className="mt-1 text-[11px] font-semibold text-[#111118]">{headlineMetric}</p>
        </div>

        <div className="rounded-lg border border-[#ECECF2] bg-[#FAFAFC] p-2.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#848494]">
            Mandatory Guardrail
          </div>
          <p className="mt-1 text-[11px] leading-snug text-[#2E2E3A]">{guardrail}</p>
        </div>
      </div>

      {/* Peekable Opening Hook & One-Liner */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-[#DFD6FE] bg-[#FAF8FF] px-3 py-2">
        <div className="min-w-0 flex-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#5D26D9]">
            10s Opening Hook:{' '}
          </span>
          <span
            className={`text-[11px] text-[#111118] transition ${
              peekHook ? 'blur-none' : 'select-none blur-[4px]'
            }`}
          >
            &ldquo;{openingHook}&rdquo;
            {oneLiner ? ` — ${oneLiner}` : ''}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setPeekHook((p) => !p)}
          className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#DFD6FE] bg-white px-2 py-1 text-[11px] font-medium text-[#5D26D9] hover:bg-[#F4EFFF]"
        >
          {peekHook ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
          {peekHook ? 'Hide Hook' : 'Peek Hook'}
        </button>
      </div>

      {micError && (
        <p className="mt-2 text-[11px] font-medium text-rose-600">{micError}</p>
      )}

      {audioUrl && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2">
          <span className="text-[11px] font-semibold text-emerald-900">
            Playback Recording:
          </span>
          <audio controls src={audioUrl} className="h-8 flex-1" />
        </div>
      )}
    </div>
  );
}
