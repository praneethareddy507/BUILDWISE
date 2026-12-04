import { useState } from "react";
import { X, LoaderCircle } from "lucide-react";
import { formatCurrency } from "../utils/formatters";

export default function ContractForm({
  applications,
  tenders,
  contractors,
  projects,
  contracts,
  onClose,
  onSubmit,
}) {
  const [formData, setFormData] = useState({
    application_id: "",
    start_date: "",
    end_date: "",
    terms: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const eligibleApplications = applications.filter(
    (application) =>
      application.status === "Approved" &&
      tenders.some(
        (tender) =>
          tender.id === application.tender_id &&
          tender.status === "Awarded"
      ) &&
      contractors.some(
        (contractor) =>
          contractor.id === application.contractor_id &&
          contractor.is_active
      ) &&
      !contracts.some(
        (contract) =>
          contract.tender_id === application.tender_id
      )
  );

  const selectedApplication = eligibleApplications.find(
    (application) =>
      application.id === Number(formData.application_id)
  );

  const selectedTender = tenders.find(
    (tender) =>
      tender.id === selectedApplication?.tender_id
  );

  const selectedContractor = contractors.find(
    (contractor) =>
      contractor.id === selectedApplication?.contractor_id
  );

  const selectedProject = projects.find(
    (project) =>
      project.id === selectedTender?.project_id
  );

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

    if (!selectedApplication) {
      setError("Select an eligible approved application.");
      return;
    }

    if (formData.end_date < formData.start_date) {
      setError("End date cannot be before start date.");
      return;
    }

    if (!window.confirm("Generate contract for this application?")) {
      return;
    }

    setLoading(true);

    try {
      await onSubmit({
        application_id: Number(formData.application_id),
        start_date: formData.start_date,
        end_date: formData.end_date,
        terms: formData.terms.trim() || null,
      });
    } catch (err) {
      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : Array.isArray(detail)
          ? detail.map((item) => item.msg).join(", ")
          : "Unable to generate contract."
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
        aria-labelledby="contract-title"
        className="bg-white rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6"
      >

        <div className="flex justify-between items-center mb-6">

          <h2
            id="contract-title"
            className="text-2xl font-bold"
          >
            Generate Contract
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
            <label htmlFor="application_id" className="block text-sm font-medium mb-2">
              Approved Tender Application
            </label>

            <select
              id="application_id"
              name="application_id"
              value={formData.application_id}
              onChange={handleChange}
              required
              disabled={loading}
              className={inputClass}
            >
              <option value="">
                Select Approved Application
              </option>

              {eligibleApplications.map((application) => {
                const tender = tenders.find(
                  (item) => item.id === application.tender_id
                );

                const contractor = contractors.find(
                  (item) => item.id === application.contractor_id
                );

                return (
                  <option
                    key={application.id}
                    value={application.id}
                  >
                    {tender?.title} — {contractor?.company_name}
                    {" (#"}{application.id}{")"}
                  </option>
                );
              })}
            </select>
          </div>

          {eligibleApplications.length === 0 && (
            <p className="bg-amber-50 text-amber-700 p-3 rounded-lg">
              No approved applications are available for contract generation.
            </p>
          )}

          {selectedApplication && (
            <div className="bg-slate-50 border rounded-xl p-4 space-y-4">

              <h3 className="font-semibold">
                Contract Details
              </h3>

              <div>
                <p className="text-xs text-slate-500">
                  Project
                </p>

                <p className="font-medium">
                  {selectedProject?.name ||
                    `Project #${selectedTender?.project_id}`}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  Tender
                </p>

                <p className="font-medium">
                  {selectedTender?.title}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  Contractor
                </p>

                <p className="font-medium">
                  {selectedContractor?.company_name}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  Contract Value
                </p>

                <p className="text-2xl font-bold text-green-700">
                  {formatCurrency(
                    selectedApplication.quoted_amount
                  )}
                </p>
              </div>

            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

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
                disabled={loading}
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
                required
                disabled={loading}
                className={inputClass}
              />
            </div>

          </div>

          <div>
            <label htmlFor="terms" className="block text-sm font-medium mb-2">
              Terms and Conditions
            </label>

            <textarea
              id="terms"
              name="terms"
              rows={5}
              value={formData.terms}
              onChange={handleChange}
              disabled={loading}
              placeholder="Enter contract terms, payment conditions and responsibilities..."
              className={inputClass}
            />
          </div>

          <div className="bg-blue-50 text-blue-700 p-4 rounded-lg text-sm">
            Contract number and contract value will be assigned
            automatically by the backend.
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
              disabled={loading || eligibleApplications.length === 0}
              className="flex items-center gap-2 bg-slate-900 text-white px-5 py-3 rounded-lg disabled:opacity-50"
            >
              {loading && (
                <LoaderCircle
                  size={18}
                  className="animate-spin"
                />
              )}

              {loading
                ? "Generating..."
                : "Generate Contract"}
            </button>

          </div>

        </form>
      </div>
    </div>
  );
}