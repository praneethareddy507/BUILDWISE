import { useState, useEffect, useCallback } from "react";

import {
  Building2,
  Plus,
  Search,
  Pencil,
  Trash2,
  MapPin,
  CalendarDays,
  LoaderCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import {
  getProjects,
  createProject,
  updateProject,
  deleteProject,
} from "../services/projectService";

import ProjectForm from "../components/ProjectForm";
import useAuth from "../hooks/useAuth";
import { ROLES } from "../utils/roles";

import {
  formatCurrency,
  formatDate,
} from "../utils/formatters";

const PAGE_SIZE = 9;

const statusColors = {
  Active: "bg-green-100 text-green-700",
  Completed: "bg-blue-100 text-blue-700",
  Planning: "bg-amber-100 text-amber-700",
  "On Hold": "bg-red-100 text-red-700",
};

export default function Projects() {
  const { user } = useAuth();

  const [projects, setProjects] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const canManage = [
    ROLES.ADMIN,
    ROLES.PROJECT_MANAGER,
  ].includes(user?.role);

  const canDelete = user?.role === ROLES.ADMIN;

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getProjects({
        search: search.trim() || undefined,
        status: status || undefined,
        skip: (page - 1) * PAGE_SIZE,
        limit: PAGE_SIZE + 1,
      });

      setHasNext(data.length > PAGE_SIZE);
      setProjects(data.slice(0, PAGE_SIZE));

      if (data.length === 0 && page > 1) {
        setPage((previous) => previous - 1);
      }
    } catch (err) {
      setError(
        typeof err.response?.data?.detail === "string"
          ? err.response.data.detail
          : "Unable to load projects."
      );
    } finally {
      setLoading(false);
    }
  }, [search, status, page]);

  useEffect(() => {
    const timer = setTimeout(fetchProjects, 300);

    return () => clearTimeout(timer);
  }, [fetchProjects]);

  const handleCreate = () => {
    setSelectedProject(null);
    setShowForm(true);
    setSuccess("");
  };

  const handleEdit = (project) => {
    setSelectedProject(project);
    setShowForm(true);
    setSuccess("");
  };

  const handleSave = async (data) => {
    if (selectedProject) {
      await updateProject(selectedProject.id, data);
      setSuccess("Project updated successfully.");
    } else {
      await createProject(data);
      setSuccess("Project created successfully.");
    }

    setShowForm(false);
    setSelectedProject(null);

    if (page !== 1) {
      setPage(1);
    } else {
      await fetchProjects();
    }
  };

  const handleDelete = async (project) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${project.name}"?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");
    setDeletingId(project.id);

    try {
      await deleteProject(project.id);

      setSuccess("Project deleted successfully.");

      await fetchProjects();
    } catch (err) {
      setError(
        typeof err.response?.data?.detail === "string"
          ? err.response.data.detail
          : "Unable to delete project. It may have dependent records."
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">

      {/* Page Header */}

      <div className="flex flex-wrap justify-between items-center gap-4">

        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Projects
          </h1>

          <p className="text-slate-500 mt-2">
            Manage your construction projects
          </p>
        </div>

        {canManage && (
          <button
            onClick={handleCreate}
            className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-5 py-3 rounded-lg"
          >
            <Plus size={20} />
            New Project
          </button>
        )}

      </div>

      {/* Messages */}

      {error && (
        <div role="alert" className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4">
          {error}
        </div>
      )}

      {success && (
        <div role="status" className="bg-green-50 border border-green-200 text-green-700 rounded-lg p-4">
          {success}
        </div>
      )}

      {/* Search and Filters */}

      <div className="flex flex-col sm:flex-row gap-4">

        <div className="relative flex-1">

          <Search
            size={20}
            className="absolute left-3 top-3.5 text-slate-400"
          />

          <input
            type="search"
            aria-label="Search projects"
            value={search}
            placeholder="Search by project name or location..."
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full bg-white border border-slate-200 rounded-lg py-3 pl-11 pr-4 outline-none focus:ring-2 focus:ring-amber-400"
          />

        </div>

        <select
          aria-label="Filter by project status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="bg-white border border-slate-200 rounded-lg px-4 py-3"
        >
          <option value="">All Statuses</option>
          <option value="Planning">Planning</option>
          <option value="Active">Active</option>
          <option value="Completed">Completed</option>
          <option value="On Hold">On Hold</option>
        </select>

      </div>

      {/* Project Cards */}

      {loading ? (
        <div className="flex justify-center items-center min-h-80">
          <LoaderCircle
            size={40}
            className="animate-spin text-amber-500"
          />
        </div>
      ) : projects.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">

          <Building2
            size={50}
            className="mx-auto text-slate-400 mb-4"
          />

          <h2 className="text-xl font-semibold">
            No projects found
          </h2>

          <p className="text-slate-500 mt-2">
            Try changing your filters or create a new project.
          </p>

        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">

          {projects.map((project) => (
            <div
              key={project.id}
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition"
            >

              <div className="flex justify-between items-start gap-3">

                <div className="bg-amber-50 p-3 rounded-xl">
                  <Building2
                    size={26}
                    className="text-amber-600"
                  />
                </div>

                <span
                  className={`text-xs font-semibold px-3 py-1 rounded-full ${
                    statusColors[project.status] ||
                    "bg-slate-100 text-slate-600"
                  }`}
                >
                  {project.status}
                </span>

              </div>

              <h2 className="text-xl font-bold mt-4">
                {project.name}
              </h2>

              <div className="flex items-center gap-2 text-slate-500 text-sm mt-2">
                <MapPin size={16} />
                {project.location}
              </div>

              <p className="text-slate-500 text-sm mt-4 line-clamp-2 min-h-10">
                {project.description || "No description provided."}
              </p>

              <div className="border-t border-slate-200 mt-5 pt-4 space-y-3">

                <div>
                  <p className="text-sm text-slate-500">
                    Estimated Budget
                  </p>

                  <p className="text-xl font-bold">
                    {formatCurrency(project.estimated_budget)}
                  </p>
                </div>

                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <CalendarDays size={16} />

                  {formatDate(project.start_date)}
                  {" — "}
                  {formatDate(project.end_date)}
                </div>

              </div>

              {(canManage || canDelete) && (
                <div className="flex justify-end gap-3 border-t border-slate-200 mt-5 pt-4">

                  {canManage && (
                    <button
                      onClick={() => handleEdit(project)}
                      className="flex items-center gap-2 text-blue-600 bg-blue-50 px-3 py-2 rounded-lg"
                    >
                      <Pencil size={16} />
                      Edit
                    </button>
                  )}

                  {canDelete && (
                    <button
                      disabled={deletingId !== null}
                      onClick={() => handleDelete(project)}
                      className="flex items-center gap-2 text-red-600 bg-red-50 px-3 py-2 rounded-lg disabled:opacity-50"
                    >
                      <Trash2 size={16} />
                      {deletingId === project.id
                        ? "Deleting..."
                        : "Delete"}
                    </button>
                  )}

                </div>
              )}

            </div>
          ))}

        </div>
      )}

      {/* Pagination */}

      <div className="flex justify-center items-center gap-4">

        <button
          disabled={page === 1 || loading}
          onClick={() => setPage((previous) => previous - 1)}
          className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-lg disabled:opacity-40"
        >
          <ChevronLeft size={18} />
          Previous
        </button>

        <span className="text-sm font-medium">
          Page {page}
        </span>

        <button
          disabled={!hasNext || loading}
          onClick={() => setPage((previous) => previous + 1)}
          className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-lg disabled:opacity-40"
        >
          Next
          <ChevronRight size={18} />
        </button>

      </div>

      {/* Create and Edit Form */}

      {showForm && (
        <ProjectForm
          project={selectedProject}
          onClose={() => {
            setShowForm(false);
            setSelectedProject(null);
          }}
          onSubmit={handleSave}
        />
      )}

    </div>
  );
}