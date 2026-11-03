import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { Card, LoadingSpinner } from "../components/common";
import { getErrorMessage } from "../utils/errorHandler";

type AccessFilter = "active" | "expired" | "none" | "all";

interface FarmerAccess {
  user_id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  plan_name: string | null;
  price_usd: string | null;
  current_period_end: string | null;
  access: "active" | "expired" | "none";
  source: "paid" | "admin" | null;
  last_granted_at: string | null;
  granted_by_name: string | null;
}

interface Summary {
  active_count: number;
  granted_count: number;
  paid_count: number;
  expired_count: number;
  no_access_count: number;
  total_farmers: number;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const FILTER_TABS: { key: AccessFilter; label: string }[] = [
  { key: "active", label: "Has Access" },
  { key: "expired", label: "Expired" },
  { key: "none", label: "No Access" },
  { key: "all", label: "All Farmers" },
];

const ACCESS_BADGE: Record<FarmerAccess["access"], string> = {
  active: "bg-green-100 text-green-800",
  expired: "bg-red-100 text-red-800",
  none: "bg-gray-100 text-gray-700",
};

const ACCESS_LABEL: Record<FarmerAccess["access"], string> = {
  active: "Active",
  expired: "Expired",
  none: "No access",
};

const GRANT_DURATIONS = [1, 3, 6, 12];

const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleDateString() : "—";

export default function AdminFarmOSAccess() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [farmers, setFarmers] = useState<FarmerAccess[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });
  const [filter, setFilter] = useState<AccessFilter>("active");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    msg: string;
  } | null>(null);

  const [grantTarget, setGrantTarget] = useState<FarmerAccess | null>(null);
  const [grantMonths, setGrantMonths] = useState(1);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadAccess = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await api.get("/farm-os/admin/access", {
        params: { filter, search: search || undefined, page, limit: 20 },
      });
      if (res.data.success) {
        setSummary(res.data.data.summary);
        setFarmers(res.data.data.farmers);
        setPagination(res.data.data.pagination);
      }
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load Farm OS access"));
    } finally {
      setLoading(false);
    }
  }, [filter, search, page]);

  useEffect(() => {
    loadAccess();
  }, [loadAccess]);

  const flash = (type: "success" | "error", msg: string) => {
    setFeedback({ type, msg });
    setTimeout(() => setFeedback(null), 4000);
  };

  const openGrant = (farmer: FarmerAccess) => {
    setGrantMonths(1);
    setGrantTarget(farmer);
  };

  const handleGrant = async () => {
    if (!grantTarget) return;
    try {
      setBusyUserId(grantTarget.user_id);
      const res = await api.post(
        `/farm-os/admin/access/${grantTarget.user_id}/grant`,
        { months: grantMonths },
      );
      flash("success", res.data.message ?? "Access granted");
      setGrantTarget(null);
      loadAccess();
    } catch (err) {
      flash("error", getErrorMessage(err, "Failed to grant access"));
    } finally {
      setBusyUserId(null);
    }
  };

  const handleRevoke = async (farmer: FarmerAccess) => {
    const confirmed = window.confirm(
      `Revoke Farm OS access for ${farmer.full_name}?\n\n` +
        (farmer.source === "paid"
          ? "This farmer PAID for their current period. Revoking removes access immediately and does not refund them.\n\n"
          : "") +
        "They'll be notified and can subscribe again from the Farm OS tab.",
    );
    if (!confirmed) return;

    try {
      setBusyUserId(farmer.user_id);
      const res = await api.post(
        `/farm-os/admin/access/${farmer.user_id}/revoke`,
      );
      flash("success", res.data.message ?? "Access revoked");
      loadAccess();
    } catch (err) {
      flash("error", getErrorMessage(err, "Failed to revoke access"));
    } finally {
      setBusyUserId(null);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">🚜 Farm OS Access</h1>
          <p className="text-gray-600">
            See who has Farm OS, grant free access, or revoke it
          </p>
        </div>
        <Link
          to="/admin"
          className="text-green-600 hover:text-green-700 font-medium"
        >
          ← Dashboard
        </Link>
      </div>

      {feedback && (
        <div
          className={`mb-4 px-4 py-3 rounded-lg border text-sm font-medium ${feedback.type === "success" ? "bg-green-50 border-green-200 text-green-800" : "bg-red-50 border-red-200 text-red-800"}`}
        >
          {feedback.msg}
        </div>
      )}

      {/* KPI strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Card className="bg-green-50">
          <div className="text-center">
            <div className="text-3xl font-bold text-green-600">
              {summary?.active_count ?? "—"}
            </div>
            <div className="text-sm text-gray-600">Farmers with access now</div>
          </div>
        </Card>
        <Card className="bg-blue-50">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">
              {summary?.paid_count ?? "—"}
            </div>
            <div className="text-sm text-gray-600">Paid</div>
          </div>
        </Card>
        <Card className="bg-purple-50">
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-600">
              {summary?.granted_count ?? "—"}
            </div>
            <div className="text-sm text-gray-600">Granted by admin</div>
          </div>
        </Card>
        <Card className="bg-red-50">
          <div className="text-center">
            <div className="text-2xl font-bold text-red-600">
              {summary?.expired_count ?? "—"}
            </div>
            <div className="text-sm text-gray-600">Expired</div>
          </div>
        </Card>
      </div>
      {summary && (
        <p className="text-xs text-gray-500 mb-6">
          {summary.total_farmers} farmers total ·{" "}
          {summary.no_access_count} have never had Farm OS. Admins always have
          access and aren't counted.
        </p>
      )}

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center gap-3 mb-4">
        <div className="flex gap-2 border-b border-gray-200 flex-1">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => {
                setFilter(tab.key);
                setPage(1);
              }}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${filter === tab.key ? "border-green-600 text-green-600" : "border-transparent text-gray-500 hover:text-gray-700"}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search name, email or phone"
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-green-500 md:w-72"
        />
      </div>

      {error && (
        <div className="mb-4 px-4 py-3 rounded-lg border bg-red-50 border-red-200 text-red-800 text-sm">
          {error}
        </div>
      )}

      <Card>
        {loading && farmers.length === 0 ? (
          <div className="py-12 flex justify-center">
            <LoadingSpinner />
          </div>
        ) : farmers.length === 0 ? (
          <div className="py-12 text-center text-gray-500">
            No farmers found
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {["Farmer", "Access", "Source", "Access Until", "Actions"].map(
                    (h) => (
                      <th
                        key={h}
                        className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                      >
                        {h}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {farmers.map((farmer) => {
                  const busy = busyUserId === farmer.user_id;
                  return (
                    <tr key={farmer.user_id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-900 text-sm">
                          {farmer.full_name}
                        </div>
                        <div className="text-xs text-gray-500">
                          {farmer.email || farmer.phone || "—"}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`text-xs px-2 py-1 rounded-full font-medium ${ACCESS_BADGE[farmer.access]}`}
                        >
                          {ACCESS_LABEL[farmer.access]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">
                        {farmer.source === "paid" && "Paid"}
                        {farmer.source === "admin" && (
                          <>
                            Granted by admin
                            {farmer.granted_by_name && (
                              <div className="text-xs text-gray-500">
                                {farmer.granted_by_name},{" "}
                                {formatDate(farmer.last_granted_at)}
                              </div>
                            )}
                          </>
                        )}
                        {!farmer.source && (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {farmer.access === "none"
                          ? "—"
                          : formatDate(farmer.current_period_end)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <button
                            onClick={() => openGrant(farmer)}
                            disabled={busy}
                            className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-medium transition-colors disabled:opacity-50"
                          >
                            {farmer.access === "active"
                              ? "Extend"
                              : "Grant Access"}
                          </button>
                          {farmer.access === "active" && (
                            <button
                              onClick={() => handleRevoke(farmer)}
                              disabled={busy}
                              className="px-3 py-1.5 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg text-xs font-medium transition-colors disabled:opacity-50"
                            >
                              {busy ? "Working..." : "Revoke"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={pagination.page <= 1}
            className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 disabled:opacity-50"
          >
            Previous
          </button>
          <span className="text-sm text-gray-600">
            Page {pagination.page} of {pagination.totalPages} ·{" "}
            {pagination.total} farmers
          </span>
          <button
            onClick={() =>
              setPage((p) => Math.min(pagination.totalPages, p + 1))
            }
            disabled={pagination.page >= pagination.totalPages}
            className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}

      {/* Grant modal */}
      {grantTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 px-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">
                {grantTarget.access === "active"
                  ? "Extend Farm OS Access"
                  : "Grant Farm OS Access"}
              </h2>
              <button
                onClick={() => setGrantTarget(null)}
                className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
              >
                ×
              </button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <p className="text-sm text-gray-700">
                <span className="font-semibold">{grantTarget.full_name}</span>{" "}
                will get Farm OS without paying.
              </p>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Duration
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {GRANT_DURATIONS.map((months) => (
                    <button
                      key={months}
                      type="button"
                      onClick={() => setGrantMonths(months)}
                      className={`px-3 py-2 rounded-lg text-sm font-medium border transition-colors ${grantMonths === months ? "bg-green-600 border-green-600 text-white" : "border-gray-300 text-gray-700 hover:bg-gray-50"}`}
                    >
                      {months} {months === 1 ? "month" : "months"}
                    </button>
                  ))}
                </div>
              </div>
              {grantTarget.access === "active" && (
                <p className="text-xs text-gray-500">
                  They already have access until{" "}
                  {formatDate(grantTarget.current_period_end)}. This adds{" "}
                  {grantMonths} {grantMonths === 1 ? "month" : "months"} on top
                  of that.
                </p>
              )}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setGrantTarget(null)}
                  className="flex-1 px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg text-sm transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleGrant}
                  disabled={busyUserId === grantTarget.user_id}
                  className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                >
                  {busyUserId === grantTarget.user_id
                    ? "Granting..."
                    : grantTarget.access === "active"
                      ? "Extend Access"
                      : "Grant Access"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
