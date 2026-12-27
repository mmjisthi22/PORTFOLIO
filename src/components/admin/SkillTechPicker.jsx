import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Plus, Search, Sparkles, X } from 'lucide-react';
import { TechLogo } from '@/assets/icons/TechIcons';
import { buildSkillLookupMap, dedupeTechnologies, getSkillMeta, normalizeTechName } from '@/utils/skillLookup';

/**
 * Interactive technology selector for Admin forms (Projects & Experience).
 * Lets admins pick technologies directly from Skills created in the Admin Panel,
 * filter by category/search, and optionally add custom technologies.
 */
export function SkillTechPicker({
  id = 'skill-tech-picker',
  label = 'Project Technologies',
  skills = [],
  categories = [],
  value = [],
  onChange,
  hint = 'Select technologies from your Skills library or add a custom technology below.',
}) {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [customInput, setCustomInput] = useState('');

  const selected = useMemo(() => dedupeTechnologies(value), [value]);
  const selectedKeys = useMemo(() => new Set(selected.map(normalizeTechName)), [selected]);
  const skillMap = useMemo(() => buildSkillLookupMap(skills), [skills]);

  const categoryNameMap = useMemo(() => {
    const map = new Map();
    for (const cat of categories || []) {
      if (cat?.slug) map.set(cat.slug, cat.name || cat.slug);
    }
    return map;
  }, [categories]);

  const availableCategories = useMemo(() => {
    const usedSlugs = new Set((skills || []).map((s) => s.categorySlug).filter(Boolean));
    const ordered = (categories || []).filter((c) => usedSlugs.has(c.slug));
    // Include any skill categorySlug that doesn't have a category record
    const knownSlugs = new Set(ordered.map((c) => c.slug));
    for (const slug of usedSlugs) {
      if (!knownSlugs.has(slug)) {
        ordered.push({ slug, name: slug });
      }
    }
    return ordered;
  }, [skills, categories]);

  const filteredSkills = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (skills || []).filter((sk) => {
      if (activeCategory !== 'all' && sk.categorySlug !== activeCategory) return false;
      if (q) {
        const catLabel = categoryNameMap.get(sk.categorySlug) || sk.categorySlug || '';
        return (
          sk.name?.toLowerCase().includes(q) ||
          catLabel.toLowerCase().includes(q) ||
          sk.iconKey?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [skills, activeCategory, search, categoryNameMap]);

  const toggleTechnology = (techName) => {
    const key = normalizeTechName(techName);
    if (!key) return;
    if (selectedKeys.has(key)) {
      onChange(selected.filter((item) => normalizeTechName(item) !== key));
    } else {
      onChange([...selected, String(techName).trim()]);
    }
  };

  const handleAddCustom = () => {
    const parts = customInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!parts.length) return;
    onChange(dedupeTechnologies([...selected, ...parts]));
    setCustomInput('');
  };

  const handleCustomKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddCustom();
    }
  };

  return (
    <div id={id} className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={`${id}-search`} className="block text-xs font-medium text-zinc-300">
          {label} <span className="text-zinc-500">({selected.length} selected)</span>
        </label>
        {selected.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="text-[11px] font-medium text-zinc-400 transition-colors hover:text-red-400"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Selected Technologies Strip */}
      <div className="min-h-[52px] rounded-xl border border-white/10 bg-[#14141b] p-3">
        {selected.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {selected.map((tech) => {
              const meta = getSkillMeta(skillMap, tech);
              return (
                <span
                  key={normalizeTechName(tech)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#ff5c00]/45 bg-[#ff5c00]/12 py-1 pl-2.5 pr-1.5 text-xs font-medium text-white"
                >
                  <TechLogo
                    name={tech}
                    iconKey={meta?.iconKey}
                    iconUrl={meta?.iconUrl}
                    categorySlug={meta?.categorySlug}
                    className="h-3.5 w-3.5 shrink-0"
                  />
                  <span>{tech}</span>
                  <button
                    type="button"
                    onClick={() => toggleTechnology(tech)}
                    aria-label={`Remove ${tech}`}
                    className="ml-0.5 flex h-4 w-4 items-center justify-center rounded-full text-zinc-300 transition-colors hover:bg-white/15 hover:text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              );
            })}
          </div>
        ) : (
          <p className="py-1 text-xs text-zinc-500">
            No technologies selected yet. Click skills below to attach them to this project.
          </p>
        )}
      </div>

      {/* Skills Library Picker */}
      <div className="rounded-xl border border-white/10 bg-[#121218] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
            <Sparkles className="h-3.5 w-3.5 text-[#ff5c00]" aria-hidden="true" />
            <span>Select from Your Skills ({skills.length})</span>
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <input
              id={`${id}-search`}
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search skills..."
              className="w-full rounded-lg border border-white/10 bg-[#171720] py-1.5 pl-8 pr-3 text-xs text-white placeholder-zinc-500 focus:border-[#ff5c00] focus:outline-none"
            />
          </div>
        </div>

        {/* Category Tabs */}
        {availableCategories.length > 1 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                activeCategory === 'all'
                  ? 'bg-[#ff5c00] text-white'
                  : 'border border-white/10 bg-[#181822] text-zinc-400 hover:text-white'
              }`}
            >
              All ({skills.length})
            </button>
            {availableCategories.map((cat) => (
              <button
                key={cat.slug}
                type="button"
                onClick={() => setActiveCategory(cat.slug)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  activeCategory === cat.slug
                    ? 'bg-[#ff5c00] text-white'
                    : 'border border-white/10 bg-[#181822] text-zinc-400 hover:text-white'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}

        {/* Clickable Skill Chips Grid */}
        {skills.length === 0 ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-[#16161e] px-3 py-2.5 text-xs text-zinc-400">
            <span>No skills found in your Skills library yet.</span>
            <Link to="/admin/skills" className="font-semibold text-[#ff8a47] hover:text-[#ff5c00]">
              Manage Skills →
            </Link>
          </div>
        ) : filteredSkills.length > 0 ? (
          <div className="mt-3 flex max-h-48 flex-wrap gap-2 overflow-y-auto pr-1">
            {filteredSkills.map((skill) => {
              const isSelected = selectedKeys.has(normalizeTechName(skill.name));
              return (
                <button
                  key={skill.$id || skill.name}
                  type="button"
                  onClick={() => toggleTechnology(skill.name)}
                  aria-label={skill.name}
                  aria-pressed={isSelected}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-all ${
                    isSelected
                      ? 'border-[#ff5c00] bg-[#ff5c00]/18 text-white shadow-[0_0_16px_-6px_rgba(255,92,0,0.75)]'
                      : 'border-white/10 bg-[#171720] text-zinc-300 hover:border-white/25 hover:text-white'
                  }`}
                >
                  <TechLogo
                    name={skill.name}
                    iconKey={skill.iconKey}
                    iconUrl={skill.iconUrl}
                    categorySlug={skill.categorySlug}
                    className="h-3.5 w-3.5 shrink-0"
                  />
                  <span>{skill.name}</span>
                  {isSelected && <Check className="h-3 w-3 text-[#ff8a47]" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="mt-3 text-xs text-zinc-500">No skills match "{search}".</p>
        )}

        {/* Optional Custom Technology Input */}
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3">
          <input
            type="text"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            onKeyDown={handleCustomKeyDown}
            placeholder="Add custom technology (e.g. WebSockets, Stripe)..."
            aria-label="Add custom technology"
            className="min-w-[180px] flex-1 rounded-lg border border-white/10 bg-[#171720] px-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:border-[#ff5c00] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleAddCustom}
            disabled={!customInput.trim()}
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#1b1b25] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-[#ff5c00] hover:text-white disabled:opacity-45"
          >
            <Plus className="h-3.5 w-3.5 text-[#ff5c00]" aria-hidden="true" />
            <span>Add</span>
          </button>
        </div>
      </div>

      {hint && <p className="text-[11px] text-zinc-500">{hint}</p>}
    </div>
  );
}
