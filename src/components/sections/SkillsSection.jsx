import React, { useEffect, useMemo, useRef, useState } from 'react';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { TechLogo } from '@/assets/icons/TechIcons';
import { ScrollReveal } from '@/components/animations/ScrollReveal';
import { SectionBlock } from '@/components/common/SectionBlock';
import { gsap, prefersReducedMotion } from '@/components/animations/gsapConfig';

const INITIAL_ALL_COUNT = 6;

export function SkillsSection() {
  const { skillCategories, skills } = usePortfolio();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [showAllSkills, setShowAllSkills] = useState(false);
  const gridRef = useRef(null);

  const categorySkills = useMemo(() => {
    if (selectedCategory === 'all') return skills;
    return skills.filter((s) => s.categorySlug === selectedCategory);
  }, [skills, selectedCategory]);

  const displayedSkills = useMemo(() => {
    if (selectedCategory !== 'all' || showAllSkills) return categorySkills;
    return categorySkills.slice(0, INITIAL_ALL_COUNT);
  }, [categorySkills, selectedCategory, showAllSkills]);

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
  }, [selectedCategory, displayedSkills.length]);

  if (!skills.length) return null;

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
              Full-stack languages, frameworks &amp; engineering tools
            </p>

            {/* Clean Category Filter Tabs */}
            <div
              role="tablist"
              aria-label="Filter skills by category"
              className="mt-6 flex flex-wrap gap-2 lg:mt-8"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === 'all'}
                onClick={() => setSelectedCategory('all')}
                className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                  selectedCategory === 'all'
                    ? 'bg-[#ff5c00] text-white'
                    : 'border border-white/12 bg-[#121216] text-zinc-300 hover:border-white/30 hover:text-white'
                }`}
              >
                All ({skills.length})
              </button>

              {skillCategories.map((cat) => {
                const count = skills.filter((s) => s.categorySlug === cat.slug).length;
                if (count === 0) return null;
                const active = selectedCategory === cat.slug;
                return (
                  <button
                    key={cat.$id || cat.slug}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategory(cat.slug)}
                    className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#ff5c00] text-white'
                        : 'border border-white/12 bg-[#121216] text-zinc-300 hover:border-white/30 hover:text-white'
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Center Vertical Hairline Divider (Reference Image 3 signature separator) */}
          <div className="hidden h-full justify-center lg:col-span-1 lg:flex" aria-hidden="true">
            <div className="h-full min-h-[260px] w-px bg-white/12" />
          </div>

          {/* Right Spacious Circular Nodes (Clean, uncluttered, readable labels) */}
          <div className="min-w-0 lg:col-span-6 lg:pl-6">
            <div
              ref={gridRef}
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

            {selectedCategory === 'all' && categorySkills.length > INITIAL_ALL_COUNT && (
              <div className="mt-6 flex justify-center sm:justify-start">
                <button
                  type="button"
                  onClick={() => setShowAllSkills((prev) => !prev)}
                  className="btn-dark-pill rounded-full px-5 py-2.5 text-sm font-medium text-zinc-200"
                >
                  {showAllSkills
                    ? 'Show fewer technologies'
                    : `Show all ${categorySkills.length} technologies`}
                </button>
              </div>
            )}
          </div>
        </div>
      </ScrollReveal>
    </SectionBlock>
  );
}
