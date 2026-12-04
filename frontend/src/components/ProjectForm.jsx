import { useState } from "react";
import { X, LoaderCircle } from "lucide-react";

export default function ProjectForm({
  project,
  onClose,
  onSubmit,
}) {
  const [formData, setFormData] = useState({
    name: project?.name ?? "",
    description: project?.description ?? "",
    location: project?.location ?? "",
    start_date: project?.start_date ?? "",
    end_date: project?.end_date ?? "",
    estimated_budget: project?.estimated_budget ?? "",
    status: project?.status ?? "Planning",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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
      formData.end_date &&
      formData.end_date < formData.start_date
    ) {
      setError("End date cannot be before start date.");
      return;
    }

    if (Number(formData.estimated_budget) <= 0) {
      setError("Budget must be greater than zero.");
      return;
    }

    setLoading(true);

    try {
      await onSubmit({
        ...formData,
        name: formData.name.trim(),
        location: formData.location.trim(),
        description: formData.description.trim() || null,
        end_date: formData.end_date || null,
        estimated_budget: formData.estimated_budget,
      });
    } catch (err) {
      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : Array.isArray(detail)
          ? detail.map((item) => item.msg).join(", ")
          : "Unable to save project."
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
        aria-labelledby="project-form-title"
        className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6"
      >

        <div className="flex justify-between items-center mb-6">

          <h2 id="project-form-title" className="text-2xl font-bold">
            {project ? "Edit Project" : "Create Project"}
          </h2>

          <button
            type="button"
            aria-label="Close form"
            disabled={loading}
            onClick={onClose}
          >
            <X size={24} />
          </button>

        </div>

        {error && (
          <div role="alert" className="bg-red-50 text-red-600 p-3 rounded-lg mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">

          <div>
            <label htmlFor="name" className="block text-sm font-medium mb-2">
              Project Name
            </label>

            <input
              id="name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              minLength={3}
              maxLength={150}
              required
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium mb-2">
              Description
            </label>

            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={3}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="location" className="block text-sm font-medium mb-2">
              Location
            </label>

            <input
              id="location"
              name="location"
              value={formData.location}
              onChange={handleChange}
              minLength={2}
              maxLength={200}
              required
              className={inputClass}
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">

            <div>
              <label htmlFor="start_date" className="block text-sm font-medium mb-2">
                Start Date
              </label>

              <input
                id="start_date"
                type="date"
                name="start_date"
                value={formData.start_date}
                onChange={handleChange}
                required
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="end_date" className="block text-sm font-medium mb-2">
                End Date
              </label>

              <input
                id="end_date"
                type="date"
                name="end_date"
                value={formData.end_date}
                min={formData.start_date}
                onChange={handleChange}
                className={inputClass}
              />
            </div>

          </div>

          <div className="grid sm:grid-cols-2 gap-4">

            <div>
              <label htmlFor="estimated_budget" className="block text-sm font-medium mb-2">
                Estimated Budget (₹)
              </label>

              <input
                id="estimated_budget"
                type="number"
                name="estimated_budget"
                min="0.01"
                max="999999999999.99"
                step="0.01"
                value={formData.estimated_budget}
                onChange={handleChange}
                required
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="status" className="block text-sm font-medium mb-2">
                Project Status
              </label>

              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="Planning">Planning</option>
                <option value="Active">Active</option>
                <option value="Completed">Completed</option>
                <option value="On Hold">On Hold</option>
              </select>
            </div>

          </div>

          <div className="flex justify-end gap-3 pt-4">

            <button
              type="button"
              disabled={loading}
              onClick={onClose}
              className="border border-slate-300 px-5 py-3 rounded-lg"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 bg-slate-900 text-white px-5 py-3 rounded-lg disabled:opacity-60"
            >
              {loading && (
                <LoaderCircle
                  size={18}
                  className="animate-spin"
                />
              )}

              {loading
                ? "Saving..."
                : project
                ? "Update Project"
                : "Create Project"}
            </button>

          </div>

        </form>
      </div>
    </div>
  );
}