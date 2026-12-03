import type { Metadata } from "next";
import Link from "next/link";
import { Download, Plus, Search, Trash2, Repeat } from "lucide-react";
import { requireAdminPage } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { LEAD_SOURCES, LEAD_STATUSES, sourceLabel, statusLabel } from "@/lib/leads";
import { leadWhere, pickLeadFilters } from "@/lib/lead-query";
import { countryName } from "@/lib/countries";
import { formatDateShort, formatDateTime } from "@/lib/dates";
import { formatLeadNumber } from "@/lib/utils";
import { Badge, EmptyState, PageHeader, Pagination, withParams } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Leads" };

const PAGE_SIZE = 25;
const tone = (s: string) => LEAD_STATUSES.find((x) => x.value === s)?.tone ?? "gray";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function LeadsPage({ searchParams }: Props) {
  const admin = await requireAdminPage("leads:view");
  const sp = await searchParams;
  const filters = pickLeadFilters(sp);
  const page = Math.max(1, Number(sp.page) || 1);
  const s = await getSettings();
  const tz = s.booking.timezone;
  const where = leadWhere(filters, tz);

  const [leads, total, courses, countries, statusCounts] = await Promise.all([
    db.lead.findMany({
      where,
      orderBy: { lastSubmittedAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        leadNumber: true,
        fullName: true,
        phone: true,
        email: true,
        country: true,
        programInterest: true,
        companyName: true,
        source: true,
        status: true,
        mode: true,
        createdAt: true,
        lastSubmittedAt: true,
        submissionCount: true,
        nextFollowUpAt: true,
      },
    }),
    db.lead.count({ where }),
    db.course.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, title: true } }),
    db.lead.findMany({ where: { country: { not: null }, deletedAt: null }, distinct: ["country"], select: { country: true } }),
    db.lead.groupBy({ by: ["status"], where: { deletedAt: null }, _count: { _all: true } }),
  ]);

  const params = { ...filters } as Record<string, string | undefined>;
  const countMap = new Map(statusCounts.map((r) => [r.status, r._count._all]));
  const allCount = statusCounts.reduce((a, r) => a + r._count._all, 0);
  const inTrash = filters.trash === "1";
  const hasFilters = Object.keys(filters).some((k) => k !== "trash");
  const now = Date.now();

  return (
    <>
      <PageHeader
        title={inTrash ? "Leads – Trash" : "Leads"}
        description={inTrash ? "Deleted leads. Restore them, or erase them permanently." : "All enquiries from the website, WhatsApp, phone and manual entries."}
        actions={
          <>
            {can(admin.role, "leads:export") && (
              <a href={withParams("/admin/leads/export", params, {})} className="admin-btn admin-btn-secondary">
                <Download className="h-4 w-4" /> Export CSV
              </a>
            )}
            {can(admin.role, "leads:edit") && !inTrash && (
              <Link href="/admin/leads/new" className="admin-btn admin-btn-primary">
                <Plus className="h-4 w-4" /> Add lead
              </Link>
            )}
          </>
        }
      />

      {sp.deleted && <p className="mb-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">Lead moved to trash.</p>}
      {sp.purged && <p className="mb-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">Lead permanently erased.</p>}

      {/* Status tabs */}
      {!inTrash && (
        <div className="no-scrollbar -mx-4 mb-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          <Link href={withParams("/admin/leads", params, { status: undefined, page: undefined })} className={`rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap ${!filters.status ? "bg-navy text-white" : "bg-white text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50"}`}>
            All <span className="opacity-70">{allCount}</span>
          </Link>
          {LEAD_STATUSES.map((st) => (
            <Link
              key={st.value}
              href={withParams("/admin/leads", params, { status: st.value, page: undefined })}
              className={`rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap ${filters.status === st.value ? "bg-navy text-white" : "bg-white text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50"}`}
            >
              {st.label} <span className="opacity-70">{countMap.get(st.value) ?? 0}</span>
            </Link>
          ))}
        </div>
      )}

      {/* Filters */}
      <form method="get" className="admin-card mb-4 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
        {filters.status && <input type="hidden" name="status" value={filters.status} />}
        {inTrash && <input type="hidden" name="trash" value="1" />}
        <div className="relative sm:col-span-2">
          <label htmlFor="q" className="sr-only">Search</label>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input id="q" name="q" defaultValue={filters.q} placeholder="Name, phone, email, company, AEA-00012" className="admin-input !pl-9" />
        </div>
        <select name="course" defaultValue={filters.course ?? ""} className="admin-input" aria-label="Program">
          <option value="">All programs</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>{c.title}</option>
          ))}
          <option value="none">No program selected</option>
        </select>
        <select name="source" defaultValue={filters.source ?? ""} className="admin-input" aria-label="Source">
          <option value="">All sources</option>
          {LEAD_SOURCES.map((x) => (
            <option key={x.value} value={x.value}>{x.label}</option>
          ))}
        </select>
        <select name="country" defaultValue={filters.country ?? ""} className="admin-input" aria-label="Country">
          <option value="">All countries</option>
          {countries
            .map((c) => c.country!)
            .sort((a, b) => countryName(a).localeCompare(countryName(b)))
            .map((c) => (
              <option key={c} value={c}>{countryName(c)}</option>
            ))}
        </select>
        <select name="followUp" defaultValue={filters.followUp ?? ""} className="admin-input" aria-label="Follow-up">
          <option value="">Any follow-up</option>
          <option value="due">Follow-up due</option>
        </select>
        <div className="flex items-center gap-2 sm:col-span-2">
          <label htmlFor="from" className="text-xs text-gray-500">From</label>
          <input id="from" type="date" name="from" defaultValue={filters.from} className="admin-input" />
          <label htmlFor="to" className="text-xs text-gray-500">To</label>
          <input id="to" type="date" name="to" defaultValue={filters.to} className="admin-input" />
        </div>
        <div className="flex gap-2 lg:col-span-4 lg:justify-end">
          <button className="admin-btn admin-btn-primary">Apply filters</button>
          {hasFilters && (
            <Link href={inTrash ? "/admin/leads?trash=1" : "/admin/leads"} className="admin-btn admin-btn-secondary">
              Clear
            </Link>
          )}
          {can(admin.role, "leads:delete") && (
            <Link href={inTrash ? "/admin/leads" : "/admin/leads?trash=1"} className="admin-btn admin-btn-secondary">
              <Trash2 className="h-4 w-4" /> {inTrash ? "Back to leads" : "Trash"}
            </Link>
          )}
        </div>
      </form>

      {leads.length === 0 ? (
        <EmptyState title={hasFilters ? "No leads match these filters" : inTrash ? "Trash is empty" : "No leads yet"}>
          {!hasFilters && !inTrash && "Enquiries submitted on the website will appear here automatically."}
        </EmptyState>
      ) : (
        <>
          {/* Desktop table */}
          <div className="admin-card hidden overflow-x-auto md:block">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Lead</th>
                  <th>Contact</th>
                  <th>Program</th>
                  <th>Source</th>
                  <th>Status</th>
                  <th>Received</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((l) => {
                  const due = l.nextFollowUpAt && l.nextFollowUpAt.getTime() <= now;
                  return (
                    <tr key={l.id}>
                      <td>
                        <Link href={`/admin/leads/${l.id}`} className="font-semibold text-gray-900 hover:text-royal">
                          {l.fullName}
                        </Link>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-gray-500">
                          {formatLeadNumber(l.leadNumber)}
                          {l.submissionCount > 1 && (
                            <span className="inline-flex items-center gap-0.5 text-amber-700" title="Repeat enquiries">
                              <Repeat className="h-3 w-3" /> {l.submissionCount}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="text-gray-700">
                        <div>{l.phone ?? "—"}</div>
                        <div className="max-w-[14rem] truncate text-xs text-gray-500">{l.email}</div>
                      </td>
                      <td className="max-w-[14rem]">
                        <div className="truncate">{l.programInterest ?? "—"}</div>
                        <div className="text-xs text-gray-500">{[l.companyName, countryName(l.country)].filter((x) => x && x !== "—").join(" · ")}</div>
                      </td>
                      <td className="whitespace-nowrap text-gray-600">{sourceLabel(l.source)}</td>
                      <td>
                        <Badge tone={tone(l.status)}>{statusLabel(l.status)}</Badge>
                        {l.nextFollowUpAt && (
                          <div className={`mt-1 text-xs ${due ? "font-semibold text-red-700" : "text-gray-500"}`}>
                            Follow-up {formatDateShort(l.nextFollowUpAt, tz)}
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap text-gray-600" title={formatDateTime(l.createdAt, tz)}>
                        {formatDateShort(l.lastSubmittedAt, tz)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <ul className="space-y-2 md:hidden">
            {leads.map((l) => (
              <li key={l.id}>
                <Link href={`/admin/leads/${l.id}`} className="admin-card block p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{l.fullName}</p>
                      <p className="text-xs text-gray-500">
                        {formatLeadNumber(l.leadNumber)} · {formatDateShort(l.lastSubmittedAt, tz)}
                      </p>
                    </div>
                    <Badge tone={tone(l.status)}>{statusLabel(l.status)}</Badge>
                  </div>
                  <p className="mt-2 truncate text-sm text-gray-700">{l.programInterest ?? "General enquiry"}</p>
                  <p className="truncate text-xs text-gray-500">{[l.phone, l.email].filter(Boolean).join(" · ")}</p>
                </Link>
              </li>
            ))}
          </ul>
          <Pagination base="/admin/leads" params={params} page={page} pageSize={PAGE_SIZE} total={total} />
        </>
      )}
    </>
  );
}
