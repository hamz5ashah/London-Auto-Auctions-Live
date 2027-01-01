import React, { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import {
  deleteGuideWithMedia,
  deleteStorageObjectSafe,
  fetchAllGuidesAdmin,
  saveGuide,
  uploadMediaImageToStorage,
} from '../../services/cmsFirebase';
import type { Guide, GuideInput } from '../../types/cms';
import { getFriendlyErrorMessage, GUIDE_LIMITS } from '../../utils/validation';
import { MarkdownView } from '../MarkdownView';

const EMPTY_GUIDE: GuideInput = {
  slug: '',
  title: '',
  summary: '',
  category: 'Buyer Guide',
  bodyMarkdown:
    '## Key Points for UK Buyers\n\nWrite clear British motor trade advice here.\n\n- Check HPI and DVSA MOT history\n- Review Buyer’s Premium and VAT on fees',
  coverUrl: '',
  coverStoragePath: '',
  readMinutes: 4,
  published: true,
};

export const AdminGuidesTab: React.FC = () => {
  const queryClient = useQueryClient();
  const guidesQuery = useQuery({
    queryKey: ['admin', 'guides'],
    queryFn: fetchAllGuidesAdmin,
    staleTime: 60 * 1000,
  });

  const [editingId, setEditingId] = useState<string | null | undefined>(undefined);
  const [form, setForm] = useState<GuideInput>({ ...EMPTY_GUIDE });
  const [uploadingCover, setUploadingCover] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const sessionUploadedPathsRef = useRef<Set<string>>(new Set());
  const pendingDeletePathsRef = useRef<Set<string>>(new Set());

  const openNew = () => {
    sessionUploadedPathsRef.current.clear();
    pendingDeletePathsRef.current.clear();
    setForm({ ...EMPTY_GUIDE });
    setEditingId(null);
    setErrorMsg(null);
  };

  const openEdit = (guide: Guide) => {
    sessionUploadedPathsRef.current.clear();
    pendingDeletePathsRef.current.clear();
    setForm({
      slug: guide.slug,
      title: guide.title,
      summary: guide.summary,
      category: guide.category,
      bodyMarkdown: guide.bodyMarkdown,
      coverUrl: guide.coverUrl,
      coverStoragePath: guide.coverStoragePath,
      readMinutes: guide.readMinutes,
      published: guide.published,
    });
    setEditingId(guide.id);
    setErrorMsg(null);
  };

  const handleCancel = async () => {
    const uploaded = Array.from(sessionUploadedPathsRef.current);
    sessionUploadedPathsRef.current.clear();
    pendingDeletePathsRef.current.clear();
    if (uploaded.length > 0) {
      await Promise.all(uploaded.map((p) => deleteStorageObjectSafe(p)));
    }
    setEditingId(undefined);
  };

  const handleCoverUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingCover(true);
    setErrorMsg(null);
    try {
      const oldPath = form.coverStoragePath;
      const uploaded = await uploadMediaImageToStorage('guides', file);
      sessionUploadedPathsRef.current.add(uploaded.storagePath);
      if (oldPath) pendingDeletePathsRef.current.add(oldPath);
      setForm((prev) => ({
        ...prev,
        coverUrl: uploaded.url,
        coverStoragePath: uploaded.storagePath,
      }));
    } catch (err) {
      setErrorMsg(getFriendlyErrorMessage(err, 'Cover image upload failed. Please try again.'));
    } finally {
      setUploadingCover(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (form.title.trim().length < GUIDE_LIMITS.title.min) {
      setErrorMsg(`Title must be at least ${GUIDE_LIMITS.title.min} characters.`);
      return;
    }
    if (form.summary.trim().length < GUIDE_LIMITS.summary.min) {
      setErrorMsg(`Summary must be at least ${GUIDE_LIMITS.summary.min} characters.`);
      return;
    }
    if (form.bodyMarkdown.trim().length < GUIDE_LIMITS.bodyMarkdown.min) {
      setErrorMsg(`Article body must be at least ${GUIDE_LIMITS.bodyMarkdown.min} characters.`);
      return;
    }
    setSaving(true);
    try {
      const slug =
        form.slug
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9-]+/g, '-')
          .replace(/^-+|-+$/g, '') ||
        form.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '');
      await saveGuide(editingId ?? null, { ...form, slug });

      const obsolete = Array.from(pendingDeletePathsRef.current).filter(
        (p) => p !== form.coverStoragePath
      );
      if (obsolete.length > 0) {
        await Promise.all(obsolete.map((p) => deleteStorageObjectSafe(p)));
      }
      sessionUploadedPathsRef.current.clear();
      pendingDeletePathsRef.current.clear();
      setEditingId(undefined);
      await queryClient.invalidateQueries({ queryKey: ['admin', 'guides'] });
      await queryClient.invalidateQueries({ queryKey: ['guides'] });
    } catch (err) {
      setErrorMsg(
        getFriendlyErrorMessage(err, 'Could not save the guide. Please check your entries.')
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (guide: Guide) => {
    await deleteGuideWithMedia(guide);
    await queryClient.invalidateQueries({ queryKey: ['admin', 'guides'] });
    await queryClient.invalidateQueries({ queryKey: ['guides'] });
  };

  const guides = guidesQuery.data ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-lg font-bold text-[#111827]">
            UK Buyer’s Guides ({guides.length})
          </h2>
          <p className="text-xs text-[#6B7280]">
            Write British motor auction advice in Markdown with instant live preview.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#0F3D2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16523F]"
        >
          <Plus className="h-4 w-4" />
          <span>New Buyer Guide</span>
        </button>
      </div>

      {guidesQuery.isLoading && (
        <div className="flex items-center gap-2 text-sm text-[#4B5563]">
          <Loader2 className="h-4 w-4 animate-spin text-[#0F3D2E]" />
          <span>Loading guides...</span>
        </div>
      )}

      {editingId !== undefined && (
        <form
          onSubmit={handleSave}
          className="space-y-5 rounded-lg border border-[#E5E7EB] bg-white p-6"
        >
          <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
            <h3 className="font-display text-sm font-bold text-[#111827]">
              {editingId ? 'Edit Buyer Guide' : 'Create Buyer Guide'}
            </h3>
            <button
              type="button"
              onClick={() => void handleCancel()}
              aria-label="Close guide editor"
              className="rounded p-1 text-[#6B7280] hover:bg-[#F7F8FA]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#111827]">Title *</label>
              <input
                type="text"
                required
                minLength={GUIDE_LIMITS.title.min}
                maxLength={GUIDE_LIMITS.title.max}
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111827]">URL Slug</label>
              <input
                type="text"
                maxLength={GUIDE_LIMITS.slug.max}
                value={form.slug}
                onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                placeholder="auto-generated-from-title"
                className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 font-mono text-xs focus:border-[#0F3D2E] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[#111827]">Category *</label>
              <input
                type="text"
                required
                minLength={GUIDE_LIMITS.category.min}
                maxLength={GUIDE_LIMITS.category.max}
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111827]">Read Minutes</label>
              <input
                type="number"
                min={GUIDE_LIMITS.readMinutes.min}
                max={GUIDE_LIMITS.readMinutes.max}
                value={form.readMinutes}
                onChange={(e) => setForm((p) => ({ ...p, readMinutes: Number(e.target.value) }))}
                className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm tabular-nums focus:border-[#0F3D2E] focus:outline-none"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#111827]">
                <input
                  type="checkbox"
                  checked={form.published}
                  onChange={(e) => setForm((p) => ({ ...p, published: e.target.checked }))}
                  className="h-4 w-4 accent-[#0F3D2E]"
                />
                <span>Published on Public Site</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111827]">Summary *</label>
            <textarea
              rows={2}
              required
              minLength={GUIDE_LIMITS.summary.min}
              maxLength={GUIDE_LIMITS.summary.max}
              value={form.summary}
              onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))}
              className="mt-1 w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#0F3D2E] focus:outline-none"
            />
          </div>

          {/* Cover Image Upload */}
          <div className="flex flex-wrap items-center gap-4 rounded-md border border-[#E5E7EB] bg-[#F7F8FA] p-3">
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => void handleCoverUpload(e.target.files?.[0])}
              className="hidden"
            />
            {form.coverUrl && (
              <img
                src={form.coverUrl}
                alt="Guide cover"
                className="h-14 w-24 rounded border border-[#D1D5DB] object-cover"
              />
            )}
            <button
              type="button"
              disabled={uploadingCover}
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#0F3D2E] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F3D2E] hover:bg-[#0F3D2E] hover:text-white"
            >
              {uploadingCover ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              <span>{form.coverUrl ? 'Replace Cover Image' : 'Upload Cover Image'}</span>
            </button>
          </div>

          {/* Split Markdown Editor + Live Preview */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#111827]">
                Article Body (Markdown) *
              </label>
              <textarea
                rows={12}
                required
                minLength={GUIDE_LIMITS.bodyMarkdown.min}
                maxLength={GUIDE_LIMITS.bodyMarkdown.max}
                value={form.bodyMarkdown}
                onChange={(e) => setForm((p) => ({ ...p, bodyMarkdown: e.target.value }))}
                className="mt-1 w-full rounded-md border border-[#D1D5DB] p-3 font-mono text-xs leading-relaxed focus:border-[#0F3D2E] focus:outline-none"
              />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#111827]">Live Preview</p>
              <div className="mt-1 max-h-[300px] overflow-y-auto rounded-md border border-[#E5E7EB] bg-[#F7F8FA] p-4">
                <MarkdownView content={form.bodyMarkdown} />
              </div>
            </div>
          </div>

          {errorMsg && <p className="text-xs font-medium text-[#B91C1C]">{errorMsg}</p>}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => void handleCancel()}
              className="rounded-md border border-[#D1D5DB] bg-white px-4 py-2 text-xs font-semibold text-[#111827]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0F3D2E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#16523F]"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Save Guide</span>
            </button>
          </div>
        </form>
      )}

      {/* Existing Guides List */}
      <div className="space-y-3">
        {guides.map((g) => (
          <div
            key={g.id}
            className="flex flex-col justify-between gap-4 rounded-lg border border-[#E5E7EB] bg-white p-4 sm:flex-row sm:items-center"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px]">
                <span className="font-semibold uppercase tracking-wider text-[#0F3D2E]">
                  {g.category}
                </span>
                <span>•</span>
                <span className={g.published ? 'font-semibold text-[#0F3D2E]' : 'text-[#6B7280]'}>
                  {g.published ? 'Published' : 'Draft'}
                </span>
                <span>•</span>
                <span className="text-[#6B7280]">{g.readMinutes} min read</span>
              </div>
              <p className="mt-1 font-display text-sm font-bold text-[#111827]">{g.title}</p>
              <p className="mt-0.5 line-clamp-1 text-xs text-[#4B5563]">{g.summary}</p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => openEdit(g)}
                className="inline-flex items-center gap-1 rounded border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs font-semibold text-[#111827] hover:border-[#0F3D2E]"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => void handleDelete(g)}
                aria-label="Delete guide"
                className="inline-flex items-center gap-1 rounded border border-[#FECACA] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
