"use client";

import { ActionForm } from "@/components/admin/ActionForm";
import { AField, ATextarea, MediaUrlField, ObjectListEditor } from "@/components/admin/Fields";
import type { FieldDef } from "@/lib/content";
import { saveBlockAction } from "../../_actions/content";

/** Renders an editor for any content block from its field definitions. */
export function BlockForm({ blockKey, fields, values }: { blockKey: string; fields: FieldDef[]; values: Record<string, unknown> }) {
  return (
    <ActionForm action={saveBlockAction} submitLabel="Save & publish" className="space-y-5">
      <input type="hidden" name="key" value={blockKey} />
      {fields.map((f) => {
        const v = values[f.name];
        switch (f.type) {
          case "textarea":
            return <ATextarea key={f.name} name={f.name} label={f.label} help={f.help} defaultValue={String(v ?? "")} rows={4} />;
          case "image":
          case "video":
            return <MediaUrlField key={f.name} name={f.name} label={f.label} help={f.help} kind={f.type} defaultValue={String(v ?? "")} />;
          case "list":
            return <ATextarea key={f.name} name={f.name} label={f.label} help={f.help} defaultValue={Array.isArray(v) ? v.join("\n") : ""} rows={4} />;
          case "objectList":
            return (
              <ObjectListEditor
                key={f.name}
                name={f.name}
                label={f.label}
                help={f.help}
                fields={f.fields}
                defaultValue={Array.isArray(v) ? (v as Record<string, string>[]) : []}
              />
            );
          default:
            return <AField key={f.name} name={f.name} label={f.label} help={f.help} type={f.type === "url" ? "url" : "text"} defaultValue={String(v ?? "")} />;
        }
      })}
    </ActionForm>
  );
}
