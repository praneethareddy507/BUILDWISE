import { useEffect, useState } from "react";
import { Printer, RefreshCw } from "lucide-react";
import api from "../api/axios";

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value ?? 0));

export default function Reports() {
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState("");
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadProjects = async () => {
      try {
        const allProjects = [];
        let skip = 0;

        while (true) {
          const response = await api.get("/projects/", {
            params: { skip, limit: 100 },
          });

          const items = response.data;
          allProjects.push(...items);

          if (items.length < 100) break;
          skip += 100;
        }

        setProjects(allProjects);

        if (allProjects.length > 0) {
          setProjectId(String(allProjects[0].id));
        }
      } catch {
        setError("Unable to load projects.");
      }
    };

    loadProjects();
  }, []);

  const loadReport = async (id) => {
    if (!id) return;

    setLoading(true);
    setError("");
    setReport(null);

    try {
      const response = await api.get(
        `/projects/${id}/financial-summary`
      );

      setReport(response.data);
    } catch {
      setError("Unable to load financial report.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport(projectId);
  }, [projectId]);

  const utilization = Number(
    report?.budget_utilization_percentage ?? 0
  );

  const metrics = report
    ? [
        ["Estimated Budget", report.estimated_budget],
        ["Total Project Cost", report.total_project_cost],
        ["Remaining Budget", report.remaining_budget],
        ["Total Expenses", report.total_expenses],
        ["Labour Cost", report.total_labour_cost],
        ["Labour Paid", report.total_labour_paid],
        ["Labour Pending", report.total_labour_pending],
        ["BOQ Estimate", report.total_boq_estimate],
        ["Contract Value", report.total_contract_value],
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Financial Reports
          </h1>

          <p className="text-slate-500 mt-2">
            Monitor project costs and budget utilization.
          </p>
        </div>

        <button
          onClick={() => window.print()}
          disabled={!report || loading}
          className="flex items-center gap-2 bg-slate-900 text-white px-4 py-3 rounded-lg disabled:opacity-50"
        >
          <Printer size={18} />
          Print Report
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap gap-4 items-center">
        <select
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
          disabled={loading}
          className="border border-slate-300 rounded-lg p-3 flex-1"
        >
          <option value="">Select Project</option>

          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>

        <button
          onClick={() => loadReport(projectId)}
          disabled={loading || !projectId}
          className="flex items-center gap-2 bg-amber-500 px-4 py-3 rounded-lg font-medium disabled:opacity-50"
        >
          <RefreshCw size={18} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-lg">
          {error}
        </div>
      )}

      {loading && (
        <p className="text-slate-500">
          Loading financial report...
        </p>
      )}

      {!loading && !error && !report && (
        <p className="text-slate-500">
          Select an existing project to view its report.
        </p>
      )}

      {!loading && report && (
        <>
          <h2 className="text-xl font-semibold">
            {report.project_name}
          </h2>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {metrics.map(([title, value]) => (
              <div
                key={title}
                className="bg-white border border-slate-200 rounded-xl p-5"
              >
                <p className="text-slate-500 text-sm">
                  {title}
                </p>

                <h3 className="text-2xl font-bold mt-2">
                  {currency(value)}
                </h3>
              </div>
            ))}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-xl font-semibold">
              Budget Utilization
            </h2>

            <div className="flex justify-between mt-5">
              <span>Budget Used</span>

              <span className="font-bold">
                {utilization.toFixed(2)}%
              </span>
            </div>

            <div className="w-full bg-slate-200 rounded-full h-4 mt-3">
              <div
                className={`h-4 rounded-full ${
                  utilization >= 100
                    ? "bg-red-500"
                    : utilization >= 80
                    ? "bg-amber-500"
                    : "bg-green-500"
                }`}
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(utilization, 100)
                  )}%`,
                }}
              />
            </div>

            <p className="mt-4 text-slate-600">
              Budget Status: {report.budget_status}
            </p>
          </div>
        </>
      )}
    </div>
  );
}