import { useState } from "react";
import { X, LoaderCircle } from "lucide-react";

export default function AttendanceForm({
  labourers,
  selectedDate,
  onClose,
  onSubmit,
}) {
  const [formData, setFormData] = useState({
    labourer_id: "",
    attendance_date: selectedDate,
    status: "Present",
    remarks: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const today = new Date().toLocaleDateString("en-CA");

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

    if (formData.attendance_date > today) {
      setError("Attendance cannot be marked for a future date.");
      return;
    }

    setLoading(true);

    try {
      await onSubmit({
        labourer_id: Number(formData.labourer_id),
        attendance_date: formData.attendance_date,
        status: formData.status,
        remarks: formData.remarks.trim() || null,
      });
    } catch (err) {
      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : Array.isArray(detail)
          ? detail.map((item) => item.msg).join(", ")
          : "Unable to mark attendance."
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
        aria-labelledby="attendance-title"
        className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6"
      >

        <div className="flex justify-between items-center mb-6">

          <h2
            id="attendance-title"
            className="text-2xl font-bold"
          >
            Mark Attendance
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

        <form onSubmit={handleSubmit} className="space-y-5">

          <div>
            <label htmlFor="labourer_id" className="block text-sm font-medium mb-2">
              Select Labourer
            </label>

            <select
              id="labourer_id"
              name="labourer_id"
              value={formData.labourer_id}
              onChange={handleChange}
              required
              className={inputClass}
            >
              <option value="">Select Labourer</option>

              {labourers
                .filter((worker) => worker.is_active)
                .map((worker) => (
                  <option
                    key={worker.id}
                    value={worker.id}
                  >
                    {worker.full_name} — {worker.skill}
                    {" (#"}{worker.id}{")"}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label htmlFor="attendance_date" className="block text-sm font-medium mb-2">
              Attendance Date
            </label>

            <input
              id="attendance_date"
              type="date"
              name="attendance_date"
              value={formData.attendance_date}
              max={today}
              onChange={handleChange}
              required
              className={inputClass}
            />
          </div>

          <div>
            <p className="text-sm font-medium mb-3">
              Attendance Status
            </p>

            <div className="grid grid-cols-3 gap-3">

              {["Present", "Absent", "Half Day"].map(
                (status) => (
                  <button
                    key={status}
                    type="button"
                    aria-pressed={formData.status === status}
                    onClick={() =>
                      setFormData((previous) => ({
                        ...previous,
                        status,
                      }))
                    }
                    className={`border rounded-lg py-3 text-sm font-medium ${
                      formData.status === status
                        ? status === "Present"
                          ? "bg-green-100 border-green-500 text-green-700"
                          : status === "Absent"
                          ? "bg-red-100 border-red-500 text-red-700"
                          : "bg-amber-100 border-amber-500 text-amber-700"
                        : "bg-white border-slate-300 text-slate-600"
                    }`}
                  >
                    {status}
                  </button>
                )
              )}

            </div>
          </div>

          <div>
            <label htmlFor="remarks" className="block text-sm font-medium mb-2">
              Remarks
            </label>

            <textarea
              id="remarks"
              name="remarks"
              rows={3}
              value={formData.remarks}
              onChange={handleChange}
              placeholder="Optional remarks"
              className={inputClass}
            />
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

              {loading ? "Saving..." : "Save Attendance"}
            </button>

          </div>

        </form>
      </div>
    </div>
  );
}