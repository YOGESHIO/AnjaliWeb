"use client";

import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Plus, Trash2, Upload, X } from "lucide-react";
import { useFieldError } from "./ActionForm";
import { cn } from "@/lib/utils";

type Common = { name: string; label: string; help?: string; required?: boolean; className?: string };

export function FieldShell({ name, label, help, required, className, children }: Common & { children: React.ReactNode }) {
  const error = useFieldError(name);
  return (
    <div className={className}>
      <label htmlFor={`f-${name}`} className="admin-label">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </label>
      {children}
      {help && !error && <p className="mt-1 text-xs text-gray-500">{help}</p>}
      {error && (
        <p className="mt-1 text-xs text-red-700" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function AField({
  type = "text",
  defaultValue,
  placeholder,
  maxLength,
  ...common
}: Common & { type?: string; defaultValue?: string | number | null; placeholder?: string; maxLength?: number }) {
  const error = useFieldError(common.name);
  return (
    <FieldShell {...common}>
      <input
        id={`f-${common.name}`}
        name={common.name}
        type={type}
        defaultValue={defaultValue ?? ""}
        placeholder={placeholder}
        maxLength={maxLength}
        required={common.required}
        aria-invalid={Boolean(error) || undefined}
        className="admin-input"
      />
    </FieldShell>
  );
}

export function ATextarea({ defaultValue, rows = 4, placeholder, ...common }: Common & { defaultValue?: string | null; rows?: number; placeholder?: string }) {
  const error = useFieldError(common.name);
  return (
    <FieldShell {...common}>
      <textarea
        id={`f-${common.name}`}
        name={common.name}
        defaultValue={defaultValue ?? ""}
        rows={rows}
        placeholder={placeholder}
        required={common.required}
        aria-invalid={Boolean(error) || undefined}
        className="admin-input"
      />
    </FieldShell>
  );
}

export function ASelect({
  options,
  defaultValue,
  ...common
}: Common & { options: { value: string; label: string }[]; defaultValue?: string | null }) {
  return (
    <FieldShell {...common}>
      <select id={`f-${common.name}`} name={common.name} defaultValue={defaultValue ?? ""} className="admin-input" required={common.required}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

export function ACheckbox({ name, label, defaultChecked, help }: { name: string; label: string; defaultChecked?: boolean; help?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 text-sm">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-[#142B4A]" />
      <span>
        <span className="font-medium text-gray-800">{label}</span>
        {help && <span className="block text-xs text-gray-500">{help}</span>}
      </span>
    </label>
  );
}

/** Uploads a file to the media library and returns its URL. */
export async function uploadFile(file: File): Promise<{ url: string; mimeType: string }> {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) throw new Error(data.message || "Upload failed.");
  return { url: data.url, mimeType: data.mimeType };
}

/** URL field with an upload button and preview. Used for images and videos. */
export function MediaUrlField({
  kind = "image",
  defaultValue,
  ...common
}: Common & { kind?: "image" | "video"; defaultValue?: string | null }) {
  const [value, setValue] = useState(defaultValue ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const isImage = kind === "image";

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setErr(null);
    try {
      const { url } = await uploadFile(file);
      setValue(url);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <FieldShell {...common} help={common.help ?? (isImage ? "Upload an image or paste an image URL." : "Paste a YouTube / Vimeo link, or upload an MP4 / WEBM file.")}>
      <div className="flex gap-2">
        <input
          id={`f-${common.name}`}
          name={common.name}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="admin-input"
          placeholder={isImage ? "/media/... or https://..." : "https://www.youtube.com/watch?v=..."}
        />
        <button type="button" onClick={() => fileRef.current?.click()} className="admin-btn admin-btn-secondary shrink-0" disabled={busy}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          <span className="hidden sm:inline">Upload</span>
        </button>
        {value && (
          <button type="button" onClick={() => setValue("")} className="admin-btn admin-btn-secondary shrink-0" aria-label="Clear">
            <X className="h-4 w-4" />
          </button>
        )}
        <input
          ref={fileRef}
          type="file"
          className="hidden"
          accept={isImage ? "image/jpeg,image/png,image/webp,image/gif,image/avif" : "video/mp4,video/webm"}
          onChange={(e) => onFile(e.target.files?.[0])}
        />
      </div>
      {err && <p className="mt-1 text-xs text-red-700">{err}</p>}
      {value && isImage && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="" className="mt-2 h-28 w-auto max-w-full rounded-lg border border-gray-200 object-cover" />
      )}
      {!value && isImage && (
        <div className="mt-2 flex h-20 w-32 items-center justify-center rounded-lg border border-dashed border-gray-300 text-gray-400">
          <ImagePlus className="h-6 w-6" />
        </div>
      )}
    </FieldShell>
  );
}

/** Repeatable group of text fields, serialised as JSON into a hidden input. */
export function ObjectListEditor({
  name,
  label,
  help,
  fields,
  defaultValue,
  addLabel = "Add item",
}: {
  name: string;
  label: string;
  help?: string;
  fields: { name: string; label: string; type: "text" | "textarea" }[];
  defaultValue?: Record<string, string>[] | null;
  addLabel?: string;
}) {
  const blank = () => Object.fromEntries(fields.map((f) => [f.name, ""]));
  const [items, setItems] = useState<Record<string, string>[]>(defaultValue?.length ? defaultValue : []);
  const error = useFieldError(name);

  const update = (i: number, key: string, v: string) => setItems((list) => list.map((it, j) => (j === i ? { ...it, [key]: v } : it)));
  const move = (i: number, d: number) =>
    setItems((list) => {
      const next = [...list];
      const j = i + d;
      if (j < 0 || j >= next.length) return list;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  return (
    <div>
      <p className="admin-label">{label}</p>
      {help && <p className="-mt-1 mb-2 text-xs text-gray-500">{help}</p>}
      <input type="hidden" name={name} value={JSON.stringify(items)} />
      <div className="space-y-3">
        {items.map((item, i) => (
          <div key={i} className="rounded-lg border border-gray-200 bg-gray-50/60 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-500">#{i + 1}</span>
              <div className="flex gap-1">
                <button type="button" onClick={() => move(i, -1)} className="rounded p-1 text-gray-500 hover:bg-gray-200" aria-label="Move up">
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button type="button" onClick={() => move(i, 1)} className="rounded p-1 text-gray-500 hover:bg-gray-200" aria-label="Move down">
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setItems((list) => list.filter((_, j) => j !== i))}
                  className="rounded p-1 text-red-600 hover:bg-red-50"
                  aria-label="Remove"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className={cn("grid gap-2", fields.length > 1 && fields.every((f) => f.type === "text") && "sm:grid-cols-2")}>
              {fields.map((f) =>
                f.type === "textarea" ? (
                  <textarea
                    key={f.name}
                    aria-label={f.label}
                    placeholder={f.label}
                    value={item[f.name] ?? ""}
                    onChange={(e) => update(i, f.name, e.target.value)}
                    className="admin-input !min-h-[4.5rem]"
                  />
                ) : (
                  <input
                    key={f.name}
                    aria-label={f.label}
                    placeholder={f.label}
                    value={item[f.name] ?? ""}
                    onChange={(e) => update(i, f.name, e.target.value)}
                    className="admin-input"
                  />
                ),
              )}
            </div>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => setItems((l) => [...l, blank()])} className="admin-btn admin-btn-secondary mt-3">
        <Plus className="h-4 w-4" /> {addLabel}
      </button>
      {error && <p className="mt-1 text-xs text-red-700">{error}</p>}
    </div>
  );
}
