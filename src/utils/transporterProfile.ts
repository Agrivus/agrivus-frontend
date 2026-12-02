import { decodeHtmlEntities } from "./textUtils";

/**
 * A transporter's vehicle and service details (transporter_profiles).
 * Same rules as the mobile app. The backend HTML-escapes saved text, so
 * values are decoded before they are shown or put back into a form.
 */
export interface VehicleDetailsForm {
  vehicleType: string;
  vehicleCapacity: string;
  baseLocation: string;
  serviceAreas: string; // comma separated in the form
  availability: string;
  transportRates: string;
  experienceYears: string;
}

export const EMPTY_VEHICLE_DETAILS: VehicleDetailsForm = {
  vehicleType: "",
  vehicleCapacity: "",
  baseLocation: "",
  serviceAreas: "",
  availability: "",
  transportRates: "",
  experienceYears: "",
};

export const VEHICLE_TYPE_OPTIONS = [
  "Pickup truck",
  "Van",
  "Small truck",
  "Medium truck",
  "Large truck",
  "Refrigerated truck",
  "Tractor & trailer",
  "Motorbike",
];

export const AVAILABILITY_OPTIONS = [
  "Any day",
  "Weekdays",
  "Weekends",
  "On request",
];

// Limits match the backend (transporter_profiles column sizes).
export const VEHICLE_FIELD_LIMITS = {
  baseLocation: 255,
  vehicleType: 100,
  vehicleCapacity: 50,
  transportRates: 255,
  serviceArea: 100,
  serviceAreas: 20,
};

const text = (value: unknown): string =>
  typeof value === "string" ? decodeHtmlEntities(value).trim() : "";

/** Form values from GET /auth/profile's `profile`; null if none added yet. */
export function toVehicleDetails(
  profile: Record<string, unknown> | null | undefined,
): VehicleDetailsForm | null {
  if (!profile || !text(profile.vehicleType)) return null;
  return {
    vehicleType: text(profile.vehicleType),
    vehicleCapacity: text(profile.vehicleCapacity),
    baseLocation: text(profile.baseLocation),
    serviceAreas: Array.isArray(profile.serviceAreas)
      ? profile.serviceAreas.map(text).filter(Boolean).join(", ")
      : "",
    availability: text(profile.availability),
    transportRates: text(profile.transportRates),
    experienceYears: text(profile.experienceYears),
  };
}

/** "Harare, Gweru,, harare" → ["Harare", "Gweru"]. */
export function parseServiceAreas(input: string): string[] {
  const seen = new Set<string>();
  const areas: string[] = [];
  for (const part of input.split(",")) {
    const area = part.trim();
    if (!area || seen.has(area.toLowerCase())) continue;
    seen.add(area.toLowerCase());
    areas.push(area);
  }
  return areas;
}

/** Client-side check matching the backend; null when valid. */
export function validateVehicleDetails(form: VehicleDetailsForm): string | null {
  const missing = [
    !form.vehicleType.trim() && "vehicle type",
    !form.vehicleCapacity.trim() && "vehicle capacity",
    !form.baseLocation.trim() && "base location",
    !form.availability && "availability",
  ].filter(Boolean);
  if (missing.length > 0) return `Please add your ${missing.join(", ")}.`;

  const areas = parseServiceAreas(form.serviceAreas);
  if (areas.length > VEHICLE_FIELD_LIMITS.serviceAreas) {
    return `Add up to ${VEHICLE_FIELD_LIMITS.serviceAreas} service areas.`;
  }
  if (areas.some((area) => area.length > VEHICLE_FIELD_LIMITS.serviceArea)) {
    return `Each service area must be ${VEHICLE_FIELD_LIMITS.serviceArea} characters or fewer.`;
  }
  return null;
}

/** The `profile` payload for POST /auth/register and PATCH /auth/profile. */
export function toVehiclePayload(
  form: VehicleDetailsForm,
  includeOptional: boolean,
): Record<string, unknown> {
  return {
    vehicleType: form.vehicleType.trim(),
    vehicleCapacity: form.vehicleCapacity.trim(),
    baseLocation: form.baseLocation.trim(),
    availability: form.availability,
    serviceAreas: parseServiceAreas(form.serviceAreas),
    // Blank clears them on the profile page; sign-up leaves them out.
    ...(includeOptional
      ? {
          transportRates: form.transportRates.trim(),
          experienceYears: form.experienceYears.trim(),
        }
      : {}),
  };
}
