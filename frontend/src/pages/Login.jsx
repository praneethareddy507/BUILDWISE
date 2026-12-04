import { useState } from "react";

import {
  useNavigate,
  useLocation,
  Link,
} from "react-router-dom";
import {
  HardHat,
  Mail,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  LoaderCircle,
} from "lucide-react";
import useAuth from "../hooks/useAuth";



export default function Login() {
   const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
 
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const features = [
    "Project Management",
    "Labour & Attendance",
    "Tender & Contract Management",
    "Financial Management",
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(email.trim(), password);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : "Unable to sign in. Please check your credentials and connection."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">

      {/* Left Branding Section */}

      <div className="hidden lg:flex flex-col justify-center bg-slate-900 text-white px-16">

        <div className="flex items-center gap-3 mb-12">
          <HardHat size={42} className="text-amber-400" />

          <h1 className="text-4xl font-bold">
            BuildWise
          </h1>
        </div>

        <h2 className="text-5xl font-bold leading-tight">
          Build smarter.
          <br />
          Manage better.
        </h2>

        <p className="text-slate-300 text-lg mt-6">
          Your complete construction management platform.
          Manage projects, workers, tenders, and finances
          in one place.
        </p>

        <div className="mt-10 space-y-5">
          {features.map((feature) => (
            <div
              key={feature}
              className="flex items-center gap-3"
            >
              <CheckCircle2
                size={22}
                className="text-amber-400"
              />

              <span className="text-slate-200">
                {feature}
              </span>
            </div>
          ))}
        </div>

        <p className="mt-16 text-sm text-slate-400">
          © {new Date().getFullYear()} BuildWise
        </p>
      </div>

      {/* Right Login Section */}

      <div className="flex items-center justify-center bg-white p-8">

        <div className="w-full max-w-md">

          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <HardHat className="text-amber-500" />

            <h1 className="text-2xl font-bold">
              BuildWise
            </h1>
          </div>

          <h2 className="text-3xl font-bold text-slate-900">
            Welcome back
          </h2>

          <p className="text-slate-500 mt-2 mb-8">
            Sign in to your BuildWise account
          </p>

          {location.state?.message && (
  <div
    role="status"
    className="bg-green-50 text-green-700 border border-green-200 rounded-lg p-3 mb-5 text-sm"
  >
    {location.state.message}
  </div>
)}

          {error && (
            <div
              role="alert"
              className="bg-red-50 text-red-600 border border-red-200 rounded-lg p-3 mb-5 text-sm"
            >
              {error}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="space-y-6"
          >

            {/* Email */}

            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-slate-700 mb-2"
              >
                Email address
              </label>

              <div className="relative">
                <Mail
                  size={19}
                  className="absolute left-3 top-3.5 text-slate-400"
                />

                <input
                  id="email"
                  type="email"
                  value={email}
                  autoComplete="email"
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  required
                  className="w-full border border-slate-300 rounded-lg py-3 pl-11 pr-4 outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
            </div>

            {/* Password */}

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-slate-700 mb-2"
              >
                Password
              </label>

              <div className="relative">
                <Lock
                  size={19}
                  className="absolute left-3 top-3.5 text-slate-400"
                />

                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  autoComplete="current-password"
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  className="w-full border border-slate-300 rounded-lg py-3 pl-11 pr-12 outline-none focus:ring-2 focus:ring-amber-400"
                />

                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3.5 text-slate-500 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff size={20} />
                  ) : (
                    <Eye size={20} />
                  )}
                </button>
              </div>
            </div>

            {/* Login Button */}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white py-3 rounded-lg font-semibold cursor-pointer transition disabled:opacity-60"
            >
              {loading ? (
                <>
                  <LoaderCircle
                    size={20}
                    className="animate-spin"
                  />
                  Signing in...
                </>
              ) : (
                "Sign in"
              )}
            </button>

          </form>

          <p className="text-center text-sm text-slate-500 mt-6">
  Don't have an account?{" "}
  <Link
    to="/register"
    className="text-amber-600 font-semibold hover:underline"
  >
    Create account
  </Link>
</p>

          <p className="text-center text-sm text-slate-400 mt-10">
            BuildWise Construction Management System
          </p>

        </div>
      </div>
    </div>
  );
}