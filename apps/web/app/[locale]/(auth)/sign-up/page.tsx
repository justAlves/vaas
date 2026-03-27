"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";

const signUpSchema = z
  .object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.email(),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type SignUpInput = z.infer<typeof signUpSchema>;

export default function SignUpPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
  });

  const onSubmit = async (data: SignUpInput) => {
    setServerError(null);
    await authClient.signUp.email(
      { name: data.name, email: data.email, password: data.password },
      {
        onSuccess: () => router.push("/dashboard"),
        onError: (ctx) => setServerError(ctx.error.message),
      }
    );
  };

  const isSubmitting = form.formState.isSubmitting;

  return (
    <div className="min-h-screen flex bg-base-100">
      {/* Left — form panel */}
      <div className="flex flex-col w-full lg:w-[480px] xl:w-[520px] shrink-0 px-10 py-10">
        {/* Logo */}
        <div className="mb-12">
          <span className="font-mono font-bold tracking-[0.25em] text-sm uppercase text-primary">
            StreamVault
          </span>
        </div>

        {/* Form content */}
        <div className="flex-1 flex flex-col justify-center max-w-[360px]">
          <h1 className="text-3xl font-bold text-base-content mb-1">
            Join the Vault
          </h1>
          <p className="text-base-content/40 text-sm mb-8">
            Create your developer account and start streaming.
          </p>

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <fieldset className="fieldset gap-1">
              <legend className="fieldset-legend font-mono text-[10px] tracking-widest uppercase text-base-content/40">
                Full Name
              </legend>
              <input
                {...form.register("name")}
                type="text"
                placeholder="Ada Lovelace"
                autoComplete="name"
                className={`input w-full bg-base-200 border-base-300 focus:border-primary focus:outline-none text-sm ${
                  form.formState.errors.name ? "input-error" : ""
                }`}
              />
              {form.formState.errors.name && (
                <p className="fieldset-label text-error text-xs">
                  {form.formState.errors.name.message}
                </p>
              )}
            </fieldset>

            <fieldset className="fieldset gap-1">
              <legend className="fieldset-legend font-mono text-[10px] tracking-widest uppercase text-base-content/40">
                Email Address
              </legend>
              <input
                {...form.register("email")}
                type="email"
                placeholder="dev@streamvault.io"
                autoComplete="email"
                className={`input w-full bg-base-200 border-base-300 focus:border-primary focus:outline-none text-sm ${
                  form.formState.errors.email ? "input-error" : ""
                }`}
              />
              {form.formState.errors.email && (
                <p className="fieldset-label text-error text-xs">
                  {form.formState.errors.email.message}
                </p>
              )}
            </fieldset>

            <fieldset className="fieldset gap-1">
              <legend className="fieldset-legend font-mono text-[10px] tracking-widest uppercase text-base-content/40">
                Password
              </legend>
              <input
                {...form.register("password")}
                type="password"
                placeholder="••••••••"
                autoComplete="new-password"
                className={`input w-full bg-base-200 border-base-300 focus:border-primary focus:outline-none text-sm ${
                  form.formState.errors.password ? "input-error" : ""
                }`}
              />
              {form.formState.errors.password && (
                <p className="fieldset-label text-error text-xs">
                  {form.formState.errors.password.message}
                </p>
              )}
            </fieldset>

            <fieldset className="fieldset gap-1">
              <legend className="fieldset-legend font-mono text-[10px] tracking-widest uppercase text-base-content/40">
                Confirm Password
              </legend>
              <input
                {...form.register("confirmPassword")}
                type="password"
                placeholder="••••••••"
                autoComplete="new-password"
                className={`input w-full bg-base-200 border-base-300 focus:border-primary focus:outline-none text-sm ${
                  form.formState.errors.confirmPassword ? "input-error" : ""
                }`}
              />
              {form.formState.errors.confirmPassword && (
                <p className="fieldset-label text-error text-xs">
                  {form.formState.errors.confirmPassword.message}
                </p>
              )}
            </fieldset>

            {serverError && (
              <div role="alert" className="alert alert-error text-sm py-2">
                <span>{serverError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn btn-primary w-full font-mono text-xs tracking-widest uppercase"
            >
              {isSubmitting && <Loader2 size={13} className="animate-spin" />}
              Create Account
            </button>
          </form>

          <p className="mt-6 text-base-content/40 text-sm">
            Already have an account?{" "}
            <Link
              href="/login"
              className="text-primary hover:text-base-content transition-colors font-medium"
            >
              Sign In
            </Link>
          </p>
        </div>

        {/* Footer */}
        <div className="flex items-center gap-2 mt-8">
          <div className="w-1.5 h-1.5 rounded-full bg-primary" />
          <span className="font-mono text-[10px] tracking-widest uppercase text-base-content/20">
            Systems Nominal
          </span>
          <span className="font-mono text-[10px] text-base-content/10">|</span>
          <span className="font-mono text-[10px] tracking-widest uppercase text-base-content/20">
            API_V2.0
          </span>
        </div>
      </div>

      {/* Right — visual panel */}
      <div className="hidden lg:flex flex-1 relative overflow-hidden bg-base-200">
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              "linear-gradient(oklch(96% 0.28 120) 1px, transparent 1px), linear-gradient(90deg, oklch(96% 0.28 120) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-primary/[0.03] blur-3xl pointer-events-none" />

        <div className="absolute inset-0 flex items-center justify-center">
          <div className="relative w-64 h-64">
            <div className="absolute inset-0 rounded-full border border-primary/10" />
            <div className="absolute inset-4 rounded-full border border-base-300" />
            <div className="absolute inset-10 bg-base-100 border border-base-300 rounded-sm flex items-center justify-center">
              <div className="w-24 h-24 bg-base-200 border border-base-300 rounded-sm flex items-center justify-center">
                <div className="grid grid-cols-4 gap-0.5 p-2">
                  {Array.from({ length: 16 }).map((_, i) => (
                    <div
                      key={i}
                      className="w-2 h-2 bg-base-300 rounded-[1px]"
                      style={{ opacity: i % 3 === 0 ? 0.9 : 0.2 }}
                    />
                  ))}
                </div>
              </div>
            </div>
            {[0, 25, 50, 75].map((deg) => (
              <div
                key={deg}
                className="absolute inset-0 flex items-start justify-center"
                style={{ transform: `rotate(${deg}deg)` }}
              >
                <div className="w-px h-8 bg-linear-to-b from-primary/30 to-transparent" />
              </div>
            ))}
          </div>
        </div>

        <div className="absolute top-8 right-8 text-right space-y-1">
          <p className="font-mono text-[10px] text-primary/60 tracking-widest uppercase">
            Bandwidth: 96 Gb/s
          </p>
          <p className="font-mono text-[10px] text-base-content/20 tracking-widest uppercase">
            Latency: 0.8ms
          </p>
          <p className="font-mono text-[10px] text-base-content/20 tracking-widest uppercase">
            Encoder: HLS_ULTRA
          </p>
        </div>
        <div className="absolute bottom-8 right-8 space-y-1">
          <p className="font-mono text-[10px] text-primary/60 tracking-widest uppercase">
            Node: Active
          </p>
          <p className="font-mono text-[10px] text-base-content/20 tracking-widest uppercase">
            Streams: 512
          </p>
          <p className="font-mono text-[10px] text-base-content/20 tracking-widest uppercase">
            Pipeline: 1288
          </p>
        </div>

        <div
          className="absolute left-0 right-0 h-px bg-linear-to-r from-transparent via-primary/20 to-transparent"
          style={{ top: "35%", animation: "scanline 6s linear infinite" }}
        />
        <style>{`
          @keyframes scanline {
            0% { transform: translateY(-200px); opacity: 0; }
            10% { opacity: 1; }
            90% { opacity: 1; }
            100% { transform: translateY(600px); opacity: 0; }
          }
        `}</style>
      </div>
    </div>
  );
}
