import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getSession()) redirect("/app");
  return (
    <div className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="grid w-full max-w-sm gap-6">
        <Link href="/" className="font-display text-2xl font-bold">
          focuse<span className="text-accent">.</span>
        </Link>
        <div className="card grid gap-5 p-6">{children}</div>
      </div>
    </div>
  );
}
