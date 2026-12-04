import { useState } from "react";
import { X, LoaderCircle } from "lucide-react";
import { formatCurrency } from "../utils/formatters";

export default function TenderApplicationForm({
  tenders,
  contractors,
  applications,
  onClose,
  onSubmit,
}) {
  const [formData, setFormData] = useState({
    tender_id: "",
    contractor_id: "",
    quoted_amount: "",
    proposal: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const now = new Date();

  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");

  const availableTenders = tenders.filter(
    (tender) =>
      tender.status === "Open" &&
      tender.submission_deadline >= today
  );

  const availableContractors = contractors.filter(
    (contractor) =>
      contractor.is_active &&
      !applications.some(
        (application) =>
          application.tender_id === Number(formData.tender_id) &&
          application.contractor_id === contractor.id
      )
  );

  const selectedTender = availableTenders.find(
    (tender) => tender.id === Number(formData.tender_id)
  );

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
      ...(name === "tender_id"
        ? { contractor_id: "" }
        : {}),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!selectedTender) {
      setError("Select an available tender.");
      return;
    }

    if (!availableContractors.some(
      (contractor) =>
        contractor.id === Number(formData.contractor_id)
    )) {
      setError("Select an eligible contractor.");
      return;
    }

    if (Number(formData.quoted_amount) <= 0) {
      setError("Quoted amount must be greater than zero.");
      return;
    }

    setLoading(true);

    try {
      await onSubmit({
        tender_id: Number(formData.tender_id),
        contractor_id: Number(formData.contractor_id),
        quoted_amount: formData.quoted_amount,
        proposal: formData.proposal.trim() || null,
      });
    } catch (err) {
      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : Array.isArray(detail)
          ? detail.map((item) => item.msg).join(", ")
          : "Unable to submit tender application."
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
        aria-labelledby="application-title"
        className="bg-white rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6"
      >

        <div className="flex justify-between items-center mb-6">

          <h2
            id="application-title"
            className="text-2xl font-bold"
          >
            Add Tender Application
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
            <label htmlFor="tender_id" className="block text-sm font-medium mb-2">
              Select Tender
            </label>

            <select
              id="tender_id"
              name="tender_id"
              value={formData.tender_id}
              onChange={handleChange}
              required
              className={inputClass}
            >
              <option value="">Select Tender</option>

              {availableTenders.map((tender) => (
                <option key={tender.id} value={tender.id}>
                  {tender.title} (#{tender.id})
                </option>
              ))}
            </select>
          </div>

          {selectedTender && (
            <div className="bg-blue-50 rounded-lg p-4">

              <p className="text-sm text-blue-700">
                Tender Estimated Cost
              </p>

              <p className="text-xl font-bold text-blue-800">
                {formatCurrency(selectedTender.estimated_cost)}
              </p>

            </div>
          )}

          <div>
            <label htmlFor="contractor_id" className="block text-sm font-medium mb-2">
              Select Contractor
            </label>

            <select
              id="contractor_id"
              name="contractor_id"
              value={formData.contractor_id}
              onChange={handleChange}
              disabled={!formData.tender_id}
              required
              className={inputClass}
            >
              <option value="">Select Contractor</option>

              {availableContractors.map((contractor) => (
                <option
                  key={contractor.id}
                  value={contractor.id}
                >
                  {contractor.company_name} — {contractor.specialization}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="quoted_amount" className="block text-sm font-medium mb-2">
              Quoted Amount (₹)
            </label>

            <input
              id="quoted_amount"
              type="number"
              name="quoted_amount"
              min="0.01"
              step="0.01"
              value={formData.quoted_amount}
              onChange={handleChange}
              required
              className={inputClass}
            />
          </div>

          {selectedTender && formData.quoted_amount && (
            <div className="bg-slate-50 p-4 rounded-lg">

              <p className="text-sm text-slate-500">
                Difference from Estimated Cost
              </p>

              <p className="text-xl font-bold">
                {formatCurrency(
                  Number(selectedTender.estimated_cost) -
                  Number(formData.quoted_amount)
                )}
              </p>

              <p className="text-xs text-slate-500 mt-1">
                Positive means below estimate; negative means above estimate.
              </p>

            </div>
          )}

          <div>
            <label htmlFor="proposal" className="block text-sm font-medium mb-2">
              Contractor Proposal
            </label>

            <textarea
              id="proposal"
              name="proposal"
              rows={4}
              value={formData.proposal}
              onChange={handleChange}
              placeholder="Enter contractor proposal..."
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

              {loading
                ? "Submitting..."
                : "Submit Application"}
            </button>

          </div>

        </form>

      </div>
    </div>
  );
}