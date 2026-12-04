import { useEffect, useState } from "react";

import {
  CalendarCheck,
  UserCheck,
  UserX,
  Clock,
  Plus,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

import {
  getLabourers,
  getAttendance,
  createAttendance,
} from "../services/labourService";

import StatCard from "../components/StatCard";
import AttendanceForm from "../components/AttendanceForm";

import { formatDate } from "../utils/formatters";

export default function Attendance() {
  const now = new Date();

  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");

  const [labourers, setLabourers] = useState([]);
  const [attendance, setAttendance] = useState([]);

  const [selectedDate, setSelectedDate] = useState(today);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const fetchLabourers = async () => {
      const records = [];
      let skip = 0;

      while (true) {
        const data = await getLabourers({
          skip,
          limit: 100,
        });

        records.push(...data);

        if (data.length < 100) break;

        skip += 100;
      }

      return records;
    };

    const fetchData = async () => {
      setLoading(true);
      setError("");

      try {
        const [labourData, attendanceData] =
          await Promise.all([
            fetchLabourers(),
            getAttendance({
              attendance_date: selectedDate,
            }),
          ]);

        if (!cancelled) {
          setLabourers(labourData);
          setAttendance(attendanceData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            typeof err.response?.data?.detail === "string"
              ? err.response.data.detail
              : "Unable to load attendance records."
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
  }, [selectedDate, refresh]);

  const getLabourer = (id) =>
    labourers.find((labourer) => labourer.id === id);

  const handleSave = async (data) => {
    await createAttendance(data);

    setShowForm(false);
    setSuccess("Attendance marked successfully.");
    setSelectedDate(data.attendance_date);
    setRefresh((previous) => previous + 1);
  };

  const present = attendance.filter(
    (item) => item.status === "Present"
  ).length;

  const absent = attendance.filter(
    (item) => item.status === "Absent"
  ).length;

  const halfDay = attendance.filter(
    (item) => item.status === "Half Day"
  ).length;

  const filteredAttendance = attendance.filter((item) => {
    const labourer = getLabourer(item.labourer_id);

    const matchesSearch = [
      labourer?.full_name,
      labourer?.skill,
      item.labourer_id,
    ].some((value) =>
      String(value ?? "")
        .toLowerCase()
        .includes(search.trim().toLowerCase())
    );

    const matchesStatus =
      !status || item.status === status;

    return matchesSearch && matchesStatus;
  });

  const statusColors = {
    Present: "bg-green-100 text-green-700",
    Absent: "bg-red-100 text-red-700",
    "Half Day": "bg-amber-100 text-amber-700",
  };

  return (
    <div className="space-y-6">

      <div className="flex flex-wrap justify-between items-center gap-4">

        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Attendance Management
          </h1>

          <p className="text-slate-500 mt-2">
            Track daily construction labour attendance.
          </p>
        </div>

        <div className="flex gap-3">

          <button
            onClick={() => setRefresh((previous) => previous + 1)}
            disabled={loading}
            aria-label="Refresh attendance"
            className="bg-white border rounded-lg p-3"
          >
            <RefreshCw size={20} />
          </button>

          <button
            disabled={
              loading ||
              Boolean(error) ||
              !labourers.some((item) => item.is_active)
            }
            onClick={() => {
              setSuccess("");
              setShowForm(true);
            }}
            className="flex items-center gap-2 bg-slate-900 text-white px-5 py-3 rounded-lg disabled:opacity-50"
          >
            <Plus size={20} />
            Mark Attendance
          </button>

        </div>

      </div>

      {error && (
        <div className="bg-red-50 text-red-700 p-4 rounded-lg">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-green-50 text-green-700 p-4 rounded-lg">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

        <StatCard
          title="Total Attendance"
          value={loading || error ? "—" : attendance.length}
          icon={CalendarCheck}
        />

        <StatCard
          title="Present"
          value={loading || error ? "—" : present}
          icon={UserCheck}
          color="text-green-600"
          background="bg-green-50"
        />

        <StatCard
          title="Absent"
          value={loading || error ? "—" : absent}
          icon={UserX}
          color="text-red-600"
          background="bg-red-50"
        />

        <StatCard
          title="Half Day"
          value={loading || error ? "—" : halfDay}
          icon={Clock}
          color="text-amber-600"
          background="bg-amber-50"
        />

      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

        <input
          type="date"
          aria-label="Attendance date"
          value={selectedDate}
          max={today}
          onChange={(e) => {
            if (e.target.value) {
              setSelectedDate(e.target.value);
            }
          }}
          className="bg-white border border-slate-200 rounded-lg px-4 py-3"
        />

        <input
          type="search"
          aria-label="Search labourers"
          placeholder="Search labourer..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-white border border-slate-200 rounded-lg px-4 py-3"
        />

        <select
          aria-label="Attendance status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="bg-white border border-slate-200 rounded-lg px-4 py-3"
        >
          <option value="">All Statuses</option>
          <option value="Present">Present</option>
          <option value="Absent">Absent</option>
          <option value="Half Day">Half Day</option>
        </select>

      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5">

        <h2 className="text-xl font-bold mb-5">
          Attendance Records
        </h2>

        {loading ? (
          <div className="flex justify-center py-16">

            <LoaderCircle
              size={36}
              className="animate-spin text-amber-500"
            />

          </div>
        ) : error ? (
          <div className="text-center py-10">
            Unable to load records. Please refresh.
          </div>
        ) : filteredAttendance.length === 0 ? (
          <div className="text-center py-12">

            <CalendarCheck
              size={48}
              className="mx-auto text-slate-400 mb-4"
            />

            <p className="text-slate-500">
              No attendance records found.
            </p>

          </div>
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full text-left text-sm">

              <thead className="bg-slate-50 text-slate-600">

                <tr>
                  <th className="p-4">ID</th>
                  <th className="p-4">Labourer</th>
                  <th className="p-4">Skill</th>
                  <th className="p-4">Date</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Remarks</th>
                </tr>

              </thead>

              <tbody>

                {filteredAttendance.map((item) => {
                  const labourer = getLabourer(
                    item.labourer_id
                  );

                  return (
                    <tr
                      key={item.id}
                      className="border-t border-slate-100"
                    >

                      <td className="p-4">
                        #{item.id}
                      </td>

                      <td className="p-4 font-medium">
                        {labourer?.full_name ||
                          `Labourer #${item.labourer_id}`}
                      </td>

                      <td className="p-4">
                        {labourer?.skill || "—"}
                      </td>

                      <td className="p-4">
                        {formatDate(item.attendance_date)}
                      </td>

                      <td className="p-4">

                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${
                            statusColors[item.status] ||
                            "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {item.status}
                        </span>

                      </td>

                      <td className="p-4">
                        {item.remarks || "—"}
                      </td>

                    </tr>
                  );
                })}

              </tbody>

            </table>

          </div>
        )}

      </div>

      {showForm && (
        <AttendanceForm
          labourers={labourers}
          selectedDate={selectedDate}
          onClose={() => setShowForm(false)}
          onSubmit={handleSave}
        />
      )}

    </div>
  );
}