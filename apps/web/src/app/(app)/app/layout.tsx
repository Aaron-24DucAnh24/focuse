import { Eye, EyeOff, LogOut } from "lucide-react";
import Link from "next/link";
import { signOut } from "@/app/(auth)/actions";
import { Nav } from "@/components/nav";
import { toggleHideAmounts } from "@/features/settings/actions";
import { getContext } from "@/features/settings/queries";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, settings } = await getContext();
  return (
    <div className={settings.hideAmounts ? "hide-amounts" : undefined}>
      <header className="sticky top-0 z-10 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          <Link href="/app" className="font-display text-xl font-bold">
            focuse<span className="text-accent">.</span>
          </Link>
          <div className="order-3 w-full min-w-0 sm:order-none sm:w-auto sm:flex-1">
            <Nav />
          </div>
          <div className="ml-auto flex items-center gap-1">
            <form action={toggleHideAmounts}>
              <button
                type="submit"
                className="btn btn-ghost btn-sm"
                aria-pressed={settings.hideAmounts}
                title={settings.hideAmounts ? "Show money amounts" : "Hide money amounts"}
              >
                {settings.hideAmounts ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
                <span className="hidden md:inline">{settings.hideAmounts ? "Amounts hidden" : "Hide amounts"}</span>
              </button>
            </form>
            <span className="hidden px-2 text-sm text-muted lg:inline">{user.name}</span>
            <form action={signOut}>
              <button type="submit" className="btn btn-ghost btn-sm" title="Sign out">
                <LogOut size={16} aria-hidden />
                <span className="sr-only">Sign out</span>
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
