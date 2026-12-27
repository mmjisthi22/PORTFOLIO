/**
 * Helpers for matching technology names used in projects/experience
 * against Skill records managed in the Admin Panel.
 */

export function normalizeTechName(name) {
  return String(name || '')
    .trim()
    .toLowerCase();
}

/**
 * Builds a case-insensitive lookup map from skill name -> skill record
 * so project & experience technology badges automatically inherit custom iconKey/iconUrl/categorySlug.
 */
export function buildSkillLookupMap(skills = []) {
  const map = new Map();
  for (const skill of skills || []) {
    const key = normalizeTechName(skill?.name);
    if (key && !map.has(key)) {
      map.set(key, skill);
    }
  }
  return map;
}

export function getSkillMeta(skillMap, techName) {
  if (!skillMap || !techName) return null;
  return skillMap.get(normalizeTechName(techName)) || null;
}

/**
 * Deduplicates a technology list case-insensitively while preserving original order & casing.
 */
export function dedupeTechnologies(list = []) {
  const seen = new Set();
  const result = [];
  for (const raw of list || []) {
    const cleaned = String(raw || '').trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
  }
  return result;
}

/**
 * Aggregates every unique technology used across all projects with usage counts
 * and the list of project titles using each technology.
 */
export function aggregateProjectTechnologies(projects = []) {
  const map = new Map();

  for (const project of projects || []) {
    const seenInProject = new Set();
    for (const rawTech of project?.technologies || []) {
      const name = String(rawTech || '').trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (seenInProject.has(key)) continue;
      seenInProject.add(key);

      if (!map.has(key)) {
        map.set(key, {
          key,
          name,
          count: 0,
          projects: [],
        });
      }
      const entry = map.get(key);
      entry.count += 1;
      if (project.title) {
        entry.projects.push(project.title);
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

