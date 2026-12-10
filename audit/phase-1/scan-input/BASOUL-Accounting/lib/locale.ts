import { cookies } from "next/headers";
import { dictionaries, normalizeLocale } from "@/lib/i18n";

export async function getLocale() {
  const store = await cookies();
  return normalizeLocale(store.get("basoul_locale")?.value);
}

export async function getDictionary() {
  const locale = await getLocale();
  return { locale, dictionary: dictionaries[locale] };
}
