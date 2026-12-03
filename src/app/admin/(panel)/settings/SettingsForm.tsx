"use client";

import { ActionForm, useFieldError } from "@/components/admin/ActionForm";
import { ACheckbox, AField, ATextarea, FieldShell, MediaUrlField } from "@/components/admin/Fields";
import { WEEKDAYS, type SettingGroupSpec } from "@/lib/settings-schema";
import { saveSettingsAction } from "../../_actions/settings";

function DaysField({ name, label, value }: { name: string; label: string; value: number[] }) {
  const error = useFieldError(name);
  return (
    <fieldset>
      <legend className="admin-label">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {WEEKDAYS.map((d, i) => (
          <label key={d} className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm has-[:checked]:border-navy has-[:checked]:bg-navy has-[:checked]:text-white">
            <input type="checkbox" name={name} value={i} defaultChecked={value.includes(i)} className="sr-only" /> {d}
          </label>
        ))}
      </div>
      {error && <p className="mt-1 text-xs text-red-700">{error}</p>}
    </fieldset>
  );
}

function ColorField({ name, label, value }: { name: string; label: string; value: string }) {
  return (
    <FieldShell name={name} label={label}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          defaultValue={value}
          aria-label={`${label} picker`}
          className="h-10 w-12 cursor-pointer rounded border border-gray-300"
          onChange={(e) => {
            const text = e.currentTarget.nextElementSibling as HTMLInputElement;
            text.value = e.currentTarget.value.toUpperCase();
          }}
        />
        <input id={`f-${name}`} name={name} defaultValue={value} className="admin-input font-mono" maxLength={7} />
      </div>
    </FieldShell>
  );
}

export function SettingsGroupForm({ spec, values, timezones }: { spec: SettingGroupSpec; values: Record<string, unknown>; timezones: string[] }) {
  return (
    <ActionForm action={saveSettingsAction} submitLabel={`Save ${spec.title.toLowerCase()}`} className="space-y-4">
      <input type="hidden" name="group" value={spec.key} />
      <div className="grid gap-4 sm:grid-cols-2">
        {spec.fields.map((f) => {
          const v = values[f.name];
          const wide = f.type === "textarea" || f.type === "dates" || f.type === "days" || f.type === "image" || f.type === "bool";
          const cls = wide ? "sm:col-span-2" : undefined;
          switch (f.type) {
            case "bool":
              return <div key={f.name} className={cls}><ACheckbox name={f.name} label={f.label} help={f.help} defaultChecked={Boolean(v)} /></div>;
            case "textarea":
              return <ATextarea key={f.name} name={f.name} label={f.label} help={f.help} defaultValue={String(v ?? "")} rows={3} className={cls} />;
            case "dates":
              return <ATextarea key={f.name} name={f.name} label={f.label} help={f.help} defaultValue={Array.isArray(v) ? v.join("\n") : ""} rows={3} className={cls} />;
            case "image":
              return <MediaUrlField key={f.name} name={f.name} label={f.label} help={f.help} defaultValue={String(v ?? "")} className={cls} />;
            case "days":
              return <div key={f.name} className={cls}><DaysField name={f.name} label={f.label} value={Array.isArray(v) ? (v as number[]) : []} /></div>;
            case "color":
              return <ColorField key={f.name} name={f.name} label={f.label} value={String(v ?? "#000000")} />;
            case "timezone":
              return (
                <FieldShell key={f.name} name={f.name} label={f.label} help={f.help}>
                  <input id={`f-${f.name}`} name={f.name} list="tz-list" defaultValue={String(v ?? "")} className="admin-input" />
                  <datalist id="tz-list">{timezones.map((t) => <option key={t} value={t} />)}</datalist>
                </FieldShell>
              );
            default:
              return (
                <AField
                  key={f.name}
                  name={f.name}
                  label={f.label}
                  help={f.help}
                  type={f.type === "number" ? "number" : f.type === "email" ? "email" : f.type === "tel" ? "tel" : f.type === "url" ? "url" : f.type === "time" ? "time" : "text"}
                  defaultValue={v === undefined || v === null ? "" : String(v)}
                />
              );
          }
        })}
      </div>
    </ActionForm>
  );
}
