import { useEffect, useState } from "react";

import {
  ListChecks,
  Plus,
  Search,
  IndianRupee,
  Building2,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

import {
  getBOQItems,
  createBOQItem,
} from "../services/constructionService";

import { getProjects } from "../services/projectService";

import BOQForm from "../components/BOQForm";
import StatCard from "../components/StatCard";

import {
  formatCurrency,
  formatDate,
} from "../utils/formatters";

export default function BOQ() {
  const [items, setItems] = useState([]);
  const [projects, setProjects] = useState([]);

  const [search, setSearch] = useState("");
  const [projectId, setProjectId] = useState("");
  const [sort, setSort] = useState("latest");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const fetchAllProjects = async () => {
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

      return allProjects;
    };

    const fetchData = async () => {
      setLoading(true);
      setError("");

      try {
        const [boqData, projectData] =
          await Promise.all([
            getBOQItems(),
            fetchAllProjects(),
          ]);

        if (!cancelled) {
          setItems(boqData);
          setProjects(projectData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            typeof err.response?.data?.detail === "string"
              ? err.response.data.detail
              : "Unable to load BOQ records."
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

  const getProjectName = (id) =>
    projects.find((project) => project.id === id)?.name
    || `Project #${id}`;

  const handleSave = async (data) => {
    await createBOQItem(data);

    setShowForm(false);
    setSuccess("BOQ item added successfully.");

    setSearch("");
    setProjectId("");

    setRefresh((previous) => previous + 1);
  };

  const filteredItems = items
    .filter((item) => {
      const query = search.trim().toLowerCase();

      const matchesSearch = [
        item.item_name,
        item.description,
        item.unit,
        getProjectName(item.project_id),
      ].some((value) =>
        String(value ?? "").toLowerCase().includes(query)
      );

      const matchesProject =
        !projectId ||
        item.project_id === Number(projectId);

      return matchesSearch && matchesProject;
    })
    .sort((a, b) => {
      if (sort === "highest") {
        return Number(b.total_cost) - Number(a.total_cost);
      }

      if (sort === "lowest") {
        return Number(a.total_cost) - Number(b.total_cost);
      }

      return b.id - a.id;
    });

  const totalCost = items.reduce(
    (sum, item) =>
      sum + Number(item.total_cost || 0),
    0
  );

  const filteredTotal = filteredItems.reduce(
    (sum, item) =>
      sum + Number(item.total_cost || 0),
    0
  );

  const projectCount = new Set(
    items.map((item) => item.project_id)
  ).size;

  return (
    <div className="space-y-6">

      {/* Page Header */}

      <div className="flex flex-wrap justify-between items-center gap-4">

        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Bill of Quantities
          </h1>

          <p className="text-slate-500 mt-2">
            Manage material quantities and construction cost estimates.
          </p>
        </div>

        <div className="flex gap-3">

          <button
            onClick={() =>
              setRefresh((previous) => previous + 1)
            }
            disabled={loading}
            aria-label="Refresh BOQ records"
            className="bg-white border border-slate-200 p-3 rounded-lg disabled:opacity-50"
          >
            <RefreshCw size={20} />
          </button>

          <button
            disabled={
              loading ||
              Boolean(error) ||
              projects.length === 0
            }
            onClick={() => {
              setSuccess("");
              setShowForm(true);
            }}
            className="flex items-center gap-2 bg-slate-900 text-white px-5 py-3 rounded-lg disabled:opacity-50"
          >
            <Plus size={20} />
            Add BOQ Item
          </button>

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

      {!loading && !error && projects.length === 0 && (
        <div className="bg-amber-50 text-amber-700 p-4 rounded-lg">
          Create a project before adding BOQ items.
        </div>
      )}

      {/* Summary Cards */}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

        <StatCard
          title="Total BOQ Items"
          value={loading || error ? "—" : items.length}
          icon={ListChecks}
        />

        <StatCard
          title="Total Estimated Cost"
          value={
            loading || error
              ? "—"
              : formatCurrency(totalCost)
          }
          icon={IndianRupee}
          color="text-green-600"
          background="bg-green-50"
        />

        <StatCard
          title="Projects with BOQ"
          value={loading || error ? "—" : projectCount}
          icon={Building2}
          color="text-amber-600"
          background="bg-amber-50"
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
            aria-label="Search BOQ items"
            placeholder="Search BOQ items..."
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
          aria-label="Sort BOQ items"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="bg-white border border-slate-200 rounded-lg px-4 py-3"
        >
          <option value="latest">Latest Items</option>
          <option value="highest">Highest Cost</option>
          <option value="lowest">Lowest Cost</option>
        </select>

      </div>

      {/* BOQ Records */}

      <div className="bg-white border border-slate-200 rounded-xl p-5">

        <h2 className="text-xl font-semibold mb-5">
          BOQ Records
        </h2>

        {loading ? (
          <div className="flex justify-center py-16">

            <LoaderCircle
              size={36}
              className="animate-spin text-amber-500"
            />

          </div>
        ) : error ? (
          <div className="text-center py-10">

            <button
              onClick={() =>
                setRefresh((previous) => previous + 1)
              }
              className="bg-slate-900 text-white px-5 py-2 rounded-lg"
            >
              Try Again
            </button>

          </div>
        ) : filteredItems.length === 0 ? (
          <div className="text-center py-12">

            <ListChecks
              size={48}
              className="mx-auto text-slate-400 mb-4"
            />

            <h3 className="text-lg font-semibold">
              No BOQ items found
            </h3>

            <p className="text-slate-500 mt-2">
              Add a new BOQ item or change your filters.
            </p>

          </div>
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full text-left text-sm">

              <thead className="bg-slate-50 text-slate-600">

                <tr>
                  <th className="p-4">ID</th>
                  <th className="p-4">Item Name</th>
                  <th className="p-4">Project</th>
                  <th className="p-4">Quantity</th>
                  <th className="p-4">Unit</th>
                  <th className="p-4">Unit Price</th>
                  <th className="p-4">Total Cost</th>
                  <th className="p-4">Created Date</th>
                </tr>

              </thead>

              <tbody>

                {filteredItems.map((item) => (
                  <tr
                    key={item.id}
                    className="border-t border-slate-100 hover:bg-slate-50"
                  >

                    <td className="p-4 text-slate-500">
                      #{item.id}
                    </td>

                    <td className="p-4">

                      <p className="font-semibold">
                        {item.item_name}
                      </p>

                      {item.description && (
                        <p className="text-xs text-slate-500 mt-1 whitespace-pre-wrap">
                          {item.description}
                        </p>
                      )}

                    </td>

                    <td className="p-4">
                      {getProjectName(item.project_id)}
                    </td>

                    <td className="p-4">
                      {Number(item.quantity).toLocaleString("en-IN")}
                    </td>

                    <td className="p-4">
                      {item.unit}
                    </td>

                    <td className="p-4 whitespace-nowrap">
                      {formatCurrency(item.unit_price)}
                    </td>

                    <td className="p-4 font-bold text-green-700 whitespace-nowrap">
                      {formatCurrency(item.total_cost)}
                    </td>

                    <td className="p-4 whitespace-nowrap">
                      {formatDate(item.created_at)}
                    </td>

                  </tr>
                ))}

              </tbody>

              <tfoot className="bg-slate-50 border-t">

                <tr>

                  <td
                    colSpan={6}
                    className="p-4 font-semibold"
                  >
                    Filtered BOQ Total
                  </td>

                  <td className="p-4 text-lg font-bold text-green-700 whitespace-nowrap">
                    {formatCurrency(filteredTotal)}
                  </td>

                  <td />

                </tr>

              </tfoot>

            </table>

          </div>
        )}

      </div>

      {showForm && (
        <BOQForm
          projects={projects}
          onClose={() => setShowForm(false)}
          onSubmit={handleSave}
        />
      )}

    </div>
  );
}