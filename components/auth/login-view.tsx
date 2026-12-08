"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, type FieldErrors } from "react-hook-form";
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  User,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { BRAND_LOGO_SRC } from "@/components/brand/everykadai-logo";
import { getDefaultPermittedRoute } from "@/features/permissions/permission-utils";
import { getDefaultRedirectForUser, useAuthStore } from "@/stores/auth.store";
import { zodResolver } from "@/lib/zod-resolver";
import {
  loginSchema,
  type LoginFormData,
} from "@/lib/validations/auth.schema";
import { cn } from "@/lib/utils";

const IS_DEV_ENV = process.env.NODE_ENV !== "production";

const getFieldClassName = (hasError: boolean, rightPaddingClass: string) =>
  cn(
    "h-12 rounded-lg border-[#E2DFD9] bg-white pl-10 text-sm font-medium text-[#1C2024] placeholder:text-slate-400 shadow-none transition-[color,border-color,box-shadow] duration-150 hover:border-[#CFCAC2] focus:border-[#A11D20] focus:ring-2 focus:ring-[#A11D20]/15 focus-visible:border-[#A11D20] focus-visible:ring-2 focus-visible:ring-[#A11D20]/15 motion-reduce:transition-none dark:border-[#30363E] dark:bg-[#141619] dark:text-slate-100 dark:placeholder:text-slate-500 dark:hover:border-[#404854] dark:focus:border-[#EF4444] dark:focus:ring-[#EF4444]/20 dark:focus-visible:border-[#EF4444] dark:focus-visible:ring-[#EF4444]/20",
    rightPaddingClass,
    hasError &&
      "border-red-500 focus:border-red-500 focus:ring-red-500/20 focus-visible:border-red-500 focus-visible:ring-red-500/20 dark:border-red-500/80"
  );

export function LoginView() {
  const router = useRouter();
  const { loaded, loadUser, login, revocationNotice, clearRevocationNotice } =
    useAuthStore();
  const [showPassword, setShowPassword] = useState(false);
  const [pendingLogin, setPendingLogin] = useState<LoginFormData | null>(null);
  const [authError, setAuthError] = useState("");
  const isLoading = pendingLogin !== null;
  const displayedAuthError = authError || revocationNotice || "";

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

  useEffect(() => {
    if (!pendingLogin) return;
    let cancelled = false;

    const timer = setTimeout(async () => {
      const result = await login(
        pendingLogin.username,
        pendingLogin.password,
        pendingLogin.rememberMe
      );
      if (cancelled) return;
      setPendingLogin(null);

      if (result.success) {
        toast.success(result.message);
        const loggedUser = result.user ?? null;
        const target =
          loggedUser?.accountType === "super_admin"
            ? "/super-admin"
            : getDefaultPermittedRoute(loggedUser) ??
              result.redirectTo ??
              getDefaultRedirectForUser(loggedUser);
        router.push(target);
      } else {
        setAuthError(result.message);
        toast.error(result.message);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [pendingLogin, login, router]);

  const onFormSubmit = (data: LoginFormData) => {
    if (isLoading) return;
    setAuthError("");
    clearRevocationNotice();
    setPendingLogin(data);
  };

  const onInvalid = (formErrors: FieldErrors<LoginFormData>) => {
    const firstKey = Object.keys(formErrors)[0] as keyof LoginFormData;
    const message =
      formErrors[firstKey]?.message || "Please enter username and password.";
    setAuthError(message);
    toast.error(message);
  };

  const handleContactAdmin = () => {
    if (IS_DEV_ENV) {
      toast.info("Contact Admin", {
        description:
          "For local development testing, use the demo credentials noted below the Sign In button.",
      });
    } else {
      toast.info("Contact Admin", {
        description:
          "Please contact your restaurant administrator or counter manager for access assistance.",
      });
    }
  };

  return (
    <div className="flex min-h-dvh w-full flex-col bg-[#F8F6F2] text-[#1C2024] md:flex-row dark:bg-[#141619] dark:text-slate-100">
      {/* Mobile Compact Restaurant Banner (< md) */}
      <div className="relative flex min-h-[120px] w-full shrink-0 flex-col justify-between gap-4 overflow-hidden bg-[#1C2024] px-4 py-4 sm:min-h-[136px] sm:px-6 md:hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-[55%_center] bg-no-repeat"
          style={{ backgroundImage: "url('/images/Bg.webp')" }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#1C2024]/85 via-[#1C2024]/30 to-[#1C2024]/30"
        />

        <div className="relative z-10 flex justify-end">
          <ThemeToggle className="border-[#E6E3DD]/40 bg-white/95 shadow-xs dark:border-white/15 dark:bg-[#1C2024]/95" />
        </div>

        <div className="relative z-10 flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/20 bg-white keep-white p-1 shadow-xs">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={BRAND_LOGO_SRC}
              alt="EveryKadai Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1 text-sm font-extrabold tracking-tight leading-none">
              <span className="text-white">EVERY</span>
              <span className="text-[#F87171]">KADAI</span>
            </div>
            <p className="mt-0.5 truncate text-[11px] font-medium text-slate-200">
              Restaurant Billing &amp; POS
            </p>
          </div>
        </div>
      </div>

      {/* Left Restaurant Visual Panel (Tablet & Desktop) */}
      <aside
        aria-label="EveryKadai Restaurant Workspace"
        className="animate-panel-enter relative hidden shrink-0 flex-col justify-between overflow-hidden bg-[#1C2024] md:flex md:w-[44%] lg:w-[45%] xl:w-[46%]"
      >
        {/* Full-Height Restaurant Photography */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-[55%_center] bg-no-repeat"
          style={{ backgroundImage: "url('/images/Bg.webp')" }}
        />

        {/* Subtle Bottom Gradient Only Where Editorial Copy Appears */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-52 bg-gradient-to-t from-[#1C2024]/85 via-[#1C2024]/42 to-transparent"
        />

        {/* Top-Left Brand Mark */}
        <div className="relative z-10 flex items-center gap-3 px-7 pt-7 lg:px-10 lg:pt-9">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/20 bg-white keep-white p-1.5 shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={BRAND_LOGO_SRC}
              alt="EveryKadai Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="flex items-center gap-1 text-[17px] font-extrabold tracking-tight leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
            <span className="text-white">EVERY</span>
            <span className="text-[#F87171]">KADAI</span>
          </div>
        </div>

        {/* Bottom-Left Compact Platform Message */}
        <div className="relative z-10 max-w-md px-7 pb-7 lg:px-10 lg:pb-9">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FCA5A5]">
            RESTAURANT BILLING &amp; POS
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-white leading-[1.22] lg:text-[27px]">
            Every Shop. One Smart Platform.
          </h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-slate-200/95">
            Manage billing, menu items, payments, and daily restaurant operations
            from one workspace.
          </p>
        </div>
      </aside>

      {/* Right Login Workspace */}
      <main className="flex min-w-0 flex-1 flex-col justify-between bg-[#F8F6F2] px-4 py-5 transition-colors duration-200 motion-reduce:transition-none sm:px-8 sm:py-6 lg:px-10 dark:bg-[#141619]">
        {/* Top-Right Compact Theme Controls (Desktop & Tablet) */}
        <div className="hidden items-center justify-end md:flex">
          <ThemeToggle className="border-[#E6E3DD] bg-white shadow-2xs dark:border-[#2C323B] dark:bg-[#1C2024]" />
        </div>

        {/* Centered Login Container (380px-420px target width) */}
        <div className="animate-dashboard-enter mx-auto my-auto w-full max-w-[404px] py-3 sm:py-4">
          <div className="rounded-xl border border-[#E6E3DD] bg-white p-6 shadow-[0_8px_24px_-6px_rgba(28,32,36,0.07),0_2px_6px_-2px_rgba(28,32,36,0.04)] transition-colors duration-200 motion-reduce:transition-none sm:p-7 dark:border-[#2B3038] dark:bg-[#1C2024] dark:shadow-[0_16px_36px_-12px_rgba(0,0,0,0.45)]">
            {/* Form Heading */}
            <div className="space-y-1">
              <h1 className="text-[22px] font-bold tracking-tight text-[#1C2024] sm:text-2xl dark:text-white">
                Welcome Back
              </h1>
              <p className="text-[13.5px] text-[#68717D] dark:text-slate-400">
                Sign in to your restaurant workspace
              </p>
            </div>

            {/* Validation / Authentication Alert */}
            {displayedAuthError && (
              <div
                role="alert"
                aria-live="polite"
                className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/35 dark:text-red-300"
              >
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                <span>{displayedAuthError}</span>
              </div>
            )}

            <form
              onSubmit={handleSubmit(onFormSubmit, onInvalid)}
              className="mt-6 space-y-4"
              noValidate
            >
              {/* Username or Mobile */}
              <div className="space-y-1.5">
                <label
                  htmlFor="login-username"
                  className="flex items-center gap-1 text-xs font-semibold text-[#1C2024] dark:text-slate-200"
                >
                  <span>Username or Mobile</span>
                  <span className="font-bold text-[#A11D20] dark:text-red-400">
                    *
                  </span>
                </label>

                <div className="group relative">
                  <User
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition-colors duration-150 group-focus-within:text-[#A11D20] motion-reduce:transition-none dark:text-slate-500 dark:group-focus-within:text-red-400"
                  />
                  <Input
                    id="login-username"
                    type="text"
                    autoComplete="username"
                    placeholder="Enter username or mobile"
                    aria-invalid={errors.username ? true : undefined}
                    aria-describedby={
                      errors.username ? "login-username-error" : undefined
                    }
                    {...register("username")}
                    className={getFieldClassName(
                      Boolean(errors.username),
                      "pr-4"
                    )}
                  />
                </div>

                {errors.username && (
                  <p
                    id="login-username-error"
                    className="flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400"
                  >
                    <AlertCircle size={12} className="shrink-0" />
                    <span>{errors.username.message}</span>
                  </p>
                )}
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="flex items-center gap-1 text-xs font-semibold text-[#1C2024] dark:text-slate-200"
                >
                  <span>Password</span>
                  <span className="font-bold text-[#A11D20] dark:text-red-400">
                    *
                  </span>
                </label>

                <div className="group relative">
                  <Lock
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition-colors duration-150 group-focus-within:text-[#A11D20] motion-reduce:transition-none dark:text-slate-500 dark:group-focus-within:text-red-400"
                  />
                  <Input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    aria-invalid={errors.password ? true : undefined}
                    aria-describedby={
                      errors.password ? "login-password-error" : undefined
                    }
                    {...register("password")}
                    className={getFieldClassName(
                      Boolean(errors.password),
                      "pr-12"
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    aria-pressed={showPassword}
                    className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors duration-150 hover:bg-[#F8F6F2] hover:text-[#1C2024] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] motion-reduce:transition-none dark:text-slate-400 dark:hover:bg-[#252A30] dark:hover:text-white"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>

                {errors.password && (
                  <p
                    id="login-password-error"
                    className="flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400"
                  >
                    <AlertCircle size={12} className="shrink-0" />
                    <span>{errors.password.message}</span>
                  </p>
                )}
              </div>

              {/* Remember Me & Contact Admin */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs">
                <label
                  htmlFor="login-remember-me"
                  className="inline-flex cursor-pointer items-center gap-2 select-none text-[#68717D] dark:text-slate-300"
                >
                  <input
                    id="login-remember-me"
                    type="checkbox"
                    {...register("rememberMe")}
                    className="size-4 cursor-pointer rounded border-[#CFCAC2] accent-[#A11D20] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] focus-visible:ring-offset-1 dark:border-slate-600 dark:bg-[#141619] dark:focus-visible:ring-offset-[#1C2024]"
                  />
                  <span className="font-medium">Remember me</span>
                </label>

                <button
                  type="button"
                  onClick={handleContactAdmin}
                  className="cursor-pointer rounded-xs font-semibold text-[#A11D20] transition-colors duration-150 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] motion-reduce:transition-none dark:text-red-400"
                >
                  Contact Admin
                </button>
              </div>

              {/* Primary Sign In Action */}
              <div className="pt-1.5">
                <Button
                  type="submit"
                  disabled={isLoading}
                  className="h-12 w-full gap-2 rounded-lg bg-[#A11D20] text-sm font-semibold text-white shadow-xs transition-colors duration-150 hover:bg-[#821518] active:bg-[#701114] disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-[#A11D20] focus-visible:ring-offset-2 motion-reduce:transition-none dark:bg-[#B91C1C] dark:hover:bg-[#DC2626] dark:active:bg-[#991B1B] dark:focus-visible:ring-offset-[#1C2024]"
                >
                  {isLoading ? (
                    <>
                      <Loader2
                        size={16}
                        className="animate-spin motion-reduce:animate-none"
                      />
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <>
                      <LogIn size={16} />
                      <span>Sign In</span>
                    </>
                  )}
                </Button>
              </div>
            </form>

            {/* Discreet Development-Only Credentials Row */}
            {IS_DEV_ENV && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#ECE9E3] pt-3.5 text-xs text-[#68717D] dark:border-[#2A3038] dark:text-slate-400">
                <span>Demo login (dev only)</span>
                <span className="financial-value font-medium text-[#1C2024] dark:text-slate-200">
                  admin{" "}
                  <span className="text-[#68717D] dark:text-slate-500">/</span>{" "}
                  demo123
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Footer Attribution */}
        <footer className="pt-3 text-center text-xs text-[#68717D] dark:text-slate-400">
          Developed by{" "}
          <span className="font-semibold text-[#A11D20] dark:text-red-400">
            Code Blaza Technology
          </span>
        </footer>
      </main>
    </div>
  );
}
