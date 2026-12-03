"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, FileVideo, Loader2, Upload } from "lucide-react";
import { ActionButton, ActionForm } from "@/components/admin/ActionForm";
import { uploadFile } from "@/components/admin/Fields";
import { deleteMediaAction, updateMediaAction } from "../../_actions/media";

export function MediaUploader() {
  const router = useRouter();
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<string[]>([]);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    const out: string[] = [];
    for (const f of Array.from(files)) {
      try {
        await uploadFile(f);
        out.push(`✓ ${f.name}`);
      } catch (e) {
        out.push(`✗ ${f.name}: ${e instanceof Error ? e.message : "failed"}`);
      }
    }
    setMessages(out);
    setBusy(false);
    if (ref.current) ref.current.value = "";
    router.refresh();
  }

  return (
    <div
      className="admin-card flex flex-col items-center justify-center gap-3 border-2 border-dashed p-6 text-center"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        onFiles(e.dataTransfer.files);
      }}
    >
      <Upload className="h-7 w-7 text-gray-400" />
      <p className="text-sm text-gray-600">Drag & drop files here, or</p>
      <button type="button" onClick={() => ref.current?.click()} disabled={busy} className="admin-btn admin-btn-primary">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Choose files
      </button>
      <p className="text-xs text-gray-500">JPG, PNG, WEBP, GIF, AVIF images or MP4 / WEBM videos. For long videos, upload to YouTube and paste the link instead.</p>
      <input ref={ref} type="file" multiple className="hidden" accept="image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/webm" onChange={(e) => onFiles(e.target.files)} />
      {messages.length > 0 && (
        <ul className="text-left text-xs text-gray-600">
          {messages.map((m) => <li key={m}>{m}</li>)}
        </ul>
      )}
    </div>
  );
}

export function MediaCard({ asset }: { asset: { id: string; url: string; mimeType: string; originalName: string; size: number; altText: string | null; caption: string | null } }) {
  const [copied, setCopied] = useState(false);
  const isImage = asset.mimeType.startsWith("image/");
  return (
    <div className="admin-card overflow-hidden">
      <div className="relative aspect-video bg-gray-100">
        {isImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={asset.url} alt={asset.altText ?? ""} loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-gray-400"><FileVideo className="h-10 w-10" /></div>
        )}
      </div>
      <div className="space-y-3 p-3">
        <div>
          <p className="truncate text-sm font-medium" title={asset.originalName}>{asset.originalName}</p>
          <p className="text-xs text-gray-500">{asset.mimeType} · {(asset.size / 1024 / 1024).toFixed(2)} MB</p>
        </div>
        <button
          type="button"
          className="admin-btn admin-btn-secondary w-full"
          onClick={async () => {
            await navigator.clipboard.writeText(asset.url);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? "Copied" : "Copy link"}
        </button>
        <details>
          <summary className="cursor-pointer text-xs font-semibold text-gray-600">Edit details</summary>
          <ActionForm action={updateMediaAction} inlineStatus className="mt-2 space-y-2" submitLabel="Save">
            <input type="hidden" name="id" value={asset.id} />
            <input name="altText" defaultValue={asset.altText ?? ""} placeholder="Alt text (describe the image)" className="admin-input" aria-label="Alt text" />
            <input name="caption" defaultValue={asset.caption ?? ""} placeholder="Caption" className="admin-input" aria-label="Caption" />
          </ActionForm>
          <div className="mt-2">
            <ActionButton action={deleteMediaAction} values={{ id: asset.id }} variant="danger" confirm="Delete this file permanently?">Delete file</ActionButton>
          </div>
        </details>
      </div>
    </div>
  );
}
