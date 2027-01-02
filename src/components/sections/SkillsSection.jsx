import React, { useEffect, useMemo, useRef, useState } from 'react';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { TechLogo } from '@/assets/icons/TechIcons';
import { ScrollReveal } from '@/components/animations/ScrollReveal';
import { SectionBlock } from '@/components/common/SectionBlock';
import { gsap, prefersReducedMotion } from '@/components/animations/gsapConfig';

const UNCATEGORIZED_SLUG = '__uncategorized__';

export function SkillsSection() {
  const { skillCategories, skills } = usePortfolio();
  const [selectedCategory, setSelectedCategory] = useState('');
  const gridRef = useRef(null);

  const groupedCategories = useMemo(() => {
    const groups = [];
    const knownSlugs = new Set();

    for (const cat of skillCategories) {
      knownSlugs.add(cat.slug);
      const items = skills.filter((s) => s.categorySlug === cat.slug);
      if (items.length > 0) {
        groups.push({
          id: cat.$id || cat.slug,
          slug: cat.slug,
          name: cat.name,
          skills: items,
        });
      }
    }

    const uncategorized = skills.filter((s) => !s.categorySlug || !knownSlugs.has(s.categorySlug));
    if (uncategorized.length > 0) {
      groups.push({
        id: UNCATEGORIZED_SLUG,
        slug: UNCATEGORIZED_SLUG,
        name: 'Other',
        skills: uncategorized,
      });
    }

    return groups;
  }, [skillCategories, skills]);

  const activeCategorySlug = useMemo(() => {
    if (groupedCategories.some((g) => g.slug === selectedCategory)) {
      return selectedCategory;
    }
    return groupedCategories[0]?.slug || '';
  }, [groupedCategories, selectedCategory]);

  const activeGroup = useMemo(
    () => groupedCategories.find((g) => g.slug === activeCategorySlug) || null,
    [groupedCategories, activeCategorySlug],
  );

  const displayedSkills = activeGroup?.skills || [];

  useEffect(() => {
    if (!gridRef.current || prefersReducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.skill-node-item',
        { scale: 0.94, opacity: 0 },
        {
          scale: 1,
          opacity: 1,
          duration: 0.34,
          stagger: 0.03,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        },
      );
    }, gridRef);
    return () => ctx.revert();
  }, [activeCategorySlug, displayedSkills.length]);

  if (!skills.length || !groupedCategories.length) return null;

  return (
    <SectionBlock id="skills">
      <ScrollReveal>
        {/* Split Editorial Layout matching Reference Image 3 ("Over 14 years | vertical line | circular nodes") */}
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-0">
          {/* Left Editorial Typographic Statement */}
          <div className="min-w-0 lg:col-span-5 lg:pr-10 xl:pr-12">
            <h2 className="font-['Sora'] text-[clamp(2.125rem,7.5vw,4.25rem)] font-medium leading-[1.06] tracking-tight text-white">
              <span className="inline-flex flex-wrap items-baseline gap-x-3">
                <span>Core</span>
                <span className="font-pixel text-[clamp(2.25rem,8vw,4.5rem)] font-normal text-[#ff5c00]">
                  {skills.length}+
                </span>
              </span>
              <span className="mt-1 block">Technologies</span>
            </h2>
            <p className="mt-3 text-base text-zinc-400">
              Full-stack languages, frameworks &amp; engineering tools organized by category
            </p>

            {/* Categorized Filter Tabs */}
            <div
              role="tablist"
              aria-label="Filter skills by category"
              className="mt-6 flex flex-wrap gap-2 lg:mt-8"
            >
              {groupedCategories.map((group) => {
                const active = activeCategorySlug === group.slug;
                return (
                  <button
                    key={group.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategory(group.slug)}
                    className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#ff5c00] text-white'
                        : 'border border-white/12 bg-[#121216] text-zinc-300 hover:border-white/30 hover:text-white'
                    }`}
                  >
                    {group.name}
                    <span className={`ml-1.5 text-xs ${active ? 'text-white/85' : 'text-zinc-500'}`}>
                      ({group.skills.length})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Center Vertical Hairline Divider (Reference Image 3 signature separator) */}
          <div className="hidden h-full justify-center lg:col-span-1 lg:flex" aria-hidden="true">
            <div className="h-full min-h-[260px] w-px bg-white/12" />
          </div>

          {/* Right Spacious Circular Nodes for the Active Category */}
          <div className="min-w-0 lg:col-span-6 lg:pl-6">
            {activeGroup && (
              <div className="mb-4 flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold uppercase tracking-[0.14em] text-zinc-400">
                  {activeGroup.name}
                </h3>
                <span className="text-xs text-zinc-500">
                  {displayedSkills.length} {displayedSkills.length === 1 ? 'skill' : 'skills'}
                </span>
              </div>
            )}

            <div
              ref={gridRef}
              role="tabpanel"
              aria-label={activeGroup ? `${activeGroup.name} skills` : 'Skills'}
              className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4"
            >
              {displayedSkills.map((skill) => (
                <div
                  key={skill.$id || skill.name}
                  className="skill-node-item skill-orbit-node group mx-auto flex aspect-square w-full max-w-[168px] flex-col items-center justify-center rounded-full p-3 text-center sm:p-4"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/[0.03] transition-transform duration-300 group-hover:scale-110">
                    <TechLogo
                      name={skill.name}
                      iconKey={skill.iconKey}
                      iconUrl={skill.iconUrl}
                      categorySlug={skill.categorySlug}
                      className="h-7 w-7"
                    />
                  </div>
                  <span className="mt-2.5 line-clamp-2 text-sm font-medium leading-tight text-zinc-100 group-hover:text-white">
                    {skill.name}
                  </span>
                  {skill.proficiencyLabel ? (
                    <span className="mt-1 text-xs text-[#ff8a47]">{skill.proficiencyLabel}</span>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </div>
      </ScrollReveal>
    </SectionBlock>
  );
}
