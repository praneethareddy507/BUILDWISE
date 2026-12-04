import { useState } from "react";
import { X, LoaderCircle } from "lucide-react";
import { formatCurrency } from "../utils/formatters";

export default function ExpenseForm({
  projects,
  onClose,
  onSubmit,
}) {
  const now = new Date();

  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");

  const [formData, setFormData] = useState({
    project_id: "",
    category: "",
    description: "",
    amount: "",
    expense_date: today,
    payment_status: "Paid",
    vendor_name: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const categories = [
    "Materials",
    "Equipment",
    "Transport",
    "Utilities",
    "Site Maintenance",
    "Subcontractor",
    "Administrative",
    "Miscellaneous",
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!formData.description.trim()) {
      setError("Expense description is required.");
      return;
    }

    if (
      !Number.isFinite(Number(formData.amount)) ||
      Number(formData.amount) <= 0
    ) {
      setError("Expense amount must be greater than zero.");
      return;
    }

    if (formData.expense_date > today) {
      setError("Expense date cannot be in the future.");
      return;
    }

    setLoading(true);

    try {
      await onSubmit({
        project_id: Number(formData.project_id),
        category: formData.category,
        description: formData.description.trim(),
        amount: formData.amount,
        expense_date: formData.expense_date,
        payment_status: formData.payment_status,
        vendor_name: formData.vendor_name.trim() || null,
      });
    } catch (err) {
      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : Array.isArray(detail)
          ? detail.map((item) => item.msg).join(", ")
          : "Unable to add expense."
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full border border-slate-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-amber-400";

  return (
    <div className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4">

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="expense-title"
        className="bg-white rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6"
      >

        <div className="flex justify-between items-center mb-6">

          <h2 id="expense-title" className="text-2xl font-bold">
            Add Expense
          </h2>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close form"
          >
            <X size={24} />
          </button>

        </div>

        {error && (
          <div role="alert" className="bg-red-50 text-red-700 p-3 rounded-lg mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">

          <div>
            <label htmlFor="expense-project" className="block text-sm font-medium mb-2">
              Select Project
            </label>

            <select
              id="expense-project"
              name="project_id"
              value={formData.project_id}
              onChange={handleChange}
              required
              className={inputClass}
            >
              <option value="">Select Project</option>

              {projects.map((project) => (
                <option
                  key={project.id}
                  value={project.id}
                >
                  {project.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="category" className="block text-sm font-medium mb-2">
              Expense Category
            </label>

            <select
              id="category"
              name="category"
              value={formData.category}
              onChange={handleChange}
              required
              className={inputClass}
            >
              <option value="">Select Category</option>

              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="expense-description" className="block text-sm font-medium mb-2">
              Expense Description
            </label>

            <textarea
              id="expense-description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={3}
              required
              className={inputClass}
              placeholder="Describe the expense..."
            />
          </div>

          <div>
            <label htmlFor="vendor_name" className="block text-sm font-medium mb-2">
              Vendor Name
            </label>

            <input
              id="vendor_name"
              name="vendor_name"
              value={formData.vendor_name}
              onChange={handleChange}
              className={inputClass}
              placeholder="Enter supplier or vendor name"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

            <div>
              <label htmlFor="amount" className="block text-sm font-medium mb-2">
                Expense Amount (₹)
              </label>

              <input
                id="amount"
                type="number"
                name="amount"
                min="0.01"
                max="999999999999.99"
                step="0.01"
                value={formData.amount}
                onChange={handleChange}
                required
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="expense_date" className="block text-sm font-medium mb-2">
                Expense Date
              </label>

              <input
                id="expense_date"
                type="date"
                name="expense_date"
                value={formData.expense_date}
                onChange={handleChange}
                max={today}
                required
                className={inputClass}
              />
            </div>

          </div>

          <div>
            <label htmlFor="payment_status" className="block text-sm font-medium mb-2">
              Payment Status
            </label>

            <select
              id="payment_status"
              name="payment_status"
              value={formData.payment_status}
              onChange={handleChange}
              required
              className={inputClass}
            >
              <option value="Paid">Paid</option>
              <option value="Pending">Pending</option>
            </select>
          </div>

          <div className="bg-slate-50 border rounded-xl p-4">

            <p className="text-sm text-slate-500">
              Expense Amount
            </p>

            <h3 className="text-2xl font-bold mt-2">
              {formatCurrency(formData.amount)}
            </h3>

            <p
              className={`text-sm font-medium mt-2 ${
                formData.payment_status === "Paid"
                  ? "text-green-600"
                  : "text-red-600"
              }`}
            >
              {formData.payment_status === "Paid"
                ? "Payment completed"
                : "Payment outstanding"}
            </p>

          </div>

          <div className="bg-amber-50 text-amber-700 text-sm rounded-lg p-3">
            Record labour wages in the Labour Payments module
            to avoid counting the same expense twice.
          </div>

          <div className="flex justify-end gap-3 pt-4">

            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="border border-slate-300 px-5 py-3 rounded-lg"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 bg-slate-900 text-white px-5 py-3 rounded-lg disabled:opacity-50"
            >
              {loading && (
                <LoaderCircle
                  size={18}
                  className="animate-spin"
                />
              )}

              {loading ? "Saving..." : "Add Expense"}
            </button>

          </div>

        </form>

      </div>

    </div>
  );
}