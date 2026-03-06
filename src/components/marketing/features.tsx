import {
  Zap,
  Lock,
  Code2,
  Bell,
  Palette,
  GitBranch,
} from "lucide-react";

const features = [
  {
    icon: GitBranch,
    title: "Multi-provider support",
    description:
      "GitHub, GitLab, and Azure DevOps. One tool for all your repos, regardless of where you host.",
  },
  {
    icon: Zap,
    title: "Auto-generate on push",
    description:
      "Set it and forget it. Enable webhooks and ShipLog AI generates a new draft every time you push.",
  },
  {
    icon: Palette,
    title: "Beautiful public pages",
    description:
      "Your changelog gets a hosted page with a vertical timeline, colored category badges, and your branding.",
  },
  {
    icon: Code2,
    title: "Embeddable widget",
    description:
      "One script tag adds a floating widget to your app showing latest updates. Shadow DOM, zero dependencies.",
  },
  {
    icon: Bell,
    title: "Email subscriptions",
    description:
      "Let your users subscribe to updates. Automatically notify them when you publish a new changelog.",
  },
  {
    icon: Lock,
    title: "Private & secure",
    description:
      "Read-only git access. RLS on every database row. Your code stays yours — we only read what you share.",
  },
];

export function Features() {
  return (
    <section className="border-t border-zinc-800 px-4 py-20">
      <div className="mx-auto max-w-5xl">
        <div className="mb-12 text-center">
          <h2 className="text-3xl font-bold text-white md:text-4xl">
            Everything you need to ship with clarity
          </h2>
          <p className="mt-3 text-zinc-400">
            Built for developers who want to communicate better with their users.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6"
            >
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-violet-600/20">
                <feature.icon className="h-5 w-5 text-violet-400" />
              </div>
              <h3 className="mb-2 font-semibold text-white">{feature.title}</h3>
              <p className="text-sm text-zinc-400">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
