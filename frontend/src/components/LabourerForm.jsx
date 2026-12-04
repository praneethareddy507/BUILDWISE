import { useState } from "react";
import { X, LoaderCircle } from "lucide-react";

export default function LabourerForm({
  projects,
  onClose,
  onSubmit,
}) {
  const [formData, setFormData] = useState({
    full_name: "",
    phone: "",
    skill: "",
    daily_wage: "",
    project_id: "",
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
    setLoading(true);

    try {
      await onSubmit({
        full_name: formData.full_name.trim(),
        phone: formData.phone.trim(),
        skill: formData.skill.trim(),
        daily_wage: formData.daily_wage,
        project_id: Number(formData.project_id),
      });
    } catch (err) {
      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : Array.isArray(detail)
          ? detail.map((item) => item.msg).join(", ")
          : "Unable to register labourer."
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
        aria-labelledby="labourer-form-title"
        className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6"
      >

        <div className="flex justify-between items-center mb-6">

          <h2
            id="labourer-form-title"
            className="text-2xl font-bold"
          >
            Add Labourer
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
          <div role="alert" className="bg-red-50 text-red-600 p-3 rounded-lg mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">

          <div>
            <label htmlFor="full_name" className="block text-sm font-medium mb-2">
              Full Name
            </label>

            <input
              id="full_name"
              name="full_name"
              value={formData.full_name}
              onChange={handleChange}
              minLength={3}
              maxLength={100}
              required
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="phone" className="block text-sm font-medium mb-2">
              Phone Number
            </label>

            <input
              id="phone"
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              minLength={10}
              maxLength={15}
              required
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="skill" className="block text-sm font-medium mb-2">
              Skill
            </label>

            <input
              id="skill"
              name="skill"
              list="labour-skills"
              value={formData.skill}
              onChange={handleChange}
              required
              className={inputClass}
              placeholder="Select or enter skill"
            />

            <datalist id="labour-skills">
              <option value="Mason" />
              <option value="Electrician" />
              <option value="Carpenter" />
              <option value="Plumber" />
              <option value="Painter" />
              <option value="Welder" />
              <option value="Helper" />
            </datalist>
          </div>

          <div>
            <label htmlFor="daily_wage" className="block text-sm font-medium mb-2">
              Daily Wage (₹)
            </label>

            <input
              id="daily_wage"
              type="number"
              name="daily_wage"
              min="0.01"
              step="0.01"
              value={formData.daily_wage}
              onChange={handleChange}
              required
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="project_id" className="block text-sm font-medium mb-2">
              Assign Project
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
                <option
                  key={project.id}
                  value={project.id}
                >
                  {project.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-4">

            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="border px-5 py-3 rounded-lg"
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

              {loading ? "Saving..." : "Add Labourer"}
            </button>

          </div>

        </form>
      </div>
    </div>
  );
}
