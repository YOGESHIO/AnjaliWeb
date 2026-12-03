import { getCountries, getCountryCallingCode, type CountryCode } from "libphonenumber-js/min";
import { COUNTRY_NAMES } from "@/lib/country-names";

export type CountryOption = { code: string; name: string; dial: string };

let cache: CountryOption[] | null = null;

/** All countries with ISO code, English name and dialling code. India is listed first. */
export function countryOptions(): CountryOption[] {
  if (cache) return cache;
  const list = getCountries()
    .map((code) => ({ code, name: COUNTRY_NAMES[code] ?? code, dial: `+${getCountryCallingCode(code as CountryCode)}` }))
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
  const india = list.find((c) => c.code === "IN")!;
  cache = [india, ...list.filter((c) => c.code !== "IN")];
  return cache;
}

export function countryName(code?: string | null) {
  if (!code) return "—";
  return COUNTRY_NAMES[code] ?? code;
}

export function isCountryCode(code: string) {
  return (getCountries() as string[]).includes(code);
}
