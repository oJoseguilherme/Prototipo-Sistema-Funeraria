import React, { useEffect, useRef, useState } from 'react';
import { Upload, Trash2, ZoomIn, Download, FileImage } from 'lucide-react';
import type { AttachmentRef } from '../../types';
import {
  deleteAttachmentDataUrl,
  fileToDataUrl,
  getAttachmentDataUrl,
  saveAttachmentDataUrl,
} from '../../services/storage';
import { formatFileSize, generateId } from '../../utils/formatters';
import { ImageLightbox } from './ImageLightbox';

interface AttachmentUploaderProps {
  label: string;
  description?: string;
  required?: boolean;
  readOnly?: boolean;
  attachments: AttachmentRef[];
  onChange?: (next: AttachmentRef[]) => void;
}

export const AttachmentUploader: React.FC<AttachmentUploaderProps> = ({
  label,
  description,
  required = false,
  readOnly = false,
  attachments,
  onChange,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [lightbox, setLightbox] = useState<{ src: string; name: string } | null>(null);

  useEffect(() => {
    let active = true;
    const loadUrls = async () => {
      const next: Record<string, string> = {};
      for (const att of attachments) {
        if (att.previewUrl) {
          next[att.id] = att.previewUrl;
        } else {
          const stored = await getAttachmentDataUrl(att.id);
          if (stored) next[att.id] = stored;
        }
      }
      if (active) setUrls(next);
    };
    loadUrls();
    return () => {
      active = false;
    };
  }, [attachments]);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || !onChange) return;
    const newRefs: AttachmentRef[] = [];
    const newUrls: Record<string, string> = {};

    for (const file of Array.from(fileList)) {
      if (!file.type.startsWith('image/')) continue;
      const id = generateId('att');
      const dataUrl = await fileToDataUrl(file);
      await saveAttachmentDataUrl(id, dataUrl);
      newUrls[id] = dataUrl;
      newRefs.push({
        id,
        name: file.name,
        mimeType: file.type,
        size: file.size,
        uploadedAt: new Date().toISOString(),
      });
    }

    if (newRefs.length > 0) {
      setUrls((prev) => ({ ...prev, ...newUrls }));
      onChange([...attachments, ...newRefs]);
    }
  };

  const handleRemove = async (id: string) => {
    if (!onChange) return;
    await deleteAttachmentDataUrl(id);
    onChange(attachments.filter((a) => a.id !== id));
  };

  const handleDownload = (att: AttachmentRef) => {
    const src = urls[att.id];
    if (!src) return;
    const a = document.createElement('a');
    a.href = src;
    a.download = att.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <div>
          <span className="text-sm font-semibold text-slate-800">
            {label}
            {required && <span className="ml-1 text-red-600">*</span>}
          </span>
          {description && <p className="text-xs text-slate-500 mt-0.5">{description}</p>}
        </div>
        {attachments.length > 0 && (
          <span className="text-xs font-medium text-slate-500">
            {attachments.length} {attachments.length === 1 ? 'arquivo' : 'arquivos'}
          </span>
        )}
      </div>

      {!readOnly && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          onClick={() => inputRef.current?.click()}
          className={`mb-4 flex cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed px-6 py-6 text-center transition-colors ${
            dragging
              ? 'border-[#0F2537] bg-[#F2F6FA]'
              : 'border-slate-300 bg-slate-50/70 hover:border-slate-400 hover:bg-slate-50'
          }`}
        >
          <Upload className="h-6 w-6 text-[#16324A] mb-2" />
          <p className="text-sm font-medium text-slate-700">
            Arraste e solte as fotografias aqui ou <span className="text-[#0F2537] underline">selecione do computador</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">Formatos aceitos: JPG, PNG ou WEBP (múltiplas imagens)</p>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              handleFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </div>
      )}

      {attachments.length === 0 ? (
        readOnly ? (
          <div className="rounded-md border border-slate-200 bg-slate-50 px-4 py-5 text-center text-xs text-slate-500">
            Nenhum documento anexado.
          </div>
        ) : null
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {attachments.map((att) => {
            const src = urls[att.id];
            return (
              <div
                key={att.id}
                className="group overflow-hidden rounded-md border border-slate-200 bg-white transition-colors hover:border-slate-300"
              >
                <div
                  className="relative flex h-36 cursor-pointer items-center justify-center overflow-hidden bg-slate-100"
                  onClick={() => src && setLightbox({ src, name: att.name })}
                >
                  {src ? (
                    <img
                      src={src}
                      alt={att.name}
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                    />
                  ) : (
                    <FileImage className="h-8 w-8 text-slate-400" />
                  )}
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-900/0 opacity-0 transition-all group-hover:bg-slate-900/35 group-hover:opacity-100">
                    <span className="inline-flex items-center gap-1 rounded bg-white/95 px-2.5 py-1 text-xs font-medium text-slate-800 shadow">
                      <ZoomIn className="h-3.5 w-3.5" />
                      Ampliar
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-2.5 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-slate-700" title={att.name}>
                      {att.name}
                    </p>
                    <p className="text-[11px] text-slate-400">{formatFileSize(att.size)}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {src && (
                      <button
                        type="button"
                        onClick={() => handleDownload(att)}
                        className="rounded p-1 text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#0F2537]"
                        title="Baixar documento"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {!readOnly && (
                      <button
                        type="button"
                        onClick={() => handleRemove(att.id)}
                        className="rounded p-1 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                        title="Remover anexo"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ImageLightbox
        open={Boolean(lightbox)}
        src={lightbox?.src ?? null}
        fileName={lightbox?.name ?? ''}
        onClose={() => setLightbox(null)}
      />
    </div>
  );
};
