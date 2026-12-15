import {
  BrainCircuit,
  Clapperboard,
  Crown,
  Download,
  Languages,
  MessageCircle,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { ChatMock } from "@/components/marketing/chat-mock";
import { DocScroll } from "@/components/marketing/doc-scroll";
import { RedirectIfReady } from "@/components/marketing/redirect-if-ready";
import { Wordmark } from "@/components/ui/logo";
import { PLAY_STORE_URL, SUPPORT } from "@/lib/config";
import { PAID_PLANS, durationLabel } from "@/lib/plans";

const FEATURES = [
  { icon: BrainCircuit, title: "She remembers you", text: "Names, moods, little details from last week. Every chat picks up where the last one stopped." },
  { icon: Languages, title: "Your language", text: "English, Hindi, Hinglish and 24 more. Profiles answer the way you write." },
  { icon: Clapperboard, title: "Realistic scenes", text: "Step into a train ride, a rainy night, a hotel mix-up and play the story out." },
  { icon: Sparkles, title: "Make your own", text: "Design a profile with the looks, mood and story you like. Paid plans only." },
  { icon: ShieldCheck, title: "You stay in control", text: "18+ only. Report any message, block any profile, delete your account any time." },
  { icon: Smartphone, title: "App and web, one account", text: "Start on your phone, carry on at your desk. Chats and plans follow you." },
];

const REGIONS = [
  ["Indian", "Hindi, Hinglish and regional vibes"],
  ["American", "Easygoing and playful"],
  ["European", "Paris, Madrid, Rome and more"],
  ["Russian", "Warm, bold and direct"],
  ["Arabian", "Mysterious and elegant"],
  ["African", "Confident and full of life"],
];

const STEPS = [
  ["Sign in", "Continue with Google. It takes a few seconds."],
  ["Pick someone", "Swipe through profiles that match your vibe, or open a realistic scene."],
  ["Start talking", "Say hello. The more you share, the more she remembers."],
];

const FAQ = [
  ["Is Nexora free?", "Yes. Free accounts get a daily message allowance. Paid plans remove the limit and unlock extras."],
  ["Who can use it?", "Nexora is for adults only. You confirm you are 18 or older when you set up your account."],
  ["Are the profiles real people?", "No. Every profile, photo and reply is fictional entertainment — not a real person."],
  ["Does my plan work in the app too?", "Yes. Plans belong to your account, so they work on Android, iPhone and the web."],
  ["Can I delete my data?", "Yes. You can delete your account from the Me tab, or follow the delete-account guide."],
];

export default function LandingPage() {
  return (
    <div className="min-h-dvh bg-bg">
      <DocScroll />
      <RedirectIfReady />

      <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5">
          <Link href="/" aria-label="Nexora home">
            <Wordmark size="sm" />
          </Link>
          <nav className="ml-6 hidden items-center gap-6 text-sm font-semibold text-ink-2 md:flex">
            <a href="#profiles" className="hover:text-ink">Profiles</a>
            <a href="#features" className="hover:text-ink">Features</a>
            <a href="#plans" className="hover:text-ink">Plans</a>
            <a href="#faq" className="hover:text-ink">FAQ</a>
          </nav>
          <div className="ml-auto flex items-center gap-2.5">
            <Link href="/login" className="hidden h-10 items-center rounded-full px-4 text-sm font-semibold text-ink-2 hover:text-ink sm:flex">
              Sign in
            </Link>
            <Link href="/discover" className="flex h-10 items-center rounded-full bg-accent px-5 text-sm font-bold text-white transition-transform active:scale-95">
              Open Nexora
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-14 pb-16 md:grid-cols-[1.1fr_0.9fr] md:pt-24 md:pb-24">
          <div>
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink-2">
              <span className="size-1.5 rounded-full bg-ok" /> 18+ entertainment · profiles & realistic scenes
            </p>
            <h1 className="text-[40px] leading-[1.05] font-extrabold tracking-tight sm:text-6xl">
              Interesting profiles who <span className="text-accent">match your vibe</span>.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-2">
              Chat with friendly, flirty and curious profiles in your own language. Step into a realistic scene or build
              someone new. Everything stays one tap away on the web and in the app.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/discover" className="flex h-[52px] items-center gap-2 rounded-2xl bg-accent px-7 text-[15px] font-bold text-white shadow-[0_10px_30px_-10px_rgb(255_61_127/0.8)] transition-transform active:scale-[0.97]">
                <MessageCircle className="size-5" /> Start chatting
              </Link>
              <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer" className="flex h-[52px] items-center gap-2 rounded-2xl border border-line-strong px-6 text-[15px] font-semibold transition-colors hover:bg-white/5">
                <Download className="size-5" /> Get the Android app
              </a>
            </div>
            <p className="mt-8 text-sm text-ink-2">Dozens of profiles, new ones added often.</p>
          </div>

          <div className="flex justify-center md:justify-end">
            <ChatMock phoneClassName="md:rotate-2" />
          </div>
        </section>

        <section id="profiles" className="border-y border-line bg-bg-deep py-16">
          <div className="mx-auto max-w-6xl px-5">
            <h2 className="text-3xl font-extrabold tracking-tight">Someone for every mood</h2>
            <p className="mt-2 max-w-xl text-ink-2">Profiles from India and around the world who match every mood. Sign in to meet everyone.</p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {REGIONS.map(([title, text]) => (
                <Link key={title} href="/discover" className="group rounded-3xl border border-line bg-surface p-6 transition-colors hover:border-line-strong hover:bg-surface-2">
                  <h3 className="text-lg font-bold">{title}</h3>
                  <p className="mt-1.5 text-[15px] text-ink-2">{text}</p>
                  <p className="mt-4 text-sm font-semibold text-accent-soft transition-transform group-hover:translate-x-0.5">Browse →</p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section id="features" className="mx-auto max-w-6xl px-5 py-20">
          <h2 className="text-3xl font-extrabold tracking-tight">Made to come back to</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-3xl border border-line bg-surface p-6">
                <div className="mb-4 flex size-11 items-center justify-center rounded-2xl bg-accent/15 text-accent-soft">
                  <Icon className="size-5" />
                </div>
                <h3 className="text-lg font-bold">{title}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-ink-2">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="border-y border-line bg-bg-deep py-20">
          <div className="mx-auto max-w-6xl px-5">
            <h2 className="text-3xl font-extrabold tracking-tight">Three steps</h2>
            <ol className="mt-10 grid gap-5 md:grid-cols-3">
              {STEPS.map(([title, text], i) => (
                <li key={title} className="relative rounded-3xl border border-line bg-surface p-6">
                  <span className="mb-4 flex size-9 items-center justify-center rounded-full bg-accent text-sm font-extrabold text-white">{i + 1}</span>
                  <h3 className="text-lg font-bold">{title}</h3>
                  <p className="mt-1.5 text-[15px] text-ink-2">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="plans" className="mx-auto max-w-6xl px-5 py-20">
          <h2 className="text-3xl font-extrabold tracking-tight">Free to try. Simple to upgrade.</h2>
          <p className="mt-2 max-w-xl text-ink-2">One-time plans in rupees. No auto-renewal, no surprises.</p>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {PAID_PLANS.map((plan) => (
              <div key={plan.id} className={`rounded-3xl border p-6 ${plan.featured ? "border-accent/60 bg-surface-2" : "border-line bg-surface"}`}>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold">{plan.name}</h3>
                  {plan.featured ? <Crown className="size-4 text-accent" /> : null}
                </div>
                <p className="mt-3 text-4xl font-extrabold">₹{plan.priceInr}</p>
                <p className="text-sm text-ink-2">{durationLabel(plan.durationDays)}</p>
                <p className="mt-3 text-sm leading-relaxed text-ink-2">{plan.tagline}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="faq" className="mx-auto max-w-3xl px-5 pb-20">
          <h2 className="text-3xl font-extrabold tracking-tight">Questions</h2>
          <div className="mt-8 divide-y divide-line rounded-3xl border border-line bg-surface">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group px-6 py-5">
                <summary className="cursor-pointer list-none text-[16px] font-semibold marker:hidden [&::-webkit-details-marker]:hidden">{q}</summary>
                <p className="mt-2.5 leading-relaxed text-ink-2">{a}</p>
              </details>
            ))}
          </div>
          <div className="mt-12 flex flex-col items-center rounded-3xl border border-line bg-surface p-8 text-center">
            <h2 className="text-2xl font-extrabold">Say hello to someone new</h2>
            <p className="mt-2 text-ink-2">Free to start. You must be 18 or older.</p>
            <Link href="/discover" className="mt-6 flex h-[52px] items-center rounded-2xl bg-accent px-8 text-[15px] font-bold text-white transition-transform active:scale-[0.97]">
              Start chatting
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-bg-deep">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 md:flex-row md:items-center md:justify-between">
          <div>
            <Wordmark size="sm" />
            <p className="mt-3 max-w-md text-xs leading-relaxed text-ink-3">
              Nexora is an entertainment app for adults. Profiles and scenes are fictional and not real people.
            </p>
          </div>
          <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-2">
            <Link href="/legal/guidelines" className="hover:text-ink">User guidelines</Link>
            <Link href="/legal/privacy" className="hover:text-ink">Privacy policy</Link>
            <Link href="/family-policy" className="hover:text-ink">Family policy</Link>
            <Link href="/delete-account" className="hover:text-ink">Delete account</Link>
            <a href={`mailto:${SUPPORT.email}`} className="hover:text-ink">{SUPPORT.email}</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
