export default function Privacy() {
return (
<main className="container mx-auto max-w-3xl px-4 py-12">
<h1 className="text-3xl font-semibold">Privacy Policy</h1>
<p className="mt-4 text-slate-700 dark:text-slate-300">
We keep things minimal and privacy-first. We store short summaries to personalize replies and avoid keeping raw chat logs in v1. We do not sell data. Voice features use your browser’s built-in capabilities in v1.
</p>
<h2 className="mt-8 text-xl font-semibold">What we store</h2>
<ul className="mt-2 ml-6 list-disc text-slate-700 dark:text-slate-300">
<li>Profile: name, age band, primary stress category</li>
<li>Session summaries (brief notes only, not full chats)</li>
<li>Basic analytics (privacy-friendly; no cross-site tracking)</li>
</ul>
<h2 className="mt-8 text-xl font-semibold">Your controls</h2>
<ul className="mt-2 ml-6 list-disc text-slate-700 dark:text-slate-300">
<li>Delete profile & summaries anytime — email us or use in-app controls (coming soon).</li>
<li>Use guest mode by skipping onboarding (limited personalization).</li>
</ul>
<p className="mt-8 text-sm text-slate-500">Contact: privacy@YOUR_DOMAIN_HERE</p>
</main>
);
}