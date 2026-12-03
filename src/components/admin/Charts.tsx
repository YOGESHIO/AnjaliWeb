"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

/**
 * Single-series charts for the admin dashboard. One series = one colour (royal blue,
 * validated against the white surface), no legend box (the card title names it),
 * thin bars with a 4px rounded data end, hairline grid, hover tooltip, and a table view.
 */
const SERIES = "#2563EB";
const GRID = "#EEF0F3";
const AXIS_TEXT = "#6B7280";

export type Datum = { label: string; value: number };

function TooltipBox({ active, payload, label, unit }: { active?: boolean; payload?: { value: number }[]; label?: string; unit: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs shadow-md">
      <p className="font-semibold text-gray-900">{label}</p>
      <p className="mt-0.5 flex items-center gap-1.5 text-gray-700">
        <span className="h-2 w-2 rounded-sm" style={{ background: SERIES }} />
        {payload[0].value.toLocaleString("en-IN")} {unit}
      </p>
    </div>
  );
}

function DataTable({ data, unit }: { data: Datum[]; unit: string }) {
  return (
    <details className="mt-2 text-xs">
      <summary className="cursor-pointer text-gray-500 hover:text-gray-800">View as table</summary>
      <table className="mt-2 w-full">
        <tbody>
          {data.map((d) => (
            <tr key={d.label} className="border-b border-gray-100">
              <td className="py-1 text-gray-600">{d.label}</td>
              <td className="py-1 text-right tabular-nums text-gray-900">
                {d.value.toLocaleString("en-IN")} {unit}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

/** Vertical columns over time (e.g. monthly enquiries). */
export function ColumnChart({ data, unit = "enquiries", height = 240 }: { data: Datum[]; unit?: string; height?: number }) {
  const max = Math.max(0, ...data.map((d) => d.value));
  return (
    <div>
      <div style={{ height }} role="img" aria-label={`Column chart of ${unit}: ${data.map((d) => `${d.label} ${d.value}`).join(", ")}`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 4, left: -18, bottom: 0 }} barCategoryGap="30%">
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: GRID }} tick={{ fontSize: 11, fill: AXIS_TEXT }} interval="preserveStartEnd" minTickGap={8} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: AXIS_TEXT }} domain={[0, max === 0 ? 4 : "auto"]} />
            <Tooltip cursor={{ fill: "rgba(37,99,235,0.06)" }} content={<TooltipBox unit={unit} />} />
            <Bar dataKey="value" fill={SERIES} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <DataTable data={data} unit={unit} />
    </div>
  );
}

/** Horizontal bars for ranked categories (programs, countries, sources). Labels sit on the axis; values at the bar tip. */
export function RankedBars({ data, unit = "enquiries", emptyText = "No data yet" }: { data: Datum[]; unit?: string; emptyText?: string }) {
  if (!data.length || data.every((d) => d.value === 0)) return <p className="py-8 text-center text-sm text-gray-500">{emptyText}</p>;
  const max = Math.max(...data.map((d) => d.value));
  return (
    <div>
      <ul className="space-y-2.5" aria-label={`Ranked ${unit}`}>
        {data.map((d) => (
          <li key={d.label} className="group" title={`${d.label}: ${d.value.toLocaleString("en-IN")} ${unit}`}>
            <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
              <span className="truncate text-gray-700">{d.label}</span>
              <span className="tabular-nums font-semibold text-gray-900">{d.value.toLocaleString("en-IN")}</span>
            </div>
            <div className="h-2.5 rounded-r bg-gray-100">
              <div className="h-full rounded-r transition-opacity group-hover:opacity-80" style={{ width: `${Math.max(2, (d.value / max) * 100)}%`, background: SERIES }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
