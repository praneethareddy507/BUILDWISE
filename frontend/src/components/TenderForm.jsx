import { useState } from "react";
import { X, LoaderCircle } from "lucide-react";

export default function TenderForm({
  projects,
  onClose,
  onSubmit,
}) {
  const [formData, setFormData] = useState({
    project_id: "",
    title: "",
    description: "",
    estimated_cost: "",
    submission_deadline: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const now = new Date();

  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");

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

    if (!formData.title.trim()) {
      setError("Tender title is required.");
      return;
    }

    if (formData.submission_deadline < today) {
      setError("Submission deadline cannot be in the past.");
      return;
    }

    if (Number(formData.estimated_cost) <= 0) {
      setError("Estimated cost must be greater than zero.");
      return;
    }

    setLoading(true);

    try {
      await onSubmit({
        project_id: Number(formData.project_id),
        title: formData.title.trim(),
        description: formData.description.trim() || null,
        estimated_cost: formData.estimated_cost,
        submission_deadline: formData.submission_deadline,
        status: "Open",
      });
    } catch (err) {
      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : Array.isArray(detail)
          ? detail.map((item) => item.msg).join(", ")
          : "Unable to create tender."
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
        aria-labelledby="tender-title"
        className="bg-white rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6"
      >

        <div className="flex justify-between items-center mb-6">

          <h2
            id="tender-title"
            className="text-2xl font-bold"
          >
            Create Tender
          </h2>

          <button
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
            <label htmlFor="project_id" className="block text-sm font-medium mb-2">
              Select Project
            </label>

            <select
              id="project_id"
              name="project_id"
              value={formData.project_id}
              onChange={handleChange}
              required
              className={inputClass}
            >
              <option value="">Select Project</option>

              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="title" className="block text-sm font-medium mb-2">
              Tender Title
            </label>

            <input
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              required
              className={inputClass}
              placeholder="Enter tender title"
            />
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium mb-2">
              Description
            </label>

            <textarea
              id="description"
              name="description"
              rows={4}
              value={formData.description}
              onChange={handleChange}
              className={inputClass}
              placeholder="Describe the construction requirements..."
            />
          </div>

          <div>
            <label htmlFor="estimated_cost" className="block text-sm font-medium mb-2">
              Estimated Cost (₹)
            </label>

            <input
              id="estimated_cost"
              type="number"
              name="estimated_cost"
              min="0.01"
              step="0.01"
              value={formData.estimated_cost}
              onChange={handleChange}
              required
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="submission_deadline" className="block text-sm font-medium mb-2">
              Submission Deadline
            </label>

            <input
              id="submission_deadline"
              type="date"
              name="submission_deadline"
              value={formData.submission_deadline}
              onChange={handleChange}
              min={today}
              required
              className={inputClass}
            />
          </div>

          <div className="bg-slate-50 rounded-lg p-4">
            <p className="text-sm text-slate-500">
              Initial Tender Status
            </p>

            <p className="font-semibold text-green-600 mt-1">
              Open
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

              {loading ? "Creating..." : "Create Tender"}
            </button>

          </div>

        </form>

      </div>
    </div>
  );
}