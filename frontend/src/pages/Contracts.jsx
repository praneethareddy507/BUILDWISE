import { useEffect, useState } from "react";

import {
  FileCheck,
  Plus,
  Search,
  Building2,
  HardHat,
  CalendarDays,
  IndianRupee,
  LoaderCircle,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";

import {
  getContracts,
  generateContract,
  getTenderApplications,
  getTenders,
  getContractors,
} from "../services/constructionService";

import { getProjects } from "../services/projectService";

import ContractForm from "../components/ContractForm";
import StatCard from "../components/StatCard";

import {
  formatCurrency,
  formatDate,
} from "../utils/formatters";

export default function Contracts() {
  const [contracts, setContracts] = useState([]);
  const [applications, setApplications] = useState([]);
  const [tenders, setTenders] = useState([]);
  const [contractors, setContractors] = useState([]);
  const [projects, setProjects] = useState([]);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [projectId, setProjectId] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const fetchAllProjects = async () => {
      const allProjects = [];
      let skip = 0;

      while (true) {
        const data = await getProjects({
          skip,
          limit: 100,
        });

        allProjects.push(...data);

        if (data.length < 100) break;

        skip += 100;
      }

      return allProjects;
    };

    const fetchData = async () => {
      setLoading(true);
      setError("");

      try {
        const [
          contractData,
          applicationData,
          tenderData,
          contractorData,
          projectData,
        ] = await Promise.all([
          getContracts(),
          getTenderApplications(),
          getTenders(),
          getContractors(),
          fetchAllProjects(),
        ]);

        if (!cancelled) {
          setContracts(contractData);
          setApplications(applicationData);
          setTenders(tenderData);
          setContractors(contractorData);
          setProjects(projectData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            typeof err.response?.data?.detail === "string"
              ? err.response.data.detail
              : "Unable to load contract records."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      cancelled = true;
    };
  }, [refresh]);

  const getProjectName = (id) =>
    projects.find((project) => project.id === id)?.name
    || `Project #${id}`;

  const getContractorName = (id) =>
    contractors.find(
      (contractor) => contractor.id === id
    )?.company_name || `Contractor #${id}`;

  const getTenderName = (id) =>
    tenders.find((tender) => tender.id === id)?.title
    || `Tender #${id}`;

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

  const handleGenerate = async (data) => {
    const contract = await generateContract(data);

    setShowForm(false);

    setSuccess(
      `Contract ${contract.contract_number} generated successfully.`
    );

    setSearch("");
    setStatus("");
    setProjectId("");

    setRefresh((previous) => previous + 1);
  };

  const activeContracts = contracts.filter(
    (contract) => contract.status === "Active"
  ).length;

  const totalContractValue = contracts.reduce(
    (sum, contract) =>
      sum + Number(contract.contract_value || 0),
    0
  );

  const statuses = [
    ...new Set(
      contracts.map((contract) => contract.status)
    ),
  ].filter(Boolean).sort();

  const filteredContracts = contracts.filter((contract) => {
    const query = search.trim().toLowerCase();

    const matchesSearch = [
      contract.contract_number,
      getProjectName(contract.project_id),
      getContractorName(contract.contractor_id),
      contract.tender_id
        ? getTenderName(contract.tender_id)
        : "",
    ].some((value) =>
      String(value ?? "").toLowerCase().includes(query)
    );

    const matchesStatus =
      !status || contract.status === status;

    const matchesProject =
      !projectId ||
      contract.project_id === Number(projectId);

    return (
      matchesSearch &&
      matchesStatus &&
      matchesProject
    );
  });

  const statusColors = {
    Active: "bg-green-100 text-green-700",
    Completed: "bg-blue-100 text-blue-700",
    Cancelled: "bg-red-100 text-red-700",
    Pending: "bg-amber-100 text-amber-700",
  };

  return (
    <div className="space-y-6">

      {/* Page Header */}

      <div className="flex flex-wrap justify-between items-center gap-4">

        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Contract Management
          </h1>

          <p className="text-slate-500 mt-2">
            Generate and manage construction contracts.
          </p>
        </div>

        <div className="flex gap-3">

          <button
            onClick={() =>
              setRefresh((previous) => previous + 1)
            }
            disabled={loading}
            aria-label="Refresh contracts"
            className="bg-white border border-slate-200 p-3 rounded-lg disabled:opacity-50"
          >
            <RefreshCw size={20} />
          </button>

          <button
            disabled={
              loading ||
              Boolean(error) ||
              eligibleApplications.length === 0
            }
            onClick={() => {
              setSuccess("");
              setShowForm(true);
            }}
            className="flex items-center gap-2 bg-slate-900 text-white px-5 py-3 rounded-lg disabled:opacity-50"
          >
            <Plus size={20} />
            Generate Contract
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

      {!loading &&
        !error &&
        eligibleApplications.length === 0 && (
          <div className="bg-amber-50 text-amber-700 p-4 rounded-lg">
            No eligible approved tender applications are waiting
            for contract generation.
          </div>
        )}

      {/* Summary Cards */}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

        <StatCard
          title="Total Contracts"
          value={loading || error ? "—" : contracts.length}
          icon={FileCheck}
        />

        <StatCard
          title="Active Contracts"
          value={loading || error ? "—" : activeContracts}
          icon={CheckCircle2}
          color="text-green-600"
          background="bg-green-50"
        />

        <StatCard
          title="Total Contract Value"
          value={loading || error ? "—" : formatCurrency(totalContractValue)}
          icon={IndianRupee}
          color="text-blue-600"
          background="bg-blue-50"
        />

        <StatCard
          title="Awaiting Contract"
          value={loading || error ? "—" : eligibleApplications.length}
          icon={CalendarDays}
          color="text-amber-600"
          background="bg-amber-50"
        />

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
            aria-label="Search contracts"
            placeholder="Search contracts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-lg py-3 pl-11 pr-4"
          />

        </div>

        <select
          aria-label="Filter contracts by project"
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
          className="bg-white border border-slate-200 rounded-lg px-4 py-3"
        >
          <option value="">All Projects</option>

          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter contract status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="bg-white border border-slate-200 rounded-lg px-4 py-3"
        >
          <option value="">All Statuses</option>

          {statuses.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

      </div>

      {/* Contract Cards */}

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
      ) : filteredContracts.length === 0 ? (
        <div className="bg-white border rounded-xl p-12 text-center">

          <FileCheck
            size={48}
            className="mx-auto text-slate-400 mb-4"
          />

          <h2 className="text-xl font-semibold">
            No contracts found
          </h2>

          <p className="text-slate-500 mt-2">
            Generate a contract or change your filters.
          </p>

        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">

          {filteredContracts.map((contract) => (
            <div
              key={contract.id}
              className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm"
            >

              <div className="flex justify-between items-start">

                <div className="bg-amber-50 p-3 rounded-xl">

                  <FileCheck
                    size={28}
                    className="text-amber-600"
                  />

                </div>

                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium ${
                    statusColors[contract.status] ||
                    "bg-slate-100 text-slate-700"
                  }`}
                >
                  {contract.status}
                </span>

              </div>

              <h2 className="text-lg font-bold mt-4 break-all">
                {contract.contract_number}
              </h2>

              <div className="space-y-4 mt-5">

                <div className="flex items-center gap-3">

                  <Building2
                    size={20}
                    className="text-slate-400 shrink-0"
                  />

                  <div>
                    <p className="text-xs text-slate-500">
                      Project
                    </p>

                    <p className="font-medium">
                      {getProjectName(contract.project_id)}
                    </p>
                  </div>

                </div>

                <div className="flex items-center gap-3">

                  <HardHat
                    size={20}
                    className="text-slate-400 shrink-0"
                  />

                  <div>
                    <p className="text-xs text-slate-500">
                      Contractor
                    </p>

                    <p className="font-medium">
                      {getContractorName(contract.contractor_id)}
                    </p>
                  </div>

                </div>

                <div className="bg-green-50 rounded-lg p-4">

                  <p className="text-sm text-green-700">
                    Contract Value
                  </p>

                  <p className="text-2xl font-bold text-green-800 mt-1">
                    {formatCurrency(contract.contract_value)}
                  </p>

                </div>

                <div className="grid grid-cols-2 gap-4">

                  <div className="bg-slate-50 rounded-lg p-3">

                    <p className="text-xs text-slate-500">
                      Start Date
                    </p>

                    <p className="font-medium mt-1">
                      {formatDate(contract.start_date)}
                    </p>

                  </div>

                  <div className="bg-slate-50 rounded-lg p-3">

                    <p className="text-xs text-slate-500">
                      End Date
                    </p>

                    <p className="font-medium mt-1">
                      {formatDate(contract.end_date)}
                    </p>

                  </div>

                </div>

                <div className="border-t pt-4">

                  <p className="text-sm font-medium">
                    Contract Source
                  </p>

                  <p className="text-sm text-slate-600 mt-1">
                    {contract.tender_id
                      ? getTenderName(contract.tender_id)
                      : "Manual Contract"}
                  </p>

                </div>

                <details className="border-t pt-4">

                  <summary className="font-medium text-sm cursor-pointer">
                    View Terms and Conditions
                  </summary>

                  <p className="text-sm text-slate-600 mt-3 whitespace-pre-wrap break-words">
                    {contract.terms || "No terms provided."}
                  </p>

                </details>

              </div>

              <div className="border-t mt-5 pt-4 text-xs text-slate-500">
                Contract ID: #{contract.id}
                {" • "}
                Created: {formatDate(contract.created_at)}
              </div>

            </div>
          ))}

        </div>
      )}

      {showForm && (
        <ContractForm
          applications={applications}
          tenders={tenders}
          contractors={contractors}
          projects={projects}
          contracts={contracts}
          onClose={() => setShowForm(false)}
          onSubmit={handleGenerate}
        />
      )}

    </div>
  );
}