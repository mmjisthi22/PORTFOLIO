import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, ChevronUp, Globe } from 'lucide-react';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { SocialIcon } from '@/components/common/SocialIcon';
import { sanitizeProjectUrl, sanitizeUrl } from '@/utils/security';

export function Footer() {
  const { profile, about, socialLinks, siteSettings, skills, projects, blogPosts } = usePortfolio();
  const currentYear = new Date().getFullYear();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const quickLinks = [
    ...(siteSettings?.showAboutSection !== false && (about || profile) ? [{ label: 'About', to: '/about' }] : []),
    ...(siteSettings?.showSkillsSection !== false && skills.length > 0
      ? [{ label: 'Skills', to: '/#skills' }]
      : []),
    ...(siteSettings?.showProjectsSection !== false && projects.length > 0
      ? [{ label: 'Projects', to: '/projects' }]
      : []),
    ...(siteSettings?.enableBlog && blogPosts.length > 0 ? [{ label: 'Blog', to: '/blog' }] : []),
    ...(siteSettings?.showContactSection !== false ? [{ label: 'Contact', to: '/contact' }] : []),
  ];

  const resumeHref = sanitizeUrl(profile?.resumeUrl, { allowRelative: false });
  const validSocialLinks = socialLinks
    .slice(0, 4)
    .map((social) => {
      const href = social.url?.startsWith('mailto:')
        ? sanitizeUrl(social.url, { allowRelative: false })
        : sanitizeProjectUrl(social.url, 'social');
      return href ? { ...social, href } : null;
    })
    .filter(Boolean);

  return (
    <footer className="w-full border-t border-white/[0.06] bg-[#0b0b0f]/80 py-8 sm:py-10">
      <div className="site-container">
      {/* Minimalist Framed Footer matching Reference Image 7 */}
      <div className="editorial-frame editorial-frame-glow p-6 sm:p-8 lg:p-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-12 lg:gap-10">
          {/* Column 1: Stylized Monogram + Concise 2-Line Tagline */}
          <div className="min-w-0 lg:col-span-3">
            <Link to="/" className="inline-flex items-baseline">
              <span className="bg-gradient-to-tr from-[#ff5c00] via-[#ff9d5c] to-white bg-clip-text font-['Sora'] text-3xl font-bold italic tracking-tighter text-transparent">
                {profile?.monogram || 'MJ'}
              </span>
            </Link>
            <p className="mt-4 max-w-[220px] text-sm leading-relaxed text-zinc-400">
              {siteSettings?.siteTagline || 'Engineering modern full-stack software & interfaces.'}
            </p>
          </div>

          {/* Column 2: Clean Links List */}
          <div className="min-w-0 lg:col-span-2">
            <h2 className="text-base font-semibold text-white">Links</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-zinc-300 sm:text-[15px]">
              {quickLinks.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="transition-colors hover:text-[#ff5c00]">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Location & Contact */}
          <div className="min-w-0 lg:col-span-3">
            {profile?.location && (
              <div className="mb-6">
                <h2 className="text-base font-semibold text-white">Location</h2>
                <p className="mt-2.5 text-sm text-zinc-300 sm:text-[15px]">
                  {profile.location}
                </p>
              </div>
            )}

            {(profile?.email || profile?.phone) && (
              <div>
                <h2 className="text-base font-semibold text-white">Contact</h2>
                <div className="mt-2.5 space-y-1.5 text-sm text-zinc-300 sm:text-[15px]">
                  {profile?.email && (
                    <p className="truncate">
                      <a href={`mailto:${profile.email}`} className="transition-colors hover:text-[#ff5c00]">
                        {profile.email}
                      </a>
                    </p>
                  )}
                  {profile?.phone && <p>{profile.phone}</p>}
                </div>
              </div>
            )}
          </div>

          {/* Column 4: Case Studies Pill + Globe Availability + Social Circles */}
          <div className="flex min-w-0 flex-col gap-5 lg:col-span-4 lg:items-end">
            {projects.length > 0 && (
              <Link
                to="/projects"
                className="group ui-press inline-flex w-full items-center justify-between gap-3 rounded-full border border-white/15 bg-white/[0.04] py-2 pl-4 pr-2 text-sm font-medium text-zinc-100 hover:border-[#ff5c00]/70 sm:w-auto sm:pl-5"
              >
                <span className="truncate">Check out portfolio case studies</span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#ff8a3d] to-[#ff5c00] text-white transition-transform duration-200 group-hover:translate-x-0.5">
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </Link>
            )}

            {profile?.availabilityStatus && (
              <div className="flex items-center gap-3 text-sm text-zinc-300">
                <Globe className="h-6 w-6 shrink-0 text-white/90" strokeWidth={1.5} aria-hidden="true" />
                <span className="h-7 w-px shrink-0 bg-white/25" aria-hidden="true" />
                <span className="max-w-[230px] leading-snug">
                  {profile.availabilityStatus}
                </span>
              </div>
            )}

            {(validSocialLinks.length > 0 || resumeHref) && (
              <div className="flex flex-wrap items-center gap-3">
                {validSocialLinks.map((social, idx) => {
                  const external = social.href.startsWith('http');
                  return (
                    <a
                      key={social.$id || social.label}
                      href={social.href}
                      target={external ? '_blank' : undefined}
                      rel={external ? 'noopener noreferrer' : undefined}
                      aria-label={social.label || social.platform}
                      className={`flex h-10 w-10 items-center justify-center rounded-full transition-all ${
                        idx === 0
                          ? 'bg-gradient-to-br from-[#ff8a3d] to-[#ff5c00] text-white shadow-[0_0_18px_rgba(255,92,0,0.45)]'
                          : 'border border-white/15 bg-white/[0.05] text-zinc-200 hover:border-[#ff5c00] hover:bg-[#ff5c00] hover:text-white'
                      }`}
                    >
                      <SocialIcon iconKey={social.iconKey} platform={social.platform} className="h-4 w-4" />
                    </a>
                  );
                })}

                {resumeHref && (
                  <a
                    href={resumeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    download={profile?.resumeFileName || 'Resume.pdf'}
                    className="rounded-full border border-white/15 px-4 py-2 text-sm font-medium text-zinc-200 transition-colors hover:border-[#ff5c00] hover:text-white"
                  >
                    Resume PDF
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Copyright + Subtle Utility Links + Back to Top Chevron */}
        <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-white/[0.12] pt-6 text-center text-sm text-zinc-500 sm:mt-10 sm:flex-row sm:text-left">
          <p>
            © {currentYear} {profile?.fullName || 'MJ'}. All Rights Reserved.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-5 text-sm text-zinc-400 sm:gap-6">
            {projects.length > 0 && (
              <Link to="/projects" className="transition-colors hover:text-white">
                Projects
              </Link>
            )}
            <Link to="/contact" className="transition-colors hover:text-white">
              Contact
            </Link>
            <Link to="/admin/login" className="transition-colors hover:text-white">
              Admin
            </Link>
          </div>

          <button
            type="button"
            onClick={scrollToTop}
            aria-label="Back to top"
            className="group ui-press flex h-10 w-10 items-center justify-center rounded-full border border-white/12 bg-white/[0.03] text-zinc-300 hover:border-[#ff5c00] hover:text-[#ff5c00]"
          >
            <ChevronUp className="h-5 w-5 transition-transform duration-200 group-hover:-translate-y-0.5" aria-hidden="true" />
          </button>
        </div>
      </div>
      </div>
    </footer>
  );
}
