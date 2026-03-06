import { GitBranch, Sparkles, Globe } from "lucide-react";

const steps = [
  {
    step: "01",
    icon: GitBranch,
    title: "Connect your repo",
    description:
      "Link your GitHub, GitLab, or Azure DevOps repository. We read commits and merged PRs — read-only access, no write permissions needed.",
  },
  {
    step: "02",
    icon: Sparkles,
    title: "AI writes your changelog",
    description:
      "Claude AI analyzes your code changes and turns cryptic commit messages into clear, user-friendly release notes. Automatically grouped into New, Improved, Fixed, and more.",
  },
  {
    step: "03",
    icon: Globe,
    title: "Publish & share",
    description:
      "Your changelog gets a beautiful hosted page. Embed a widget on your site, let users subscribe for updates, and keep your customers in the loop.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="border-t border-zinc-800 px-4 py-20">
      <div className="mx-auto max-w-5xl">
        <div className="mb-12 text-center">
          <h2 className="text-3xl font-bold text-white md:text-4xl">
            From commits to changelog in minutes
          </h2>
          <p className="mt-3 text-zinc-400">
            No more writing release notes manually. Let AI do the heavy lifting.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-3">
          {steps.map((step) => (
            <div key={step.step} className="relative">
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-600/20 text-violet-400">
                  <step.icon className="h-5 w-5" />
                </div>
                <span className="text-4xl font-black text-zinc-800">
                  {step.step}
                </span>
              </div>
              <h3 className="mb-2 text-lg font-semibold text-white">
                {step.title}
              </h3>
              <p className="text-zinc-400">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
