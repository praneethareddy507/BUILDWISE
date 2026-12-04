import { useEffect, useState } from "react";

import {
  Receipt,
  Plus,
  Search,
  IndianRupee,
  CheckCircle2,
  Clock,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

import {
  getExpenses,
  createExpense,
} from "../services/constructionService";

import { getProjects } from "../services/projectService";

import ExpenseForm from "../components/ExpenseForm";
import StatCard from "../components/StatCard";

import {
  formatCurrency,
  formatDate,
} from "../utils/formatters";

export default function Expenses() {
  const [expenses, setExpenses] = useState([]);
  const [projects, setProjects] = useState([]);

  const [search, setSearch] = useState("");
  const [projectId, setProjectId] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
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

    const fetchAllExpenses = async () => {
      const allExpenses = [];
      let skip = 0;

      while (true) {
        const data = await getExpenses({
          skip,
          limit: 100,
        });

        allExpenses.push(...data);

        if (data.length < 100) break;

        skip += 100;
      }

      return allExpenses;
    };

    const fetchData = async () => {
      setLoading(true);
      setError("");

      try {
        const [expenseData, projectData] =
          await Promise.all([
            fetchAllExpenses(),
            fetchAllProjects(),
          ]);

        if (!cancelled) {
          setExpenses(expenseData);
          setProjects(projectData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            typeof err.response?.data?.detail === "string"
              ? err.response.data.detail
              : "Unable to load expense records."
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

  const categories = [
    ...new Set(
      expenses.map((expense) => expense.category)
    ),
  ].filter(Boolean).sort();

  const statuses = [
    ...new Set(
      expenses.map((expense) => expense.payment_status)
    ),
  ].filter(Boolean).sort();

  const handleSave = async (data) => {
    await createExpense(data);

    setShowForm(false);
    setSuccess("Expense added successfully.");

    setSearch("");
    setProjectId("");
    setCategory("");
    setStatus("");

    setRefresh((previous) => previous + 1);
  };

  const filteredExpenses = expenses
    .filter((expense) => {
      const query = search.trim().toLowerCase();

      const matchesSearch = [
        expense.description,
        expense.category,
        expense.vendor_name,
        getProjectName(expense.project_id),
      ].some((value) =>
        String(value ?? "").toLowerCase().includes(query)
      );

      const matchesProject =
        !projectId ||
        expense.project_id === Number(projectId);

      const matchesCategory =
        !category || expense.category === category;

      const matchesStatus =
        !status || expense.payment_status === status;

      return (
        matchesSearch &&
        matchesProject &&
        matchesCategory &&
        matchesStatus
      );
    })
    .sort((a, b) => {
      if (sort === "highest") {
        return Number(b.amount) - Number(a.amount);
      }

      if (sort === "lowest") {
        return Number(a.amount) - Number(b.amount);
      }

      return (
        String(b.expense_date).localeCompare(
          String(a.expense_date)
        ) || b.id - a.id
      );
    });

  const totalExpenses = expenses.reduce(
    (sum, expense) =>
      sum + Number(expense.amount || 0),
    0
  );

  const paidExpenses = expenses
    .filter(
      (expense) => expense.payment_status === "Paid"
    )
    .reduce(
      (sum, expense) =>
        sum + Number(expense.amount || 0),
      0
    );

  const pendingExpenses = expenses
    .filter(
      (expense) => expense.payment_status === "Pending"
    )
    .reduce(
      (sum, expense) =>
        sum + Number(expense.amount || 0),
      0
    );

  const filteredTotal = filteredExpenses.reduce(
    (sum, expense) =>
      sum + Number(expense.amount || 0),
    0
  );

  const statusColors = {
    Paid: "bg-green-100 text-green-700",
    Pending: "bg-red-100 text-red-700",
  };

  return (
    <div className="space-y-6">

      {/* Page Header */}

      <div className="flex flex-wrap justify-between items-center gap-4">

        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Expense Management
          </h1>

          <p className="text-slate-500 mt-2">
            Track construction expenses and vendor payments.
          </p>
        </div>

        <div className="flex gap-3">

          <button
            onClick={() =>
              setRefresh((previous) => previous + 1)
            }
            disabled={loading}
            aria-label="Refresh expenses"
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
            Add Expense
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
          Create a project before recording expenses.
        </div>
      )}

      {/* Summary Cards */}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

        <StatCard
          title="Total Expenses"
          value={
            loading || error
              ? "—"
              : formatCurrency(totalExpenses)
          }
          icon={IndianRupee}
        />

        <StatCard
          title="Paid Expenses"
          value={
            loading || error
              ? "—"
              : formatCurrency(paidExpenses)
          }
          icon={CheckCircle2}
          color="text-green-600"
          background="bg-green-50"
        />

        <StatCard
          title="Pending Expenses"
          value={
            loading || error
              ? "—"
              : formatCurrency(pendingExpenses)
          }
          icon={Clock}
          color="text-red-600"
          background="bg-red-50"
        />

        <StatCard
          title="Expense Records"
          value={
            loading || error
              ? "—"
              : expenses.length
          }
          icon={Receipt}
          color="text-blue-600"
          background="bg-blue-50"
        />

      </div>

      {/* Search and Filters */}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">

        <div className="relative">

          <Search
            size={20}
            className="absolute left-3 top-3.5 text-slate-400"
          />

          <input
            type="search"
            aria-label="Search expenses"
            placeholder="Search expenses..."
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
            <option
              key={project.id}
              value={project.id}
            >
              {project.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter expense category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="bg-white border border-slate-200 rounded-lg px-4 py-3"
        >
          <option value="">All Categories</option>

          {categories.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter payment status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="bg-white border border-slate-200 rounded-lg px-4 py-3"
        >
          <option value="">All Statuses</option>

          {statuses.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <select
          aria-label="Sort expenses"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="bg-white border border-slate-200 rounded-lg px-4 py-3"
        >
          <option value="latest">Latest Expenses</option>
          <option value="highest">Highest Amount</option>
          <option value="lowest">Lowest Amount</option>
        </select>

      </div>

      {/* Expense Table */}

      <div className="bg-white border border-slate-200 rounded-xl p-5">

        <h2 className="text-xl font-semibold mb-5">
          Expense Records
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
        ) : filteredExpenses.length === 0 ? (
          <div className="text-center py-12">

            <Receipt
              size={48}
              className="mx-auto text-slate-400 mb-4"
            />

            <h3 className="text-lg font-semibold">
              No expenses found
            </h3>

            <p className="text-slate-500 mt-2">
              Add an expense or change your filters.
            </p>

          </div>
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full text-left text-sm">

              <thead className="bg-slate-50 text-slate-600">

                <tr>
                  <th className="p-4">ID</th>
                  <th className="p-4">Description</th>
                  <th className="p-4">Project</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Vendor</th>
                  <th className="p-4">Amount</th>
                  <th className="p-4">Date</th>
                  <th className="p-4">Status</th>
                </tr>

              </thead>

              <tbody>

                {filteredExpenses.map((expense) => (
                  <tr
                    key={expense.id}
                    className="border-t border-slate-100 hover:bg-slate-50"
                  >

                    <td className="p-4 text-slate-500">
                      #{expense.id}
                    </td>

                    <td className="p-4 font-medium whitespace-pre-wrap">
                      {expense.description}
                    </td>

                    <td className="p-4">
                      {getProjectName(expense.project_id)}
                    </td>

                    <td className="p-4">

                      <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-xs">
                        {expense.category}
                      </span>

                    </td>

                    <td className="p-4">
                      {expense.vendor_name || "—"}
                    </td>

                    <td className="p-4 font-bold whitespace-nowrap">
                      {formatCurrency(expense.amount)}
                    </td>

                    <td className="p-4 whitespace-nowrap">
                      {formatDate(expense.expense_date)}
                    </td>

                    <td className="p-4">

                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium ${
                          statusColors[expense.payment_status]
                          || "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {expense.payment_status}
                      </span>

                    </td>

                  </tr>
                ))}

              </tbody>

              <tfoot className="bg-slate-50 border-t">

                <tr>

                  <td
                    colSpan={5}
                    className="p-4 font-semibold"
                  >
                    Filtered Expense Total
                  </td>

                  <td className="p-4 text-lg font-bold whitespace-nowrap">
                    {formatCurrency(filteredTotal)}
                  </td>

                  <td colSpan={2} />

                </tr>

              </tfoot>

            </table>

          </div>
        )}

      </div>

      {showForm && (
        <ExpenseForm
          projects={projects}
          onClose={() => setShowForm(false)}
          onSubmit={handleSave}
        />
      )}

    </div>
  );
}