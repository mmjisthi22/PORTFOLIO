import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Globe } from 'lucide-react';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { ScrollReveal, AnimatedCounter } from '@/components/animations/ScrollReveal';
import { SectionBlock } from '@/components/common/SectionBlock';
import { SocialIcon } from '@/components/common/SocialIcon';
import { sanitizeProjectUrl, sanitizeUrl } from '@/utils/security';

export function AboutOverviewSection() {
  const { about, profile, projects, skills, socialLinks } = usePortfolio();

  if (!about || (!about.headline && !about.leadParagraph)) return null;

  const validSocialLinks = socialLinks
    .slice(0, 3)
    .map((social) => {
      const href = social.url?.startsWith('mailto:')
        ? sanitizeUrl(social.url, { allowRelative: false })
        : sanitizeProjectUrl(social.url, 'social');
      return href ? { ...social, href } : null;
    })
    .filter(Boolean);

  // Genuine portfolio counts derived directly from Appwrite collections (only shown when > 0)
  const genuineStats = [
    {
      value: projects.length,
      suffix: '+',
      label: 'Published Projects',
    },
    {
      value: skills.length,
      suffix: '+',
      label: 'Core Technologies',
    },
    {
      value: projects.filter((p) => p.isFeatured).length || projects.length,
      suffix: '',
      label: 'Featured Builds',
    },
  ].filter((stat) => stat.value > 0);

  const statsGridClass =
    genuineStats.length === 1
      ? 'sm:grid-cols-1'
      : genuineStats.length === 2
        ? 'sm:grid-cols-2'
        : 'sm:grid-cols-3';

  return (
    <SectionBlock id="about">
      <ScrollReveal>
        {/* Single Minimalist Framed Panel matching Reference Image 2 (zero extra sub-card bloat) */}
        <div className="editorial-frame editorial-frame-glow p-6 sm:p-8 lg:p-12">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
            {/* Top-Left: Globe | Availability + Social Circles */}
            <div className="min-w-0 space-y-5 lg:col-span-4">
              {profile?.availabilityStatus && (
                <div className="flex items-center gap-3 text-sm text-zinc-300">
                  <Globe className="h-6 w-6 shrink-0 text-white/90" strokeWidth={1.5} aria-hidden="true" />
                  <span className="h-7 w-px shrink-0 bg-white/25" aria-hidden="true" />
                  <span className="max-w-[230px] leading-snug text-zinc-300">
                    {profile.availabilityStatus}
                  </span>
                </div>
              )}

              {validSocialLinks.length > 0 && (
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {validSocialLinks.map((social, idx) => {
                    const external = social.href.startsWith('http');
                    const isFirst = idx === 0;
                    return (
                      <a
                        key={social.$id || social.label}
                        href={social.href}
                        target={external ? '_blank' : undefined}
                        rel={external ? 'noopener noreferrer' : undefined}
                        aria-label={social.label}
                        className={`flex h-10 w-10 items-center justify-center rounded-full transition-all ${
                          isFirst
                            ? 'bg-gradient-to-br from-[#ff8a3d] to-[#ff5c00] text-white shadow-[0_0_18px_rgba(255,92,0,0.45)] hover:brightness-110'
                            : 'border border-white/15 bg-white/[0.05] text-zinc-200 hover:border-[#ff5c00] hover:bg-[#ff5c00] hover:text-white'
                        }`}
                      >
                        <SocialIcon iconKey={social.iconKey} platform={social.platform} className="h-4 w-4" />
                      </a>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Top-Right: Concise Two-Tone Statement (White + Muted Soft Gray matching Reference Image 2) */}
            <div className="min-w-0 lg:col-span-8 lg:text-right">
              <h2 className="font-['Sora'] text-2xl font-normal leading-[1.32] tracking-tight text-white sm:text-3xl lg:text-[2.15rem]">
                {about.headline}{' '}
                <span className="text-zinc-500">{about.leadParagraph}</span>
              </h2>

              <div className="mt-5 flex lg:justify-end">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#ff7a29] transition-colors hover:text-[#ff5c00]"
                >
                  <span>More about my background</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

          {/* Bottom Metrics Row: Only rendered when genuine positive counts exist */}
          {genuineStats.length > 0 && (
            <div className={`mt-10 grid grid-cols-1 gap-6 ${statsGridClass} sm:gap-8 lg:mt-14 lg:gap-10`}>
              {genuineStats.map((stat) => (
                <div key={stat.label} className="min-w-0">
                  <div className="font-pixel text-4xl font-normal leading-none tracking-tight text-white sm:text-5xl lg:text-6xl">
                    <AnimatedCounter value={stat.value} suffix={stat.suffix} />
                  </div>
                  <p className="mt-3 flex items-center gap-2 text-sm font-normal text-zinc-200 sm:text-[15px]">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5c00]" aria-hidden="true" />
                    <span>{stat.label}</span>
                  </p>
                  <div
                    className="mt-4 h-[1px] w-full bg-gradient-to-r from-[#ff5c00]/75 via-[#ff5c00]/45 to-white/10"
                    aria-hidden="true"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </ScrollReveal>
    </SectionBlock>
  );
}
