import { useEffect, useState } from "react";

import {
  ClipboardList,
  Plus,
  Search,
  Clock,
  CheckCircle2,
  XCircle,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

import {
  getTenders,
  getContractors,
  getTenderApplications,
  createTenderApplication,
  updateTenderApplicationDecision,
} from "../services/constructionService";

import TenderApplicationForm from "../components/TenderApplicationForm";
import StatCard from "../components/StatCard";

import {
  formatCurrency,
  formatDate,
} from "../utils/formatters";

export default function TenderApplications() {
  const [applications, setApplications] = useState([]);
  const [tenders, setTenders] = useState([]);
  const [contractors, setContractors] = useState([]);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [tenderId, setTenderId] = useState("");
  const [sort, setSort] = useState("latest");

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(null);

  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const fetchData = async () => {
      setLoading(true);
      setError("");

      try {
        const [
          applicationData,
          tenderData,
          contractorData,
        ] = await Promise.all([
          getTenderApplications(),
          getTenders(),
          getContractors(),
        ]);

        if (!cancelled) {
          setApplications(applicationData);
          setTenders(tenderData);
          setContractors(contractorData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            typeof err.response?.data?.detail === "string"
              ? err.response.data.detail
              : "Unable to load tender applications."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      cancelled = true;
    };
  }, [refresh]);

  const getTender = (id) =>
    tenders.find((tender) => tender.id === id);

  const getContractor = (id) =>
    contractors.find((contractor) => contractor.id === id);

  const getTenderName = (id) =>
    getTender(id)?.title || `Tender #${id}`;

  const getContractorName = (id) =>
    getContractor(id)?.company_name || `Contractor #${id}`;

  const handleSave = async (data) => {
    await createTenderApplication(data);

    setShowForm(false);
    setSuccess("Tender application submitted successfully.");
    setActionError("");
    setSearch("");
    setStatus("");
    setTenderId("");

    setRefresh((previous) => previous + 1);
  };

  const handleDecision = async (application, decision) => {
    const message =
      decision === "Approved"
        ? "Approve this application? The tender will be awarded to this contractor and other submitted applications will be rejected."
        : "Are you sure you want to reject this application?";

    if (!window.confirm(message)) {
      return;
    }

    setProcessing(application.id);
    setActionError("");
    setSuccess("");

    try {
      await updateTenderApplicationDecision(
        application.id,
        {
          status: decision,
        }
      );

      setSuccess(
        decision === "Approved"
          ? "Application approved and tender awarded successfully."
          : "Application rejected successfully."
      );

      setRefresh((previous) => previous + 1);
    } catch (err) {
      const detail = err.response?.data?.detail;

      setActionError(
        typeof detail === "string"
          ? detail
          : Array.isArray(detail)
          ? detail.map((item) => item.msg).join(", ")
          : "Unable to update application status."
      );
    } finally {
      setProcessing(null);
    }
  };

  const submittedCount = applications.filter(
    (item) => item.status === "Submitted"
  ).length;

  const approvedCount = applications.filter(
    (item) => item.status === "Approved"
  ).length;

  const rejectedCount = applications.filter(
    (item) => item.status === "Rejected"
  ).length;

  const filteredApplications = applications
    .filter((application) => {
      const query = search.trim().toLowerCase();

      const matchesSearch = [
        getTenderName(application.tender_id),
        getContractorName(application.contractor_id),
        application.proposal,
      ].some((value) =>
        String(value ?? "").toLowerCase().includes(query)
      );

      const matchesStatus =
        !status || application.status === status;

      const matchesTender =
        !tenderId ||
        application.tender_id === Number(tenderId);

      return (
        matchesSearch &&
        matchesStatus &&
        matchesTender
      );
    })
    .sort((a, b) => {
      if (sort === "lowest") {
        return Number(a.quoted_amount) - Number(b.quoted_amount);
      }

      if (sort === "highest") {
        return Number(b.quoted_amount) - Number(a.quoted_amount);
      }

      return b.id - a.id;
    });

  const statusColors = {
    Submitted: "bg-amber-100 text-amber-700",
    Approved: "bg-green-100 text-green-700",
    Rejected: "bg-red-100 text-red-700",
  };

  const now = new Date();

  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");

  const hasOpenTenders = tenders.some(
    (tender) =>
      tender.status === "Open" &&
      tender.submission_deadline >= today
  );

  const hasActiveContractors = contractors.some(
    (contractor) => contractor.is_active
  );

  return (
    <div className="space-y-6">

      {/* Page Header */}

      <div className="flex flex-wrap justify-between items-center gap-4">

        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Tender Applications
          </h1>

          <p className="text-slate-500 mt-2">
            Compare quotations and review contractor applications.
          </p>
        </div>

        <div className="flex gap-3">

          <button
            onClick={() =>
              setRefresh((previous) => previous + 1)
            }
            disabled={loading || processing !== null}
            aria-label="Refresh applications"
            className="bg-white border border-slate-200 p-3 rounded-lg disabled:opacity-50"
          >
            <RefreshCw size={20} />
          </button>

          <button
            disabled={
              loading ||
              Boolean(error) ||
              processing !== null ||
              !hasOpenTenders ||
              !hasActiveContractors
            }
            onClick={() => {
              setSuccess("");
              setActionError("");
              setShowForm(true);
            }}
            className="flex items-center gap-2 bg-slate-900 text-white px-5 py-3 rounded-lg disabled:opacity-50"
          >
            <Plus size={20} />
            Add Application
          </button>

        </div>

      </div>

      {/* Messages */}

      {(error || actionError) && (
        <div role="alert" className="bg-red-50 text-red-700 p-4 rounded-lg">
          {error || actionError}
        </div>
      )}

      {success && (
        <div role="status" className="bg-green-50 text-green-700 p-4 rounded-lg">
          {success}
        </div>
      )}

      {!loading && !error &&
        (!hasOpenTenders || !hasActiveContractors) && (
          <div className="bg-amber-50 text-amber-700 p-4 rounded-lg">
            An open tender and an active contractor are required
            to submit a new application.
          </div>
        )}

      {/* Summary Cards */}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

        <StatCard
          title="Total Applications"
          value={loading || error ? "—" : applications.length}
          icon={ClipboardList}
        />

        <StatCard
          title="Submitted"
          value={loading || error ? "—" : submittedCount}
          icon={Clock}
          color="text-amber-600"
          background="bg-amber-50"
        />

        <StatCard
          title="Approved"
          value={loading || error ? "—" : approvedCount}
          icon={CheckCircle2}
          color="text-green-600"
          background="bg-green-50"
        />

        <StatCard
          title="Rejected"
          value={loading || error ? "—" : rejectedCount}
          icon={XCircle}
          color="text-red-600"
          background="bg-red-50"
        />

      </div>

      {/* Filters */}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">

        <div className="relative">

          <Search
            size={20}
            className="absolute left-3 top-3.5 text-slate-400"
          />

          <input
            type="search"
            aria-label="Search applications"
            placeholder="Search applications..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-lg py-3 pl-11 pr-4"
          />

        </div>

        <select
          aria-label="Filter by tender"
          value={tenderId}
          onChange={(e) => setTenderId(e.target.value)}
          className="bg-white border border-slate-200 rounded-lg px-4 py-3"
        >
          <option value="">All Tenders</option>

          {tenders.map((tender) => (
            <option key={tender.id} value={tender.id}>
              {tender.title}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter application status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="bg-white border border-slate-200 rounded-lg px-4 py-3"
        >
          <option value="">All Statuses</option>
          <option value="Submitted">Submitted</option>
          <option value="Approved">Approved</option>
          <option value="Rejected">Rejected</option>
        </select>

        <select
          aria-label="Sort quotations"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="bg-white border border-slate-200 rounded-lg px-4 py-3"
        >
          <option value="latest">Latest Applications</option>
          <option value="lowest">Lowest Quotation</option>
          <option value="highest">Highest Quotation</option>
        </select>

      </div>

      {/* Application Cards */}

      {loading ? (
        <div className="flex justify-center py-20">

          <LoaderCircle
            size={40}
            className="animate-spin text-amber-500"
          />

        </div>
      ) : error ? (
        <div className="bg-white border rounded-xl p-8 text-center">

          <button
            onClick={() =>
              setRefresh((previous) => previous + 1)
            }
            className="bg-slate-900 text-white px-5 py-2 rounded-lg"
          >
            Try Again
          </button>

        </div>
      ) : filteredApplications.length === 0 ? (
        <div className="bg-white border rounded-xl p-12 text-center">

          <ClipboardList
            size={48}
            className="mx-auto text-slate-400 mb-4"
          />

          <h2 className="text-xl font-semibold">
            No applications found
          </h2>

          <p className="text-slate-500 mt-2">
            Add an application or change your filters.
          </p>

        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">

          {filteredApplications.map((application) => {
            const tender = getTender(application.tender_id);
            const contractor = getContractor(application.contractor_id);

            const difference = tender
              ? Number(tender.estimated_cost) -
                Number(application.quoted_amount)
              : null;

            const canReview =
              application.status === "Submitted" &&
              tender?.status === "Open";

            return (
              <div
                key={application.id}
                className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm"
              >

                <div className="flex justify-between items-start gap-3">

                  <div>
                    <p className="text-xs text-slate-500">
                      Application #{application.id}
                    </p>

                    <h2 className="text-xl font-bold mt-2">
                      {getContractorName(application.contractor_id)}
                    </h2>

                    <p className="text-sm text-slate-500 mt-1">
                      {getTenderName(application.tender_id)}
                    </p>
                  </div>

                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                      statusColors[application.status] ||
                      "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {application.status}
                  </span>

                </div>

                <div className="grid grid-cols-2 gap-3 mt-5">

                  <div className="bg-slate-50 rounded-lg p-4">

                    <p className="text-xs text-slate-500">
                      Estimated Cost
                    </p>

                    <p className="font-semibold mt-2">
                      {tender
                        ? formatCurrency(tender.estimated_cost)
                        : "—"}
                    </p>

                  </div>

                  <div className="bg-blue-50 rounded-lg p-4">

                    <p className="text-xs text-blue-700">
                      Quoted Amount
                    </p>

                    <p className="font-bold text-blue-800 mt-2">
                      {formatCurrency(application.quoted_amount)}
                    </p>

                  </div>

                </div>

                {difference !== null && (
                  <div
                    className={`rounded-lg p-3 mt-3 text-sm ${
                      difference >= 0
                        ? "bg-green-50 text-green-700"
                        : "bg-red-50 text-red-700"
                    }`}
                  >
                    {difference === 0
                      ? "Quotation matches estimated cost"
                      : `${formatCurrency(Math.abs(difference))} ${
                          difference > 0
                            ? "below estimated cost"
                            : "above estimated cost"
                        }`}
                  </div>
                )}

                <div className="mt-5">

                  <p className="text-sm font-medium">
                    Contractor Proposal
                  </p>

                  <p className="text-sm text-slate-600 mt-2 whitespace-pre-wrap break-words">
                    {application.proposal || "No proposal provided."}
                  </p>

                </div>

                <p className="text-xs text-slate-500 mt-4">
                  Submitted: {formatDate(application.submitted_at)}
                </p>

                {canReview && (
                  <div className="grid grid-cols-2 gap-3 border-t mt-5 pt-4">

                    <button
                      disabled={
                        processing !== null ||
                        !contractor?.is_active
                      }
                      onClick={() =>
                        handleDecision(application, "Approved")
                      }
                      className="flex justify-center items-center gap-2 bg-green-600 text-white py-3 rounded-lg disabled:opacity-50"
                    >
                      {processing === application.id ? (
                        <LoaderCircle
                          size={18}
                          className="animate-spin"
                        />
                      ) : (
                        <CheckCircle2 size={18} />
                      )}

                      Approve
                    </button>

                    <button
                      disabled={processing !== null}
                      onClick={() =>
                        handleDecision(application, "Rejected")
                      }
                      className="flex justify-center items-center gap-2 bg-red-600 text-white py-3 rounded-lg disabled:opacity-50"
                    >
                      <XCircle size={18} />
                      Reject
                    </button>

                  </div>
                )}

                {application.status === "Approved" && (
                  <div className="bg-green-50 text-green-700 p-4 rounded-lg mt-5">
                    Approved quotation. Eligible for contract generation.
                  </div>
                )}

              </div>
            );
          })}

        </div>
      )}

      {showForm && (
        <TenderApplicationForm
          tenders={tenders}
          contractors={contractors}
          applications={applications}
          onClose={() => setShowForm(false)}
          onSubmit={handleSave}
        />
      )}

    </div>
  );
}