import { useEffect, useState } from "react";

import {
  Building2,
  Users,
  Wallet,
  FileText,
  HardHat,
  IndianRupee,
  RefreshCw,
  LoaderCircle,
} from "lucide-react";

import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

import useAuth from "../hooks/useAuth";
import StatCard from "../components/StatCard";

import {
  getDashboardSummary,
} from "../services/dashboardService";

import { formatCurrency } from "../utils/formatters";
import { ROLES } from "../utils/roles";

const COLORS = [
  "#2563eb",
  "#16a34a",
  "#f59e0b",
];

export default function Dashboard() {
  const { user } = useAuth();

  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const canViewAnalytics = [
    ROLES.ADMIN,
    ROLES.PROJECT_MANAGER,
  ].includes(user?.role);

  const fetchDashboard = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getDashboardSummary();
      setSummary(data);
    } catch (err) {
      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : "Unable to load dashboard data."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (canViewAnalytics) {
      fetchDashboard();
    } else {
      setLoading(false);
    }
  }, [canViewAnalytics]);

  if (!canViewAnalytics) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8">
        <h1 className="text-3xl font-bold">
          Welcome, {user?.full_name}
        </h1>

        <p className="text-slate-500 mt-3">
          Select an available module from the sidebar
          to manage your assigned activities.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <LoaderCircle
          size={40}
          className="animate-spin text-amber-500"
        />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-6">

        <p className="text-red-700">
          {error}
        </p>

        <button
          onClick={fetchDashboard}
          className="mt-4 bg-slate-900 text-white px-5 py-2 rounded-lg"
        >
          Try Again
        </button>

      </div>
    );
  }

  if (!summary) {
    return <p>No dashboard data available.</p>;
  }

  const projects = summary.projects || {};
  const labour = summary.labour || {};
  const contractors = summary.contractors || {};
  const tenders = summary.tenders || {};
  const financial = summary.financial_summary || {};

  const projectData = [
    {
      name: "Active",
      value: Number(projects.active || 0),
    },
    {
      name: "Completed",
      value: Number(projects.completed || 0),
    },
    {
      name: "Planning",
      value: Number(projects.planning || 0),
    },
  ];

  const attendanceData = [
    {
      name: "Present",
      workers: Number(labour.present_today || 0),
      fill: "#16a34a",
    },
    {
      name: "Absent",
      workers: Number(labour.absent_today || 0),
      fill: "#ef4444",
    },
    {
      name: "Half Day",
      workers: Number(labour.half_day_today || 0),
      fill: "#f59e0b",
    },
  ];

  const budget = Number(financial.total_budget || 0);
  const projectCost = Number(financial.total_project_cost || 0);

  const utilization =
    budget > 0 ? (projectCost / budget) * 100 : 0;

  return (
    <div className="space-y-6">

      {/* Page Heading */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Dashboard Overview
          </h1>

          <p className="text-slate-500 mt-2">
            Welcome back, {user?.full_name}
          </p>
        </div>

        <button
          onClick={fetchDashboard}
          className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-lg hover:bg-slate-50"
        >
          <RefreshCw size={18} />
          Refresh
        </button>

      </div>

      {/* Statistics Cards */}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">

        <StatCard
          title="Total Projects"
          value={projects.total ?? 0}
          icon={Building2}
        />

        <StatCard
          title="Active Labourers"
          value={labour.active_labourers ?? 0}
          icon={Users}
          color="text-green-600"
          background="bg-green-50"
        />

        <StatCard
          title="Total Budget"
          value={formatCurrency(financial.total_budget)}
          icon={Wallet}
          color="text-amber-600"
          background="bg-amber-50"
        />

        <StatCard
          title="Open Tenders"
          value={tenders.open ?? 0}
          icon={FileText}
          color="text-purple-600"
          background="bg-purple-50"
        />

        <StatCard
          title="Total Contractors"
          value={contractors.total ?? 0}
          icon={HardHat}
          color="text-orange-600"
          background="bg-orange-50"
        />

        <StatCard
          title="Pending Labour Payments"
          value={formatCurrency(financial.total_labour_pending)}
          icon={IndianRupee}
          color="text-red-600"
          background="bg-red-50"
        />

      </div>

      {/* Analytics Charts */}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

        {/* Project Status Chart */}

        <div className="bg-white rounded-xl border border-slate-200 p-6">

          <h2 className="text-xl font-semibold mb-5">
            Project Status
          </h2>

          {projectData.some((item) => item.value > 0) ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={projectData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={65}
                  outerRadius={100}
                  paddingAngle={3}
                >
                  {projectData.map((item, index) => (
                    <Cell
                      key={item.name}
                      fill={COLORS[index]}
                    />
                  ))}
                </Pie>

                <Tooltip />
                <Legend />

              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-70 flex items-center justify-center text-slate-500">
              No project status data available.
            </div>
          )}

        </div>

        {/* Attendance Chart */}

        <div className="bg-white rounded-xl border border-slate-200 p-6">

          <h2 className="text-xl font-semibold mb-5">
            Today's Attendance
          </h2>

          <ResponsiveContainer width="100%" height={280}>

            <BarChart data={attendanceData}>

              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
              />

              <XAxis dataKey="name" />

              <YAxis allowDecimals={false} />

              <Tooltip />

              <Bar
                dataKey="workers"
                name="Workers"
                radius={[6, 6, 0, 0]}
              >
                {attendanceData.map((item) => (
                  <Cell
                    key={item.name}
                    fill={item.fill}
                  />
                ))}
              </Bar>

            </BarChart>

          </ResponsiveContainer>

        </div>

      </div>

      {/* Financial Overview */}

      <div className="bg-white rounded-xl border border-slate-200 p-6">

        <h2 className="text-xl font-semibold mb-6">
          Financial Overview
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

          <div className="bg-blue-50 rounded-lg p-4">
            <p className="text-sm text-blue-700">
              Total Budget
            </p>

            <h3 className="text-xl font-bold mt-2">
              {formatCurrency(financial.total_budget)}
            </h3>
          </div>

          <div className="bg-amber-50 rounded-lg p-4">
            <p className="text-sm text-amber-700">
              Total Project Cost
            </p>

            <h3 className="text-xl font-bold mt-2">
              {formatCurrency(financial.total_project_cost)}
            </h3>
          </div>

          <div className="bg-green-50 rounded-lg p-4">
            <p className="text-sm text-green-700">
              Remaining Budget
            </p>

            <h3 className="text-xl font-bold mt-2">
              {formatCurrency(financial.remaining_budget)}
            </h3>
          </div>

        </div>

        <div className="mt-8">

          <div className="flex justify-between mb-2">
            <p className="text-sm font-medium">
              Budget Utilization
            </p>

            <p className="text-sm font-semibold">
              {budget > 0
                ? `${utilization.toFixed(2)}%`
                : "Not available"}
            </p>
          </div>

          <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden">

            <div
              className={`h-full rounded-full ${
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

        </div>

      </div>

    </div>
  );
}