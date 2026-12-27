import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ChevronRight, Download, Menu, X, ArrowUpRight, FileText } from 'lucide-react';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { formatLocalTimeForZone } from '@/utils/formatters';
import { sanitizeUrl } from '@/utils/security';
import { gsap, prefersReducedMotion } from '@/components/animations/gsapConfig';
import { MOTION_EASE } from '@/components/animations/motionSystem';

export function Navbar() {
  const { profile, about, siteSettings, skills, projects, experience, blogPosts } = usePortfolio();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [localTime, setLocalTime] = useState(() =>
    formatLocalTimeForZone(profile?.timezone || 'Asia/Colombo'),
  );
  const drawerRef = useRef(null);
  const navRef = useRef(null);
  const indicatorRef = useRef(null);
  const linkRefs = useRef(new Map());
  const indicatorInitializedRef = useRef(false);

  const navItems = useMemo(() => {
    const items = [
      { label: 'Home', to: '/', sectionId: 'home' },
      {
        label: 'About',
        to: '/about',
        sectionId: 'about',
        visible: siteSettings?.showAboutSection !== false && Boolean(about || profile),
      },
      {
        label: 'Skills',
        to: '/#skills',
        sectionId: 'skills',
        visible: siteSettings?.showSkillsSection !== false && skills.length > 0,
      },
      {
        label: 'Projects',
        to: '/projects',
        sectionId: 'projects',
        visible: siteSettings?.showProjectsSection !== false && projects.length > 0,
      },
      {
        label: 'Experience',
        to: '/#experience',
        sectionId: 'experience',
        visible: siteSettings?.showExperienceSection !== false && experience.length > 0,
      },
      {
        label: 'Blog',
        to: '/blog',
        sectionId: 'blog',
        visible: Boolean(siteSettings?.enableBlog) && blogPosts.length > 0,
      },
      { label: 'Contact', to: '/contact', sectionId: 'contact', visible: siteSettings?.showContactSection !== false },
    ];
    return items.filter((item) => item.visible !== false);
  }, [siteSettings, about, profile, skills.length, projects.length, experience.length, blogPosts.length]);

  useEffect(() => {
    const tz = profile?.timezone || 'Asia/Colombo';
    const updateClock = () => setLocalTime(formatLocalTimeForZone(tz));
    updateClock();
    const timer = setInterval(updateClock, 30000);
    return () => clearInterval(timer);
  }, [profile?.timezone]);

  useEffect(() => {
    const onScroll = () => {
      if (location.pathname !== '/') return;
      const sectionIds = ['home', 'about', 'skills', 'projects', 'experience', 'education', 'blog', 'contact'];
      const scrollPos = window.scrollY + 180;
      for (let i = sectionIds.length - 1; i >= 0; i -= 1) {
        const el = document.getElementById(sectionIds[i]);
        if (el && el.offsetTop <= scrollPos) {
          setActiveSection(sectionIds[i]);
          break;
        }
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [location.pathname]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  const activeNavLabel = useMemo(() => {
    const active = navItems.find((item) => {
      const isHash = item.to.startsWith('/#');
      return location.pathname === '/'
        ? activeSection === item.sectionId
        : !isHash && (item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to));
    });
    return active?.label || null;
  }, [navItems, location.pathname, activeSection]);

  // Smoothly glide the active orange indicator across desktop nav links
  useEffect(() => {
    const positionIndicator = (instant = false) => {
      const indicator = indicatorRef.current;
      const nav = navRef.current;
      if (!indicator || !nav) return;

      const activeEl = activeNavLabel ? linkRefs.current.get(activeNavLabel) : null;
      if (!activeEl) {
        gsap.to(indicator, { opacity: 0, duration: instant || prefersReducedMotion() ? 0 : 0.16 });
        return;
      }

      const inset = window.innerWidth >= 1280 ? 14 : 10;
      const targetX = activeEl.offsetLeft + inset;
      const targetW = Math.max(activeEl.offsetWidth - inset * 2, 12);

      if (instant || !indicatorInitializedRef.current || prefersReducedMotion()) {
        indicatorInitializedRef.current = true;
        gsap.set(indicator, { x: targetX, width: targetW, opacity: 1 });
      } else {
        gsap.to(indicator, {
          x: targetX,
          width: targetW,
          opacity: 1,
          duration: 0.28,
          ease: MOTION_EASE.indicator,
          overwrite: 'auto',
        });
      }
    };

    const rafId = window.requestAnimationFrame(() => positionIndicator(false));
    const onResize = () => positionIndicator(true);
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [activeNavLabel, navItems]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    if (drawerRef.current && !prefersReducedMotion()) {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          drawerRef.current,
          { opacity: 0, y: -10 },
          { opacity: 1, y: 0, duration: 0.22, ease: MOTION_EASE.enter, clearProps: 'transform,opacity' },
        );
        const links = drawerRef.current.querySelectorAll('[data-drawer-item]');
        if (links.length) {
          gsap.from(links, {
            opacity: 0,
            y: -6,
            duration: 0.2,
            stagger: 0.032,
            ease: MOTION_EASE.enter,
            clearProps: 'transform,opacity',
          });
        }
      }, drawerRef);
      return () => {
        ctx.revert();
        window.removeEventListener('keydown', onKeyDown);
      };
    }

    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleNavClick = (e, item) => {
    setMobileOpen(false);
    if (item.to.startsWith('/#')) {
      e.preventDefault();
      const targetId = item.to.slice(2);
      if (location.pathname === '/') {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        }
      } else {
        navigate(item.to);
      }
    }
  };

  const resumeHref = sanitizeUrl(profile?.resumeUrl, { allowRelative: false });
  const monogram = profile?.monogram || 'MJ';
  const locationText = profile?.location || '';
  const compactTime = localTime.toLowerCase().replace(/\s+/g, '');

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/[0.08] bg-[#09090b]/80 py-3 backdrop-blur-md">
      <div className="site-container flex items-center justify-between gap-3">
        {/* Left: Monogram / Location - Time */}
        <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
          <Link
            to="/"
            aria-label={`${profile?.fullName || 'MJ'} — Home`}
            className="group -ml-1.5 inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-md px-1.5 focus-visible:rounded-md"
          >
            <span className="bg-gradient-to-tr from-[#ff5c00] via-[#ff9d5c] to-white bg-clip-text font-['Sora'] text-xl font-bold italic tracking-tighter text-transparent transition-opacity group-hover:opacity-90 sm:text-2xl">
              {monogram}
            </span>
          </Link>

          {locationText && (
            <div className="hidden min-w-0 items-center gap-2 text-sm text-white/75 sm:flex lg:hidden xl:flex">
              <span className="text-white/35" aria-hidden="true">/</span>
              <span className="truncate font-normal tracking-tight text-white/85">
                {locationText} - <span className="tabular-nums">{compactTime}</span>
              </span>
            </div>
          )}
        </div>

        {/* Center: Minimal Navigation Links with Sliding Active Orange Indicator */}
        <nav
          ref={navRef}
          aria-label="Primary Navigation"
          className="relative hidden items-center gap-0.5 lg:flex xl:gap-1.5"
        >
          {navItems.map((item) => {
            const isActive = activeNavLabel === item.label;

            return (
              <NavLink
                key={item.label}
                ref={(node) => {
                  if (node) linkRefs.current.set(item.label, node);
                  else linkRefs.current.delete(item.label);
                }}
                to={item.to}
                onClick={(e) => handleNavClick(e, item)}
                className={`ui-press relative whitespace-nowrap rounded-full px-2.5 py-1.5 text-sm tracking-wide transition-colors hover:bg-white/[0.04] xl:px-3.5 xl:text-[15px] ${
                  isActive ? 'font-semibold text-white' : 'font-normal text-zinc-400 hover:text-white'
                }`}
              >
                {item.label}
              </NavLink>
            );
          })}
          <span
            ref={indicatorRef}
            className="pointer-events-none absolute bottom-0 left-0 h-[2px] rounded-full bg-gradient-to-r from-[#ff5c00] to-[#ff9a52] opacity-0 shadow-[0_0_10px_rgba(255,92,0,0.85)]"
            aria-hidden="true"
          />
        </nav>

        {/* Desktop Right: CV Circle + "Chat With Me >" Pill */}
        <div className="hidden shrink-0 items-center gap-2 lg:flex xl:gap-2.5">
          {resumeHref ? (
            <a
              href={resumeHref}
              target="_blank"
              rel="noopener noreferrer"
              download={profile?.resumeFileName || 'Resume.pdf'}
              aria-label="Download Resume PDF"
              title="Download Resume PDF"
              className="group ui-press flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/18 bg-black/40 text-white/85 hover:border-[#ff5c00] hover:text-white"
            >
              <Download className="h-4 w-4 transition-transform duration-200 group-hover:translate-y-0.5" aria-hidden="true" />
            </a>
          ) : (
            <Link
              to="/about#resume"
              aria-label="Resume and About"
              title="Resume & Background"
              className="group ui-press flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/18 bg-black/40 text-white/85 hover:border-[#ff5c00] hover:text-white"
            >
              <FileText className="h-4 w-4 transition-transform duration-200 group-hover:scale-105" aria-hidden="true" />
            </Link>
          )}

          <Link
            to="/contact"
            className="group ui-press inline-flex shrink-0 items-center gap-2 rounded-full border border-white/20 bg-black/40 py-1.5 pl-3.5 pr-1.5 text-sm font-medium text-white hover:border-[#ff5c00]/80 xl:gap-2.5 xl:pl-4"
          >
            <span className="whitespace-nowrap">Chat With Me</span>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/[0.06] text-white transition-colors duration-200 group-hover:border-[#ff5c00] group-hover:bg-[#ff5c00]">
              <ChevronRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </Link>
        </div>

        {/* Mobile Right: Accessible Touch Targets (Chat With Me + Menu Toggle) */}
        <div className="flex shrink-0 items-center gap-2 lg:hidden">
          <Link
            to="/contact"
            className="group ui-press inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/45 py-1.5 pl-3.5 pr-1.5 text-sm font-medium text-white hover:border-[#ff5c00]"
          >
            <span>Chat</span>
            <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white/25 bg-white/[0.06] text-white">
              <ChevronRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation-drawer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="ui-press inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/45 text-white hover:border-[#ff5c00]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          id="mobile-navigation-drawer"
          ref={drawerRef}
          className="max-h-[calc(100svh-4.25rem)] overflow-y-auto border-t border-white/10 bg-[#0b0b0f]/98 px-4 pb-6 pt-4 backdrop-blur-xl sm:px-6 md:px-8 lg:hidden"
        >
          <nav aria-label="Mobile Navigation" className="flex flex-col gap-1">
            {navItems.map((item) => {
              const isActive = activeNavLabel === item.label;
              return (
                <Link
                  key={item.label}
                  data-drawer-item
                  to={item.to}
                  onClick={(e) => handleNavClick(e, item)}
                  className={`group ui-press flex items-center justify-between rounded-xl px-4 py-3 text-base font-medium transition-colors ${
                    isActive
                      ? 'bg-[#ff5c00]/12 text-white'
                      : 'text-zinc-200 hover:bg-white/[0.05] hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  <ArrowUpRight
                    className="h-4 w-4 text-[#ff5c00] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </Link>
              );
            })}
          </nav>

          <div className="mt-4 flex flex-col gap-3 border-t border-white/10 pt-4 sm:flex-row">
            {resumeHref && (
              <a
                href={resumeHref}
                target="_blank"
                rel="noopener noreferrer"
                download={profile?.resumeFileName || 'Resume.pdf'}
                className="btn-dark-pill inline-flex flex-1 items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-medium"
              >
                <Download className="h-4 w-4 text-[#ff5c00]" aria-hidden="true" />
                Download Resume
              </a>
            )}
            <Link
              to="/contact"
              onClick={() => setMobileOpen(false)}
              className="btn-hero-glow-pill inline-flex flex-1 items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold"
            >
              Chat With Me
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
