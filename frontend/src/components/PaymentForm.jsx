import { useState } from "react";
import { X, LoaderCircle } from "lucide-react";
import { updatePayment } from "../services/labourService";
import { formatCurrency } from "../utils/formatters";

export default function PaymentForm({
  payment,
  onClose,
  onSuccess,
}) {
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("");
  const [remarks, setRemarks] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const pending = Number(payment.pending_amount);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const value = Number(amount);

    if (!Number.isFinite(value) || value <= 0 || value > pending) {
      setError("Amount must be greater than zero and cannot exceed the pending balance.");
      return;
    }

    setLoading(true);

    try {
      await updatePayment(payment.id, {
        additional_amount: amount,
        payment_method: method,
        remarks: remarks.trim() || null,
      });

      onSuccess();
    } catch (err) {
      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : Array.isArray(detail)
          ? detail.map((item) => item.msg).join(", ")
          : "Unable to update payment."
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full border border-slate-300 rounded-lg px-4 py-3";

  return (
    <div className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4">

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-title"
        className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto p-6"
      >

        <div className="flex justify-between items-center mb-6">

          <h2 id="payment-title" className="text-2xl font-bold">
            Record Payment
          </h2>

          <button
            onClick={onClose}
            disabled={loading}
            aria-label="Close payment form"
          >
            <X size={24} />
          </button>

        </div>

        <div className="bg-slate-50 rounded-lg p-4 mb-5 space-y-2">

          <p>
            Total Amount:{" "}
            <strong>
              {formatCurrency(payment.total_amount)}
            </strong>
          </p>

          <p className="text-green-700">
            Already Paid:{" "}
            <strong>
              {formatCurrency(payment.paid_amount)}
            </strong>
          </p>

          <p className="text-red-600">
            Pending:{" "}
            <strong>
              {formatCurrency(payment.pending_amount)}
            </strong>
          </p>

        </div>

        {error && (
          <div role="alert" className="bg-red-50 text-red-700 p-3 rounded-lg mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">

          <div>
            <label htmlFor="additional-amount" className="block text-sm font-medium mb-2">
              Additional Payment (₹)
            </label>

            <input
              id="additional-amount"
              type="number"
              min="0.01"
              max={payment.pending_amount}
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              className={inputClass}
            />

            <button
              type="button"
              disabled={loading}
              onClick={() =>
                setAmount(String(payment.pending_amount))
              }
              className="text-blue-600 text-sm mt-2"
            >
              Pay Full Pending Amount
            </button>
          </div>

          <div>
            <label htmlFor="partial-method" className="block text-sm font-medium mb-2">
              Payment Method
            </label>

            <select
              id="partial-method"
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              required
              className={inputClass}
            >
              <option value="">Select Method</option>
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cheque">Cheque</option>
            </select>
          </div>

          <textarea
            aria-label="Payment remarks"
            placeholder="Optional remarks"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            maxLength={255}
            rows={3}
            className={inputClass}
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full flex justify-center items-center gap-2 bg-green-600 text-white py-3 rounded-lg disabled:opacity-50"
          >
            {loading && (
              <LoaderCircle
                size={18}
                className="animate-spin"
              />
            )}

            {loading ? "Processing..." : "Record Payment"}
          </button>

        </form>

      </div>
    </div>
  );
}