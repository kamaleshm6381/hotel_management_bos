"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { User, Lock, Eye, EyeOff, AlertCircle } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { useAuthStore } from "@/stores/auth.store";
import { zodResolver } from "@/lib/zod-resolver";
import { loginSchema, type LoginFormData } from "@/lib/validations/auth.schema";

export function LoginView() {
  const router = useRouter();
  const { loaded, loadUser, login } = useAuthStore();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "admin",
      password: "",
      rememberMe: true,
    },
    mode: "onTouched",
  });

  useEffect(() => {
    if (!loaded) {
      loadUser();
    }
  }, [loaded, loadUser]);

  const onFormSubmit = (data: LoginFormData) => {
    setIsLoading(true);

    setTimeout(() => {
      const result = login(data.username, data.password);
      setIsLoading(false);

      if (result.success) {
        toast.success(result.message);
        router.push("/");
      } else {
        toast.error(result.message);
      }
    }, 350);
  };

  const onInvalid = (formErrors: any) => {
    const firstKey = Object.keys(formErrors)[0];
    const message = formErrors[firstKey]?.message || "Please enter username and password.";
    toast.error(message);
  };

  return (
    <div className="relative flex min-h-[100dvh] w-full items-center justify-center bg-white dark:bg-zinc-950 p-4 py-8 sm:p-6 transition-colors duration-200">
      {/* Top Right Theme Selector */}
      <div className="absolute right-4 top-4 z-10">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-[420px] my-auto">
        {/* Centered Login Card */}
        <div className="w-full rounded-2xl border border-orange-100/80 bg-white p-7 shadow-[0_16px_36px_-10px_rgba(255,122,0,0.14),0_8px_20px_-6px_rgba(230,0,76,0.08)] transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-orange-200 hover:shadow-[0_26px_52px_-12px_rgba(255,122,0,0.22),0_14px_26px_-8px_rgba(230,0,76,0.14)] sm:p-9 animate-in fade-in slide-in-from-bottom-3 duration-500 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700">
          {/* Header & Logo */}
          <div className="text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center transition-transform duration-300 hover:scale-105">
              <img
                src="/images/WhatsApp%20Image%202026-10-28%20at%202.21.10%20PM.jpeg"
                alt="EveryKadai Brand Logo"
                className="h-full w-full object-contain"
              />
            </div>

            <h1 className="mt-3 text-xl font-bold tracking-tight text-gray-900 sm:text-2xl dark:text-white">
              Welcome Back
            </h1>

            <p className="mt-1 text-xs text-gray-500 dark:text-zinc-400">
              Sign in to your{" "}
              <span className="font-black text-[#0B1B3D] dark:text-white">EVERY</span>
              <span className="font-black text-[#E6004C]">KADAI</span> account
            </p>

            <p className="mt-0.5 text-[11px] font-medium text-gray-400 dark:text-zinc-500">
              Every Shop. One Smart Platform.
            </p>
          </div>

          {/* Login Form with Zod Validation */}
          <form onSubmit={handleSubmit(onFormSubmit, onInvalid)} className="mt-6 space-y-4" noValidate>
            {/* Username or Mobile Input */}
            <div className="space-y-1.5">
              <label
                htmlFor="login-username"
                className="text-xs font-semibold text-gray-700 dark:text-zinc-300 flex items-center gap-1"
              >
                <span>Username or Mobile</span>
                <span className="text-red-500 font-bold">*</span>
              </label>
              <div className="relative">
                <User
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-zinc-500"
                />
                <Input
                  id="login-username"
                  type="text"
                  autoFocus
                  autoComplete="username"
                  placeholder="admin"
                  {...register("username")}
                  className={`h-10 rounded-lg bg-white pl-9 text-xs font-medium dark:bg-zinc-800 dark:text-zinc-100 ${
                    errors.username
                      ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-1 focus-visible:ring-red-500 dark:border-red-500"
                      : "border-gray-200 focus-visible:border-[#FF7A00] focus-visible:ring-1 focus-visible:ring-[#FF7A00] dark:border-zinc-700"
                  }`}
                />
              </div>
              {errors.username && (
                <p className="flex items-center gap-1 text-[11px] font-medium text-red-600 dark:text-rose-400 animate-in fade-in-50">
                  <AlertCircle size={12} className="shrink-0" />
                  {errors.username.message}
                </p>
              )}
            </div>

            {/* Password Input */}
            <div className="space-y-1.5">
              <label
                htmlFor="login-password"
                className="text-xs font-semibold text-gray-700 dark:text-zinc-300 flex items-center gap-1"
              >
                <span>Password</span>
                <span className="text-red-500 font-bold">*</span>
              </label>
              <div className="relative">
                <Lock
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-zinc-500"
                />
                <Input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  {...register("password")}
                  className={`h-10 rounded-lg bg-white pl-9 pr-9 text-xs font-medium dark:bg-zinc-800 dark:text-zinc-100 ${
                    errors.password
                      ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-1 focus-visible:ring-red-500 dark:border-red-500"
                      : "border-gray-200 focus-visible:border-[#FF7A00] focus-visible:ring-1 focus-visible:ring-[#FF7A00] dark:border-zinc-700"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 transition-colors hover:text-gray-700 focus:outline-none dark:text-zinc-400 dark:hover:text-white"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {errors.password && (
                <p className="flex items-center gap-1 text-[11px] font-medium text-red-600 dark:text-rose-400 animate-in fade-in-50">
                  <AlertCircle size={12} className="shrink-0" />
                  {errors.password.message}
                </p>
              )}
            </div>

            {/* Remember me & Contact Admin Row */}
            <div className="flex items-center justify-between text-xs pt-0.5">
              <label className="flex items-center gap-1.5 cursor-pointer text-gray-600 select-none dark:text-zinc-400">
                <input
                  type="checkbox"
                  {...register("rememberMe")}
                  className="size-3.5 rounded border-gray-300 text-[#FF7A00] focus:ring-[#FF7A00]"
                />
                <span>Remember me</span>
              </label>

              <button
                type="button"
                onClick={() =>
                  toast.info("Contact Admin", {
                    description: "Default demo credentials are admin / demo123",
                  })
                }
                className="font-medium text-[#FF7A00] hover:text-[#E66E00] hover:underline"
              >
                Contact Admin
              </button>
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <Button
                type="submit"
                disabled={isLoading}
                className="h-10 w-full rounded-lg bg-gradient-to-r from-[#FF7A00] to-[#EA580C] hover:from-[#E66E00] hover:to-[#D44D06] text-sm font-bold text-white shadow-md shadow-orange-500/20 transition-all active:scale-[0.99] disabled:opacity-70"
              >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <span className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Signing in...
                  </span>
                ) : (
                  "Sign In"
                )}
              </Button>
            </div>
          </form>

          {/* Demo Credentials helper */}
          <p className="mt-4 text-center text-xs text-gray-400 dark:text-zinc-500">
            Demo Credentials: <span className="font-semibold text-gray-600 dark:text-zinc-300">admin</span> / <span className="font-semibold text-gray-600 dark:text-zinc-300">demo123</span>
          </p>
        </div>

        {/* Footer reference */}
        <p className="mt-6 text-center text-xs text-gray-500 dark:text-zinc-400">
          Developed by{" "}
          <span className="font-semibold text-[#FF7A00]">
            Code Blaza Technology
          </span>
        </p>
      </div>
    </div>
  );
}
