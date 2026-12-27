import { prefersReducedMotion, isLowPowerClient } from './gsapConfig';

/**
 * Centralized Motion System Tokens & Responsive Timing Curves.
 * Preserves the obsidian + vibrant orange editorial feel across all devices
 * while degrading gracefully on mobile, low-power hardware, and reduced-motion setups.
 */

export const MOTION_EASE = {
  enter: 'power3.out',
  exit: 'power2.in',
  ui: 'power2.out',
  indicator: 'power3.out',
  modalIn: 'power3.out',
  modalOut: 'power2.in',
};

const ROUTE_ORDER = [
  { prefix: '/about', rank: 1 },
  { prefix: '/projects/', rank: 2.5 },
  { prefix: '/projects', rank: 2 },
  { prefix: '/blog/', rank: 3.5 },
  { prefix: '/blog', rank: 3 },
  { prefix: '/contact', rank: 4 },
  { prefix: '/admin/login', rank: 10 },
  { prefix: '/admin/dashboard', rank: 11 },
  { prefix: '/admin/profile', rank: 12 },
  { prefix: '/admin/hero', rank: 13 },
  { prefix: '/admin/about', rank: 14 },
  { prefix: '/admin/skills', rank: 15 },
  { prefix: '/admin/projects', rank: 16 },
  { prefix: '/admin/experience', rank: 17 },
  { prefix: '/admin/education', rank: 18 },
  { prefix: '/admin/certifications', rank: 19 },
  { prefix: '/admin/blog', rank: 20 },
  { prefix: '/admin/messages', rank: 21 },
  { prefix: '/admin/social-links', rank: 22 },
  { prefix: '/admin/settings', rank: 23 },
];

export function getRouteRank(pathname = '/') {
  if (!pathname || pathname === '/') return 0;
  const match = ROUTE_ORDER.find((entry) => pathname.startsWith(entry.prefix));
  return match ? match.rank : 5;
}

/**
 * Returns subtle directional sign (+1 forward, -1 backward) for page transitions.
 * Browser POP (Back/Forward) honors history direction cleanly with lighter motion.
 */
export function getNavigationDirection(fromPath, toPath, navType = 'PUSH') {
  if (navType === 'POP') return -1;
  const fromRank = getRouteRank(fromPath);
  const toRank = getRouteRank(toPath);
  if (toRank === fromRank) return 1;
  return toRank > fromRank ? 1 : -1;
}

/**
 * Adapts transition durations and motion distances to desktop, tablet, mobile,
 * low-power hardware, and OS prefers-reduced-motion settings.
 */
export function getResponsiveMotionProfile() {
  if (prefersReducedMotion()) {
    return {
      tier: 'reduced',
      reduced: true,
      pageExit: 0,
      pageEnter: 0,
      popExit: 0,
      popEnter: 0,
      stagger: 0,
      modalIn: 0,
      modalOut: 0,
      shiftX: 0,
      shiftY: 0,
      scaleFrom: 1,
    };
  }

  const width = typeof window !== 'undefined' ? window.innerWidth : 1440;
  const lowPower = isLowPowerClient();

  if (width < 640 || lowPower) {
    return {
      tier: 'mobile',
      reduced: false,
      pageExit: 0.14,
      pageEnter: 0.25,
      popExit: 0.11,
      popEnter: 0.19,
      stagger: 0.04,
      modalIn: 0.18,
      modalOut: 0.14,
      shiftX: 6,
      shiftY: 8,
      scaleFrom: 0.994,
    };
  }

  if (width < 1024) {
    return {
      tier: 'tablet',
      reduced: false,
      pageExit: 0.17,
      pageEnter: 0.31,
      popExit: 0.13,
      popEnter: 0.22,
      stagger: 0.048,
      modalIn: 0.22,
      modalOut: 0.16,
      shiftX: 10,
      shiftY: 11,
      scaleFrom: 0.992,
    };
  }

  return {
    tier: 'desktop',
    reduced: false,
    pageExit: 0.2,
    pageEnter: 0.36,
    popExit: 0.14,
    popEnter: 0.25,
    stagger: 0.055,
    modalIn: 0.24,
    modalOut: 0.18,
    shiftX: 14,
    shiftY: 14,
    scaleFrom: 0.99,
  };
}

