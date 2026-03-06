const faqs = [
  {
    q: "Which git providers are supported?",
    a: "GitHub and Azure DevOps are fully supported. GitLab support is coming soon.",
  },
  {
    q: "Does ShipLog AI need write access to my repo?",
    a: "No. We only need read access to your repository to fetch commits and pull requests. We never write to your repo.",
  },
  {
    q: "Which AI model is used to generate changelogs?",
    a: "Free and Starter plans use Claude Haiku (fast, efficient). Pro plans use Claude Sonnet for higher-quality, more nuanced output.",
  },
  {
    q: "Can I edit the generated changelog before publishing?",
    a: "Yes. Every generated entry starts as a draft. You can edit the title, summary, and individual change items before publishing.",
  },
  {
    q: "What happens if I hit my free plan limit?",
    a: "The free plan allows 5 changelog entries per month. After that, you'll be prompted to upgrade. Existing entries remain accessible.",
  },
  {
    q: "Can I self-host ShipLog AI?",
    a: "ShipLog AI is currently offered as a SaaS product only. The codebase is designed for Vercel + Supabase deployment.",
  },
];

export function FAQ() {
  return (
    <section id="faq" className="border-t border-zinc-800 px-4 py-20">
      <div className="mx-auto max-w-3xl">
        <div className="mb-12 text-center">
          <h2 className="text-3xl font-bold text-white md:text-4xl">
            Frequently asked questions
          </h2>
        </div>

        <div className="divide-y divide-zinc-800">
          {faqs.map((faq) => (
            <div key={faq.q} className="py-6">
              <h3 className="mb-2 font-semibold text-white">{faq.q}</h3>
              <p className="text-zinc-400">{faq.a}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
