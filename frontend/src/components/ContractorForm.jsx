import { useState } from "react";
import { X, LoaderCircle } from "lucide-react";

export default function ContractorForm({
  onClose,
  onSubmit,
}) {
  const [formData, setFormData] = useState({
    company_name: "",
    contact_person: "",
    email: "",
    phone: "",
    address: "",
    specialization: "",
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
      !formData.company_name.trim() ||
      !formData.contact_person.trim() ||
      !formData.phone.trim() ||
      !formData.specialization.trim()
    ) {
      setError("Please complete all required fields.");
      return;
    }

    setLoading(true);

    try {
      await onSubmit({
        company_name: formData.company_name.trim(),
        contact_person: formData.contact_person.trim(),
        email: formData.email.trim() || null,
        phone: formData.phone.trim(),
        address: formData.address.trim() || null,
        specialization: formData.specialization.trim(),
      });
    } catch (err) {
      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : Array.isArray(detail)
          ? detail.map((item) => item.msg).join(", ")
          : "Unable to register contractor."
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
        aria-labelledby="contractor-title"
        className="bg-white rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6"
      >

        <div className="flex justify-between items-center mb-6">

          <h2
            id="contractor-title"
            className="text-2xl font-bold"
          >
            Add Contractor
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
            <label htmlFor="company_name" className="block text-sm font-medium mb-2">
              Company Name
            </label>

            <input
              id="company_name"
              name="company_name"
              value={formData.company_name}
              onChange={handleChange}
              required
              className={inputClass}
              placeholder="Enter company name"
            />
          </div>

          <div>
            <label htmlFor="contact_person" className="block text-sm font-medium mb-2">
              Contact Person
            </label>

            <input
              id="contact_person"
              name="contact_person"
              value={formData.contact_person}
              onChange={handleChange}
              required
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

            <div>
              <label htmlFor="email" className="block text-sm font-medium mb-2">
                Email
              </label>

              <input
                id="email"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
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

          </div>

          <div>
            <label htmlFor="specialization" className="block text-sm font-medium mb-2">
              Specialization
            </label>

            <input
              id="specialization"
              name="specialization"
              list="specializations"
              value={formData.specialization}
              onChange={handleChange}
              required
              className={inputClass}
              placeholder="Select or enter specialization"
            />

            <datalist id="specializations">
              <option value="Civil Construction" />
              <option value="Electrical Works" />
              <option value="Plumbing" />
              <option value="Interior Design" />
              <option value="Road Construction" />
              <option value="Structural Engineering" />
              <option value="Painting" />
              <option value="General Construction" />
            </datalist>
          </div>

          <div>
            <label htmlFor="address" className="block text-sm font-medium mb-2">
              Address
            </label>

            <textarea
              id="address"
              name="address"
              value={formData.address}
              onChange={handleChange}
              rows={3}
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

              {loading ? "Saving..." : "Add Contractor"}
            </button>

          </div>

        </form>
      </div>
    </div>
  );
}