import React, { useState } from 'react';
import { ExternalLink, FileText, GraduationCap, ShieldCheck } from 'lucide-react';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { ScrollReveal } from '@/components/animations/ScrollReveal';
import { SectionBlock } from '@/components/common/SectionBlock';
import { formatMonthYear } from '@/utils/formatters';
import { sanitizeProjectUrl } from '@/utils/security';

function CertificationVisual({ cert }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (cert.imageUrl && !imgFailed) {
    return (
      <img
        src={cert.imageUrl}
        alt={`${cert.title} certificate`}
        loading="lazy"
        onError={() => setImgFailed(true)}
        className="aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
      />
    );
  }

  return (
    <div className="flex aspect-[16/10] w-full flex-col items-center justify-center bg-[#121217] p-6 text-center">
      {cert.imageUrl && imgFailed ? (
        <FileText className="h-10 w-10 text-[#ff5c00]" aria-hidden="true" />
      ) : (
        <ShieldCheck className="h-10 w-10 text-[#ff5c00]" aria-hidden="true" />
      )}
      <p className="mt-2 font-pixel text-xs uppercase tracking-widest text-zinc-400">
        {cert.category || 'Certification'}
      </p>
      {cert.imageUrl && imgFailed && (
        <a
          href={cert.imageUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#ff8a47] hover:text-[#ff5c00]"
        >
          <span>View Certificate File</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      )}
    </div>
  );
}

export function EducationCertificationsSection() {
  const { education, certifications, siteSettings } = usePortfolio();

  const showEdu = siteSettings?.showEducationSection !== false && education.length > 0;
  const showCerts = siteSettings?.showCertificationsSection !== false && certifications.length > 0;

  if (!showEdu && !showCerts) return null;

  return (
    <SectionBlock id="education">
      {/* Education Block — Clean, Spacious, Zero Visual Clutter */}
      {showEdu && (
        <ScrollReveal>
          <div className="mb-8 border-l-2 border-[#ff5c00] pl-4 lg:mb-10">
            <p className="font-pixel text-xs uppercase tracking-[0.2em] text-zinc-400 sm:text-sm">
              Academic Foundation
            </p>
            <h2 className="mt-2 text-3xl font-medium text-white sm:text-4xl lg:text-5xl">
              Education
            </h2>
          </div>

          <div className="divide-y divide-white/[0.12] border-y border-white/[0.12]">
            {education.map((edu) => (
              <div
                key={edu.$id || edu.institution}
                className="grid gap-6 py-8 lg:grid-cols-12 lg:items-start"
              >
                <div className="min-w-0 lg:col-span-5">
                  <div className="flex min-w-0 items-start gap-3.5">
                    <GraduationCap className="mt-1 h-6 w-6 shrink-0 text-[#ff5c00]" aria-hidden="true" />
                    <div className="min-w-0">
                      <h3 className="text-xl font-semibold text-white sm:text-2xl">{edu.degree}</h3>
                      <p className="mt-1 text-base text-zinc-300">{edu.institution}</p>
                      <p className="mt-1.5 text-sm font-medium text-[#ff8a47]">{edu.studyPeriod}</p>
                    </div>
                  </div>
                </div>

                <div className="min-w-0 lg:col-span-7">
                  {edu.description && (
                    <p className="text-base leading-relaxed text-zinc-400">{edu.description}</p>
                  )}

                  {edu.relevantSubjects?.length > 0 && (
                    <div className="mt-5 flex flex-wrap gap-2">
                      {edu.relevantSubjects.map((subj, idx) => (
                        <span
                          key={idx}
                          className="rounded-full border border-white/12 bg-[#121216] px-3.5 py-1.5 text-sm text-zinc-300"
                        >
                          {subj}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </ScrollReveal>
      )}

      {/* Certifications & Achievements — Image-First Clean Presentation */}
      {showCerts && (
        <ScrollReveal
          staggerSelector=".cert-card"
          className={showEdu ? 'mt-10 sm:mt-12' : ''}
        >
          <div className="mb-8 text-center lg:mb-10">
            <h2 className="text-3xl font-medium text-white sm:text-4xl lg:text-5xl">
              Certifications &amp; <span className="text-[#ff5c00]">Achievements</span>
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-base text-zinc-400">
              Verified certifications, technical courses, and engineering milestones.
            </p>
          </div>

          <div className="grid gap-6 sm:gap-8 md:grid-cols-2 lg:grid-cols-3">
            {certifications.map((cert) => {
              const verifyHref = sanitizeProjectUrl(cert.verificationUrl, 'demo');
              return (
                <article
                  key={cert.$id || cert.title}
                  className="cert-card ui-card-interactive group flex min-w-0 flex-col rounded-3xl border border-white/[0.1] bg-[#101015]/95 p-5 transition-colors hover:border-[#ff5c00]/35 sm:p-6"
                >
                  {/* Clean Unobstructed Visual Frame */}
                  <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#101015]">
                    <CertificationVisual cert={cert} />
                  </div>

                  {/* Clean Details Below Image */}
                  <div className="mt-5 flex flex-1 flex-col">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-zinc-400">
                      <span className="font-medium text-[#ff8a47]">{cert.issuer}</span>
                      {cert.issueDate && <span>{formatMonthYear(cert.issueDate)}</span>}
                    </div>

                    <h3 className="mt-2 text-xl font-semibold leading-snug text-white">{cert.title}</h3>

                    {cert.description && (
                      <p className="mt-2.5 text-sm leading-relaxed text-zinc-400 sm:text-base">
                        {cert.description}
                      </p>
                    )}

                    {verifyHref && (
                      <div className="mt-auto pt-5">
                        <div className="border-t border-white/[0.08] pt-4">
                          <a
                            href={verifyHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#ff7a29] transition-colors hover:text-[#ff5c00]"
                          >
                            <span>Verify Credential</span>
                            <ExternalLink className="h-4 w-4" aria-hidden="true" />
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </ScrollReveal>
      )}
    </SectionBlock>
  );
}
