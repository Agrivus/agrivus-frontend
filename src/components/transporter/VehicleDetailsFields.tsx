import React from "react";
import Input from "../common/Input";
import {
  AVAILABILITY_OPTIONS,
  VEHICLE_FIELD_LIMITS,
  VEHICLE_TYPE_OPTIONS,
  type VehicleDetailsForm,
} from "../../utils/transporterProfile";

interface VehicleDetailsFieldsProps {
  value: VehicleDetailsForm;
  onChange: (next: VehicleDetailsForm) => void;
  /** Rates and experience: on the profile page, left out of sign-up. */
  showOptional?: boolean;
}

const chipClass = (selected: boolean) =>
  `px-3 py-1.5 rounded-full text-sm border transition-colors ${
    selected
      ? "bg-primary-green text-white border-primary-green"
      : "bg-white text-gray-700 border-gray-300 hover:border-primary-green"
  }`;

/** Vehicle & service fields shared by sign-up and the Vehicle Details page. */
const VehicleDetailsFields: React.FC<VehicleDetailsFieldsProps> = ({
  value,
  onChange,
  showOptional = false,
}) => {
  const set = (field: keyof VehicleDetailsForm) => (next: string) =>
    onChange({ ...value, [field]: next });

  // Keep a saved availability that isn't one of the standard options.
  const availabilityOptions =
    value.availability && !AVAILABILITY_OPTIONS.includes(value.availability)
      ? [...AVAILABILITY_OPTIONS, value.availability]
      : AVAILABILITY_OPTIONS;

  return (
    <div className="space-y-5">
      <div>
        <Input
          label="Vehicle Type"
          name="vehicleType"
          value={value.vehicleType}
          onChange={(e) => set("vehicleType")(e.target.value)}
          placeholder="e.g. Small truck"
          maxLength={VEHICLE_FIELD_LIMITS.vehicleType}
          required
        />
        <div className="flex flex-wrap gap-2 mt-2">
          {VEHICLE_TYPE_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              className={chipClass(value.vehicleType === option)}
              onClick={() => set("vehicleType")(option)}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Input
          label="Vehicle Capacity"
          name="vehicleCapacity"
          value={value.vehicleCapacity}
          onChange={(e) => set("vehicleCapacity")(e.target.value)}
          placeholder="e.g. 3 tonnes"
          maxLength={VEHICLE_FIELD_LIMITS.vehicleCapacity}
          required
        />
        <Input
          label="Base Location"
          name="baseLocation"
          value={value.baseLocation}
          onChange={(e) => set("baseLocation")(e.target.value)}
          placeholder="e.g. Harare"
          maxLength={VEHICLE_FIELD_LIMITS.baseLocation}
          required
        />
      </div>

      <Input
        label={showOptional ? "Service Areas" : "Service Areas (optional)"}
        name="serviceAreas"
        value={value.serviceAreas}
        onChange={(e) => set("serviceAreas")(e.target.value)}
        placeholder="e.g. Harare, Chitungwiza, Marondera"
        helpText="Towns you deliver to, separated by commas. Orders from or to these towns rank you higher."
      />

      <div>
        <span className="block mb-2 font-semibold text-dark-green">
          Availability
        </span>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Availability">
          {availabilityOptions.map((option) => (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={value.availability === option}
              className={chipClass(value.availability === option)}
              onClick={() => set("availability")(option)}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      {showOptional && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Input
            label="Rates (optional)"
            name="transportRates"
            value={value.transportRates}
            onChange={(e) => set("transportRates")(e.target.value)}
            placeholder="e.g. $1.50 per km or $40 per trip"
            maxLength={VEHICLE_FIELD_LIMITS.transportRates}
          />
          <Input
            label="Years of Experience (optional)"
            name="experienceYears"
            type="number"
            min={0}
            max={99}
            value={value.experienceYears}
            onChange={(e) => set("experienceYears")(e.target.value)}
            placeholder="e.g. 5"
          />
        </div>
      )}
    </div>
  );
};

export default VehicleDetailsFields;
