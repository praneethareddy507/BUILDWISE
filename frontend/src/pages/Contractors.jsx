import { useEffect, useState } from "react";

import {
  HardHat,
  Plus,
  Search,
  User,
  Phone,
  Mail,
  MapPin,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

import {
  getContractors,
  createContractor,
} from "../services/constructionService";

import ContractorForm from "../components/ContractorForm";

export default function Contractors() {
  const [contractors, setContractors] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [specialization, setSpecialization] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const fetchContractors = async () => {
      setLoading(true);
      setError("");

      try {
        const data = await getContractors();

        if (!cancelled) {
          setContractors(data);
        }
      } catch (err) {
        if (!cancelled) {
          const detail = err.response?.data?.detail;

          setError(
            typeof detail === "string"
              ? detail
              : "Unable to load contractors."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchContractors();

    return () => {
      cancelled = true;
    };
  }, [refresh]);

  const handleSave = async (data) => {
    await createContractor(data);

    setShowForm(false);
    setSuccess("Contractor registered successfully.");
    setSearch("");
    setStatus("");
    setSpecialization("");
    setRefresh((previous) => previous + 1);
  };

  const specializations = [
    ...new Set(
      contractors
        .map((contractor) => contractor.specialization)
        .filter(Boolean)
    ),
  ].sort();

  const filteredContractors = contractors.filter(
    (contractor) => {
      const query = search.trim().toLowerCase();

      const matchesSearch = [
        contractor.company_name,
        contractor.contact_person,
        contractor.phone,
        contractor.email,
        contractor.specialization,
      ].some((value) =>
        String(value ?? "").toLowerCase().includes(query)
      );

      const matchesStatus =
        status === "" ||
        contractor.is_active === (status === "true");

      const matchesSpecialization =
        !specialization ||
        contractor.specialization === specialization;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesSpecialization
      );
    }
  );

  return (
    <div className="space-y-6">

      {/* Page Header */}

      <div className="flex flex-wrap justify-between items-center gap-4">

        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Contractors
          </h1>

          <p className="text-slate-500 mt-2">
            Manage construction contractors and their details.
          </p>
        </div>

        <div className="flex gap-3">

          <button
            onClick={() =>
              setRefresh((previous) => previous + 1)
            }
            disabled={loading}
            aria-label="Refresh contractors"
            className="bg-white border border-slate-200 p-3 rounded-lg disabled:opacity-50"
          >
            <RefreshCw size={20} />
          </button>

          <button
            onClick={() => {
              setSuccess("");
              setShowForm(true);
            }}
            className="flex items-center gap-2 bg-slate-900 text-white px-5 py-3 rounded-lg"
          >
            <Plus size={20} />
            Add Contractor
          </button>

        </div>

      </div>

      {/* Messages */}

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

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

        <div className="bg-white border rounded-xl p-5">
          <p className="text-sm text-slate-500">
            Total Contractors
          </p>

          <h2 className="text-3xl font-bold mt-2">
            {loading || error ? "—" : contractors.length}
          </h2>
        </div>

        <div className="bg-white border rounded-xl p-5">
          <p className="text-sm text-slate-500">
            Active Contractors
          </p>

          <h2 className="text-3xl font-bold text-green-600 mt-2">
            {loading || error
              ? "—"
              : contractors.filter((item) => item.is_active).length}
          </h2>
        </div>

        <div className="bg-white border rounded-xl p-5">
          <p className="text-sm text-slate-500">
            Inactive Contractors
          </p>

          <h2 className="text-3xl font-bold text-red-600 mt-2">
            {loading || error
              ? "—"
              : contractors.filter((item) => !item.is_active).length}
          </h2>
        </div>

      </div>

      {/* Search and Filters */}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

        <div className="relative">

          <Search
            size={20}
            className="absolute left-3 top-3.5 text-slate-400"
          />

          <input
            type="search"
            aria-label="Search contractors"
            placeholder="Search contractors..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-lg py-3 pl-11 pr-4"
          />

        </div>

        <select
          aria-label="Filter contractor status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="bg-white border border-slate-200 rounded-lg px-4 py-3"
        >
          <option value="">All Statuses</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>

        <select
          aria-label="Filter specialization"
          value={specialization}
          onChange={(e) => setSpecialization(e.target.value)}
          className="bg-white border border-slate-200 rounded-lg px-4 py-3"
        >
          <option value="">All Specializations</option>

          {specializations.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

      </div>

      {/* Contractor Cards */}

      {loading ? (
        <div className="flex justify-center py-20">
          <LoaderCircle
            size={40}
            className="animate-spin text-amber-500"
          />
        </div>
      ) : error ? (
        <div className="bg-white border rounded-xl p-8 text-center">
          <button
            onClick={() =>
              setRefresh((previous) => previous + 1)
            }
            className="bg-slate-900 text-white px-5 py-2 rounded-lg"
          >
            Try Again
          </button>
        </div>
      ) : filteredContractors.length === 0 ? (
        <div className="bg-white border rounded-xl p-12 text-center">

          <HardHat
            size={50}
            className="mx-auto text-slate-400 mb-4"
          />

          <h2 className="text-xl font-semibold">
            No contractors found
          </h2>

          <p className="text-slate-500 mt-2">
            Register a contractor or change your filters.
          </p>

        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">

          {filteredContractors.map((contractor) => (
            <div
              key={contractor.id}
              className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md transition"
            >

              <div className="flex justify-between items-start">

                <div className="bg-amber-50 p-3 rounded-xl">
                  <HardHat
                    size={28}
                    className="text-amber-600"
                  />
                </div>

                <span
                  className={`text-xs font-medium px-3 py-1 rounded-full ${
                    contractor.is_active
                      ? "bg-green-100 text-green-700"
                      : "bg-red-100 text-red-700"
                  }`}
                >
                  {contractor.is_active
                    ? "Active"
                    : "Inactive"}
                </span>

              </div>

              <h2 className="text-xl font-bold mt-4">
                {contractor.company_name}
              </h2>

              <p className="text-amber-600 text-sm font-medium mt-1">
                {contractor.specialization}
              </p>

              <div className="border-t border-slate-200 mt-5 pt-4 space-y-4">

                <div className="flex items-center gap-3 text-sm">
                  <User size={18} className="text-slate-400 shrink-0" />
                  {contractor.contact_person}
                </div>

                <div className="flex items-center gap-3 text-sm">
                  <Phone size={18} className="text-slate-400 shrink-0" />
                  {contractor.phone}
                </div>

                <div className="flex items-center gap-3 text-sm break-all">
                  <Mail size={18} className="text-slate-400 shrink-0" />
                  {contractor.email || "Not provided"}
                </div>

                <div className="flex items-start gap-3 text-sm">
                  <MapPin size={18} className="text-slate-400 shrink-0" />
                  {contractor.address || "Not provided"}
                </div>

              </div>

              <div className="border-t mt-5 pt-4 text-sm text-slate-500">
                Contractor ID: #{contractor.id}
              </div>

            </div>
          ))}

        </div>
      )}

      {showForm && (
        <ContractorForm
          onClose={() => setShowForm(false)}
          onSubmit={handleSave}
        />
      )}

    </div>
  );
}