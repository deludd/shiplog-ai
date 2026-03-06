import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Sparkles, ArrowRight } from "lucide-react";

export function Hero() {
  return (
    <section className="relative overflow-hidden px-4 pb-24 pt-20 text-center md:pb-32 md:pt-28">
      {/* Gradient background */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-0 h-[600px] w-[800px] -translate-x-1/2 rounded-full bg-violet-600/20 blur-[120px]" />
      </div>

      <div className="mx-auto max-w-4xl space-y-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-4 py-1.5 text-sm text-violet-300">
          <Sparkles className="h-3.5 w-3.5" />
          AI-powered changelog generation
        </div>

        <h1 className="text-4xl font-extrabold tracking-tight text-white md:text-6xl lg:text-7xl">
          Ship faster.{" "}
          <span className="bg-gradient-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent">
            Communicate better.
          </span>
        </h1>

        <p className="mx-auto max-w-2xl text-lg text-zinc-400 md:text-xl">
          Connect your GitHub, GitLab, or Azure DevOps repo. ShipLog AI reads your
          commits and PRs, then generates beautiful, user-friendly changelogs
          your customers will actually read.
        </p>

        <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
          <Link href="/login">
            <Button size="lg" className="gap-2 bg-violet-600 hover:bg-violet-700">
              Get started free
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="#how-it-works">
            <Button size="lg" variant="outline" className="border-zinc-700 text-zinc-300 hover:bg-zinc-800">
              See how it works
            </Button>
          </Link>
        </div>

        <p className="text-sm text-zinc-500">
          Free plan available · No credit card required
        </p>
      </div>
    </section>
  );
}
