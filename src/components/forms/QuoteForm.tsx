"use client";

import { useState } from "react";
import { useI18n } from "@/i18n/client";
import { CREWS, estimatePrice, formatUSD, type CrewSize, type PricingMode } from "@/lib/pricing";
import { SITE } from "@/lib/site";
import { Icon, Sparkle } from "../Icon";
import type { ServiceGroup } from "./BookingForm";
import { Field, SpamGuard, SubmitBar, SuccessPanel, useSubmit } from "./FormKit";

const HOUR_CHOICES = [2, 3, 4, 5, 6];
const BEDROOMS: [string, string][] = [
  ["Studio", "Estudio"],
  ["1", "1"],
  ["2", "2"],
  ["3", "3"],
  ["4", "4"],
  ["5", "5"],
  ["6", "6"],
  ["7+", "7+"],
];
const BATHROOMS = ["1", "1.5", "2", "2.5", "3", "3.5", "4+"];
const DEFAULT_SERVICE = "house-cleaning";

type QuoteType = "instant" | "custom";

/** A radio card: the real input is visually hidden, the card shows the state. */
function Choice({
  name,
  value,
  checked,
  onChange,
  children,
  className = "",
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block cursor-pointer ${className}`}>
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="peer sr-only" />
      {children}
    </label>
  );
}

export function QuoteForm({ groups }: { groups: ServiceGroup[] }) {
  const { lang, t } = useI18n();
  const all = groups.flatMap((g) => g.options);
  const [quoteType, setQuoteType] = useState<QuoteType>("instant");
  const [service, setService] = useState(all.some((s) => s.id === DEFAULT_SERVICE) ? DEFAULT_SERVICE : (all[0]?.id ?? ""));
  const [crew, setCrew] = useState<CrewSize>(2);
  const [hours, setHours] = useState(2);
  const { state, submit, reset, errors } = useSubmit("quote");

  const selected = all.find((s) => s.id === service);
  const mode: PricingMode = selected?.pricing ?? "hourly";
  const est = estimatePrice(crew, hours, mode);
  const total = est.low === est.high ? formatUSD(est.low) : `${formatUSD(est.low)}–${formatUSD(est.high)}`;
  const instant = quoteType === "instant";

  if (state.status === "success") {
    return (
      <SuccessPanel
        title={t("Quote request received!", "¡Solicitud de cotización recibida!")}
        id={state.id}
        message={
          <p>
            {t(
              `Thank you! ${SITE.name} will contact you shortly to confirm the details, crew and estimated price. This is a request — nothing is scheduled until we confirm with you.`,
              `¡Gracias! ${SITE.name} se comunicará con usted pronto para confirmar los detalles, el equipo y el precio estimado. Esto es una solicitud — no se programa nada hasta que lo confirmemos con usted.`,
            )}
          </p>
        }
        onReset={reset}
        resetLabel={t("Request another quote", "Solicitar otra cotización")}
      />
    );
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit(e.currentTarget);
      }}
      className="silver-ring card relative overflow-hidden bg-white shadow-lift"
      style={{ borderRadius: "2rem" }}
      aria-labelledby="quote-title"
    >
      <SpamGuard />
      <input type="hidden" name="language" value={lang === "es" ? "Español" : "English"} />

      <div className="p-4 sm:p-8">
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-plum-100 text-plum-700">
            <Icon name="calculator" />
          </span>
          <div>
            <h3 id="quote-title" className="font-serif text-[1.65rem] leading-tight text-plum-700 sm:text-3xl">
              {t("Get Your Free Cleaning Quote", "Obtenga su cotización gratis")}
            </h3>
            <p className="mt-1 text-[0.95rem] text-muted">
              {t("Professional cleaners. Flexible scheduling. No obligation.", "Profesionales de limpieza. Horarios flexibles. Sin compromiso.")}
            </p>
          </div>
        </div>

        {/* Quote type */}
        <fieldset className="mt-7">
          <legend className="field-label">{t("How would you like your quote?", "¿Cómo desea su cotización?")}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {(
              [
                ["instant", t("Instant hourly estimate", "Estimado instantáneo por hora"), t("See your price right now", "Vea su precio al instante")],
                ["custom", t("Free custom quote", "Cotización personalizada gratis"), t("For larger or more complicated cleanings", "Para limpiezas más grandes o complicadas")],
              ] as const
            ).map(([id, title, sub]) => (
              <Choice key={id} name="quoteType" value={id} checked={quoteType === id} onChange={() => setQuoteType(id)}>
                <span className="flex gap-3 rounded-2xl border-2 border-silver-200 p-3 transition-all sm:p-3.5 peer-checked:border-plum-600 peer-checked:bg-plum-50 peer-checked:shadow-soft peer-focus-visible:ring-2 peer-focus-visible:ring-plum-400 hover:border-plum-300">
                  <span
                    className={`mt-1 grid size-5 shrink-0 place-items-center rounded-full border-2 bg-white ${
                      quoteType === id ? "border-plum-600" : "border-silver-300"
                    }`}
                  >
                    {quoteType === id && <span className="size-2.5 rounded-full bg-plum-600" />}
                  </span>
                  <span>
                    <span className="block font-bold text-ink">{title}</span>
                    <span className="block text-sm text-muted">{sub}</span>
                  </span>
                </span>
              </Choice>
            ))}
          </div>
        </fieldset>

        {/* Service */}
        <Field label={t("Cleaning service", "Servicio de limpieza")} name="q-service" required error={errors.service} className="mt-6">
          <select
            id="q-service"
            name="service"
            className="field"
            value={service}
            onChange={(e) => setService(e.target.value)}
            aria-invalid={!!errors.service}
          >
            {groups.map((g) => (
              <optgroup key={g.label} label={g.label}>
                {g.options.map((o) => (
                  <option key={`${g.label}-${o.id}`} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </Field>

        {instant ? (
          <>
            {/* Crew */}
            <fieldset className="mt-6">
              <legend className="field-label">{t("How many cleaners?", "¿Cuántos profesionales?")}</legend>
              <div className="grid gap-2.5">
                {CREWS.map((c) => (
                  <Choice key={c.size} name="crew" value={String(c.size)} checked={crew === c.size} onChange={() => setCrew(c.size)}>
                    <span
                      className={`flex items-center gap-3 rounded-2xl border-2 p-3 transition-all peer-focus-visible:ring-2 peer-focus-visible:ring-plum-400 sm:p-3.5 ${
                        crew === c.size ? "border-plum-600 bg-plum-50 shadow-soft" : "border-silver-200 hover:border-plum-300"
                      }`}
                    >
                      <span
                        className={`grid size-5 shrink-0 place-items-center rounded-full border-2 bg-white ${
                          crew === c.size ? "border-plum-600" : "border-silver-300"
                        }`}
                      >
                        {crew === c.size && <span className="size-2.5 rounded-full bg-plum-600" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[0.95rem] font-bold text-ink sm:text-base">
                          {t(`${c.size} professional cleaners`, `${c.size} profesionales`)}
                        </span>
                        <span className="block text-sm text-muted">{t(c.bestFor, c.bestForEs)}</span>
                      </span>
                      <span className="shrink-0 font-serif text-xl font-semibold whitespace-nowrap text-ink">
                        {formatUSD(c.rate)}
                        <span className="font-sans text-xs font-semibold text-muted">/hr</span>
                      </span>
                    </span>
                  </Choice>
                ))}
              </div>
              <p className="mt-2 text-sm text-muted">
                {t("The hourly rate covers the entire crew, not each cleaner.", "La tarifa por hora cubre a todo el equipo, no a cada profesional.")}
              </p>
            </fieldset>

            {/* Hours */}
            <fieldset className="mt-6">
              <legend className="field-label">{t("Hours of service", "Horas de servicio")}</legend>
              <div className="grid grid-cols-5 gap-2">
                {HOUR_CHOICES.map((h) => (
                  <Choice key={h} name="hours" value={String(h)} checked={hours === h} onChange={() => setHours(h)}>
                    <span
                      className={`flex min-h-11 items-center justify-center rounded-full border-2 px-1 text-sm font-bold transition-all peer-focus-visible:ring-2 peer-focus-visible:ring-plum-400 ${
                        hours === h ? "border-plum-600 bg-plum-600 text-white shadow-soft" : "border-silver-200 text-ink hover:border-plum-300"
                      }`}
                    >
                      {h} {t("hrs", "hrs")}
                    </span>
                  </Choice>
                ))}
              </div>
              <p className="mt-2 text-sm text-muted">
                {t(
                  "2-hour minimum. Need more than 6 hours? Choose a custom quote or use the full booking form.",
                  "Mínimo de 2 horas. ¿Necesita más de 6 horas? Elija una cotización personalizada o use el formulario completo de reservación.",
                )}
              </p>
            </fieldset>

            {/* Live total */}
            <div className="bg-plum-luxe relative mt-6 overflow-hidden rounded-3xl p-5 text-white">
              <Sparkle className="animate-twinkle absolute top-4 right-5 size-5 text-plum-300" />
              <div className="flex items-end justify-between gap-4" aria-live="polite">
                <div>
                  <p className="text-xs font-bold tracking-[0.2em] text-plum-200 uppercase">
                    {mode === "custom" ? t("Hourly reference", "Referencia por hora") : t("Estimated total", "Total estimado")}
                  </p>
                  <p className="mt-1 text-sm text-plum-100">
                    {t(`${crew} cleaners × ${hours} hrs @ ${formatUSD(est.rate)}/hr`, `${crew} profesionales × ${hours} hrs a ${formatUSD(est.rate)}/hr`)}
                  </p>
                </div>
                <p className="font-serif text-4xl font-semibold whitespace-nowrap">{total}</p>
              </div>
              <p className="mt-3 border-t border-white/15 pt-3 text-sm leading-relaxed text-plum-200">
                {mode === "deep" && t("Deep cleaning includes 25–30% additional. ", "La limpieza profunda incluye 25–30% adicional. ")}
                {mode === "custom" &&
                  t(
                    "This service is quoted as a custom estimate — the hourly figure is for reference. ",
                    "Este servicio se cotiza como un estimado personalizado — la cifra por hora es solo de referencia. ",
                  )}
                {t("Final pricing is subject to confirmation.", "El precio final está sujeto a confirmación.")}
              </p>
            </div>
          </>
        ) : (
          <div className="mt-6 rounded-3xl bg-plum-50 p-5 text-[0.97rem] leading-relaxed text-ink-soft">
            <p className="flex items-center gap-2 font-bold text-plum-800">
              <Icon name="sparkles" className="size-5" /> {t("A custom quote, made for your space", "Una cotización personalizada para su espacio")}
            </p>
            <p className="mt-2">
              {t(
                "Tell us about your property below and we'll put together a custom quote — great for larger homes, move-outs, offices and anything out of the ordinary. Adding photos? Use our free photo estimate for the fastest, most accurate price.",
                "Cuéntenos sobre su propiedad abajo y le prepararemos una cotización personalizada — ideal para casas grandes, mudanzas, oficinas y cualquier trabajo fuera de lo común. ¿Tiene fotos? Use nuestro estimado gratis con fotos para un precio más rápido y preciso.",
              )}
            </p>
          </div>
        )}

        {/* Property + contact */}
        <h4 className="mt-8 font-serif text-xl">{t("Property details", "Datos de la propiedad")}</h4>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <Field label={t("Bedrooms", "Recámaras")} name="q-bedrooms">
            <select id="q-bedrooms" name="bedrooms" className="field" defaultValue="">
              <option value="">{t("Select…", "Seleccione…")}</option>
              {BEDROOMS.map(([v, es]) => (
                <option key={v} value={v}>
                  {t(v, es)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("Bathrooms", "Baños")} name="q-bathrooms">
            <select id="q-bathrooms" name="bathrooms" className="field" defaultValue="">
              <option value="">{t("Select…", "Seleccione…")}</option>
              {BATHROOMS.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("ZIP code", "Código postal")} name="q-zip" required error={errors.zip} className="sm:col-span-2">
            <input
              id="q-zip"
              name="zip"
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={10}
              className="field"
              placeholder="77379"
              aria-invalid={!!errors.zip}
            />
          </Field>
          <Field label={t("Full name", "Nombre completo")} name="q-name" required error={errors.name} className="sm:col-span-2">
            <input id="q-name" name="name" autoComplete="name" className="field" aria-invalid={!!errors.name} />
          </Field>
          <Field label={t("Phone number", "Número de teléfono")} name="q-phone" required error={errors.phone}>
            <input id="q-phone" name="phone" type="tel" autoComplete="tel" className="field" aria-invalid={!!errors.phone} />
          </Field>
          <Field label={t("Email", "Correo electrónico")} name="q-email" error={errors.email}>
            <input id="q-email" name="email" type="email" autoComplete="email" className="field" aria-invalid={!!errors.email} />
          </Field>
          <Field
            label={t("Additional cleaning requests", "Solicitudes adicionales de limpieza")}
            name="q-instructions"
            className="sm:col-span-2"
          >
            <textarea id="q-instructions" name="instructions" className="field" rows={3} maxLength={3000} />
          </Field>
        </div>

        <div className="mt-6 space-y-3">
          <SubmitBar
            state={state}
            label={instant ? t("Request My Cleaning", "Solicitar mi limpieza") : t("Request My Free Quote", "Solicitar mi cotización gratis")}
            icon="send"
          />
          <p className="text-center text-xs leading-relaxed text-muted">
            {t(
              "This is a request, not a confirmed appointment — we'll contact you to confirm before anything is scheduled.",
              "Esto es una solicitud, no una cita confirmada — nos comunicaremos con usted para confirmar antes de programar algo.",
            )}
          </p>
          <p className="text-center text-sm text-muted">
            {t("Prefer to talk? Call or text", "¿Prefiere hablar? Llame o envíe un texto al")}{" "}
            <a href={SITE.phones.primary.tel} className="font-semibold text-plum-700">
              {SITE.phones.primary.display}
            </a>
          </p>
        </div>
      </div>
    </form>
  );
}
