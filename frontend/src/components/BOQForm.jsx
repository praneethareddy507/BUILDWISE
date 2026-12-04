import { useState } from "react";
import { X, LoaderCircle } from "lucide-react";

import { formatCurrency } from "../utils/formatters";

export default function BOQForm({
  projects,
  onClose,
  onSubmit,
}) {
  const [formData, setFormData] = useState({
    project_id: "",
    item_name: "",
    description: "",
    unit: "",
    quantity: "",
    unit_price: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const totalCost =
    Number(formData.quantity || 0) *
    Number(formData.unit_price || 0);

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

    if (
      !formData.item_name.trim() ||
      !formData.unit.trim()
    ) {
      setError("Item name and unit are required.");
      return;
    }

    if (Number(formData.quantity) <= 0) {
      setError("Quantity must be greater than zero.");
      return;
    }

    if (Number(formData.unit_price) < 0) {
      setError("Unit price cannot be negative.");
      return;
    }

    if (
      !Number.isFinite(totalCost) ||
      totalCost > 999999999999.99
    ) {
      setError("Total cost exceeds the supported amount.");
      return;
    }

    setLoading(true);

    try {
      await onSubmit({
        project_id: Number(formData.project_id),
        item_name: formData.item_name.trim(),
        description:
          formData.description.trim() || null,
        unit: formData.unit.trim(),
        quantity: formData.quantity,
        unit_price: formData.unit_price,
      });
    } catch (err) {
      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : Array.isArray(detail)
          ? detail.map((item) => item.msg).join(", ")
          : "Unable to create BOQ item."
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
        aria-labelledby="boq-title"
        className="bg-white rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6"
      >

        <div className="flex justify-between items-center mb-6">

          <h2 id="boq-title" className="text-2xl font-bold">
            Add BOQ Item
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
            <label htmlFor="boq-project" className="block text-sm font-medium mb-2">
              Select Project
            </label>

            <select
              id="boq-project"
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
            <label htmlFor="item_name" className="block text-sm font-medium mb-2">
              Item Name
            </label>

            <input
              id="item_name"
              name="item_name"
              value={formData.item_name}
              onChange={handleChange}
              placeholder="Cement, Steel, Sand..."
              required
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="boq-description" className="block text-sm font-medium mb-2">
              Description
            </label>

            <textarea
              id="boq-description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={3}
              className={inputClass}
              placeholder="Material specifications..."
            />
          </div>

          <div>
            <label htmlFor="unit" className="block text-sm font-medium mb-2">
              Measurement Unit
            </label>

            <input
              id="unit"
              name="unit"
              list="boq-units"
              value={formData.unit}
              onChange={handleChange}
              required
              className={inputClass}
              placeholder="Select or enter unit"
            />

            <datalist id="boq-units">
              <option value="Bags" />
              <option value="Kg" />
              <option value="Tonnes" />
              <option value="Pieces" />
              <option value="Litres" />
              <option value="Meters" />
              <option value="Square Meters" />
              <option value="Cubic Meters" />
              <option value="Hours" />
              <option value="Days" />
            </datalist>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

            <div>
              <label htmlFor="quantity" className="block text-sm font-medium mb-2">
                Quantity
              </label>

              <input
                id="quantity"
                type="number"
                name="quantity"
                min="0.01"
                max="9999999999.99"
                step="0.01"
                value={formData.quantity}
                onChange={handleChange}
                required
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="unit_price" className="block text-sm font-medium mb-2">
                Unit Price (₹)
              </label>

              <input
                id="unit_price"
                type="number"
                name="unit_price"
                min="0"
                max="9999999999.99"
                step="0.01"
                value={formData.unit_price}
                onChange={handleChange}
                required
                className={inputClass}
              />
            </div>

          </div>

          <div className="bg-green-50 border border-green-100 rounded-xl p-5">

            <p className="text-sm text-green-700">
              Estimated Total Cost
            </p>

            <h3 className="text-3xl font-bold text-green-800 mt-2">
              {formatCurrency(totalCost)}
            </h3>

            <p className="text-xs text-green-700 mt-2">
              Quantity × Unit Price
            </p>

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

              {loading ? "Saving..." : "Add BOQ Item"}
            </button>

          </div>

        </form>

      </div>

    </div>
  );
}