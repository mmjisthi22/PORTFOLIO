import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Compass, Download, Sparkles, Target } from 'lucide-react';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { SeoHead } from '@/components/common/SeoHead';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { ScrollReveal } from '@/components/animations/ScrollReveal';
import { PageEntrance } from '@/components/animations/PageTransition';
import { ClipRevealImage } from '@/components/animations/ClipRevealImage';
import { SkillsSection } from '@/components/sections/SkillsSection';
import { EducationCertificationsSection } from '@/components/sections/EducationCertificationsSection';
import { LOCAL_ASSETS } from '@/constants/assets';
import { buildBreadcrumbSchema, buildPersonSchema } from '@/services/seo/seoService';
import { sanitizeUrl } from '@/utils/security';

export default function AboutPage() {
  const { about, profile, projects, socialLinks, seoMetadata } = usePortfolio();
  const defaultSeo = seoMetadata.find((m) => m.pageKey === 'default');

  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'About', path: '/about' },
  ];

  const schemas = [
    buildPersonSchema({ profile, socialLinks, canonicalDomain: defaultSeo?.canonicalDomain }),
    buildBreadcrumbSchema(breadcrumbs, defaultSeo?.canonicalDomain),
  ];

  const resumeHref = sanitizeUrl(profile?.resumeUrl, { allowRelative: false });
  const avatarSrc = profile?.avatarUrl || LOCAL_ASSETS.heroPortrait.webp;

  const detailCardCount = [
    Boolean(about?.careerObjectives),
    Boolean(about?.problemSolvingApproach),
    Boolean(about?.strengths?.length),
  ].filter(Boolean).length;

  const detailGridClass =
    detailCardCount === 1
      ? 'lg:grid-cols-1'
      : detailCardCount === 2
        ? 'lg:grid-cols-2'
        : 'lg:grid-cols-3';

  return (
    <div className="pt-[5.75rem] sm:pt-[6.75rem]">
      <SeoHead pageKey="about" overrides={{ path: '/about' }} schemas={schemas} />

      <PageEntrance className="site-container pb-8 sm:pb-10 lg:pb-12">
        <div data-page-enter>
          <Breadcrumbs items={breadcrumbs} />
        </div>

        {/* Editorial About Hero Card (only renders when profile or about data is present) */}
        {(about || profile) && (
          <div data-page-enter className="editorial-frame editorial-frame-glow p-6 sm:p-8 lg:p-12">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-10">
              <div className="min-w-0 lg:col-span-7">
                <p className="font-pixel text-xs uppercase tracking-[0.2em] text-[#ff5c00] sm:text-sm">About Me</p>
                {(about?.headline || profile?.roleTitle) && (
                  <h1 className="mt-3 text-3xl font-semibold leading-tight text-white sm:text-4xl lg:text-5xl">
                    {about?.headline || profile?.roleTitle}
                  </h1>
                )}
                {(about?.leadParagraph || profile?.shortBio) && (
                  <p className="mt-4 text-base leading-relaxed text-zinc-200 sm:mt-5 sm:text-lg">
                    {about?.leadParagraph || profile?.shortBio}
                  </p>
                )}
                {about?.background && (
                  <p className="mt-4 text-base leading-relaxed text-zinc-400">{about.background}</p>
                )}

                <div id="resume" className="mt-6 flex flex-wrap items-center gap-3 sm:mt-8">
                  {resumeHref && (
                    <a
                      href={resumeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      download={profile?.resumeFileName || 'Resume.pdf'}
                      className="btn-orange-pill inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      <span>Download Resume / CV</span>
                    </a>
                  )}
                  {projects.length > 0 && (
                    <Link
                      to="/projects"
                      className={`${resumeHref ? 'btn-dark-pill' : 'btn-orange-pill'} inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-medium`}
                    >
                      <span>Explore Projects</span>
                      <ArrowRight className={`h-4 w-4 ${resumeHref ? 'text-[#ff5c00]' : ''}`} aria-hidden="true" />
                    </Link>
                  )}
                  {!resumeHref && (
                    <Link
                      to="/contact"
                      className={`${projects.length > 0 ? 'btn-dark-pill' : 'btn-orange-pill'} inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-medium`}
                    >
                      <span>Get in Touch</span>
                    </Link>
                  )}
                </div>
              </div>

              <div className="min-w-0 lg:col-span-5">
                <div className="relative mx-auto max-w-sm overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-[#ff5c00]/30 via-[#15151c] to-[#0b0b0f] pt-6">
                  <ClipRevealImage
                    src={avatarSrc}
                    alt={`${profile?.fullName || profile?.monogram || 'Developer'} portrait`}
                    loading="eager"
                    imgClassName="hero-portrait-mask mx-auto h-auto w-11/12 object-contain"
                  />
                  {(profile?.fullName || profile?.roleTitle || profile?.location) && (
                    <div className="border-t border-white/[0.08] bg-[#101015]/90 p-5">
                      {profile?.fullName && (
                        <p className="font-['Sora'] text-lg font-bold text-white">
                          {profile.fullName}
                        </p>
                      )}
                      {profile?.roleTitle && (
                        <p className="text-xs text-zinc-400">{profile.roleTitle}</p>
                      )}
                      {profile?.location && (
                        <p className="mt-1 text-xs text-[#ff8a47]">{profile.location}</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Objectives, Problem-Solving & Strengths (only renders populated cards) */}
        {about && detailCardCount > 0 && (
          <ScrollReveal staggerSelector=".about-detail-card" className={`mt-8 grid gap-6 ${detailGridClass}`}>
            {about.careerObjectives && (
              <div className="about-detail-card min-w-0 rounded-3xl border border-white/[0.08] bg-[#101015] p-6 sm:p-7">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#ff5c00]/15 text-[#ff5c00]">
                  <Target className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="mt-4 text-lg font-bold text-white">Career Objectives</h2>
                <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                  {about.careerObjectives}
                </p>
              </div>
            )}

            {about.problemSolvingApproach && (
              <div className="about-detail-card min-w-0 rounded-3xl border border-white/[0.08] bg-[#101015] p-6 sm:p-7">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#ff5c00]/15 text-[#ff5c00]">
                  <Compass className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="mt-4 text-lg font-bold text-white">Problem-Solving Approach</h2>
                <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                  {about.problemSolvingApproach}
                </p>
              </div>
            )}

            {about.strengths?.length > 0 && (
              <div className="about-detail-card min-w-0 rounded-3xl border border-white/[0.08] bg-[#101015] p-6 sm:p-7">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#ff5c00]/15 text-[#ff5c00]">
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="mt-4 text-lg font-bold text-white">Strengths &amp; Interests</h2>
                <ul className="mt-3 space-y-2 text-sm text-zinc-300">
                  {about.strengths.map((s, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#ff5c00]" aria-hidden="true" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </ScrollReveal>
        )}
      </PageEntrance>

      <div className="section-stack">
        <SkillsSection />
        <EducationCertificationsSection />
      </div>
    </div>
  );
}
