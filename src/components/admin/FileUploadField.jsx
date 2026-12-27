import React, { useRef, useState } from 'react';
import { FileText, Loader2, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { storageService } from '@/services/appwrite/storageService';
import { getSafeErrorMessage } from '@/utils/security';

/**
 * Reusable Appwrite Storage uploader supporting validated image and PDF uploads,
 * preview display, safe replacement, and deletion.
 */
export function FileUploadField({
  label,
  bucketId,
  fileId,
  accept = 'image/png,image/jpeg,image/webp,image/avif',
  isPdf = false,
  onUploaded,
  onRemove,
  hint,
}) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  const previewUrl = fileId ? storageService.getFileViewUrl(bucketId, fileId) : '';

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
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

  return (
    <div className="min-w-0">
      {label && <p className="mb-1.5 text-xs font-medium text-zinc-300">{label}</p>}

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-[#14141b] p-3.5 sm:gap-4">
        {previewUrl && !isPdf && (
          <img
            src={previewUrl}
            alt="Uploaded preview"
            className="h-16 w-24 shrink-0 rounded-lg border border-white/10 object-cover"
          />
        )}

        {fileId && isPdf && (
          <div className="flex min-w-0 items-center gap-2 rounded-lg border border-[#ff5c00]/30 bg-[#ff5c00]/10 px-3 py-2 text-xs text-[#ff8a47]">
            <FileText className="h-4 w-4 shrink-0" />
            <span className="max-w-[160px] truncate">{fileId}</span>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5">
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#1c1c25] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:border-[#ff5c00] disabled:opacity-60"
          >
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#ff5c00]" />
            ) : (
              <Upload className="h-3.5 w-3.5 text-[#ff5c00]" />
            )}
            <span>{uploading ? 'Uploading...' : fileId ? 'Replace File' : 'Upload File'}</span>
          </button>

          {fileId && onRemove && (
            <button
              type="button"
              onClick={handleRemove}
              disabled={uploading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-950/30 px-3 py-2 text-xs font-medium text-red-300 hover:bg-red-950/60 disabled:opacity-60"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove
            </button>
          )}
        </div>
      </div>

      {hint && <p className="mt-1 text-[11px] text-zinc-500">{hint}</p>}
    </div>
  );
}

