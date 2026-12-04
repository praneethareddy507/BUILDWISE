import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { HardHat, LoaderCircle } from "lucide-react";
import { register } from "../services/authService";

export default function Register() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    phone: "",
    password: "",
    confirm_password: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (formData.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (formData.password !== formData.confirm_password) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      await register({
        ...formData,
        full_name: formData.full_name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim() || null,
      });

      navigate("/login", {
        replace: true,
        state: {
          message: "Registration successful. Please sign in.",
        },
      });
    } catch (err) {
      const detail = err.response?.data?.detail;

      if (typeof detail === "string") {
        setError(detail);
      } else if (Array.isArray(detail)) {
        setError(
          detail.map((item) => item.msg).join(", ")
        );
      } else {
        setError("Registration failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const fields = [
    {
      name: "full_name",
      label: "Full name",
      type: "text",
      placeholder: "Enter your full name",
      autoComplete: "name",
      required: true,
    },
    {
      name: "email",
      label: "Email address",
      type: "email",
      placeholder: "Enter your email",
      autoComplete: "email",
      required: true,
    },
    {
      name: "phone",
      label: "Phone number",
      type: "tel",
      placeholder: "Enter your phone number",
      autoComplete: "tel",
      required: false,
    },
    {
      name: "password",
      label: "Password",
      type: "password",
      placeholder: "Create a password",
      autoComplete: "new-password",
      required: true,
    },
    {
      name: "confirm_password",
      label: "Confirm password",
      type: "password",
      placeholder: "Confirm your password",
      autoComplete: "new-password",
      required: true,
    },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 p-6">

      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8">

        <div className="flex justify-center items-center gap-3 mb-6">
          <HardHat size={36} className="text-amber-500" />

          <h1 className="text-3xl font-bold text-slate-900">
            BuildWise
          </h1>
        </div>

        <h2 className="text-2xl font-bold text-center">
          Create your account
        </h2>

        <p className="text-slate-500 text-center mt-2 mb-6">
          Get started with BuildWise
        </p>

        {error && (
          <div
            role="alert"
            className="bg-red-50 text-red-600 border border-red-200 rounded-lg p-3 mb-5 text-sm"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">

          {fields.map((field) => (
            <div key={field.name}>

              <label
                htmlFor={field.name}
                className="block text-sm font-medium text-slate-700 mb-2"
              >
                {field.label}
              </label>

              <input
                id={field.name}
                name={field.name}
                type={field.type}
                value={formData[field.name]}
                onChange={handleChange}
                placeholder={field.placeholder}
                autoComplete={field.autoComplete}
                required={field.required}
                className="w-full border border-slate-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-amber-400"
              />

            </div>
          ))}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex justify-center items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg py-3 font-semibold mt-5 cursor-pointer disabled:opacity-60"
          >
            {loading ? (
              <>
                <LoaderCircle
                  size={20}
                  className="animate-spin"
                />
                Creating account...
              </>
            ) : (
              "Create account"
            )}
          </button>

        </form>

        <p className="text-center text-sm text-slate-500 mt-6">
          Already have an account?{" "}
          <Link
            to="/login"
            className="text-amber-600 font-semibold hover:underline"
          >
            Sign in
          </Link>
        </p>

      </div>
    </div>
  );
}