import { useEffect, useState } from "react";

import {
  FileText,
  Plus,
  Search,
  CalendarDays,
  Building2,
  IndianRupee,
  LoaderCircle,
  RefreshCw,
  CheckCircle2,
  FolderOpen,
} from "lucide-react";

import {
  getTenders,
  createTender,
} from "../services/constructionService";

import { getProjects } from "../services/projectService";

import TenderForm from "../components/TenderForm";
import StatCard from "../components/StatCard";

import useAuth from "../hooks/useAuth";
import { ROLES } from "../utils/roles";

import {
  formatCurrency,
  formatDate,
} from "../utils/formatters";

export default function Tenders() {
  const { user } = useAuth();

  const [tenders, setTenders] = useState([]);
  const [projects, setProjects] = useState([]);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [projectId, setProjectId] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [refresh, setRefresh] = useState(0);

  const canManage = [
    ROLES.ADMIN,
    ROLES.PROJECT_MANAGER,
  ].includes(user?.role);

  const now = new Date();

  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");

  useEffect(() => {
    let cancelled = false;

    const fetchData = async () => {
      setLoading(true);
      setError("");

      try {
        const allProjects = [];
        let skip = 0;

        while (true) {
          const data = await getProjects({
            skip,
            limit: 100,
          });

          allProjects.push(...data);

          if (data.length < 100) break;

          skip += 100;
        }

        const tenderData = await getTenders();

        if (!cancelled) {
          setProjects(allProjects);
          setTenders(tenderData);
        }
      } catch (err) {
        if (!cancelled) {
          const detail = err.response?.data?.detail;

          setError(
            typeof detail === "string"
              ? detail
              : "Unable to load tenders."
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

  const getProjectName = (id) => {
    return (
      projects.find((project) => project.id === id)?.name
      || `Project #${id}`
    );
  };

  const getTenderStatus = (tender) => {
    if (
      tender.status === "Open" &&
      tender.submission_deadline < today
    ) {
      return "Expired";
    }

    return tender.status;
  };

  const openCount = tenders.filter(
    (tender) => getTenderStatus(tender) === "Open"
  ).length;

  const awardedCount = tenders.filter(
    (tender) => tender.status === "Awarded"
  ).length;

  const expiredCount = tenders.filter(
    (tender) => getTenderStatus(tender) === "Expired"
  ).length;

  const filteredTenders = tenders.filter((tender) => {
    const query = search.trim().toLowerCase();

    const matchesSearch = [
      tender.title,
      tender.description,
      getProjectName(tender.project_id),
    ].some((value) =>
      String(value ?? "").toLowerCase().includes(query)
    );

    const matchesStatus =
      !status || getTenderStatus(tender) === status;

    const matchesProject =
      !projectId ||
      tender.project_id === Number(projectId);

    return (
      matchesSearch &&
      matchesStatus &&
      matchesProject
    );
  });

  const handleSave = async (data) => {
    await createTender(data);

    setShowForm(false);
    setSuccess("Tender created successfully.");

    setSearch("");
    setStatus("");
    setProjectId("");

    setRefresh((previous) => previous + 1);
  };

  const statusColors = {
    Open: "bg-green-100 text-green-700",
    Awarded: "bg-blue-100 text-blue-700",
    Expired: "bg-red-100 text-red-700",
    Closed: "bg-slate-100 text-slate-700",
  };

  return (
    <div className="space-y-6">

      {/* Page Header */}

      <div className="flex flex-wrap justify-between items-center gap-4">

        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Tender Management
          </h1>

          <p className="text-slate-500 mt-2">
            Manage construction tenders and submission deadlines.
          </p>
        </div>

        <div className="flex gap-3">

          <button
            onClick={() =>
              setRefresh((previous) => previous + 1)
            }
            disabled={loading}
            aria-label="Refresh tenders"
            className="bg-white border border-slate-200 p-3 rounded-lg disabled:opacity-50"
          >
            <RefreshCw size={20} />
          </button>

          {canManage && (
            <button
              disabled={loading || Boolean(error) || projects.length === 0}
              onClick={() => {
                setSuccess("");
                setShowForm(true);
              }}
              className="flex items-center gap-2 bg-slate-900 text-white px-5 py-3 rounded-lg disabled:opacity-50"
            >
              <Plus size={20} />
              Create Tender
            </button>
          )}

        </div>

      </div>

      {/* Messages */}

      {error && (
        <div role="alert" className="bg-red-50 text-red-700 p-4 rounded-lg">
          {error}
        </div>
      )}

      {success && (
        <div role="status" className="bg-green-50 text-green-700 p-4 rounded-lg">
          {success}
        </div>
      )}

      {canManage &&
        !loading &&
        !error &&
        projects.length === 0 && (
          <div className="bg-amber-50 text-amber-700 p-4 rounded-lg">
            Create a project before publishing a tender.
          </div>
        )}

      {/* Summary Cards */}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

        <StatCard
          title="Total Tenders"
          value={loading || error ? "—" : tenders.length}
          icon={FileText}
        />

        <StatCard
          title="Open Tenders"
          value={loading || error ? "—" : openCount}
          icon={FolderOpen}
          color="text-green-600"
          background="bg-green-50"
        />

        <StatCard
          title="Awarded Tenders"
          value={loading || error ? "—" : awardedCount}
          icon={CheckCircle2}
          color="text-blue-600"
          background="bg-blue-50"
        />

        <StatCard
          title="Expired Tenders"
          value={loading || error ? "—" : expiredCount}
          icon={CalendarDays}
          color="text-red-600"
          background="bg-red-50"
        />

      </div>

      {/* Search and Filters */}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

        <div className="relative">

          <Search
            size={20}
            className="absolute left-3 top-3.5 text-slate-400"
          />

          <input
            type="search"
            aria-label="Search tenders"
            placeholder="Search tenders..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-lg py-3 pl-11 pr-4"
          />

        </div>

        <select
          aria-label="Filter by project"
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
          className="bg-white border border-slate-200 rounded-lg px-4 py-3"
        >
          <option value="">All Projects</option>

          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter tender status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="bg-white border border-slate-200 rounded-lg px-4 py-3"
        >
          <option value="">All Statuses</option>
          <option value="Open">Open</option>
          <option value="Awarded">Awarded</option>
          <option value="Expired">Expired</option>
          <option value="Closed">Closed</option>
        </select>

      </div>

      {/* Tender Cards */}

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
      ) : filteredTenders.length === 0 ? (
        <div className="bg-white border rounded-xl p-12 text-center">

          <FileText
            size={48}
            className="mx-auto text-slate-400 mb-4"
          />

          <h2 className="text-xl font-semibold">
            No tenders found
          </h2>

          <p className="text-slate-500 mt-2">
            Change your filters or check again later.
          </p>

        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">

          {filteredTenders.map((tender) => {
            const tenderStatus = getTenderStatus(tender);

            return (
              <div
                key={tender.id}
                className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md transition"
              >

                <div className="flex justify-between items-start">

                  <div className="bg-amber-50 p-3 rounded-xl">

                    <FileText
                      size={28}
                      className="text-amber-600"
                    />

                  </div>

                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                      statusColors[tenderStatus]
                      || "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {tenderStatus}
                  </span>

                </div>

                <h2 className="text-xl font-bold mt-4">
                  {tender.title}
                </h2>

                <div className="flex items-center gap-2 text-slate-500 text-sm mt-2">

                  <Building2 size={16} />

                  {getProjectName(tender.project_id)}

                </div>

                <p className="text-sm text-slate-600 mt-4 whitespace-pre-wrap break-words">
                  {tender.description || "No description provided."}
                </p>

                <div className="border-t mt-5 pt-4 space-y-4">

                  <div className="flex items-center gap-3">

                    <IndianRupee
                      size={20}
                      className="text-green-600"
                    />

                    <div>
                      <p className="text-xs text-slate-500">
                        Estimated Cost
                      </p>

                      <p className="font-bold text-green-700">
                        {formatCurrency(tender.estimated_cost)}
                      </p>
                    </div>

                  </div>

                  <div className="flex items-center gap-3">

                    <CalendarDays
                      size={20}
                      className="text-slate-400"
                    />

                    <div>
                      <p className="text-xs text-slate-500">
                        Submission Deadline
                      </p>

                      <p className="font-medium">
                        {formatDate(tender.submission_deadline)}
                      </p>
                    </div>

                  </div>

                </div>

                <div className="border-t mt-5 pt-4 text-sm text-slate-500">
                  Tender ID: #{tender.id}
                </div>

              </div>
            );
          })}

        </div>
      )}

      {showForm && (
        <TenderForm
          projects={projects}
          onClose={() => setShowForm(false)}
          onSubmit={handleSave}
        />
      )}

    </div>
  );
}