import { useState } from "react";
import { Calculator, LoaderCircle } from "lucide-react";

import {
  calculateWages,
  generatePayment,
} from "../services/labourService";

import { formatCurrency } from "../utils/formatters";

const inputClass =
  "w-full border border-slate-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-amber-400";

export default function WageCalculator({
  labourers,
  onPaymentGenerated,
}) {
  const [formData, setFormData] = useState({
    labourer_id: "",
    start_date: "",
    end_date: "",
  });

  const [paymentData, setPaymentData] = useState({
    paid_amount: "0",
    payment_method: "",
    remarks: "",
  });

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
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

    setResult(null);
    setError("");
  };

  const handlePaymentChange = (e) => {
    const { name, value } = e.target;

    setPaymentData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const getError = (err, fallback) => {
    const detail = err.response?.data?.detail;

    if (typeof detail === "string") return detail;

    if (Array.isArray(detail)) {
      return detail.map((item) => item.msg).join(", ");
    }

    return fallback;
  };

  const handleCalculate = async (e) => {
    e.preventDefault();
    setError("");
    setResult(null);

    if (formData.end_date < formData.start_date) {
      setError("End date cannot be before start date.");
      return;
    }

    if (formData.end_date > today) {
      setError("Future dates are not allowed.");
      return;
    }

    setLoading(true);

    try {
      const data = await calculateWages({
        labourer_id: Number(formData.labourer_id),
        start_date: formData.start_date,
        end_date: formData.end_date,
      });

      setResult(data);

      setPaymentData({
        paid_amount: "0",
        payment_method: "",
        remarks: "",
      });
    } catch (err) {
      setError(getError(err, "Unable to calculate wages."));
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async (e) => {
    e.preventDefault();

    if (!result) return;

    setError("");

    const paid = Number(paymentData.paid_amount);
    const total = Number(result.total_wages);

    if (!Number.isFinite(paid) || paid < 0 || paid > total) {
      setError("Enter a valid payment amount.");
      return;
    }

    if (total <= 0) {
      setError("Total wages must be greater than zero.");
      return;
    }

    if (paid > 0 && !paymentData.payment_method) {
      setError("Select a payment method.");
      return;
    }

    if (!window.confirm("Generate this labour payment record?")) {
      return;
    }

    setGenerating(true);

    try {
      await generatePayment({
        labourer_id: Number(formData.labourer_id),
        start_date: formData.start_date,
        end_date: formData.end_date,
        paid_amount: paymentData.paid_amount,
        payment_method:
          paymentData.payment_method || null,
        remarks:
          paymentData.remarks.trim() || null,
      });

      setResult(null);

      setPaymentData({
        paid_amount: "0",
        payment_method: "",
        remarks: "",
      });

      onPaymentGenerated();
    } catch (err) {
      setError(getError(err, "Unable to generate payment."));
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6">

      <div className="flex items-center gap-3 mb-6">
        <Calculator className="text-amber-600" size={26} />

        <h2 className="text-xl font-semibold">
          Automatic Wage Calculation
        </h2>
      </div>

      {error && (
        <div role="alert" className="bg-red-50 text-red-700 p-3 rounded-lg mb-4">
          {error}
        </div>
      )}

      <form onSubmit={handleCalculate} className="space-y-4">

        <div>
          <label htmlFor="wage-worker" className="block text-sm font-medium mb-2">
            Select Labourer
          </label>

          <select
            id="wage-worker"
            name="labourer_id"
            value={formData.labourer_id}
            onChange={handleChange}
            disabled={loading || generating}
            required
            className={inputClass}
          >
            <option value="">Select Labourer</option>

            {labourers.map((worker) => (
              <option key={worker.id} value={worker.id}>
                {worker.full_name} — {worker.skill}
                {" (#"}{worker.id}{")"}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

          <div>
            <label htmlFor="wage-start" className="block text-sm font-medium mb-2">
              Start Date
            </label>

            <input
              id="wage-start"
              type="date"
              name="start_date"
              value={formData.start_date}
              onChange={handleChange}
              max={today}
              disabled={loading || generating}
              required
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="wage-end" className="block text-sm font-medium mb-2">
              End Date
            </label>

            <input
              id="wage-end"
              type="date"
              name="end_date"
              value={formData.end_date}
              onChange={handleChange}
              min={formData.start_date}
              max={today}
              disabled={loading || generating}
              required
              className={inputClass}
            />
          </div>

        </div>

        <button
          type="submit"
          disabled={loading || generating}
          className="w-full flex justify-center items-center gap-2 bg-slate-900 text-white py-3 rounded-lg disabled:opacity-50"
        >
          {loading && (
            <LoaderCircle
              size={18}
              className="animate-spin"
            />
          )}

          {loading ? "Calculating..." : "Calculate Wages"}
        </button>

      </form>

      {result && (
        <div className="mt-6 border-t pt-6">

          <h3 className="font-semibold text-lg mb-4">
            Wage Breakdown
          </h3>

          <div className="grid grid-cols-2 gap-3">

            {[
              ["Daily Wage", formatCurrency(result.daily_wage)],
              ["Present Days", result.present_days],
              ["Half Days", result.half_days],
              ["Absent Days", result.absent_days],
              ["Full Day Amount", formatCurrency(result.full_day_amount)],
              ["Half Day Amount", formatCurrency(result.half_day_amount)],
            ].map(([label, value]) => (
              <div
                key={label}
                className="bg-slate-50 rounded-lg p-4"
              >
                <p className="text-sm text-slate-500">
                  {label}
                </p>

                <p className="font-bold text-lg mt-1">
                  {value}
                </p>
              </div>
            ))}

          </div>

          <div className="bg-green-50 rounded-lg p-5 mt-4">
            <p className="text-green-700">
              Total Calculated Wages
            </p>

            <h3 className="text-3xl font-bold text-green-700 mt-2">
              {formatCurrency(result.total_wages)}
            </h3>
          </div>

          <form
            onSubmit={handleGenerate}
            className="space-y-4 mt-6"
          >

            <div>
              <label htmlFor="initial-payment" className="block text-sm font-medium mb-2">
                Amount Paid (₹)
              </label>

              <input
                id="initial-payment"
                type="number"
                name="paid_amount"
                min="0"
                max={result.total_wages}
                step="0.01"
                value={paymentData.paid_amount}
                onChange={handlePaymentChange}
                disabled={generating}
                required
                className={inputClass}
              />
            </div>

            <div className="bg-amber-50 p-4 rounded-lg">
              <p className="text-sm text-amber-700">
                Pending Amount
              </p>

              <p className="text-xl font-bold text-amber-700">
                {formatCurrency(
                  Number(result.total_wages) -
                  Number(paymentData.paid_amount || 0)
                )}
              </p>
            </div>

            <div>
              <label htmlFor="wage-method" className="block text-sm font-medium mb-2">
                Payment Method
              </label>

              <select
                id="wage-method"
                name="payment_method"
                value={paymentData.payment_method}
                onChange={handlePaymentChange}
                disabled={generating}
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
              name="remarks"
              aria-label="Payment remarks"
              placeholder="Optional remarks"
              rows={3}
              maxLength={255}
              value={paymentData.remarks}
              onChange={handlePaymentChange}
              disabled={generating}
              className={inputClass}
            />

            <button
              type="submit"
              disabled={generating || Number(result.total_wages) <= 0}
              className="w-full flex justify-center items-center gap-2 bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg disabled:opacity-50"
            >
              {generating && (
                <LoaderCircle
                  size={18}
                  className="animate-spin"
                />
              )}

              {generating
                ? "Generating..."
                : "Generate Payment"}
            </button>

          </form>

        </div>
      )}

    </div>
  );
}