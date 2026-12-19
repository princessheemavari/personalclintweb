import Link from 'next/link';
import Image from 'next/image';
import {
  Ban,
  Camera,
  Coffee,
  Facebook,
  Globe,
  GraduationCap,
  Heart,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Smile,
  Sparkles,
  Sun,
} from 'lucide-react';
import { PublicNavbar } from '@/components/PublicNavbar';
import { PublicFooter } from '@/components/PublicFooter';
import { getPublicProfile, getSiteSettings } from '@/lib/data';
import { formatInstagramUrl, safeHref } from '@/lib/security';

export const dynamic = 'force-dynamic';

const TOPICS = [
  {
    icon: Heart,
    title: 'Friendship',
    text: 'Making new friends, catching up, and simple happy conversation.',
  },
  {
    icon: Sun,
    title: 'Daily Life',
    text: 'Your day, college or work stories, family moments, food, music, and movies.',
  },
  {
    icon: Smile,
    title: 'Feelings',
    text: 'Happy, bored, stressed, or cheerful — talk it out with a friendly ear.',
  },
  {
    icon: Sparkles,
    title: 'Stories & Dreams',
    text: 'Share a story, a goal, or an everyday memory you are happy to talk about.',
  },
  {
    icon: Camera,
    title: 'Everyday Photos',
    text: 'Normal moments — outfits, cafés, trips, and festive celebrations.',
  },
  {
    icon: Coffee,
    title: 'Just Say Hello',
    text: 'No big reason needed. A friendly "hi, how are you?" is always welcome.',
  },
];

export default async function HomePage() {
  const [profile, settings] = await Promise.all([getPublicProfile(), getSiteSettings()]);

  const rules = settings.chatRulesText
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const facebookHref = safeHref(profile.facebook);
  const emailHref = profile.email ? `mailto:${profile.email}` : null;
  const instagramHref = formatInstagramUrl(profile.instagram);
  const shortName = profile.name.split(' ')[0] || 'Ashini';

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <PublicNavbar brandName={profile.name} />

      <main className="mx-auto max-w-5xl px-4 pt-5">
        {/* HERO SECTION */}
        <section
          id="home"
          className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-pink-500 via-[var(--primary)] to-[var(--violet)] px-5 py-9 text-white shadow-xl shadow-pink-200 sm:px-10 sm:py-12"
        >
          <Sparkles className="absolute right-6 top-6 text-white/40" size={30} aria-hidden />
          <Heart
            className="absolute -bottom-8 -left-6 text-white/15"
            size={150}
            fill="currentColor"
            aria-hidden
          />

          <div className="relative grid items-center gap-8 sm:grid-cols-[1.2fr_0.9fr]">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3.5 py-1 text-xs font-semibold backdrop-blur">
                <Heart size={13} fill="currentColor" /> Friendly Personal Space
              </span>

              <h1 className="mt-4 font-display text-[clamp(2.3rem,8vw,4rem)] font-semibold leading-[1.03] [overflow-wrap:anywhere]">
                Hi, I&apos;m {profile.name}
              </h1>

              <p className="mt-3 font-display text-[clamp(1.1rem,3.6vw,1.45rem)] font-medium leading-snug text-pink-50 [overflow-wrap:anywhere]">
                {profile.tagline}
              </p>

              <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-medium text-pink-100">
                <span className="flex items-center gap-1.5">
                  <MapPin size={15} /> {profile.city}
                </span>
                <span className="flex items-center gap-1.5">
                  <GraduationCap size={16} /> {profile.college}
                </span>
              </p>

              <div className="mt-7 flex flex-wrap gap-2.5">
                <Link
                  href="/photos"
                  className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-[var(--primary-dark)] shadow-lg transition hover:bg-pink-50"
                >
                  <Camera size={17} /> View Photos
                </Link>
                <Link
                  href="/chat"
                  className="inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/15 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/25"
                >
                  <MessageCircle size={17} /> Chat With Me
                </Link>
                {facebookHref && (
                  <a
                    href={facebookHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/15 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/25"
                  >
                    <Facebook size={17} /> Facebook
                  </a>
                )}
                {emailHref && (
                  <a
                    href={emailHref}
                    className="inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/15 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/25"
                  >
                    <Mail size={17} /> Email
                  </a>
                )}
              </div>

              <p className="mt-4 flex items-center gap-1.5 text-xs font-medium text-pink-100">
                <ShieldCheck size={14} /> Friendship, everyday stories &amp; respectful private chat only.
              </p>
            </div>

            <div className="relative mx-auto w-full max-w-xs sm:max-w-sm">
              <div className="absolute -inset-2 rotate-2 rounded-[2rem] bg-white/25" aria-hidden />
              {profile.mainPhotoUrl ? (
                <div className="relative aspect-[4/5] w-full -rotate-1 overflow-hidden rounded-[2rem] bg-white/10 shadow-xl ring-2 ring-white/40">
                  <Image
                    src={profile.mainPhotoUrl}
                    alt={profile.name}
                    fill
                    priority
                    sizes="(max-width: 640px) 90vw, 380px"
                    className="object-cover"
                  />
                </div>
              ) : (
                <div className="relative flex aspect-[4/5] w-full -rotate-1 flex-col items-center justify-center gap-3 rounded-[2rem] bg-gradient-to-br from-white/25 to-white/10 px-6 text-center shadow-xl ring-2 ring-white/40 backdrop-blur">
                  <span className="flex h-20 w-20 items-center justify-center rounded-full bg-white/25 text-white">
                    <Camera size={34} />
                  </span>
                  <p className="font-display text-2xl font-semibold">{shortName}</p>
                  <p className="text-xs font-medium text-pink-100">
                    Profile photo coming soon
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ABOUT SECTION */}
        <section id="about" className="card mt-7 p-6 sm:p-8">
          <h2 className="flex items-center gap-2 font-display text-2xl font-semibold sm:text-3xl">
            <Sparkles size={22} className="text-[var(--primary)]" /> About Me
          </h2>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-[var(--muted)] [overflow-wrap:anywhere]">
            {profile.bio}
          </p>

          <dl className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl bg-[var(--surface-2)] p-4">
              <dt className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--primary)]">
                <MapPin size={13} /> City
              </dt>
              <dd className="mt-1.5 text-sm font-semibold [overflow-wrap:anywhere]">
                {profile.city}
              </dd>
            </div>
            <div className="rounded-2xl bg-[var(--surface-2)] p-4">
              <dt className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--primary)]">
                <GraduationCap size={14} /> College
              </dt>
              <dd className="mt-1.5 text-sm font-semibold [overflow-wrap:anywhere]">
                {profile.college}
              </dd>
            </div>
            <div className="rounded-2xl bg-[var(--surface-2)] p-4">
              <dt className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--primary)]">
                <Globe size={13} /> Languages
              </dt>
              <dd className="mt-1.5 text-sm font-semibold [overflow-wrap:anywhere]">
                {profile.languages || 'Tamil, English'}
              </dd>
            </div>
            <div className="rounded-2xl bg-[var(--surface-2)] p-4">
              <dt className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--primary)]">
                <Heart size={13} /> Interests
              </dt>
              <dd className="mt-1.5 text-sm font-semibold [overflow-wrap:anywhere]">
                {profile.interests || 'Friendship, photography, travel'}
              </dd>
            </div>
          </dl>
        </section>

        {/* FRIENDLY TOPICS */}
        <section className="mt-7">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-semibold sm:text-3xl">
                What shall we talk about?
              </h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Create a free account to open your own private 1-to-1 chat with {shortName}.
              </p>
            </div>
            <Link href="/chat" className="btn-primary">
              <MessageCircle size={16} /> Start Private Chat
            </Link>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {TOPICS.map((t) => {
              const Icon = t.icon;
              return (
                <article key={t.title} className="card p-5">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--primary)]">
                    <Icon size={20} />
                  </span>
                  <h3 className="mt-3 font-display text-lg font-semibold leading-tight">
                    {t.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">{t.text}</p>
                </article>
              );
            })}
          </div>
        </section>

        {/* RULES SECTION */}
        <section
          id="rules"
          className="mt-8 rounded-3xl border-2 border-[var(--line)] bg-gradient-to-br from-white to-[var(--surface-2)] p-6 shadow-sm sm:p-8"
        >
          <h2 className="flex items-center gap-2 font-display text-2xl font-semibold sm:text-3xl">
            <ShieldCheck size={24} className="text-[var(--violet)]" /> Friendly Rules
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
            These simple rules keep this space safe, happy, and comfortable for everyone:
          </p>
          <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {rules.map((rule) => (
              <li
                key={rule}
                className="flex items-start gap-2.5 rounded-2xl bg-white px-4 py-3 text-sm font-medium leading-relaxed shadow-sm"
              >
                <Ban size={17} className="mt-0.5 shrink-0 text-[var(--primary)]" />
                <span>{rule}</span>
              </li>
            ))}
            <li className="flex items-start gap-2.5 rounded-2xl bg-[var(--primary)] px-4 py-3 text-sm font-semibold leading-relaxed text-white shadow-sm">
              <Heart size={17} className="mt-0.5 shrink-0" fill="currentColor" />
              <span>Be kind, be respectful, and enjoy making a good friend.</span>
            </li>
          </ul>
        </section>

        {/* CONTACT SECTION */}
        <section id="contact" className="mt-8">
          <h2 className="font-display text-2xl font-semibold sm:text-3xl">Contact Me</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            You can chat privately here or reach out on the official links below.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {emailHref && (
              <a
                href={emailHref}
                className="card flex items-center gap-3.5 p-4 transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-pink-100 to-violet-100 text-[var(--primary)]">
                  <Mail size={20} />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
                    Email
                  </span>
                  <span className="block truncate text-sm font-semibold">{profile.email}</span>
                </span>
              </a>
            )}

            {facebookHref && (
              <a
                href={facebookHref}
                target="_blank"
                rel="noopener noreferrer"
                className="card flex items-center gap-3.5 p-4 transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-pink-100 to-violet-100 text-[var(--primary)]">
                  <Facebook size={20} />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
                    Facebook
                  </span>
                  <span className="block truncate text-sm font-semibold">Visit Facebook Profile</span>
                </span>
              </a>
            )}

            {instagramHref && (
              <a
                href={instagramHref}
                target="_blank"
                rel="noopener noreferrer"
                className="card flex items-center gap-3.5 p-4 transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-pink-100 to-violet-100 text-[var(--primary)]">
                  <Instagram size={20} />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
                    Instagram
                  </span>
                  <span className="block truncate text-sm font-semibold">{profile.instagram}</span>
                </span>
              </a>
            )}
          </div>
        </section>
      </main>

      <PublicFooter name={profile.name} city={profile.city} />
    </div>
  );
}
