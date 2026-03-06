import Link from "next/link";
import { Separator } from "@/components/ui/separator";

export function Footer() {
  return (
    <footer className="border-t border-zinc-800 px-4 py-8">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            ShipLog AI
          </div>
          <nav className="flex gap-6 text-sm text-zinc-500">
            <Link href="#how-it-works" className="hover:text-zinc-300">
              How it works
            </Link>
            <Link href="#pricing" className="hover:text-zinc-300">
              Pricing
            </Link>
            <Link href="#faq" className="hover:text-zinc-300">
              FAQ
            </Link>
            <Link href="/login" className="hover:text-zinc-300">
              Sign in
            </Link>
          </nav>
        </div>
        <Separator className="my-6 bg-zinc-800" />
        <p className="text-center text-xs text-zinc-600">
          &copy; {new Date().getFullYear()} ShipLog AI. Built with{" "}
          <a href="https://nextjs.org" className="underline underline-offset-2">
            Next.js
          </a>{" "}
          and{" "}
          <a href="https://supabase.com" className="underline underline-offset-2">
            Supabase
          </a>
          .
        </p>
      </div>
    </footer>
  );
}
