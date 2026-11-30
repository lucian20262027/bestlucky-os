'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  Code2,
  ExternalLink,
  FolderOpen,
  Loader2,
  Palette,
  RefreshCw,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { extractDocumentText } from '@/lib/doc-parser-client';
import {
  cleanHtmlForReader,
  extractReadableTextFromHtml,
} from '@/lib/html-parser';
import { getHtmlSnapshot, saveHtmlSnapshot } from '@/lib/html-snapshot-db';
import { DeployedHtmlPage } from '@/lib/types';

export interface HtmlSyncPayload {
  page: DeployedHtmlPage;
  rawHtml: string;
  cleanedHtml: string;
  extractedText: string;
}

interface HtmlSyncWidgetProps {
  linkedPageId?: string;
  currentRawHtml?: string;
  defaultModuleTitle?: string;
  compact?: boolean;
  onSyncHtml: (payload: HtmlSyncPayload) => void;
  onAppendHtml?: (payload: HtmlSyncPayload) => void;
  onPushCurrentToPages?: () => {
    title: string;
    moduleTitle?: string;
    html: string;
    text: string;
  } | null;
}

export function HtmlSyncWidget({
  linkedPageId,
  currentRawHtml,
  defaultModuleTitle = 'Imported Web Guides',
  compact = false,
  onSyncHtml,
  onAppendHtml,
  onPushCurrentToPages,
}: HtmlSyncWidgetProps) {
  const { state, deployHtmlPage, updateHtmlPage, syncThemeFromHtml } = useApp();
  const [uploading, setUploading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [sourceOpen, setSourceOpen] = useState(false);
  const [sourceDraft, setSourceDraft] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [moduleFilter, setModuleFilter] = useState<string>('ALL');
  const [notice, setNotice] = useState('');

  const pages = state.deployedHtmlPages ?? [];
  const linkedPage = useMemo(
    () => (linkedPageId ? pages.find((p) => p.id === linkedPageId) ?? null : null),
    [linkedPageId, pages]
  );

  const moduleCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of pages) {
      const m = p.moduleTitle || 'Imported Web Guides';
      counts.set(m, (counts.get(m) ?? 0) + 1);
    }
    return Array.from(counts.entries());
  }, [pages]);

  const filteredPages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return pages.filter((p) => {
      if (moduleFilter !== 'ALL' && (p.moduleTitle || 'Imported Web Guides') !== moduleFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.fileName.toLowerCase().includes(q) ||
        (p.moduleTitle ?? '').toLowerCase().includes(q) ||
        (p.extractedText ?? '').toLowerCase().includes(q)
      );
    });
  }, [pages, moduleFilter, searchQuery]);

  const resolvePageHtml = async (page: DeployedHtmlPage): Promise<string> => {
    let raw = page.rawHtml || '';
    if (!raw.trim()) {
      const snap = await getHtmlSnapshot(page.id);
      if (snap) raw = snap;
    }
    return raw;
  };

  const handleUploadFile = async (
    e: React.ChangeEvent<HTMLInputElement>,
    mode: 'replace' | 'append' = 'replace'
  ) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    setUploading(true);
    setNotice('');
    try {
      let lastTitle = '';
      let count = 0;
      for (const file of files) {
        const res = await extractDocumentText(file);
        if (res.error || !res.htmlMeta) {
          setNotice(res.error || '请上传有效的 .html / .htm 文件');
          continue;
        }
        const created = deployHtmlPage({
          title: res.htmlMeta.title,
          moduleTitle: linkedPage?.moduleTitle || defaultModuleTitle,
          fileName: file.name,
          rawHtml: res.htmlMeta.rawHtml,
          extractedText: res.htmlMeta.text,
          designTokens: res.htmlMeta.designTokens,
        });
        await saveHtmlSnapshot(created.id, res.htmlMeta.rawHtml);
        const { cleanHtml: cleanedHtml } = cleanHtmlForReader(res.htmlMeta.rawHtml);
        const payload: HtmlSyncPayload = {
          page: created,
          rawHtml: res.htmlMeta.rawHtml,
          cleanedHtml,
          extractedText: res.htmlMeta.text,
        };
        if (mode === 'append' && onAppendHtml) {
          onAppendHtml(payload);
        } else {
          onSyncHtml(payload);
        }
        lastTitle = created.title;
        count += 1;
      }
      if (count > 0) {
        setNotice(
          mode === 'append'
            ? `已追加 ${count} 个 HTML：${lastTitle}`
            : `已上传并同步：${lastTitle}`
        );
      }
    } finally {
      setUploading(false);
    }
  };

  const handlePickExistingPage = async (
    page: DeployedHtmlPage,
    mode: 'replace' | 'append' = 'replace'
  ) => {
    const rawHtml = await resolvePageHtml(page);
    const { cleanHtml: cleanedHtml } = cleanHtmlForReader(rawHtml);
    const extractedText = page.extractedText || extractReadableTextFromHtml(rawHtml).text;
    const payload: HtmlSyncPayload = {
      page,
      rawHtml,
      cleanedHtml,
      extractedText,
    };
    if (mode === 'append' && onAppendHtml) {
      onAppendHtml(payload);
      setNotice(`已追加 HTML：${page.title}`);
    } else {
      onSyncHtml(payload);
      setNotice(`已从 HTML 书库同步：${page.title}`);
    }
    setPickerOpen(false);
  };

  const handleSyncTheme = (page: DeployedHtmlPage) => {
    syncThemeFromHtml({ ...page.designTokens, sourceTitle: page.title });
    setNotice(`已同步主题字体到「${page.title}」`);
  };

  const handleOpenSourceEditor = async () => {
    if (linkedPage) {
      const raw = await resolvePageHtml(linkedPage);
      setSourceDraft(raw);
    } else {
      setSourceDraft(currentRawHtml || '');
    }
    setSourceOpen(true);
  };

  const handleSaveSource = async () => {
    const trimmed = sourceDraft.trim();
    if (!trimmed) return;
    const { text } = extractReadableTextFromHtml(trimmed);
    const { cleanHtml: cleaned } = cleanHtmlForReader(trimmed);
    if (linkedPage) {
      updateHtmlPage(linkedPage.id, {
        rawHtml: trimmed,
        extractedText: text,
      });
      await saveHtmlSnapshot(linkedPage.id, trimmed);
      onSyncHtml({
        page: { ...linkedPage, rawHtml: trimmed, extractedText: text },
        rawHtml: trimmed,
        cleanedHtml: cleaned,
        extractedText: text,
      });
      setNotice(`已保存 HTML 源码：${linkedPage.title}`);
    } else {
      const created = deployHtmlPage({
        title: 'Edited HTML Note',
        moduleTitle: defaultModuleTitle,
        fileName: 'edited-note.html',
        rawHtml: trimmed,
        extractedText: text,
        designTokens: {},
      });
      await saveHtmlSnapshot(created.id, trimmed);
      onSyncHtml({
        page: created,
        rawHtml: trimmed,
        cleanedHtml: cleaned,
        extractedText: text,
      });
      setNotice('已保存并同步 HTML 源码');
    }
    setSourceOpen(false);
  };

  const handlePushCurrent = async () => {
    if (!onPushCurrentToPages) return;
    const data = onPushCurrentToPages();
    if (!data || !data.html.trim()) {
      setNotice('当前内容为空，无法同步到 HTML Pages');
      return;
    }
    const wrappedHtml = data.html.includes('<html')
      ? data.html
      : `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${data.title}</title></head><body><article><h1>${data.title}</h1>${data.html}</article></body></html>`;

    if (linkedPage) {
      updateHtmlPage(linkedPage.id, {
        rawHtml: wrappedHtml,
        extractedText: data.text,
      });
      await saveHtmlSnapshot(linkedPage.id, wrappedHtml);
      setNotice(`已同步更新到 HTML Page「${linkedPage.title}」`);
    } else {
      const created = deployHtmlPage({
        title: data.title,
        moduleTitle: data.moduleTitle || defaultModuleTitle,
        fileName: `${data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'note'}.html`,
        rawHtml: wrappedHtml,
        extractedText: data.text,
        designTokens: {},
      });
      await saveHtmlSnapshot(created.id, wrappedHtml);
      setNotice(`已一键存入 HTML Pages：「${created.title}」`);
    }
  };

  return (
    <div
      data-testid="html-sync-widget"
      className={
        compact
          ? 'inline-flex flex-wrap items-center gap-1.5'
          : 'flex flex-wrap items-center gap-1.5 rounded-xl border border-[#E4E7F0] bg-white/90 px-3 py-2'
      }
    >
      {!compact && (
        <span className="mr-1 whitespace-nowrap text-[11px] font-semibold text-[#5E1FE5]">
          HTML:
        </span>
      )}

      {/* Upload .html */}
      <label
        data-testid="html-sync-upload-btn"
        className={`inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-[#D8CEFF] bg-[#FAF8FF] px-2.5 py-1 text-xs font-semibold text-[#5E1FE5] transition hover:bg-[#F1EBFF] ${
          uploading ? 'pointer-events-none opacity-60' : ''
        }`}
      >
        {uploading ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : (
          <Upload className="h-3 w-3" />
        )}
        上传 HTML
        <input
          type="file"
          accept=".html,.htm"
          onChange={(e) => void handleUploadFile(e, 'replace')}
          className="hidden"
        />
      </label>

      {/* + Add HTML (append multiple HTML files) */}
      {onAppendHtml && (
        <label
          data-testid="html-sync-add-btn"
          title="追加多个 HTML 文件到当前章节/编辑区"
          className={`inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-[#6E32F5]/40 bg-[#6E32F5] px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-[#5B24D6] ${
            uploading ? 'pointer-events-none opacity-60' : ''
          }`}
        >
          {uploading ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <span className="font-bold leading-none">+</span>
          )}
          Add HTML
          <input
            type="file"
            accept=".html,.htm"
            multiple
            onChange={(e) => void handleUploadFile(e, 'append')}
            className="hidden"
          />
        </label>
      )}

      {/* Pick & Sync from Deployed HTML Pages */}
      <button
        type="button"
        data-testid="html-sync-library-btn"
        onClick={() => setPickerOpen(true)}
        className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-[#D4D8E4] bg-white px-2.5 py-1 text-xs font-semibold text-[#344054] transition hover:border-[#6E32F5] hover:text-[#5E1FE5]"
      >
        <FolderOpen className="h-3 w-3" />
        书库同步 ({pages.length})
      </button>

      {/* Edit HTML source */}
      {(linkedPage || currentRawHtml !== undefined) && !compact && (
        <button
          type="button"
          data-testid="html-sync-source-btn"
          onClick={handleOpenSourceEditor}
          className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-[#D4D8E4] bg-white px-2.5 py-1 text-xs font-semibold text-[#344054] transition hover:border-[#6E32F5] hover:text-[#5E1FE5]"
        >
          <Code2 className="h-3 w-3" />
          编辑源码
        </button>
      )}

      {/* Push current editor content to HTML Pages */}
      {onPushCurrentToPages && (
        <button
          type="button"
          data-testid="html-sync-push-btn"
          onClick={handlePushCurrent}
          className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
        >
          <RefreshCw className="h-3 w-3" />
          存为 HTML
        </button>
      )}

      {/* Open Studio link if bound */}
      {linkedPage && (
        <Link
          href={`/pages/${linkedPage.id}`}
          target="_blank"
          className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-[#D4D8E4] bg-white px-2.5 py-1 text-xs font-semibold text-[#111118] transition hover:border-[#6E32F5]"
        >
          <ExternalLink className="h-3 w-3" />
          Studio
        </Link>
      )}

      {notice && (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
          <Check className="h-3 w-3" />
          {notice}
        </span>
      )}

      {/* Modal: Deployed HTML Pages Picker (Mirrors /pages 图二) */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
          onClick={() => setPickerOpen(false)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#E4E7F0] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#ECEEF4] px-5 py-4">
              <div>
                <h3 className="text-base font-bold text-[#111118]">
                  Deployed HTML Pages — 一键同步与编辑
                </h3>
                <p className="text-xs text-[#667085]">
                  选择任意已部署的 HTML 页面同步到当前编辑器，或点击 Open Studio 进行全屏排版编辑。
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="rounded-lg p-1.5 text-[#667085] hover:bg-[#F2F4F7] hover:text-[#111118]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 border-b border-[#ECEEF4] bg-[#FAFBFD] px-5 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#98A2B3]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="搜索 HTML 标题、文件名、模块或正文..."
                    className="w-full rounded-xl border border-[#D4D8E4] bg-white py-2 pl-9 pr-3 text-xs text-[#111118] focus:border-[#6E32F5] focus:outline-none"
                  />
                </div>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#6E32F5] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#5E1FE5]">
                  <Upload className="h-3.5 w-3.5" />
                  上传新 HTML
                  <input
                    type="file"
                    accept=".html,.htm"
                    onChange={async (ev) => {
                      await handleUploadFile(ev);
                      setPickerOpen(false);
                    }}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setModuleFilter('ALL')}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    moduleFilter === 'ALL'
                      ? 'bg-[#111118] text-white'
                      : 'border border-[#D4D8E4] bg-white text-[#475467] hover:border-[#6E32F5]'
                  }`}
                >
                  All Pages ({pages.length})
                </button>
                {moduleCounts.map(([modName, count]) => (
                  <button
                    key={modName}
                    type="button"
                    onClick={() => setModuleFilter(modName)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      moduleFilter === modName
                        ? 'bg-[#111118] text-white'
                        : 'border border-[#D4D8E4] bg-white text-[#475467] hover:border-[#6E32F5]'
                    }`}
                  >
                    {modName} ({count})
                  </button>
                ))}
              </div>
            </div>

            <div className="grid flex-1 grid-cols-1 gap-3 overflow-y-auto p-5 sm:grid-cols-2">
              {filteredPages.length === 0 ? (
                <div className="col-span-full py-10 text-center text-xs text-[#667085]">
                  没有匹配的 HTML 页面，可以直接点击右上角「上传新 HTML」。
                </div>
              ) : (
                filteredPages.map((page) => (
                  <div
                    key={page.id}
                    className="flex flex-col justify-between rounded-xl border border-[#E4E7F0] bg-white p-4 transition hover:border-[#6E32F5]/50"
                  >
                    <div>
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <span className="truncate rounded-md bg-[#F4F0FF] px-2 py-0.5 text-[10px] font-semibold text-[#5E1FE5]">
                          {page.moduleTitle || 'Imported Web Guides'}
                        </span>
                        <span className="text-[10px] text-[#98A2B3]">
                          {page.fileName}
                        </span>
                      </div>
                      <h4 className="line-clamp-1 text-sm font-bold text-[#111118]">
                        {page.title}
                      </h4>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#667085]">
                        {page.extractedText || 'Self-contained HTML guide'}
                      </p>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#F2F4F7]">
                      <button
                        type="button"
                        onClick={() => void handlePickExistingPage(page, 'replace')}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#111118] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                      >
                        <RefreshCw className="h-3 w-3" />
                        同步到当前编辑
                      </button>
                      {onAppendHtml && (
                        <button
                          type="button"
                          onClick={() => void handlePickExistingPage(page, 'append')}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#6E32F5] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#5B24D6]"
                        >
                          + 追加
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleSyncTheme(page)}
                        title="Sync Global Typography Theme"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#D4D8E4] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#344054] hover:border-[#6E32F5]"
                      >
                        <Palette className="h-3 w-3" />
                        Sync Theme
                      </button>
                      <Link
                        href={`/pages/${page.id}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#D4D8E4] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#344054] hover:border-[#6E32F5]"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Studio
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Raw HTML Source Editor */}
      {sourceOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
          onClick={() => setSourceOpen(false)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#E4E7F0] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#ECEEF4] px-5 py-4">
              <div>
                <h3 className="text-base font-bold text-[#111118]">
                  编辑 HTML 源码
                </h3>
                <p className="text-xs text-[#667085]">
                  直接修改 HTML 结构与样式，保存后会同步更新当前内容及 HTML Pages 书库。
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSourceOpen(false)}
                className="rounded-lg p-1.5 text-[#667085] hover:bg-[#F2F4F7] hover:text-[#111118]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 p-5">
              <textarea
                rows={16}
                value={sourceDraft}
                onChange={(e) => setSourceDraft(e.target.value)}
                spellCheck={false}
                className="h-full min-h-[320px] w-full rounded-xl border border-[#D4D8E4] bg-[#F8FAFC] p-3 font-mono text-xs leading-relaxed text-[#111118] focus:border-[#6E32F5] focus:outline-none"
              />
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-[#ECEEF4] bg-[#FAFBFD] px-5 py-3">
              <button
                type="button"
                onClick={() => setSourceOpen(false)}
                className="rounded-xl border border-[#D4D8E4] bg-white px-4 py-2 text-xs font-semibold text-[#344054]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleSaveSource()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Check className="h-3.5 w-3.5" />
                保存并同步 HTML
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
