"use client";

import { useMemo } from "react";
import { countryOptions } from "@/lib/countries";
import { cn } from "@/lib/utils";

export function Field({
  label,
  name,
  error,
  required,
  children,
  hint,
  className,
}: {
  label: string;
  name: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
  hint?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={name} className="field-label">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {error && (
        <p id={`${name}-error`} className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function CountrySelect({
  id,
  value,
  onChange,
  invalid,
  withDial = false,
  className,
  ariaLabel,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  invalid?: boolean;
  withDial?: boolean;
  className?: string;
  ariaLabel?: string;
}) {
  const options = useMemo(() => countryOptions(), []);
  return (
    <select
      id={id}
      className={cn("field", className)}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-invalid={invalid || undefined}
      aria-label={ariaLabel}
      autoComplete="country"
    >
      {options.map((c) => (
        <option key={c.code} value={c.code}>
          {withDial ? `${c.name} (${c.dial})` : c.name}
        </option>
      ))}
    </select>
  );
}

/** Phone input with a country dial-code selector (drives international validation). */
export function PhoneInput({
  country,
  onCountryChange,
  value,
  onChange,
  error,
  id = "phone",
}: {
  country: string;
  onCountryChange: (v: string) => void;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  id?: string;
}) {
  const options = useMemo(() => countryOptions(), []);
  const dial = options.find((c) => c.code === country)?.dial ?? "";
  return (
    <div className="flex gap-2">
      <div className="relative w-[6.5rem] shrink-0">
        <select
          aria-label="Country dialling code"
          className="field absolute inset-0 cursor-pointer opacity-0"
          value={country}
          onChange={(e) => onCountryChange(e.target.value)}
        >
          {options.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name} ({c.dial})
            </option>
          ))}
        </select>
        <div className="field pointer-events-none flex items-center justify-between !pr-2 font-semibold" aria-hidden>
          <span>
            {country} {dial}
          </span>
          <span className="text-xs text-muted">▾</span>
        </div>
      </div>
      <input
        id={id}
        name={id}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        className="field"
        placeholder="Mobile number"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        maxLength={20}
      />
    </div>
  );
}

/** Honeypot field: hidden from people, often filled by bots. */
export function Honeypot({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
      <label>
        Leave this field empty
        <input type="text" tabIndex={-1} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} name="website" />
      </label>
    </div>
  );
}

export function guessCountry(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz === "Asia/Kolkata" || tz === "Asia/Calcutta") return "IN";
    const region = navigator.language.split("-")[1];
    if (region && /^[A-Z]{2}$/.test(region)) return region;
  } catch {
    /* ignore */
  }
  return "IN";
}
