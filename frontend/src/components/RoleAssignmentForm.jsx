import { useState } from "react";
import { X, LoaderCircle, ShieldCheck } from "lucide-react";

export default function RoleAssignmentForm({
  user,
  roles,
  onClose,
  onSubmit,
}) {
  const [roleId, setRoleId] = useState(
    String(user.role_id)
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const currentRole = roles.find(
    (role) => role.id === user.role_id
  );

  const selectedRole = roles.find(
    (role) => role.id === Number(roleId)
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!selectedRole) {
      setError("Please select a valid role.");
      return;
    }

    if (Number(roleId) === user.role_id) {
      setError("Select a different role.");
      return;
    }

    if (
      !window.confirm(
        `Assign ${selectedRole.name} role to ${user.full_name}?`
      )
    ) {
      return;
    }

    setLoading(true);

    try {
      await onSubmit(user.id, {
        role_id: Number(roleId),
      });
    } catch (err) {
      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : Array.isArray(detail)
          ? detail.map((item) => item.msg).join(", ")
          : "Unable to update user role."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4">

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="role-title"
        className="bg-white rounded-2xl w-full max-w-lg p-6"
      >

        <div className="flex justify-between items-center mb-6">

          <h2 id="role-title" className="text-2xl font-bold">
            Assign User Role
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

        <div className="bg-slate-50 rounded-xl p-4 mb-5">

          <p className="font-bold text-lg">
            {user.full_name}
          </p>

          <p className="text-sm text-slate-500 mt-1">
            {user.email}
          </p>

          <p className="text-sm mt-3">
            Current Role:{" "}
            <span className="font-semibold">
              {currentRole?.name || "Unknown"}
            </span>
          </p>

        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          <div>

            <label
              htmlFor="role-id"
              className="block text-sm font-medium mb-2"
            >
              Select New Role
            </label>

            <select
              id="role-id"
              value={roleId}
              onChange={(e) => setRoleId(e.target.value)}
              required
              disabled={loading}
              className="w-full border border-slate-300 rounded-lg px-4 py-3"
            >

              {roles.map((role) => (
                <option
                  key={role.id}
                  value={role.id}
                >
                  {role.name}
                </option>
              ))}

            </select>

          </div>

          <div className="flex items-start gap-3 bg-blue-50 text-blue-700 p-4 rounded-lg">

            <ShieldCheck size={22} className="shrink-0" />

            <p className="text-sm">
              Changing a user's role changes their access
              permissions. The user should sign in again
              to refresh their frontend permissions.
            </p>

          </div>

          {selectedRole?.name === "Admin" && (
            <div className="bg-amber-50 text-amber-700 p-4 rounded-lg text-sm">
              Admin users receive full administrative access.
              Assign this role only to trusted users.
              Existing Admin accounts cannot be modified
              through this module.
            </div>
          )}

          <div className="flex justify-end gap-3 pt-3">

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
              disabled={
                loading ||
                Number(roleId) === user.role_id
              }
              className="flex items-center gap-2 bg-slate-900 text-white px-5 py-3 rounded-lg disabled:opacity-50"
            >

              {loading && (
                <LoaderCircle
                  size={18}
                  className="animate-spin"
                />
              )}

              {loading ? "Updating..." : "Update Role"}

            </button>

          </div>

        </form>

      </div>
    </div>
  );
}