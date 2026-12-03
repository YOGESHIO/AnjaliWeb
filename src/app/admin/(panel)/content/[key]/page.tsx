import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdminPage } from "@/lib/auth";
import { CONTENT_BLOCKS, getBlock, type BlockKey } from "@/lib/content";
import { Card, PageHeader } from "@/components/admin/ui";
import { ActionButton } from "@/components/admin/ActionForm";
import { BlockForm } from "../BlockForm";
import { resetBlockAction } from "../../../_actions/content";

export const metadata: Metadata = { title: "Edit content" };

export default async function BlockEditPage({ params, searchParams }: { params: Promise<{ key: string }>; searchParams: Promise<{ reset?: string }> }) {
  await requireAdminPage("content:edit");
  const key = decodeURIComponent((await params).key) as BlockKey;
  const def = CONTENT_BLOCKS[key];
  if (!def) notFound();
  const { reset } = await searchParams;
  const values = (await getBlock(key)) as Record<string, unknown>;
  const preview = key.startsWith("home") ? "/" : "/about";

  return (
    <>
      <PageHeader
        back={{ href: "/admin/content", label: "Page content" }}
        title={def.title}
        description={def.description}
        actions={<a href={preview} target="_blank" rel="noopener" className="admin-btn admin-btn-secondary">Preview page</a>}
      />
      {reset && <p className="mb-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">Restored the default content.</p>}
      <Card className="max-w-3xl">
        <BlockForm blockKey={key} fields={def.fields} values={values} />
      </Card>
      <div className="admin-card mt-6 max-w-3xl p-4">
        <p className="text-sm font-semibold">Restore defaults</p>
        <p className="mb-3 mt-1 text-xs text-gray-500">Discard your edits to this section and go back to the original text.</p>
        <ActionButton action={resetBlockAction} values={{ key }} variant="danger" confirm="Discard all edits to this section?">Restore defaults</ActionButton>
      </div>
    </>
  );
}
