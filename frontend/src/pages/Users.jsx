import { useEffect, useState } from "react";

import {
  Users as UsersIcon,
  UserCheck,
  UserX,
  ShieldCheck,
  Search,
  RefreshCw,
  LoaderCircle,
} from "lucide-react";

import {
  getUsers,
  getRoles,
  updateUserRole,
  updateUserStatus,
} from "../services/userService";

import useAuth from "../hooks/useAuth";

import StatCard from "../components/StatCard";
import RoleAssignmentForm from "../components/RoleAssignmentForm";

import { formatDate } from "../utils/formatters";

export default function Users() {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(null);

  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [success, setSuccess] = useState("");

  const [selectedUser, setSelectedUser] = useState(null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const fetchData = async () => {
      setLoading(true);
      setError("");

      try {
        const [userData, roleData] = await Promise.all([
          getUsers(),
          getRoles(),
        ]);

        if (!cancelled) {
          setUsers(userData);
          setRoles(roleData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            typeof err.response?.data?.detail === "string"
              ? err.response.data.detail
              : "Unable to load user records."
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

  const getRoleName = (roleId) =>
    roles.find((role) => role.id === roleId)?.name
    || "Unknown";

  const isProtectedUser = (user) =>
    user.id === currentUser?.id ||
    getRoleName(user.role_id) === "Admin";

  const handleRoleUpdate = async (userId, data) => {
    await updateUserRole(userId, data);

    setSelectedUser(null);
    setSuccess("User role updated successfully.");
    setActionError("");

    setRefresh((previous) => previous + 1);
  };

  const handleStatusUpdate = async (user) => {
    if (isProtectedUser(user)) return;

    const newStatus = !user.is_active;

    const action = newStatus
      ? "activate"
      : "deactivate";

    if (
      !window.confirm(
        `Are you sure you want to ${action} ${user.full_name}?`
      )
    ) {
      return;
    }

    setProcessing(user.id);
    setActionError("");
    setSuccess("");

    try {
      await updateUserStatus(user.id, {
        is_active: newStatus,
      });

      setSuccess(
        newStatus
          ? "User activated successfully."
          : "User deactivated successfully."
      );

      setRefresh((previous) => previous + 1);
    } catch (err) {
      const detail = err.response?.data?.detail;

      setActionError(
        typeof detail === "string"
          ? detail
          : Array.isArray(detail)
          ? detail.map((item) => item.msg).join(", ")
          : "Unable to update user status."
      );
    } finally {
      setProcessing(null);
    }
  };

  const activeUsers = users.filter(
    (user) => user.is_active
  ).length;

  const inactiveUsers = users.filter(
    (user) => !user.is_active
  ).length;

  const filteredUsers = users.filter((user) => {
    const query = search.trim().toLowerCase();

    const matchesSearch = [
      user.full_name,
      user.email,
      user.phone,
      getRoleName(user.role_id),
    ].some((value) =>
      String(value ?? "").toLowerCase().includes(query)
    );

    const matchesRole =
      !roleFilter ||
      user.role_id === Number(roleFilter);

    const matchesStatus =
      !statusFilter ||
      (statusFilter === "active" && user.is_active) ||
      (statusFilter === "inactive" && !user.is_active);

    return (
      matchesSearch &&
      matchesRole &&
      matchesStatus
    );
  });

  const roleColors = {
    Admin: "bg-purple-100 text-purple-700",
    "Project Manager": "bg-blue-100 text-blue-700",
    "Site Engineer": "bg-cyan-100 text-cyan-700",
    "Labour Manager": "bg-amber-100 text-amber-700",
    Contractor: "bg-slate-100 text-slate-700",
  };

  return (
    <div className="space-y-6">

      {/* Page Header */}

      <div className="flex flex-wrap justify-between items-center gap-4">

        <div>

          <h1 className="text-3xl font-bold text-slate-900">
            User Management
          </h1>

          <p className="text-slate-500 mt-2">
            Manage registered users, roles and account access.
          </p>

        </div>

        <button
          onClick={() =>
            setRefresh((previous) => previous + 1)
          }
          disabled={loading || processing !== null}
          className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-3 rounded-lg disabled:opacity-50"
        >
          <RefreshCw size={20} />
          Refresh
        </button>

      </div>

      {/* Messages */}

      {(error || actionError) && (
        <div role="alert" className="bg-red-50 text-red-700 p-4 rounded-lg">
          {error || actionError}
        </div>
      )}

      {success && (
        <div role="status" className="bg-green-50 text-green-700 p-4 rounded-lg">
          {success}
        </div>
      )}

      {/* Summary Cards */}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

        <StatCard
          title="Total Users"
          value={loading || error ? "—" : users.length}
          icon={UsersIcon}
        />

        <StatCard
          title="Active Users"
          value={loading || error ? "—" : activeUsers}
          icon={UserCheck}
          color="text-green-600"
          background="bg-green-50"
        />

        <StatCard
          title="Inactive Users"
          value={loading || error ? "—" : inactiveUsers}
          icon={UserX}
          color="text-red-600"
          background="bg-red-50"
        />

        <StatCard
          title="Available Roles"
          value={loading || error ? "—" : roles.length}
          icon={ShieldCheck}
          color="text-purple-600"
          background="bg-purple-50"
        />

      </div>

      {/* Role Distribution */}

      {!loading && !error && (
        <div className="bg-white border border-slate-200 rounded-xl p-5">

          <h2 className="text-xl font-bold mb-5">
            Role Distribution
          </h2>

          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">

            {roles.map((role) => (
              <div
                key={role.id}
                className="bg-slate-50 rounded-lg p-4"
              >

                <p className="text-sm text-slate-500">
                  {role.name}
                </p>

                <p className="text-2xl font-bold mt-2">
                  {
                    users.filter(
                      (user) => user.role_id === role.id
                    ).length
                  }
                </p>

              </div>
            ))}

          </div>

        </div>
      )}

      {/* Search and Filters */}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

        <div className="relative">

          <Search
            size={20}
            className="absolute left-3 top-3.5 text-slate-400"
          />

          <input
            type="search"
            aria-label="Search users"
            placeholder="Search name, email or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-lg py-3 pl-11 pr-4"
          />

        </div>

        <select
          aria-label="Filter users by role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="bg-white border border-slate-200 rounded-lg px-4 py-3"
        >

          <option value="">All Roles</option>

          {roles.map((role) => (
            <option key={role.id} value={role.id}>
              {role.name}
            </option>
          ))}

        </select>

        <select
          aria-label="Filter account status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-white border border-slate-200 rounded-lg px-4 py-3"
        >

          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>

        </select>

      </div>

      {/* User Records */}

      <div className="bg-white border border-slate-200 rounded-xl p-5">

        <h2 className="text-xl font-bold mb-5">
          Registered Users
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

            <button
              onClick={() =>
                setRefresh((previous) => previous + 1)
              }
              className="bg-slate-900 text-white px-5 py-2 rounded-lg"
            >
              Try Again
            </button>

          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="text-center py-12">

            <UsersIcon
              size={48}
              className="mx-auto text-slate-400 mb-4"
            />

            <h3 className="text-lg font-semibold">
              No users found
            </h3>

            <p className="text-slate-500 mt-2">
              Try changing your search or filters.
            </p>

          </div>
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full text-left text-sm">

              <thead className="bg-slate-50 text-slate-600">

                <tr>
                  <th className="p-4">ID</th>
                  <th className="p-4">User</th>
                  <th className="p-4">Phone</th>
                  <th className="p-4">Role</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Registered</th>
                  <th className="p-4">Actions</th>
                </tr>

              </thead>

              <tbody>

                {filteredUsers.map((user) => {
                  const roleName = getRoleName(user.role_id);
                  const protectedUser = isProtectedUser(user);

                  return (
                    <tr
                      key={user.id}
                      className="border-t border-slate-100 hover:bg-slate-50"
                    >

                      <td className="p-4 text-slate-500">
                        #{user.id}
                      </td>

                      <td className="p-4">

                        <div className="flex items-center gap-3">

                          <div className="w-10 h-10 shrink-0 bg-slate-100 rounded-full flex items-center justify-center font-bold text-slate-700">

                            {user.full_name?.charAt(0).toUpperCase() || "U"}

                          </div>

                          <div>

                            <p className="font-semibold">
                              {user.full_name}

                              {user.id === currentUser?.id && (
                                <span className="ml-2 text-xs text-blue-600">
                                  (You)
                                </span>
                              )}

                            </p>

                            <p className="text-xs text-slate-500 mt-1">
                              {user.email}
                            </p>

                          </div>

                        </div>

                      </td>

                      <td className="p-4 whitespace-nowrap">
                        {user.phone || "—"}
                      </td>

                      <td className="p-4">

                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                            roleColors[roleName] ||
                            "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {roleName}
                        </span>

                      </td>

                      <td className="p-4">

                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${
                            user.is_active
                              ? "bg-green-100 text-green-700"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          {user.is_active
                            ? "Active"
                            : "Inactive"}
                        </span>

                      </td>

                      <td className="p-4 whitespace-nowrap">
                        {formatDate(user.created_at)}
                      </td>

                      <td className="p-4">

                        {protectedUser ? (
                          <span className="flex items-center gap-2 text-xs text-slate-500 whitespace-nowrap">

                            <ShieldCheck size={16} />
                            Protected

                          </span>
                        ) : (
                          <div className="flex gap-2">

                            <button
                              disabled={processing !== null}
                              onClick={() => {
                                setActionError("");
                                setSuccess("");
                                setSelectedUser(user);
                              }}
                              className="bg-blue-50 text-blue-700 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap disabled:opacity-50"
                            >
                              Change Role
                            </button>

                            <button
                              disabled={processing !== null}
                              onClick={() =>
                                handleStatusUpdate(user)
                              }
                              className={`px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap disabled:opacity-50 ${
                                user.is_active
                                  ? "bg-red-50 text-red-700"
                                  : "bg-green-50 text-green-700"
                              }`}
                            >

                              {processing === user.id
                                ? "Updating..."
                                : user.is_active
                                ? "Deactivate"
                                : "Activate"}

                            </button>

                          </div>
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

      {selectedUser && (
        <RoleAssignmentForm
          user={selectedUser}
          roles={roles}
          onClose={() => setSelectedUser(null)}
          onSubmit={handleRoleUpdate}
        />
      )}

    </div>
  );
}