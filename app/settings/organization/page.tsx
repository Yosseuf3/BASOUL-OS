"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/components/i18n/language-provider";
import { deleteOrganizationLogo, loadOrganizationProfileSettings, updateOrganizationProfileSettings, uploadOrganizationLogo } from "@/lib/organizations/settings";
import "../../login/login.css";

type GeographyCountry = { name: string; code: string; regions: string[] };

export default function OrganizationSettingsPage() {
  const router = useRouter();
  const { locale, text } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [organizationSlug, setOrganizationSlug] = useState("");
  const [legalName, setLegalName] = useState("");
  const [countryCode, setCountryCode] = useState("SA");
  const [region, setRegion] = useState("");
  const [city, setCity] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [phone, setPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [taxNumber, setTaxNumber] = useState("");
  const [logoPath, setLogoPath] = useState<string | null>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [logoBusy, setLogoBusy] = useState(false);
  const [countries, setCountries] = useState<GeographyCountry[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [geographyBusy, setGeographyBusy] = useState(true);
  const [citiesBusy, setCitiesBusy] = useState(false);

  const selectedCountry = useMemo(() => countries.find((item) => item.code === countryCode), [countries, countryCode]);
  const regions = selectedCountry?.regions ?? [];

  useEffect(() => {
    void (async () => {
      try {
        const settings = await loadOrganizationProfileSettings();
        if (!settings) { router.replace("/login"); return; }
        setOrganizationId(settings.organizationId);
        setOrganizationName(settings.organizationName);
        setOrganizationSlug(settings.organizationSlug);
        setLegalName(settings.legalName);
        setCountryCode(settings.countryCode || "SA");
        setRegion(settings.region);
        setCity(settings.city);
        setAddressLine(settings.addressLine);
        setPhone(settings.phone);
        setContactEmail(settings.contactEmail);
        setTaxNumber(settings.taxNumber);
        setLogoPath(settings.logoPath);
        setLogoUrl(settings.logoUrl);
      } catch (cause) {
        if (cause instanceof Error && cause.message === "ORGANIZATION_OWNER_REQUIRED") {
          setError(text("إعدادات المؤسسة متاحة لمالك المؤسسة فقط.", "Organization settings are available to the organization Owner only."));
        } else {
          setError(text("تعذر تحميل بيانات المؤسسة.", "Unable to load organization settings."));
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [router, text]);

  useEffect(() => {
    void (async () => {
      try {
        const response = await fetch("/api/geography?level=countries");
        if (!response.ok) throw new Error("geography unavailable");
        const payload = await response.json();
        setCountries(payload.countries ?? []);
      } catch {
        setError(text("تعذر تحميل بيانات الدول حاليًا.", "Unable to load country data right now."));
      } finally {
        setGeographyBusy(false);
      }
    })();
  }, [text]);

  useEffect(() => {
    if (!selectedCountry) return;
    if (regions.length > 0 && !region) { setCities([]); return; }
    let cancelled = false;
    void (async () => {
      setCitiesBusy(true);
      try {
        const params = new URLSearchParams({ level: "cities", country: selectedCountry.name });
        if (region) params.set("region", region);
        const response = await fetch(`/api/geography?${params.toString()}`);
        if (!response.ok) throw new Error("cities unavailable");
        const payload = await response.json();
        if (!cancelled) setCities(payload.cities ?? []);
      } catch {
        if (!cancelled) setCities([]);
      } finally {
        if (!cancelled) setCitiesBusy(false);
      }
    })();
    return () => { cancelled = true; };
  }, [selectedCountry, region, regions.length]);

  function changeCountry(nextCode: string) {
    setCountryCode(nextCode);
    setRegion("");
    setCity("");
    setCities([]);
  }

  function changeRegion(nextRegion: string) {
    setRegion(nextRegion);
    setCity("");
    setCities([]);
  }

  async function changeLogo(file: File | undefined) {
    if (!file || logoBusy || !organizationId) return;
    setLogoBusy(true); setMessage(""); setError("");
    try {
      const uploaded = await uploadOrganizationLogo(organizationId, file);
      setLogoUrl(uploaded.url || URL.createObjectURL(file));
      setLogoPath(uploaded.path);
      setMessage(text("تم رفع لوجو المنشأة بنجاح.", "Organization logo uploaded successfully."));
    } catch (cause) {
      const code = cause instanceof Error ? cause.message : "";
      setError(code === "LOGO_TOO_LARGE"
        ? text("حجم اللوجو أكبر من 2 ميجابايت.", "The logo is larger than 2 MB.")
        : code === "LOGO_TYPE_UNSUPPORTED" || code === "LOGO_EMPTY"
          ? text("نوع الملف غير مدعوم. اختر صورة PNG أو JPG أو WebP.", "Unsupported file type. Choose a PNG, JPG, or WebP image.")
          : text("تعذر رفع اللوجو. تحقق من صلاحيات المالك وحاول مرة أخرى.", "Unable to upload the logo. Verify Owner access and try again."));
    } finally {
      setLogoBusy(false);
    }
  }

  async function removeLogo() {
    if (logoBusy || !organizationId) return;
    setLogoBusy(true); setMessage(""); setError("");
    try {
      await deleteOrganizationLogo(organizationId, logoPath);
      setLogoPath(null);
      setLogoUrl(null);
      setMessage(text("تم حذف لوجو المنشأة.", "Organization logo removed."));
    } catch {
      setError(text("تعذر حذف اللوجو. تحقق من صلاحيات المالك وحاول مرة أخرى.", "Unable to remove the logo. Verify Owner access and try again."));
    } finally {
      setLogoBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !organizationId) return;
    setBusy(true); setMessage(""); setError("");
    try {
      await updateOrganizationProfileSettings({ organizationId, legalName, countryCode, region, city, addressLine, phone, contactEmail, taxNumber });
      setMessage(text("تم حفظ بيانات المؤسسة بنجاح.", "Organization settings saved successfully."));
    } catch {
      setError(text("تعذر حفظ بيانات المؤسسة. تحقق من صلاحيات المالك وحاول مرة أخرى.", "Unable to save organization settings. Verify Owner access and try again."));
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <main className="basoul-password-page" dir={locale === "ar" ? "rtl" : "ltr"}><section className="basoul-password-card"><p>{text("جارٍ تحميل بيانات المؤسسة…", "Loading organization settings…")}</p></section></main>;

  return <main className="basoul-password-page" dir={locale === "ar" ? "rtl" : "ltr"}>
    <section className="basoul-password-card" aria-labelledby="organization-settings-title">
      <div className="basoul-password-copy">
        <span>BASOUL · ORGANIZATION SETTINGS</span>
        <h1 id="organization-settings-title">{text("بيانات المؤسسة", "Organization settings")}</h1>
        <p>{text("إدارة البيانات القانونية والعنوانية للمؤسسة. هذه الصفحة متاحة للمالك فقط.", "Manage the organization's legal and address profile. This page is Owner-only.")}</p>
      </div>
      {organizationId ? <form onSubmit={submit} className="basoul-password-form">
        <label><span>{text("اسم المؤسسة", "Organization name")}</span><input value={organizationName} readOnly /></label>
        <label><span>{text("المعرّف", "Slug")}</span><input value={organizationSlug} readOnly /></label>
        <div className="basoul-organization-logo">
          <span>{text("لوجو المنشأة", "Organization logo")}</span>
          {logoUrl ? <img src={logoUrl} alt={text("لوجو المنشأة الحالي", "Current organization logo")} width={96} height={96} style={{ objectFit: "contain", borderRadius: 16, background: "rgba(255,255,255,0.06)", padding: 8 }} /> : <p>{text("لا يوجد لوجو بعد — يظهر أول حرف من اسم المنشأة في التطبيق.", "No logo yet — the app shows the first letter of the organization name.")}</p>}
          <p>{text("PNG أو JPG أو WebP، حتى 2 ميجابايت. يُفضّل مربعاً بخلفية شفافة. يظهر اللوجو لأعضاء المنشأة فقط.", "PNG, JPG, or WebP, up to 2 MB. Square with a transparent background is best. Visible to organization members only.")}</p>
          <label>
            <span>{logoBusy ? text("جارٍ الرفع…", "Uploading…") : logoUrl ? text("استبدال اللوجو", "Replace logo") : text("رفع اللوجو", "Upload logo")}</span>
            <input type="file" accept="image/png,image/jpeg,image/webp" disabled={logoBusy} onChange={(e) => { void changeLogo(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          {logoUrl ? <button type="button" className="basoul-secondary-button" disabled={logoBusy} onClick={() => void removeLogo()}>{text("حذف اللوجو", "Remove logo")}</button> : null}
        </div>
        <label><span>{text("الاسم القانوني", "Legal name")}</span><input value={legalName} onChange={(e) => setLegalName(e.target.value)} /></label>
        <label><span>{text("الدولة", "Country")}</span><select required value={countryCode} onChange={(e) => changeCountry(e.target.value)} disabled={geographyBusy || countries.length === 0}>{geographyBusy ? <option value={countryCode}>{text("جارٍ تحميل الدول…", "Loading countries…")}</option> : null}{countries.map((country) => <option key={country.code} value={country.code}>{country.name}</option>)}</select></label>
        <label><span>{text("المنطقة / الولاية / المحافظة", "Region / state / province")}</span><select value={region} onChange={(e) => changeRegion(e.target.value)} disabled={!selectedCountry || regions.length === 0}><option value="">{regions.length === 0 ? text("لا يوجد تقسيم إداري مطلوب", "No administrative division required") : text("اختر المنطقة", "Select region")}</option>{regions.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        <label><span>{text("المدينة", "City")}</span><select value={city} onChange={(e) => setCity(e.target.value)} disabled={!selectedCountry || citiesBusy || (regions.length > 0 && !region)}><option value="">{citiesBusy ? text("جارٍ تحميل المدن…", "Loading cities…") : text("اختر المدينة", "Select city")}</option>{city && !cities.includes(city) ? <option value={city}>{city}</option> : null}{cities.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        <label><span>{text("العنوان", "Address")}</span><input value={addressLine} onChange={(e) => setAddressLine(e.target.value)} /></label>
        <label><span>{text("الهاتف", "Phone")}</span><input value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
        <label><span>{text("بريد المؤسسة", "Organization email")}</span><input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} /></label>
        <label><span>{text("الرقم الضريبي — اختياري", "Tax number — optional")}</span><input value={taxNumber} onChange={(e) => setTaxNumber(e.target.value)} /></label>
        <button type="submit" disabled={busy || geographyBusy}>{busy ? text("جارٍ الحفظ…", "Saving…") : text("حفظ بيانات المؤسسة", "Save organization settings")}</button>
        <button type="button" className="basoul-secondary-button" onClick={() => router.replace("/")}>{text("العودة إلى BASOUL", "Back to BASOUL")}</button>
      </form> : null}
      {message ? <div className="basoul-password-success" role="status">{message}</div> : null}
      {error ? <div className="basoul-password-error" role="alert">{error}</div> : null}
    </section>
  </main>;
}
