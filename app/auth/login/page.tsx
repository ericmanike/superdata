"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { ArrowLeft, LogIn, Loader2, Eye, EyeOff, Mail, KeyRound, X, CheckCircle2 } from "lucide-react";
import { toast } from "react-toastify";

export default function LoginPage() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    // Forgot Password Modal State
    const [showForgotModal, setShowForgotModal] = useState(false);
    const [forgotEmail, setForgotEmail] = useState("");
    const [forgotLoading, setForgotLoading] = useState(false);
    const [forgotMessage, setForgotMessage] = useState("");
    const [forgotError, setForgotError] = useState("");

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const res = await signIn("credentials", {
                email: email.trim(),
                password,
                redirect: false,
            });

            if (res?.error) {
                setError(res.error === "CredentialsSignin" ? "Invalid email or password" : res.error);
                setLoading(false);
            } else if (res?.ok) {
                window.location.replace("/dashboard");
            } else {
                setError("Unable to sign in. Please try again.");
                setLoading(false);
            }
        } catch (err: any) {
            setError("Too many attempts, try again later");
            setLoading(false);
        }
    };

    const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setForgotLoading(true);
        setForgotError("");
        setForgotMessage("");

        try {
            const res = await fetch("/api/auth/forgot-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: forgotEmail.trim() }),
            });

            const data = await res.json();

            if (res.ok) {
                setForgotMessage(data.message || "If an account with that email exists, a password reset link has been sent.");
                toast.success("Password reset link sent to your email!");
            } else {
                setForgotError(data.error || "Failed to send reset email");
                toast.error(data.error || "Failed to send reset email");
            }
        } catch (err: any) {
            setForgotError("An error occurred. Please try again.");
            toast.error("An error occurred. Please try again.");
        } finally {
            setForgotLoading(false);
        }
    };

    const openForgotModal = () => {
        setForgotEmail(email.trim());
        setForgotMessage("");
        setForgotError("");
        setShowForgotModal(true);
    };

    return (
        <div className="min-h-screen py-10 sm:py-16 px-4 flex items-center justify-center bg-slate-100/60">
            <Card className="w-full max-w-md rounded-2xl sm:rounded-3xl border border-slate-200 bg-white p-6 sm:p-9 shadow-xl">
                <div className="flex items-center justify-start mb-2">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-600 hover:text-slate-900 transition-colors group cursor-pointer"
                    >
                        <ArrowLeft className="h-4 w-4 text-[#162B64] group-hover:-translate-x-0.5 transition-transform" />
                        <span>Back</span>
                    </Link>
                </div>

                <CardHeader className="text-center pt-1 pb-2">
                    <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#162B64] flex items-center justify-center mx-auto mb-3 shadow-xs">
                        <LogIn className="h-6 w-6" />
                    </div>
                    <CardTitle className="text-2xl sm:text-3xl text-slate-900 font-black tracking-tight">
                        Welcome Back
                    </CardTitle>
                    <p className="text-slate-500 text-xs sm:text-sm mt-1.5 font-medium">
                        Sign in to your account to continue
                    </p>
                </CardHeader>

                <CardContent className="pt-2">
                    <form onSubmit={handleSubmit} className="space-y-4">
                        {error && (
                            <div className="p-3.5 text-xs sm:text-sm font-semibold text-red-600 bg-red-50 rounded-xl border border-red-100">
                                {error}
                            </div>
                        )}

                        <div className="space-y-1.5">
                            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 pl-0.5">
                                Email Address
                            </label>
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full px-4 py-3 text-slate-900 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium placeholder-slate-400 focus:border-[#162B64] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#162B64]/15 transition-all"
                                placeholder="name@example.com"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between pl-0.5">
                                <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                                    Password
                                </label>
                                <button
                                    type="button"
                                    onClick={openForgotModal}
                                    className="text-xs font-bold text-[#162B64] hover:underline cursor-pointer"
                                >
                                    Forgot Password?
                                </button>
                            </div>
                            <div className="relative">
                                <input
                                    type={showPassword ? "text" : "password"}
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full px-4 py-3 text-slate-900 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium placeholder-slate-400 focus:border-[#162B64] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#162B64]/15 transition-all pr-11"
                                    placeholder="Enter your password"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
                                >
                                    {showPassword ? (
                                        <EyeOff className="h-5 w-5" />
                                    ) : (
                                        <Eye className="h-5 w-5" />
                                    )}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full cursor-pointer py-3.5 mt-2 bg-[#162B64] hover:bg-[#162B64]/90 text-white rounded-xl font-bold text-sm tracking-wide transition-all shadow-md active:scale-[0.99] flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="animate-spin h-5 w-5 text-white" />
                                    <span>Signing In...</span>
                                </>
                            ) : (
                                "Sign In"
                            )}
                        </button>
                    </form>

                    <p className="text-center mt-6 text-xs sm:text-sm text-slate-500 font-medium">
                        Don't have an account?{" "}
                        <Link href="/auth/register" className="text-[#162B64] hover:underline font-bold">
                            Create one
                        </Link>
                    </p>
                </CardContent>
            </Card>

            {/* Forgot Password Modal */}
            {showForgotModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in duration-200">
                    <div className="w-full max-w-md rounded-2xl sm:rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-slate-200 relative">
                        <button
                            type="button"
                            onClick={() => setShowForgotModal(false)}
                            className="absolute right-5 top-5 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                        >
                            <X className="h-5 w-5" />
                        </button>

                        <div className="text-center mb-6">
                            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#162B64] flex items-center justify-center mx-auto mb-3 shadow-xs">
                                <KeyRound className="h-6 w-6" />
                            </div>
                            <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                                Reset Password
                            </h3>
                            <p className="text-xs sm:text-sm text-slate-500 mt-1 font-medium">
                                Enter your account email to receive a password reset link.
                            </p>
                        </div>

                        {forgotMessage ? (
                            <div className="space-y-4">
                                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-3 text-emerald-900">
                                    <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                                    <p className="text-xs sm:text-sm font-medium leading-relaxed">
                                        {forgotMessage}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowForgotModal(false)}
                                    className="w-full py-3 rounded-xl bg-[#162B64] hover:bg-[#162B64]/90 text-white font-bold text-xs sm:text-sm transition-all shadow-sm cursor-pointer"
                                >
                                    Back to Sign In
                                </button>
                            </div>
                        ) : (
                            <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
                                {forgotError && (
                                    <div className="p-3 text-xs sm:text-sm font-semibold text-red-600 bg-red-50 rounded-xl border border-red-100">
                                        {forgotError}
                                    </div>
                                )}

                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold uppercase tracking-wider text-slate-700 pl-0.5">
                                        Email Address
                                    </label>
                                    <div className="relative">
                                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
                                        <input
                                            type="email"
                                            required
                                            value={forgotEmail}
                                            onChange={(e) => setForgotEmail(e.target.value)}
                                            className="w-full pl-11 pr-4 py-3 text-slate-900 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium placeholder-slate-400 focus:border-[#162B64] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#162B64]/15 transition-all"
                                            placeholder="you@example.com"
                                            autoFocus
                                        />
                                    </div>
                                </div>

                                <div className="flex gap-3 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setShowForgotModal(false)}
                                        className="flex-1 py-3 rounded-xl border border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm transition-all cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={forgotLoading}
                                        className="flex-1 py-3 rounded-xl bg-[#162B64] hover:bg-[#162B64]/90 text-white font-bold text-xs sm:text-sm transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
                                    >
                                        {forgotLoading ? (
                                            <>
                                                <Loader2 className="animate-spin h-4 w-4 text-white" />
                                                <span>Sending...</span>
                                            </>
                                        ) : (
                                            "Send Reset Link"
                                        )}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
