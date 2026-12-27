import React, { useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { ScrollReveal } from '@/components/animations/ScrollReveal';
import { SectionBlock } from '@/components/common/SectionBlock';
import { TechBadge } from '@/assets/icons/TechIcons';
import { buildSkillLookupMap, dedupeTechnologies, getSkillMeta } from '@/utils/skillLookup';
import { formatMonthYear, padIndex } from '@/utils/formatters';

export function ExperienceSection() {
  const { experience, profile, skills } = usePortfolio();
  const skillMap = useMemo(() => buildSkillLookupMap(skills), [skills]);
  const [activeId, setActiveId] = useState(null);

  if (!experience.length) return null;

  const selectedId = activeId || experience[0]?.$id || 0;
  const monogram = profile?.monogram || 'MJ';

  return (
    <SectionBlock id="experience">
      <ScrollReveal>
        {/* Minimalist Editorial Accordion matching Reference Image 4 */}
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left Column: Vertical Orange Bar + Pixel Label + Rotating Monogram Stamp */}
          <div className="flex flex-col justify-between gap-8 lg:col-span-4">
            <div className="border-l-2 border-[#ff5c00] pl-4">
              <p className="font-pixel text-sm leading-snug tracking-wider text-white sm:text-base">
                EXPERIENCE
                <span className="block">&amp; ROLES</span>
              </p>
            </div>

            {/* Rotating Circular Monogram Stamp */}
            <div className="hidden items-center lg:flex" aria-hidden="true">
              <div className="relative flex h-28 w-28 items-center justify-center rounded-full border border-white/15 bg-[#0d0d11]">
                <svg viewBox="0 0 100 100" className="animate-slow-spin h-24 w-24">
                  <defs>
                    <path
                      id="monogramCirclePath"
                      d="M 50, 50 m -36, 0 a 36,36 0 1,1 72,0 a 36,36 0 1,1 -72,0"
                    />
                  </defs>
                  <text fill="#d4d4d8" fontSize="8" fontWeight="500" letterSpacing="2.4">
                    <textPath href="#monogramCirclePath">
                      SOFTWARE ENGINEERING · EXPERIENCE ·
                    </textPath>
                  </text>
                </svg>
                <span className="absolute font-['Sora'] text-xl font-bold italic text-white">
                  {monogram}
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Clean Hairline-Separated Interactive Rows */}
          <div className="min-w-0 lg:col-span-8">
            <div className="divide-y divide-white/[0.12]">
              {experience.map((item, index) => {
                const keyId = item.$id || index;
                const isActive = keyId === selectedId;
                const period = `${formatMonthYear(item.startDate)} – ${
                  item.isCurrent ? 'Present' : formatMonthYear(item.endDate) || 'Present'
                }`;

                return (
                  <article key={keyId} className="py-6 first:pt-0 sm:py-8">
                    <button
                      type="button"
                      onClick={() => setActiveId(keyId)}
                      aria-expanded={isActive}
                      className="group flex w-full items-start justify-between gap-4 text-left"
                    >
                      <div className="flex min-w-0 items-baseline gap-3 sm:gap-5">
                        <span
                          className={`font-pixel shrink-0 text-sm transition-colors sm:text-base ${
                            isActive ? 'text-[#ff5c00]' : 'text-zinc-600 group-hover:text-zinc-400'
                          }`}
                        >
                          {padIndex(index + 1)}.
                        </span>
                        <h3
                          className={`font-['Sora'] text-xl font-normal leading-snug tracking-tight transition-colors sm:text-3xl lg:text-4xl xl:text-5xl ${
                            isActive
                              ? 'text-white underline decoration-white/85 decoration-2 underline-offset-8'
                              : 'text-zinc-600 group-hover:text-zinc-300'
                          }`}
                        >
                          {item.jobTitle}
                        </h3>
                      </div>

                      {/* Vibrant Orange Circle Arrow matching Reference Image 4 */}
                      <span
                        className={`mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all sm:h-11 sm:w-11 ${
                          isActive
                            ? 'bg-gradient-to-br from-[#ff8a3d] to-[#ff5c00] text-white shadow-[0_0_20px_rgba(255,92,0,0.45)]'
                            : 'border border-white/12 bg-white/[0.03] text-zinc-500 group-hover:border-[#ff5c00]/60 group-hover:text-white'
                        }`}
                        aria-hidden="true"
                      >
                        <ChevronRight
                          className={`h-5 w-5 transition-transform ${isActive ? 'rotate-90' : ''}`}
                        />
                      </span>
                    </button>

                    {/* Active Role Details: Single Clean Metadata Pill + Concise Bullet Points */}
                    {isActive && (
                      <div className="mt-5 pl-0 sm:mt-6 sm:pl-10 lg:pl-12">
                        <div className="inline-flex max-w-full flex-wrap items-center gap-x-2.5 gap-y-1 rounded-2xl border border-white/15 bg-white/[0.02] px-4 py-2 text-sm text-zinc-300 sm:rounded-full sm:px-5">
                          <span className="font-medium text-white">{item.organization}</span>
                          <span className="text-[#ff5c00]" aria-hidden="true">•</span>
                          <span>{period}</span>
                          {item.location && (
                            <>
                              <span className="text-[#ff5c00]" aria-hidden="true">•</span>
                              <span>{item.location}</span>
                            </>
                          )}
                        </div>

                        {item.responsibilities?.length > 0 && (
                          <ul className="mt-5 space-y-2.5 text-base leading-relaxed text-zinc-300">
                            {item.responsibilities.slice(0, 3).map((point, i) => (
                              <li key={i} className="flex items-start gap-3">
                                <span
                                  className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5c00]"
                                  aria-hidden="true"
                                />
                                <span>{point}</span>
                              </li>
                            ))}
                          </ul>
                        )}

                        {item.technologies?.length > 0 && (
                          <div className="mt-5 flex flex-wrap gap-2">
                            {dedupeTechnologies(item.technologies).map((tech) => {
                              const meta = getSkillMeta(skillMap, tech);
                              return (
                                <TechBadge
                                  key={tech}
                                  name={tech}
                                  iconKey={meta?.iconKey}
                                  iconUrl={meta?.iconUrl}
                                  categorySlug={meta?.categorySlug}
                                />
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </ScrollReveal>
    </SectionBlock>
  );
}
