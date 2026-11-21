"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Loader2, Eye, EyeOff, ArrowLeft, UserPlus } from "lucide-react";
import { signIn } from "next-auth/react";
import { toast } from "react-toastify";

export default function RegisterPage() {
    const router = useRouter();
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        phone: "",
        password: "",
    });
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const res = await fetch("/api/auth/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(formData),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.message || "Something went wrong");
            }

            const email = formData?.email;
            const password = formData?.password;
            if (!email || !password) {
                toast.error("Something went wrong: missing email and password");
                return;
            }

            const Loginres = await signIn("credentials", {
                email: email.trim(),
                password,
                redirect: false,
            });

            if (Loginres?.error) {
                setError(Loginres.error === "CredentialsSignin" ? "Invalid email or password" : Loginres.error);
                setLoading(false);
            } else if (Loginres?.ok) {
                window.location.replace("/dashboard");
            } else {
                setLoading(false);
            }
        } catch (err: any) {
            setError(err.message);
            setLoading(false);
        }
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
                        <UserPlus className="h-6 w-6" />
                    </div>
                    <CardTitle className="text-2xl sm:text-3xl text-slate-900 font-black tracking-tight">
                        Create Account
                    </CardTitle>
                    <p className="text-slate-500 text-xs sm:text-sm mt-1.5 font-medium">
                        Join us to buy bundles and track your orders
                    </p>
                </CardHeader>

                <CardContent className="pt-2">
                    <form onSubmit={handleSubmit} className="space-y-4">
                        {error && (
                            <div className="p-3.5 text-xs sm:text-sm font-semibold text-red-600 bg-red-50 rounded-xl border border-red-100 w-full text-center">
                                {error}
                            </div>
                        )}

                        <div className="space-y-1.5">
                            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 pl-0.5">
                                Full Name
                            </label>
                            <input
                                name="name"
                                type="text"
                                required
                                value={formData.name}
                                onChange={handleChange}
                                className="w-full px-4 py-3 text-slate-900 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium placeholder-slate-400 focus:border-[#162B64] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#162B64]/15 transition-all"
                                placeholder="Your Name"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 pl-0.5">
                                Email Address
                            </label>
                            <input
                                name="email"
                                type="email"
                                required
                                value={formData.email}
                                onChange={handleChange}
                                className="w-full px-4 py-3 text-slate-900 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium placeholder-slate-400 focus:border-[#162B64] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#162B64]/15 transition-all"
                                placeholder="name@example.com"
                            />
                        </div> 

                        <div className="space-y-1.5">
                            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 pl-0.5">
                                Phone Number
                            </label>
                            <input
                                name="phone"
                                type="tel"
                                required
                                value={formData.phone}
                                onChange={handleChange}
                                className="w-full px-4 py-3 text-slate-900 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium placeholder-slate-400 focus:border-[#162B64] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#162B64]/15 transition-all"
                                placeholder="024XXXXXXX"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 pl-0.5">
                                Password
                            </label>
                            <div className="relative">
                                <input
                                    name="password"
                                    type={showPassword ? "text" : "password"}
                                    required
                                    value={formData.password}
                                    onChange={handleChange}
                                    className="w-full px-4 py-3 text-slate-900 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium placeholder-slate-400 focus:border-[#162B64] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#162B64]/15 transition-all pr-11"
                                    placeholder="Create a strong password"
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
                                    <span>Creating Account...</span>
                                </>
                            ) : (
                                "Create Account"
                            )}
                        </button>
                    </form>

                    <p className="text-center mt-6 text-xs sm:text-sm text-slate-500 font-medium">
                        Already have an account?{" "}
                        <Link href="/auth/login" className="text-[#162B64] hover:underline font-bold">
                            Sign In
                        </Link>
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}
