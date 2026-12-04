import { useEffect, useState } from "react";
import {
  UserPlus,
  Search,
  LoaderCircle,
  Users,
} from "lucide-react";

import {
  getLabourers,
  createLabourer,
} from "../services/labourService";

import { getProjects } from "../services/projectService";
import LabourerForm from "../components/LabourerForm";
import useAuth from "../hooks/useAuth";
import { ROLES } from "../utils/roles";
import { formatCurrency } from "../utils/formatters";

const PAGE_SIZE = 10;

export default function Labourers() {
  const { user } = useAuth();

  const [labourers, setLabourers] = useState([]);
  const [projects, setProjects] = useState([]);

  const [search, setSearch] = useState("");
  const [projectId, setProjectId] = useState("");
  const [status, setStatus] = useState("");

  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [refresh, setRefresh] = useState(0);

  const [loading, setLoading] = useState(true);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [projectsError, setProjectsError] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);

  const canManage = [
    ROLES.ADMIN,
    ROLES.PROJECT_MANAGER,
    ROLES.LABOUR_MANAGER,
  ].includes(user?.role);

  useEffect(() => {
    let cancelled = false;

    const fetchProjects = async () => {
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

        if (!cancelled) {
          setProjects(allProjects);
        }
      } catch {
        if (!cancelled) {
          setProjectsError("Unable to load projects.");
        }
      } finally {
        if (!cancelled) {
          setProjectsLoading(false);
        }
      }
    };

    fetchProjects();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setError("");

    const timer = setTimeout(async () => {
      try {
        const data = await getLabourers({
          search: search.trim() || undefined,
          project_id: projectId
            ? Number(projectId)
            : undefined,
          is_active:
            status === ""
              ? undefined
              : status === "true",
          skip: (page - 1) * PAGE_SIZE,
          limit: PAGE_SIZE + 1,
        });

        if (!cancelled) {
          setHasNext(data.length > PAGE_SIZE);
          setLabourers(data.slice(0, PAGE_SIZE));
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            typeof err.response?.data?.detail === "string"
              ? err.response.data.detail
              : "Unable to load labourers."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, projectId, status, page, refresh]);

  const handleSave = async (data) => {
    await createLabourer(data);

    setShowForm(false);
    setSuccess("Labourer registered successfully.");

    setSearch("");
    setProjectId("");
    setStatus("");
    setPage(1);
    setRefresh((previous) => previous + 1);
  };

  const getProjectName = (id) => {
    return (
      projects.find((project) => project.id === id)?.name
      || `Project #${id}`
    );
  };

  return (
    <div className="space-y-6">

      <div className="flex flex-wrap justify-between items-center gap-4">

        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Labour Management
          </h1>

          <p className="text-slate-500 mt-2">
            Manage construction workers and daily wages.
          </p>
        </div>

        {canManage && (
          <button
            disabled={
              projectsLoading || projects.length === 0
            }
            onClick={() => {
              setSuccess("");
              setShowForm(true);
            }}
            className="flex items-center gap-2 bg-slate-900 text-white px-5 py-3 rounded-lg disabled:opacity-50"
          >
            <UserPlus size={20} />
            Add Labourer
          </button>
        )}

      </div>

      {(error || projectsError) && (
        <div role="alert" className="bg-red-50 text-red-700 rounded-lg p-4">
          {error || projectsError}
        </div>
      )}

      {success && (
        <div role="status" className="bg-green-50 text-green-700 rounded-lg p-4">
          {success}
        </div>
      )}

      {canManage &&
        !projectsLoading &&
        !projectsError &&
        projects.length === 0 && (
          <div className="bg-amber-50 text-amber-700 p-4 rounded-lg">
            Create a project before registering labourers.
          </div>
        )}

      {/* Search and Filters */}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

        <div className="relative">
          <Search
            size={20}
            className="absolute left-3 top-3.5 text-slate-400"
          />

          <input
            aria-label="Search labourers"
            placeholder="Search name, phone or skill..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full bg-white border border-slate-200 rounded-lg py-3 pl-11 pr-4"
          />
        </div>

        <select
          aria-label="Filter by project"
          value={projectId}
          onChange={(e) => {
            setProjectId(e.target.value);
            setPage(1);
          }}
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
          aria-label="Filter by worker status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="bg-white border border-slate-200 rounded-lg px-4 py-3"
        >
          <option value="">All Workers</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>

      </div>

      {/* Labourers Table */}

      {loading ? (
        <div className="flex justify-center py-20">
          <LoaderCircle
            size={40}
            className="animate-spin text-amber-500"
          />
        </div>
      ) : error ? (
        <button
          onClick={() => setRefresh((value) => value + 1)}
          className="bg-slate-900 text-white px-4 py-2 rounded-lg"
        >
          Try Again
        </button>
      ) : labourers.length === 0 ? (
        <div className="bg-white rounded-xl border p-12 text-center">

          <Users
            size={48}
            className="mx-auto text-slate-400 mb-4"
          />

          <h2 className="text-xl font-semibold">
            No labourers found
          </h2>

        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">

          <table className="w-full text-left text-sm">

            <thead className="bg-slate-50 text-slate-600">

              <tr>
                <th className="p-4">ID</th>
                <th className="p-4">Full Name</th>
                <th className="p-4">Phone</th>
                <th className="p-4">Skill</th>
                <th className="p-4">Project</th>
                <th className="p-4">Daily Wage</th>
                <th className="p-4">Status</th>
              </tr>

            </thead>

            <tbody>

              {labourers.map((labourer) => (
                <tr
                  key={labourer.id}
                  className="border-t border-slate-100 hover:bg-slate-50"
                >
                  <td className="p-4">
                    {labourer.id}
                  </td>

                  <td className="p-4 font-medium">
                    {labourer.full_name}
                  </td>

                  <td className="p-4">
                    {labourer.phone}
                  </td>

                  <td className="p-4">
                    {labourer.skill}
                  </td>

                  <td className="p-4">
                    {getProjectName(labourer.project_id)}
                  </td>

                  <td className="p-4 font-semibold whitespace-nowrap">
                    {formatCurrency(labourer.daily_wage)}
                  </td>

                  <td className="p-4">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        labourer.is_active
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {labourer.is_active
                        ? "Active"
                        : "Inactive"}
                    </span>
                  </td>
                </tr>
              ))}

            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}

      <div className="flex justify-center items-center gap-4">

        <button
          disabled={page === 1 || loading}
          onClick={() => setPage((value) => value - 1)}
          className="bg-white border px-4 py-2 rounded-lg disabled:opacity-40"
        >
          Previous
        </button>

        <span>Page {page}</span>

        <button
          disabled={!hasNext || loading || Boolean(error)}
          onClick={() => setPage((value) => value + 1)}
          className="bg-white border px-4 py-2 rounded-lg disabled:opacity-40"
        >
          Next
        </button>

      </div>

      {showForm && (
        <LabourerForm
          projects={projects}
          onClose={() => setShowForm(false)}
          onSubmit={handleSave}
        />
      )}

    </div>
  );
}