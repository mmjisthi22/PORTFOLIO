import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { LOCAL_ASSETS } from '@/constants/assets';
import { SocialIcon } from '@/components/common/SocialIcon';
import { sanitizeProjectUrl, sanitizeUrl } from '@/utils/security';
import { MagneticWrap } from '@/components/animations/MagneticWrap';
import {
  gsap,
  registerGsapPlugins,
  prefersReducedMotion,
} from '@/components/animations/gsapConfig';

function GradientOrangeChevron({ className = 'h-10 w-8 sm:h-12 sm:w-9 lg:h-14 lg:w-10' }) {
  return (
    <svg viewBox="0 0 42 58" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="heroChevronGrad" x1="0" y1="0" x2="42" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ff9a52" />
          <stop offset="50%" stopColor="#ff5c00" />
          <stop offset="100%" stopColor="#9a3412" />
        </linearGradient>
      </defs>
      <path
        d="M8 7L32 29L8 51"
        stroke="url(#heroChevronGrad)"
        strokeWidth="9.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HeroSection() {
  const { hero, profile, skills, socialLinks, isLoading } = usePortfolio();
  const navigate = useNavigate();
  const sectionRef = useRef(null);
  const marqueeTrackRef = useRef(null);
  const [quickEmail, setQuickEmail] = useState('');

  const displayLeft = hero?.displayTextLeft || 'MJ';
  const displayRight = hero?.displayTextRight || 'DEV';
  const portraitSrc = hero?.portraitUrl || LOCAL_ASSETS.heroPortrait.webp;
  const portraitFallback = hero?.portraitUrl || LOCAL_ASSETS.heroPortrait.fallback;
  const primaryHref = sanitizeUrl(hero?.primaryCtaHref || '/projects') || '/projects';
  const secondaryHref = sanitizeUrl(hero?.secondaryCtaHref || '/contact') || '/contact';

  // Genuine dynamic stack metric (only rendered when custom label or actual skills exist)
  const pixelMetric = hero?.highlightLabel?.trim() || (skills.length > 0 ? `${skills.length}+` : '');

  const validSocialLinks = socialLinks
    .slice(0, 3)
    .map((social) => {
      const href = social.url?.startsWith('mailto:')
        ? sanitizeUrl(social.url, { allowRelative: false })
        : sanitizeProjectUrl(social.url, 'social');
      return href ? { ...social, href } : null;
    })
    .filter(Boolean);

  const handleQuickEmailSubmit = (e) => {
    e.preventDefault();
    const cleaned = quickEmail.trim();
    if (cleaned && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleaned)) {
      toast.error('Please enter a valid email address');
      return;
    }
    navigate(cleaned ? `/contact?email=${encodeURIComponent(cleaned)}` : '/contact');
  };

  const handleScrollDown = () => {
    const aboutEl = document.getElementById('about');
    if (aboutEl) {
      aboutEl.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }
  };

  useEffect(() => {
    registerGsapPlugins();
    const root = sectionRef.current;
    if (!root || prefersReducedMotion()) return undefined;

    const ctx = gsap.context(() => {
      // Seamless left-to-right kinetic loop for the giant background display title
      if (marqueeTrackRef.current) {
        const isCompact = window.innerWidth < 1024;
        gsap.fromTo(
          marqueeTrackRef.current,
          { xPercent: -50 },
          {
            xPercent: 0,
            duration: isCompact ? 22 : 28,
            ease: 'none',
            repeat: -1,
            force3D: true,
          },
        );
      }

      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      tl.from('.hero-marquee-inner', {
        y: 20,
        opacity: 0,
        duration: 0.72,
        clearProps: 'transform,opacity',
      });

      tl.from(
        '.hero-portrait-wrap',
        {
          y: 24,
          opacity: 0,
          duration: 0.8,
          clearProps: 'transform,opacity',
        },
        '-=0.5',
      );

      tl.from(
        '.hero-stagger',
        {
          y: 16,
          opacity: 0,
          duration: 0.6,
          stagger: 0.07,
          clearProps: 'transform,opacity',
        },
        '-=0.5',
      );
    }, sectionRef);

    return () => {
      ctx.revert();
    };
  }, [displayLeft, displayRight]);

  return (
    <section
      id="home"
      ref={sectionRef}
      className="fluted-hero-backdrop relative flex flex-col justify-start overflow-x-clip pt-[72px] pb-10 sm:pt-[84px] sm:pb-12 lg:min-h-[min(100svh,880px)] lg:justify-between lg:pt-20 lg:pb-10 xl:min-h-[min(100svh,920px)] xl:pt-24 xl:pb-12"
    >
      {/* UPPER VISUAL STAGE: Full-width Display Typography + Prominent Centered Portrait
          - Mobile & Tablet (< lg): Editorial layered poster — giant MJ DEV behind full-bleed portrait,
            foreground copy anchored cleanly across the dark lower shirt with zero face collision.
          - Desktop (>= lg): Exact Reference Image 1 layered 12-column poster. */}
      <div className="site-container relative pt-1 lg:static lg:pt-8 xl:pt-12">
        {/* Poster Anchor: locks micro-tags, giant MJ DEV, and portrait together on mobile & tablet */}
        <div className="relative lg:static">
          {/* Micro-tags perched closely above the giant animating typography across all viewports */}
          <div className="hero-stagger relative z-20 mb-2 flex items-center justify-between pt-[clamp(0.5rem,2.5vw,1.25rem)] text-xs font-medium tracking-wide text-white/90 sm:mb-1 sm:pt-[clamp(2rem,6vw,3.25rem)] sm:text-sm lg:mb-0 lg:px-6 lg:pt-0">
            <span className="lg:ml-[10%]">{hero?.topLeftTag || new Date().getFullYear()}</span>
            <span className="lg:mr-[9%]">{hero?.topRightTag || 'Software Engineering'}</span>
          </div>

          {/* Giant Full-Bleed Animated Background Title (gliding continuously Left → Right behind portrait) */}
          <div
            className="hero-marquee-mask pointer-events-none relative left-1/2 z-0 w-screen -translate-x-1/2 select-none overflow-x-clip py-2 -my-2"
            aria-hidden="true"
          >
            <div className="hero-marquee-inner">
              <div ref={marqueeTrackRef} className="flex w-max will-change-transform">
                {[0, 1].map((groupIdx) => (
                  <div
                    key={groupIdx}
                    className="flex shrink-0 items-center font-['Sora'] text-[clamp(9rem,46vw,14.5rem)] font-bold leading-[0.88] tracking-[-0.045em] text-white lg:text-[clamp(4.2rem,22vw,17.5rem)]"
                  >
                    {[0, 1, 2].map((itemIdx) => (
                      <span
                        key={itemIdx}
                        className="inline-flex shrink-0 items-center gap-[0.26em] whitespace-nowrap pr-[0.55em] lg:pr-[0.95em]"
                      >
                        <span>{displayLeft}</span>
                        <span>{displayRight}</span>
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Prominent Cutout Portrait: layered directly in front of giant MJ DEV behind head */}
          <div className="hero-portrait-wrap pointer-events-none absolute left-1/2 top-[clamp(1.1rem,3.6vw,1.75rem)] z-10 flex aspect-[960/932] w-[min(116vw,540px)] -translate-x-1/2 items-end justify-center sm:top-3 md:w-[580px] lg:inset-x-0 lg:bottom-0 lg:left-0 lg:top-[68px] lg:aspect-auto lg:w-auto lg:max-w-none lg:translate-x-0">
            <div
              className="pointer-events-none absolute top-[10%] h-[58%] w-[280px] rounded-full bg-[#ff6d1a]/32 blur-[70px] sm:w-[380px] lg:w-[460px] lg:blur-[85px]"
              aria-hidden="true"
            />
            <picture className="flex h-full w-full items-end justify-center lg:w-auto">
              {!hero?.portraitUrl && <source srcSet={LOCAL_ASSETS.heroPortrait.webp} type="image/webp" />}
              <img
                src={portraitSrc}
                onError={(e) => {
                  if (e.currentTarget.src !== portraitFallback) {
                    e.currentTarget.src = portraitFallback;
                  }
                }}
                alt={`${profile?.fullName || 'MJ'} — ${profile?.roleTitle || 'Software Engineer'}`}
                width={960}
                height={932}
                fetchPriority="high"
                decoding="async"
                className="hero-portrait-mask h-full w-full object-contain object-bottom lg:h-[94%] lg:max-h-[820px] lg:w-auto"
              />
            </picture>
          </div>
        </div>
      </div>

      {/* Smooth Dark Bottom Vignette melting portrait torso seamlessly into #09090b */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[15] h-[46%] bg-gradient-to-t from-[#09090b] via-[#09090b]/90 via-55% to-transparent lg:hidden"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 hidden h-52 bg-gradient-to-t from-[#09090b] via-[#09090b]/84 to-transparent lg:block"
        aria-hidden="true"
      />

      {/* FOREGROUND CONTENT CLUSTERS
          - Mobile & Tablet (< lg): Clean editorial overlay across the dark lower torso (matches mockup)
          - Desktop (>= lg): Exact Reference Image 1 left & right editorial split */}
      <div className="site-container relative z-20 mt-[clamp(6.5rem,30vw,8.5rem)] sm:mt-[5.25rem] md:mt-[7.25rem] lg:mt-auto lg:pt-6 xl:pt-8">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-8">
          {/* LEFT / PRIMARY INTRO CLUSTER */}
          <div className="hero-stagger min-w-0 lg:col-span-5">
            {hero?.badgeText ? (
              <div className="inline-flex max-w-full items-center gap-2.5 rounded-full border border-[#ff8033]/35 bg-[#1b0c06]/85 py-1.5 pl-2 pr-4 text-xs font-medium text-zinc-100 backdrop-blur-md sm:text-sm">
                <span className="flex shrink-0 -space-x-1.5" aria-hidden="true">
                  <span className="h-4 w-4 rounded-full border border-[#09090b] bg-[#ff5c00]" />
                  <span className="h-4 w-4 rounded-full border border-[#09090b] bg-[#ff8c38]" />
                  <span className="h-4 w-4 rounded-full border border-[#09090b] bg-[#ffd0ad]" />
                </span>
                <span className="truncate">{hero.badgeText}</span>
              </div>
            ) : isLoading ? (
              <div className="h-[34px] w-56 rounded-full bg-white/[0.04]" aria-hidden="true" />
            ) : null}

            {/* Clear High-Readability Hero Heading */}
            <h1 className="mt-3.5 font-['Sora'] tracking-[-0.03em] text-white sm:mt-4">
              <span className="block text-[clamp(1.75rem,7.8vw,3rem)] font-light leading-[1.14] text-white/95 lg:text-[clamp(2rem,4.5vw,3.35rem)] lg:leading-[1.1] lg:text-white/90">
                {hero?.headlinePrefix || 'Building'}
              </span>
              <span className="block text-[clamp(1.9rem,8.3vw,3.35rem)] font-normal leading-[1.08] text-white lg:text-[clamp(2.25rem,5vw,3.75rem)] lg:leading-[1.06]">
                {hero?.headlineMain || 'Software Systems'}
              </span>
            </h1>

            {/* Iconic Orange Chevron + Zen Dots Display Metric + (Scroll Down) */}
            <div className="mt-4 flex min-h-[68px] flex-wrap items-end gap-x-5 gap-y-2 sm:min-h-[88px] sm:gap-x-6 lg:min-h-[96px]">
              {pixelMetric ? (
                <div className="flex items-center gap-2 sm:gap-2.5" title="Core technologies in stack">
                  <GradientOrangeChevron className="h-9 w-7 sm:h-12 sm:w-9 lg:h-14 lg:w-10" />
                  <div>
                    <span className="font-pixel block text-[clamp(2.25rem,11vw,4.1rem)] font-normal leading-none tracking-tight text-white lg:text-[clamp(2.75rem,5.5vw,4.35rem)]">
                      {pixelMetric}
                    </span>
                    {!hero?.highlightLabel?.trim() && (
                      <span className="mt-1.5 block text-xs font-medium tracking-wide text-zinc-400 sm:text-sm">
                        Core Technologies
                      </span>
                    )}
                  </div>
                </div>
              ) : isLoading ? (
                <div className="h-[64px] w-36 rounded-xl bg-white/[0.04] sm:h-[84px] lg:h-[96px]" aria-hidden="true" />
              ) : null}

              <button
                type="button"
                onClick={handleScrollDown}
                className="mb-1 text-xs font-normal tracking-wide text-zinc-300 transition-colors hover:text-[#ff7a29] sm:mb-1.5 sm:text-sm"
              >
                (Scroll Down)
              </button>
            </div>

            {/* Dual Equal-Width Pill CTAs on Mobile & Tablet; Single Glow Pill on Desktop */}
            <div className="mt-5 grid grid-cols-2 gap-3 sm:mt-6 sm:gap-4 lg:flex lg:flex-wrap lg:items-center lg:gap-3">
              <MagneticWrap className="block w-full lg:inline-block lg:w-auto">
                <Link
                  to={primaryHref}
                  className="btn-hero-glow-pill inline-flex w-full items-center justify-center whitespace-nowrap rounded-full px-3 py-3 text-sm font-medium sm:px-4 sm:py-3.5 sm:text-base lg:w-auto lg:min-w-[180px] lg:px-9 lg:py-3.5"
                >
                  {hero?.primaryCtaLabel || 'View Projects'}
                </Link>
              </MagneticWrap>
              <Link
                to={secondaryHref}
                className="btn-dark-pill inline-flex w-full items-center justify-center whitespace-nowrap rounded-full px-3 py-3 text-sm font-medium sm:px-4 sm:py-3.5 sm:text-base lg:hidden"
              >
                {hero?.secondaryCtaLabel || 'Contact Me'}
              </Link>
            </div>
          </div>

          {/* CENTER SPACER (desktop keeps portrait unobstructed) */}
          <div className="hidden lg:col-span-3 lg:block" aria-hidden="true" />

          {/* RIGHT CLUSTER: Bio Paragraph (all screens) + Desktop "Contact by Email" Glass Card */}
          <div className="hero-stagger min-w-0 lg:col-span-4">
            <p className="text-[15px] leading-[1.6] text-zinc-100/95 sm:text-base lg:text-[15px] lg:leading-relaxed lg:text-zinc-200">
              {hero?.subStatement ||
                profile?.shortBio ||
                'Software Engineering undergraduate building modern full-stack applications, AI-powered platforms, and refined user interfaces.'}
            </p>

            <div className="hidden lg:block">
              <div className="mt-3 flex justify-end">
                <Link
                  to="/contact"
                  className="border-b border-white/75 pb-0.5 text-sm font-medium text-white transition-colors hover:border-[#ff5c00] hover:text-[#ff8a47]"
                >
                  How can I help you?
                </Link>
              </div>

              <div className="hero-email-card mt-5 rounded-2xl p-5 sm:p-6">
                <h2 className="font-['Sora'] text-xl font-medium tracking-tight text-white sm:text-2xl">
                  Contact by Email
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-300">
                  Leave your email to start a conversation about a project, role, or collaboration.
                </p>

                {/* Social Circles (reserves exact 40px slot while loading to prevent CLS) */}
                {validSocialLinks.length > 0 ? (
                  <div className="mt-4 flex items-center gap-3">
                    {validSocialLinks.map((social, idx) => {
                      const external = social.href.startsWith('http');
                      const isFirst = idx === 0;
                      return (
                        <a
                          key={social.$id || social.label}
                          href={social.href}
                          target={external ? '_blank' : undefined}
                          rel={external ? 'noopener noreferrer' : undefined}
                          aria-label={social.label || social.platform}
                          className={`flex h-10 w-10 items-center justify-center rounded-full transition-all ${
                            isFirst
                              ? 'bg-gradient-to-br from-[#ff8a3d] to-[#ff5c00] text-white shadow-[0_0_20px_rgba(255,92,0,0.55)] hover:brightness-110'
                              : 'border border-white/15 bg-white/[0.06] text-zinc-200 hover:border-[#ff5c00] hover:bg-[#ff5c00] hover:text-white'
                          }`}
                        >
                          <SocialIcon iconKey={social.iconKey} platform={social.platform} className="h-4 w-4" />
                        </a>
                      );
                    })}
                  </div>
                ) : isLoading ? (
                  <div className="mt-4 flex items-center gap-3" aria-hidden="true">
                    <span className="h-10 w-10 rounded-full bg-white/[0.06]" />
                    <span className="h-10 w-10 rounded-full bg-white/[0.06]" />
                  </div>
                ) : null}

                {/* Inline Functional Email Input Pill */}
                <form onSubmit={handleQuickEmailSubmit} className="mt-4">
                  <label htmlFor="hero-quick-email" className="sr-only">
                    Your Email
                  </label>
                  <div className="flex items-center rounded-full border border-white/18 bg-black/45 p-1.5 pl-4 transition-colors focus-within:border-[#ff5c00]/80">
                    <input
                      id="hero-quick-email"
                      type="email"
                      value={quickEmail}
                      onChange={(e) => setQuickEmail(e.target.value)}
                      placeholder="your Email"
                      className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder-zinc-400 focus:outline-none"
                    />
                    <button
                      type="submit"
                      aria-label="Continue to contact form with your email"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#ff7a29] to-[#ff5c00] text-white shadow-[0_0_16px_rgba(255,92,0,0.55)] transition-transform hover:scale-105"
                    >
                      <ChevronRight className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
