import React, { useRef, useState } from 'react';
import { FileText, Image as ImageIcon, Loader2, RefreshCw, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { storageService } from '@/services/appwrite/storageService';
import { getSafeErrorMessage } from '@/utils/security';

/**
 * Reusable Appwrite Storage uploader supporting drag-and-drop & click uploads,
 * large crisp previews, safe replacement, and deletion.
 */
export function FileUploadField({
  label,
  bucketId,
  fileId,
  accept = 'image/png,image/jpeg,image/webp,image/avif',
  isPdf = false,
  previewSize = 'md', // 'md' | 'lg'
  onUploaded,
  onRemove,
  hint,
}) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const previewUrl = fileId ? storageService.getFileViewUrl(bucketId, fileId) : '';

  const processFile = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const uploadOpts = { isPdf, allowPdf: accept.includes('pdf') };
      const res = fileId
        ? await storageService.replaceFile(bucketId, file, fileId, uploadOpts)
        : await storageService.uploadFile(bucketId, file, uploadOpts);
      onUploaded(res.fileId, res);
      toast.success('File uploaded to Appwrite Storage');
    } catch (err) {
      toast.error(getSafeErrorMessage(err, 'File upload failed'));
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleFileChange = (e) => {
    processFile(e.target.files?.[0]);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!uploading) setDragActive(true);
  };

  const handleDragLeave = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    if (uploading) return;
    const droppedFile = e.dataTransfer?.files?.[0];
    if (droppedFile) processFile(droppedFile);
  };

  const handleRemove = async () => {
    if (!fileId) return;
    setUploading(true);
    try {
      await storageService.deleteFile(bucketId, fileId);
      onRemove?.();
      toast.success('File removed');
    } catch (err) {
      toast.error(getSafeErrorMessage(err, 'Unable to remove file'));
    } finally {
      setUploading(false);
    }
  };

  const isLarge = previewSize === 'lg';

  return (
    <div className="min-w-0">
      {label && <p className="mb-2 text-xs font-medium text-zinc-300">{label}</p>}

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleFileChange}
        className="hidden"
      />

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`rounded-xl border transition-colors ${
          dragActive
            ? 'border-[#ff5c00] bg-[#ff5c00]/[0.06]'
            : 'border-white/10 bg-[#14141c]'
        } ${isLarge ? 'p-4' : 'p-3.5'}`}
      >
        {previewUrl && !isPdf ? (
          <div className={isLarge ? 'space-y-3.5' : 'flex flex-wrap items-center gap-4'}>
            <div
              className={`overflow-hidden rounded-lg border border-white/10 bg-[#0b0b10] ${
                isLarge ? 'aspect-[16/9] w-full max-w-xl' : 'h-24 w-40 shrink-0'
              }`}
            >
              <img
                src={previewUrl}
                alt="Uploaded preview"
                className="h-full w-full object-cover"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={uploading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#1c1c26] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:border-[#ff5c00] disabled:opacity-60"
              >
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#ff5c00]" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5 text-[#ff5c00]" />
                )}
                <span>{uploading ? 'Uploading...' : 'Replace Image'}</span>
              </button>

              {onRemove && (
                <button
                  type="button"
                  onClick={handleRemove}
                  disabled={uploading}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-950/30 px-3 py-2 text-xs font-medium text-red-300 hover:bg-red-950/60 disabled:opacity-60"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Remove</span>
                </button>
              )}

              <span className="text-[11px] text-zinc-500">or drag &amp; drop a new image here</span>
            </div>
          </div>
        ) : fileId && isPdf ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5 rounded-lg border border-[#ff5c00]/30 bg-[#ff5c00]/10 px-3.5 py-2.5 text-xs text-[#ff8a47]">
              <FileText className="h-4 w-4 shrink-0" />
              <span className="max-w-[220px] truncate font-mono">{fileId}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={uploading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#1c1c26] px-3.5 py-2 text-xs font-medium text-white hover:border-[#ff5c00] disabled:opacity-60"
              >
                {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin text-[#ff5c00]" /> : <Upload className="h-3.5 w-3.5 text-[#ff5c00]" />}
                <span>{uploading ? 'Uploading...' : 'Replace PDF'}</span>
              </button>
              {onRemove && (
                <button
                  type="button"
                  onClick={handleRemove}
                  disabled={uploading}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-950/30 px-3 py-2 text-xs font-medium text-red-300 hover:bg-red-950/60"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className={`flex w-full flex-col items-center justify-center rounded-lg border border-dashed border-white/15 bg-[#111118] text-center transition-colors hover:border-[#ff5c00]/60 hover:bg-[#15151f] disabled:opacity-60 ${
              isLarge ? 'px-6 py-10' : 'px-4 py-6'
            }`}
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#1a1a24] text-[#ff5c00]">
              {uploading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : isPdf ? (
                <FileText className="h-5 w-5" />
              ) : (
                <ImageIcon className="h-5 w-5" />
              )}
            </span>
            <p className="mt-3 text-xs font-semibold text-zinc-200">
              {uploading ? 'Uploading to Appwrite Storage...' : `Click to upload or drag & drop ${isPdf ? 'PDF' : 'image'}`}
            </p>
            <p className="mt-1 text-[11px] text-zinc-500">
              {isPdf ? 'PDF document up to 10 MB' : 'PNG, JPG, WebP, or AVIF — optimized automatically'}
            </p>
          </button>
        )}
      </div>

      {hint && <p className="mt-1.5 text-[11px] text-zinc-500">{hint}</p>}
    </div>
  );
}
