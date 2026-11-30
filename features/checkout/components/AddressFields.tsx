"use client";

import { useState } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import type { ShippingAddressInput } from "@/features/shipping";
import { COUNTRIES } from "@/lib/config/countries";
import { getSubdivisions } from "@/lib/config/subdivisions";
import StreetAutocomplete from "./StreetAutocomplete";
import { placesEnabled, type ParsedPlace } from "../lib/places";

const FIELD_CLASS = "co-field font-body";

function Req() {
  return <span className="text-leaf-accent-ink"> *</span>;
}

function FieldError({ message }: { message?: string }) {
  return message ? <p className="text-sm text-danger mt-1">{message}</p> : null;
}

// Structured shipping address fields. Renders only the fields — the parent form
// owns validation and submit. To keep the page short, suburb/state/postcode
// stay hidden until a street is picked from Places autocomplete (which fills
// them), the buyer asks to type the address, or one of them has a value or an
// error. Without a Places key they are always shown. Apartment is behind a link.
export default function AddressFields() {
  const {
    register,
    control,
    setValue,
    clearErrors,
    formState: { errors },
  } = useFormContext<ShippingAddressInput>();

  const country = useWatch({ control, name: "country", defaultValue: "AU" });
  const [city, state, postalCode, line2] = useWatch({
    control,
    name: ["city", "state", "postalCode", "line2"],
  });
  const subdivisions = getSubdivisions(country);
  const hasStateList = subdivisions.length > 0;

  const [manual, setManual] = useState(false);
  const [wantsLine2, setWantsLine2] = useState(false);

  const showDetails =
    !placesEnabled ||
    manual ||
    Boolean(city || state || postalCode) ||
    Boolean(errors.city || errors.state || errors.postalCode);
  const showLine2 = wantsLine2 || Boolean(line2 || errors.line2);

  // Auto-fill the rest of the form from a picked Places suggestion.
  function handlePlace(place: ParsedPlace) {
    // Reveal first, so anything Places could not fill can still be typed.
    setManual(true);
    const nextCountry =
      place.country && COUNTRIES.some((c) => c.code === place.country)
        ? place.country
        : country;
    setValue("country", nextCountry, { shouldValidate: true });
    setValue("line1", place.line1, { shouldValidate: true });
    if (place.line2) setValue("line2", place.line2);
    if (place.city) setValue("city", place.city, { shouldValidate: true });
    if (place.postalCode) setValue("postalCode", place.postalCode, { shouldValidate: true });

    const nextHasList = getSubdivisions(nextCountry).length > 0;
    const stateValue = nextHasList
      ? place.stateCode || place.stateName
      : place.stateName || place.stateCode;
    if (stateValue) setValue("state", stateValue, { shouldValidate: true });
    clearErrors(["line1", "city", "state", "postalCode", "country"]);
  }

  return (
    <div className="space-y-3 text-left">
      <div>
        <label htmlFor="recipientName" className="co-label">
          Full name<Req />
        </label>
        <input
          id="recipientName"
          autoComplete="name"
          {...register("recipientName")}
          className={FIELD_CLASS}
        />
        <FieldError message={errors.recipientName?.message} />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div>
          <label htmlFor="country" className="co-label">
            Country / region<Req />
          </label>
          <select id="country" autoComplete="country" {...register("country")} className={FIELD_CLASS}>
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
          <FieldError message={errors.country?.message} />
        </div>

        <div>
          <label htmlFor="line1" className="co-label">
            Street address or P.O. box<Req />
          </label>
          <Controller
            name="line1"
            control={control}
            render={({ field }) => (
              <StreetAutocomplete
                id="line1"
                value={field.value ?? ""}
                onChange={field.onChange}
                onSelectPlace={handlePlace}
                regionCode={country}
                autoComplete="address-line1"
                className={FIELD_CLASS}
              />
            )}
          />
          <FieldError message={errors.line1?.message} />
        </div>
      </div>

      {/* Hidden with CSS, not unmounted, so browser autofill can still fill them. */}
      <div className={showDetails ? "grid grid-cols-1 gap-3 sm:grid-cols-3" : "hidden"}>
        <div>
          <label htmlFor="city" className="co-label">
            Suburb / city<Req />
          </label>
          <input id="city" autoComplete="address-level2" {...register("city")} className={FIELD_CLASS} />
          <FieldError message={errors.city?.message} />
        </div>

        <div>
          <label htmlFor="state" className="co-label">
            State<Req />
          </label>
          {hasStateList ? (
            <select id="state" autoComplete="address-level1" {...register("state")} className={FIELD_CLASS}>
              <option value="">Select…</option>
              {subdivisions.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name}
                </option>
              ))}
            </select>
          ) : (
            <input id="state" autoComplete="address-level1" {...register("state")} className={FIELD_CLASS} />
          )}
          <FieldError message={errors.state?.message} />
        </div>

        <div>
          <label htmlFor="postalCode" className="co-label">
            Postcode<Req />
          </label>
          <input
            id="postalCode"
            autoComplete="postal-code"
            {...register("postalCode")}
            className={FIELD_CLASS}
          />
          <FieldError message={errors.postalCode?.message} />
        </div>
      </div>

      <div className={showLine2 ? "" : "hidden"}>
        <label htmlFor="line2" className="co-label">
          Apt, suite, unit <span className="text-ink/40">(optional)</span>
        </label>
        <input id="line2" autoComplete="address-line2" {...register("line2")} className={FIELD_CLASS} />
        <FieldError message={errors.line2?.message} />
      </div>

      {(!showDetails || !showLine2) && (
        <div className="flex flex-wrap gap-x-5 gap-y-1">
          {!showDetails && (
            <button type="button" onClick={() => setManual(true)} className="co-link text-sm cursor-pointer">
              Enter address manually
            </button>
          )}
          {!showLine2 && (
            <button type="button" onClick={() => setWantsLine2(true)} className="co-link text-sm cursor-pointer">
              + Add apartment
            </button>
          )}
        </div>
      )}
    </div>
  );
}
