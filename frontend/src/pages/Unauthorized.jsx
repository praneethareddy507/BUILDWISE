import { ShieldAlert } from "lucide-react";
import { Link } from "react-router-dom";

export default function Unauthorized() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 p-6">

      <div className="bg-white rounded-2xl shadow-lg p-10 text-center max-w-md">

        <ShieldAlert
          size={70}
          className="text-red-500 mx-auto mb-6"
        />

        <h1 className="text-5xl font-bold text-slate-900">
          403
        </h1>

        <h2 className="text-2xl font-semibold mt-4">
          Access Denied
        </h2>

        <p className="text-slate-500 mt-3">
          You do not have permission to access this page.
        </p>

        <Link
          to="/dashboard"
          className="inline-block mt-6 bg-slate-900 text-white px-6 py-3 rounded-lg"
        >
          Back to Dashboard
        </Link>

      </div>
    </div>
  );
}