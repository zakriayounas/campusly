"use client";

import { useActionState } from "react";
import Link from "next/link";
import { ArrowLeft, LoaderCircle, LockKeyhole } from "lucide-react";
import { signIn, type ActionState } from "@/app/actions";

const initialState: ActionState = {};

export function AdminLoginForm() {
  const [state, action, pending] = useActionState(signIn, initialState);
  return (
    <form action={action} className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
      <span className="grid size-12 place-items-center rounded-2xl bg-indigo-100 text-indigo-700"><LockKeyhole size={23} /></span>
      <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-slate-950">Welcome back</h1>
      <p className="mt-2 text-sm leading-6 text-slate-600">Sign in with your administrator or team member account to manage assigned requests.</p>
      <label className="mt-6 block text-sm font-bold text-slate-800">Email
        <input className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-3.5 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100" type="email" name="email" autoComplete="username" required />
      </label>
      <label className="mt-4 block text-sm font-bold text-slate-800">Password
        <input className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-3.5 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100" type="password" name="password" autoComplete="current-password" required />
      </label>
      {state.error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{state.error}</p>}
      <button disabled={pending} className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-700 text-sm font-bold text-white hover:bg-indigo-800 disabled:opacity-60">
        {pending && <LoaderCircle size={17} className="animate-spin" />} {pending ? "Signing in…" : "Sign in"}
      </button>
      <Link href="/" className="mt-5 inline-flex w-full items-center justify-center gap-2 text-sm font-semibold text-slate-500 hover:text-indigo-700"><ArrowLeft size={15} /> Return to the website</Link>
    </form>
  );
}
