import { useEffect, useState } from "react";

import {
  Wallet,
  IndianRupee,
  Clock,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

import {
  getPayments,
  getLabourers,
} from "../services/labourService";

import WageCalculator from "../components/WageCalculator";
import PaymentForm from "../components/PaymentForm";
import StatCard from "../components/StatCard";

import {
  formatCurrency,
  formatDate,
} from "../utils/formatters";

export default function Payments() {
  const [payments, setPayments] = useState([]);
  const [labourers, setLabourers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [selectedPayment, setSelectedPayment] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    setError("");

    try {
      const allLabourers = [];
      let skip = 0;

      while (true) {
        const data = await getLabourers({
          skip,
          limit: 100,
        });

        allLabourers.push(...data);

        if (data.length < 100) break;

        skip += 100;
      }

      const paymentData = await getPayments();

      setLabourers(allLabourers);
      setPayments(paymentData);
    } catch (err) {
      setError(
        typeof err.response?.data?.detail === "string"
          ? err.response.data.detail
          : "Unable to load payment records."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const getLabourerName = (id) => {
    return (
      labourers.find((worker) => worker.id === id)?.full_name
      || `Labourer #${id}`
    );
  };

  const totalAmount = payments.reduce(
    (sum, payment) =>
      sum + Number(payment.total_amount || 0),
    0
  );

  const totalPaid = payments.reduce(
    (sum, payment) =>
      sum + Number(payment.paid_amount || 0),
    0
  );

  const totalPending = payments.reduce(
    (sum, payment) =>
      sum + Number(payment.pending_amount || 0),
    0
  );

  const getStatus = (payment) => {
    if (Number(payment.pending_amount) === 0) {
      return "Paid";
    }

    if (Number(payment.paid_amount) > 0) {
      return "Partial";
    }

    return "Pending";
  };

  const filteredPayments = payments.filter((payment) => {
    const matchesSearch = getLabourerName(
      payment.labourer_id
    )
      .toLowerCase()
      .includes(search.trim().toLowerCase());

    const matchesStatus =
      !status || getStatus(payment) === status;

    return matchesSearch && matchesStatus;
  });

  const handleSuccess = (message) => {
    setSelectedPayment(null);
    setSuccess(message);
    fetchData();
  };

  const statusColors = {
    Paid: "bg-green-100 text-green-700",
    Pending: "bg-red-100 text-red-700",
    Partial: "bg-amber-100 text-amber-700",
  };

  return (
    <div className="space-y-6">

      {/* Page Header */}

      <div className="flex flex-wrap justify-between items-center gap-4">

        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Labour Payments
          </h1>

          <p className="text-slate-500 mt-2">
            Calculate wages and manage outstanding payments.
          </p>
        </div>

        <button
          onClick={fetchData}
          disabled={loading}
          className="flex items-center gap-2 bg-white border px-4 py-3 rounded-lg disabled:opacity-50"
        >
          <RefreshCw size={18} />
          Refresh
        </button>

      </div>

      {error && (
        <div role="alert" className="bg-red-50 text-red-700 p-4 rounded-lg">
          {error}
        </div>
      )}

      {success && (
        <div role="status" className="bg-green-50 text-green-700 p-4 rounded-lg">
          {success}
        </div>
      )}

      {/* Summary Cards */}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

        <StatCard
          title="Total Wages"
          value={loading || error ? "—" : formatCurrency(totalAmount)}
          icon={Wallet}
        />

        <StatCard
          title="Total Paid"
          value={loading || error ? "—" : formatCurrency(totalPaid)}
          icon={IndianRupee}
          color="text-green-600"
          background="bg-green-50"
        />

        <StatCard
          title="Pending Payments"
          value={loading || error ? "—" : formatCurrency(totalPending)}
          icon={Clock}
          color="text-red-600"
          background="bg-red-50"
        />

      </div>

      {/* Wage Calculator */}

      {!loading && !error && (
        <WageCalculator
          labourers={labourers}
          onPaymentGenerated={() =>
            handleSuccess("Payment generated successfully.")
          }
        />
      )}

      {/* Payment Records */}

      <div className="bg-white border border-slate-200 rounded-xl p-5">

        <h2 className="text-xl font-semibold mb-5">
          Payment Records
        </h2>

        <div className="flex flex-col sm:flex-row gap-4 mb-5">

          <input
            type="search"
            aria-label="Search payment records"
            placeholder="Search labourer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 border border-slate-300 rounded-lg px-4 py-3"
          />

          <select
            aria-label="Filter payment status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="border border-slate-300 rounded-lg px-4 py-3"
          >
            <option value="">All Statuses</option>
            <option value="Paid">Paid</option>
            <option value="Pending">Pending</option>
            <option value="Partial">Partial</option>
          </select>

        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <LoaderCircle
              size={36}
              className="animate-spin text-amber-500"
            />
          </div>
        ) : error ? (
          <p className="text-center text-red-600 py-10">
            Unable to display payment records.
          </p>
        ) : filteredPayments.length === 0 ? (
          <p className="text-center text-slate-500 py-10">
            No payment records found.
          </p>
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full text-left text-sm">

              <thead className="bg-slate-50 text-slate-600">

                <tr>
                  <th className="p-4">Labourer</th>
                  <th className="p-4">Wage Period</th>
                  <th className="p-4">Payment Date</th>
                  <th className="p-4">Total</th>
                  <th className="p-4">Paid</th>
                  <th className="p-4">Pending</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Action</th>
                </tr>

              </thead>

              <tbody>

                {filteredPayments.map((payment) => {
                  const paymentStatus = getStatus(payment);

                  return (
                    <tr
                      key={payment.id}
                      className="border-t border-slate-100 hover:bg-slate-50"
                    >

                      <td className="p-4 font-medium">
                        {getLabourerName(payment.labourer_id)}
                      </td>

                      <td className="p-4 whitespace-nowrap">
                        {payment.period_start && payment.period_end
                          ? `${formatDate(payment.period_start)} — ${formatDate(payment.period_end)}`
                          : "Manual Payment"}
                      </td>

                      <td className="p-4 whitespace-nowrap">
                        {formatDate(payment.payment_date)}
                      </td>

                      <td className="p-4 whitespace-nowrap">
                        {formatCurrency(payment.total_amount)}
                      </td>

                      <td className="p-4 text-green-700 whitespace-nowrap">
                        {formatCurrency(payment.paid_amount)}
                      </td>

                      <td className="p-4 text-red-600 whitespace-nowrap">
                        {formatCurrency(payment.pending_amount)}
                      </td>

                      <td className="p-4">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${statusColors[paymentStatus]}`}
                        >
                          {paymentStatus}
                        </span>
                      </td>

                      <td className="p-4">

                        {Number(payment.pending_amount) > 0 ? (
                          <button
                            onClick={() =>
                              setSelectedPayment(payment)
                            }
                            className="bg-green-600 text-white px-4 py-2 rounded-lg whitespace-nowrap"
                          >
                            Record Payment
                          </button>
                        ) : (
                          <span className="text-green-600 font-medium">
                            Completed
                          </span>
                        )}

                      </td>

                    </tr>
                  );
                })}

              </tbody>
            </table>

          </div>
        )}

      </div>

      {selectedPayment && (
        <PaymentForm
          payment={selectedPayment}
          onClose={() => setSelectedPayment(null)}
          onSuccess={() =>
            handleSuccess("Payment updated successfully.")
          }
        />
      )}

    </div>
  );
}