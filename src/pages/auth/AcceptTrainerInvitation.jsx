import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";

import {
  LockKeyhole,
  Eye,
  EyeOff,
  ShieldCheck,
  BookOpen,
  Users,
  BarChart3,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  GraduationCap,
} from "lucide-react";

import AuthNavbar from "../../components/common/AuthNavbar";
import trainerInvitationService from "../../services/insitute/trainerInvitationService";
import { getErrorMessage } from "../../utils/getErrorMessage";

export default function AcceptTrainerInvitation() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const token = searchParams.get("token") || "";

  const [formData, setFormData] = useState({
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const passwordValid = formData.password.length >= 8;
  const passwordsMatch =
    formData.password.length > 0 &&
    formData.password === formData.confirmPassword;

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    if (!token) {
      toast.error(
        "Invalid invitation link. Please use the link sent to your email."
      );
      return;
    }

    if (formData.password.length < 8) {
      toast.error("Password must contain at least 8 characters.");
      return;
    }

    if (formData.password.length > 128) {
      toast.error("Password must not exceed 128 characters.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const result =
        await trainerInvitationService.setupTrainerAccount(
          token,
          formData.password
        );

      toast.success(
        result.message || "Your trainer account has been created successfully."
      );

      navigate("/login", {
        replace: true,
        state: {
          message:
            result.message ||
            "Your trainer account is ready. Please log in to continue.",
        },
      });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 transition-colors duration-300">
      <AuthNavbar variant="login" />

      <main className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-12 lg:py-16">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Left Section */}
          <section className="space-y-8">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-600 text-xs font-bold tracking-wider">
              <Sparkles size={15} />
              WELCOME TO THE EQUILX TEAM
            </div>

            <div className="space-y-5">
              <h2 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 leading-[1.15] tracking-tight">
                Empower learners.
                <span className="text-indigo-500">
                  {" "}Shape their future.
                </span>
              </h2>

              <p className="text-slate-500 text-base sm:text-lg leading-8 max-w-lg">
                Your institute has invited you to join Equilx IELTS as a
                trainer. Set up your account to manage students, conduct
                learning activities and support IELTS preparation.
              </p>
            </div>

            <div className="space-y-6 pt-2">
              <Feature
                icon={Users}
                title="Manage your learners"
                description="Stay connected with students assigned to you by your institute."
                color="indigo"
              />

              <Feature
                icon={BookOpen}
                title="Support IELTS preparation"
                description="Access learning resources and help students improve their skills."
                color="purple"
              />

              <Feature
                icon={BarChart3}
                title="Track student progress"
                description="Monitor student performance and learning activities."
                color="emerald"
              />
            </div>

            <div className="flex items-center gap-3 pt-3">
              <div className="w-11 h-11 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <ShieldCheck size={21} />
              </div>

              <p className="text-sm text-slate-500">
                Your account and institute access are protected.
              </p>
            </div>
          </section>

          {/* Account Setup Card */}
          <section className="w-full max-w-lg mx-auto">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xl shadow-slate-200/60 p-7 sm:p-10">
              <div className="mb-8">
                <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-500 flex items-center justify-center mb-6">
                  <GraduationCap size={28} />
                </div>

                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
                  Set up your trainer account
                </h2>

                <p className="text-sm text-slate-500 mt-2 leading-6">
                  Create a secure password to activate your trainer account.
                </p>
              </div>

              {!token ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-5">
                  <p className="text-sm font-semibold text-rose-700">
                    Invalid invitation link
                  </p>

                  <p className="text-sm text-rose-600 mt-2 leading-6">
                    This link does not contain an invitation token. Please
                    open the invitation link sent to your email.
                  </p>

                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 mt-4 text-sm font-bold text-rose-600 hover:text-rose-700"
                  >
                    Go to login <ArrowRight size={16} />
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  {/* Password */}
                  <div>
                    <label
                      htmlFor="trainer-invitation-password"
                      className="block text-sm font-semibold text-slate-700 mb-2"
                    >
                      Create password
                    </label>

                    <div className="relative">
                      <LockKeyhole
                        size={19}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                      />

                      <input
                        id="trainer-invitation-password"
                        type={showPassword ? "text" : "password"}
                        name="password"
                        required
                        minLength={8}
                        maxLength={128}
                        autoComplete="new-password"
                        placeholder="Create a password"
                        value={formData.password}
                        onChange={handleChange}
                        className="w-full h-14 pl-12 pr-12 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition-all duration-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                      />

                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-500"
                      >
                        {showPassword ? (
                          <EyeOff size={19} />
                        ) : (
                          <Eye size={19} />
                        )}
                      </button>
                    </div>

                    <p className="text-xs text-slate-400 mt-2">
                      Use at least 8 characters. Maximum 128 characters.
                    </p>
                  </div>

                  {/* Confirm Password */}
                  <div>
                    <label
                      htmlFor="trainer-invitation-confirm-password"
                      className="block text-sm font-semibold text-slate-700 mb-2"
                    >
                      Confirm password
                    </label>

                    <div className="relative">
                      <LockKeyhole
                        size={19}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                      />

                      <input
                        id="trainer-invitation-confirm-password"
                        type={showConfirmPassword ? "text" : "password"}
                        name="confirmPassword"
                        required
                        maxLength={128}
                        autoComplete="new-password"
                        placeholder="Enter your password again"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        className="w-full h-14 pl-12 pr-12 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition-all duration-200 focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setShowConfirmPassword((prev) => !prev)
                        }
                        aria-label={
                          showConfirmPassword
                            ? "Hide confirm password"
                            : "Show confirm password"
                        }
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-500"
                      >
                        {showConfirmPassword ? (
                          <EyeOff size={19} />
                        ) : (
                          <Eye size={19} />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Password Checks */}
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 space-y-3">
                    <PasswordCheck
                      valid={passwordValid}
                      label="At least 8 characters"
                    />

                    <PasswordCheck
                      valid={passwordsMatch}
                      label="Both passwords match"
                    />
                  </div>

                  {/* Submit */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full h-14 rounded-xl bg-indigo-500 hover:bg-indigo-600 active:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-indigo-200 hover:shadow-indigo-300 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
                  >
                    {loading
                      ? "Creating your account..."
                      : "Create trainer account"}

                    {!loading && <ArrowRight size={18} />}
                  </button>

                  <p className="text-center text-sm text-slate-500 pt-2">
                    Already have an account?{" "}
                    <Link
                      to="/login"
                      className="text-indigo-500 font-bold hover:text-indigo-700 hover:underline"
                    >
                      Log in
                    </Link>
                  </p>
                </form>
              )}
            </div>

            <p className="text-center text-xs text-slate-400 mt-6">
              © 2026 Equilx IELTS. All rights reserved.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}

function Feature({ icon: Icon, title, description, color }) {
  const colors = {
    indigo: "bg-indigo-50 text-indigo-500",
    purple: "bg-purple-50 text-purple-600",
    emerald: "bg-emerald-50 text-emerald-600",
  };

  return (
    <div className="flex items-center gap-4">
      <div
        className={`w-12 h-12 shrink-0 rounded-2xl flex items-center justify-center ${colors[color]}`}
      >
        <Icon size={22} />
      </div>

      <div>
        <h3 className="font-bold text-slate-900 text-sm sm:text-base">
          {title}
        </h3>

        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          {description}
        </p>
      </div>
    </div>
  );
}

function PasswordCheck({ valid, label }) {
  return (
    <div className="flex items-center gap-2">
      <CheckCircle2
        size={16}
        className={valid ? "text-emerald-500" : "text-slate-300"}
      />

      <span
        className={`text-xs ${
          valid ? "text-emerald-600" : "text-slate-500"
        }`}
      >
        {label}
      </span>
    </div>
  );
}
