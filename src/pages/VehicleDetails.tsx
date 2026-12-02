import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button, Card, LoadingSpinner } from "../components/common";
import VehicleDetailsFields from "../components/transporter/VehicleDetailsFields";
import { api } from "../services/api";
import { getErrorMessage } from "../utils/errorHandler";
import {
  EMPTY_VEHICLE_DETAILS,
  toVehicleDetails,
  toVehiclePayload,
  validateVehicleDetails,
} from "../utils/transporterProfile";

/** Transporters add or update their vehicle and service details. */
const VehicleDetails: React.FC = () => {
  const [form, setForm] = useState(EMPTY_VEHICLE_DETAILS);
  const [hasDetails, setHasDetails] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get("/auth/profile")
      .then((response) => {
        if (!active) return;
        const details = toVehicleDetails(response.data?.data?.profile);
        setHasDetails(details !== null);
        if (details) setForm(details);
      })
      .catch((err) => {
        if (active) setLoadError(getErrorMessage(err, "Couldn't load your vehicle details."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleChange = (next: typeof form) => {
    setForm(next);
    setSaved(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaved(false);

    const problem = validateVehicleDetails(form);
    if (problem) {
      setError(problem);
      return;
    }

    setSaving(true);
    try {
      const response = await api.patch("/auth/profile", {
        profile: toVehiclePayload(form, true),
      });
      const details = toVehicleDetails(response.data?.data?.profile);
      if (details) setForm(details);
      setHasDetails(true);
      setSaved(true);
    } catch (err) {
      setError(getErrorMessage(err, "Couldn't save your vehicle details."));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4 max-w-3xl">
        <Link
          to="/dashboard"
          className="text-sm text-gray-600 hover:text-primary-green"
        >
          ← Back to dashboard
        </Link>
        <h1 className="text-3xl font-bold text-primary-green font-serif mt-3 mb-2">
          Vehicle &amp; Service Details
        </h1>
        <p className="text-gray-600 mb-6">
          Buyers choose transporters by vehicle and the towns they cover.
          Keep these up to date to get more transport offers.
        </p>

        {loadError ? (
          <Card className="p-6">
            <p className="text-red-700">{loadError}</p>
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => window.location.reload()}
            >
              Try again
            </Button>
          </Card>
        ) : (
          <Card className="p-6">
            {!hasDetails && (
              <div className="mb-6 rounded-lg border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
                You haven't added vehicle details yet, so buyers can't see
                what you drive or where you deliver.
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <VehicleDetailsFields
                value={form}
                onChange={handleChange}
                showOptional
              />

              {error && (
                <p className="text-sm text-red-700" role="alert">
                  {error}
                </p>
              )}
              {saved && (
                <p className="text-sm text-green-700" role="status">
                  Vehicle details saved.
                </p>
              )}

              <Button
                type="submit"
                variant="primary"
                className="w-full"
                isLoading={saving}
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Vehicle Details"}
              </Button>
            </form>
          </Card>
        )}
      </div>
    </div>
  );
};

export default VehicleDetails;
