import React, { useState } from 'react';
import { Code2, Layers, Database, Palette, Terminal, Wrench, Cpu } from 'lucide-react';
import { resolveTechIconKey } from './techIconResolver';

/**
 * Bundled official product SVG assets (Devicon & Simple Icons) keyed by iconKey.
 * Loaded locally via Vite static asset bundling — zero external CDN dependency at runtime.
 */
const brandSvgModules = import.meta.glob('./brands/*.svg', { eager: true, import: 'default' });
const BRAND_SVG_URLS = Object.fromEntries(
  Object.entries(brandSvgModules).map(([filePath, assetUrl]) => {
    const match = filePath.match(/\/([^/]+)\.svg$/);
    return [match ? match[1].toLowerCase() : filePath, assetUrl];
  }),
);

/**
 * Official dark-ink brand logos that require a crisp white background tile on dark surfaces.
 */
const WHITE_BG_BRAND_KEYS = new Set([
  'expo',
  'express',
  'flask',
  'github',
  'mysql',
  'netlify',
  'nextjs',
  'openai',
  'prisma',
  'shadcn',
  'sqlite',
  'threejs',
  'vercel',
]);

/**
 * Crisp inline brand & tool SVG logos keyed by normalized lowercase identifier.
 * Zero external CDN dependencies — loads instantaneously and stays sharp at any DPI.
 */
const TECH_LOGOS = {
  react: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <circle cx="12" cy="12" r="2.1" fill="#61DAFB" />
      <ellipse cx="12" cy="12" rx="9.5" ry="3.7" stroke="#61DAFB" strokeWidth="1.4" />
      <ellipse cx="12" cy="12" rx="9.5" ry="3.7" stroke="#61DAFB" strokeWidth="1.4" transform="rotate(60 12 12)" />
      <ellipse cx="12" cy="12" rx="9.5" ry="3.7" stroke="#61DAFB" strokeWidth="1.4" transform="rotate(120 12 12)" />
    </svg>
  ),
  javascript: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <rect x="2" y="2" width="20" height="20" rx="3.5" fill="#F7DF1E" />
      <path
        d="M10.8 17.6c0 1.4-.8 2.2-2.2 2.2-1 0-1.7-.5-2.1-1.2l1.2-.8c.2.4.5.7.9.7.5 0 .8-.2.8-1v-6h1.4v6.1Zm5.9.1c0 1.3-1 2.1-2.5 2.1-1.3 0-2.2-.6-2.6-1.5l1.2-.7c.3.5.7.9 1.4.9.6 0 1-.3 1-.7 0-.5-.4-.7-1.2-1l-.5-.2c-1.2-.5-1.9-1.1-1.9-2.3 0-1.2.9-2 2.3-2 1 0 1.8.4 2.2 1.2l-1.2.7c-.2-.4-.5-.6-1-.6s-.8.3-.8.6c0 .4.3.6 1 .9l.5.2c1.4.6 2.1 1.2 2.1 2.4Z"
        fill="#111114"
      />
    </svg>
  ),
  typescript: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <rect x="2" y="2" width="20" height="20" rx="3.5" fill="#3178C6" />
      <path
        d="M6.2 12.2h5.2v1.4H9.6v5.8H8v-5.8H6.2v-1.4Zm11.3 4.8c0 1.5-1.1 2.5-2.9 2.5-1.2 0-2.2-.4-2.8-1.1l.9-1.1c.5.5 1.1.8 1.9.8.8 0 1.3-.3 1.3-.9 0-.5-.3-.8-1.3-1.1l-.7-.2c-1.3-.4-2-1.1-2-2.2 0-1.4 1.1-2.3 2.7-2.3 1.1 0 1.9.3 2.5.9l-.8 1.1c-.5-.4-1-.6-1.6-.6-.7 0-1.2.3-1.2.8 0 .5.3.7 1.2 1l.7.2c1.4.4 2.1 1.1 2.1 2.2Z"
        fill="#FFFFFF"
      />
    </svg>
  ),
  vite: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path
        d="M21 4.5 12.4 20a.6.6 0 0 1-1 0L3 4.5a.6.6 0 0 1 .6-.9l8.2 1.5c.1 0 .3 0 .4 0l8.2-1.5a.6.6 0 0 1 .6.9Z"
        fill="#646CFF"
      />
      <path
        d="M16.2 3 9.7 4.3a.4.4 0 0 0-.3.4l-.4 6.5c0 .3.3.5.5.4l1.8-.4c.3-.1.5.2.5.4l-.6 2.9c-.1.3.2.5.5.4l1.1-.3c.3-.1.5.2.4.4l-.9 4.2c-.1.3.3.5.5.2l4.5-8.9c.1-.3-.1-.6-.4-.5l-1.9.4c-.3.1-.5-.2-.4-.5l1.3-6.4a.4.4 0 0 0-.4-.5Z"
        fill="#FFCE31"
      />
    </svg>
  ),
  tailwindcss: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path
        d="M12 6.5c-2.6 0-4.2 1.3-4.9 3.9 1-1.3 2.1-1.8 3.4-1.5.8.2 1.3.8 1.9 1.4.9.9 2 2 4.5 2 2.6 0 4.2-1.3 4.9-3.9-1 1.3-2.1 1.8-3.4 1.5-.8-.2-1.3-.8-1.9-1.4-.9-.9-2-2-4.5-2Zm-4.9 5.8c-2.6 0-4.2 1.3-4.9 3.9 1-1.3 2.1-1.8 3.4-1.5.8.2 1.3.8 1.9 1.4.9.9 2 2 4.5 2 2.6 0 4.2-1.3 4.9-3.9-1 1.3-2.1 1.8-3.4 1.5-.8-.2-1.3-.8-1.9-1.4-.9-.9-2-2-4.5-2Z"
        fill="#38BDF8"
      />
    </svg>
  ),
  appwrite: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path
        d="M12 3.5a7.5 7.5 0 0 0-7.5 7.5c0 4.1 3.4 7.5 7.5 7.5h8.5v-3.2H12a4.3 4.3 0 1 1 0-8.6 4.3 4.3 0 0 1 4.1 3h3.4a7.5 7.5 0 0 0-7.5-6.2Z"
        fill="#FD366E"
      />
      <rect x="13.5" y="10.8" width="7" height="3.2" rx="1" fill="#FD366E" />
    </svg>
  ),
  nodejs: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path
        d="M12 2.4 20.3 7.2v9.6L12 21.6 3.7 16.8V7.2L12 2.4Z"
        stroke="#5FA04E"
        strokeWidth="1.8"
        fill="#5FA04E"
        fillOpacity="0.18"
      />
      <path
        d="M9.3 15V9l5.2 6V9"
        stroke="#83CD29"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  express: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <rect x="2.5" y="4.5" width="19" height="15" rx="3.5" fill="#18181F" stroke="#D4D4D8" strokeWidth="1.35" />
      <path
        d="M6.4 12.2h4.4c0-1.6-1-2.8-2.3-2.8-1.4 0-2.4 1.2-2.4 2.8s1 2.8 2.6 2.8c.9 0 1.6-.3 2.1-.9M13.2 9.5l4.4 5.4m0-5.4-4.4 5.4"
        stroke="#FAFAFA"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  python: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path
        d="M11.8 3.2c-3.1 0-3 1.4-3 1.4V7h3.2v.8H7.3S4.5 7.5 4.5 11.4c0 3.9 2.4 3.8 2.4 3.8h1.5v-2.1s-.1-2.4 2.4-2.4h3.5s2.1 0 2.1-2V5.3s.3-2.1-4.6-2.1Zm-1.5 1.3a.8.8 0 1 1 0 1.6.8.8 0 0 1 0-1.6Z"
        fill="#3776AB"
      />
      <path
        d="M12.2 20.8c3.1 0 3-1.4 3-1.4V17H12v-.8h4.7s2.8.3 2.8-3.6c0-3.9-2.4-3.8-2.4-3.8h-1.5v2.1s.1 2.4-2.4 2.4H9.7s-2.1 0-2.1 2v3.4s-.3 2.1 4.6 2.1Zm1.5-1.3a.8.8 0 1 1 0-1.6.8.8 0 0 1 0 1.6Z"
        fill="#FFD43B"
      />
    </svg>
  ),
  java: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      {/* Recognizable Java steaming cup */}
      <path
        d="M10.8 9.2c-1.4-1.3.7-2.6.1-4.6M13.6 8.8c-1-1.1 1.1-2.1.4-3.8"
        stroke="#F89820"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M6.5 11.2h9.2v4.1a4.6 4.6 0 0 1-9.2 0v-4.1Z"
        fill="#5382A1"
        fillOpacity="0.22"
        stroke="#5382A1"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M15.7 12h1.6a1.7 1.7 0 0 1 0 3.4h-1.6"
        stroke="#5382A1"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path d="M5.5 20.2c3.8 1 8.5 1 12.2-.2" stroke="#F89820" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ),
  mongodb: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path
        d="M12 2.5c3 3.7 4.7 7.1 4.7 10.4 0 3.4-1.9 6.2-4.7 7.6-2.8-1.4-4.7-4.2-4.7-7.6 0-3.3 1.7-6.7 4.7-10.4Z"
        fill="#47A248"
      />
      <path d="M12 6.5v15" stroke="#E4F5E4" strokeWidth="1.25" strokeLinecap="round" />
    </svg>
  ),
  postgresql: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path
        d="M16.8 6.4c-1.1-1.6-3-2.5-4.8-2.5-2.1 0-4.3 1.1-5.4 3-.9 1.6-.9 3.8-.1 5.6.7 1.6 2 2.9 3.6 3.4v2.6c0 .9.7 1.6 1.6 1.6.8 0 1.4-.6 1.5-1.3l.3-2.1c1.3-.1 2.6-.7 3.5-1.7 1.2-1.3 1.7-3.3 1.4-5.1-.2-1.3-.7-2.5-1.6-3.5Z"
        fill="#336791"
        fillOpacity="0.28"
        stroke="#60A5FA"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="9.6" cy="9.5" r="1" fill="#FAFAFA" />
      <path d="M13.5 12.2c.8 1.6 1 3.7.4 5.5-.3.8-1.1 1.2-1.8 1" stroke="#93C5FD" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  ),
  mysql: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <ellipse cx="12" cy="6.6" rx="6.6" ry="2.8" fill="#00758F" fillOpacity="0.24" stroke="#38BDF8" strokeWidth="1.5" />
      <path d="M5.4 6.6v10.6c0 1.6 3 2.8 6.6 2.8s6.6-1.2 6.6-2.8V6.6" stroke="#F29111" strokeWidth="1.5" />
      <path d="M5.4 11.9c0 1.6 3 2.8 6.6 2.8s6.6-1.2 6.6-2.8" stroke="#38BDF8" strokeWidth="1.4" />
    </svg>
  ),
  gsap: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <circle cx="12" cy="12" r="9.3" stroke="#88CE02" strokeWidth="1.6" fill="#88CE02" fillOpacity="0.14" />
      <path
        d="M8.2 14.5c1 1.4 2.4 2.1 4 2.1 2.7 0 4.6-1.8 4.6-4.5h-4.6v1.8h2.5c-.3 1.1-1.3 1.7-2.5 1.7-1.6 0-2.8-1.2-2.8-3.1s1.2-3.2 2.9-3.2c1.1 0 2 .5 2.5 1.3l1.5-1.1C15.5 8.1 14 7.3 12.2 7.3c-2.9 0-5 2.2-5 5.1 0 .8.3 1.5 1 2.1Z"
        fill="#88CE02"
      />
    </svg>
  ),
  figma: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M9.5 3h2.5v6H9.5a3 3 0 1 1 0-6Z" fill="#F24E1E" />
      <path d="M12 3h2.5a3 3 0 1 1 0 6H12V3Z" fill="#FF7262" />
      <path d="M12 9h2.5a3 3 0 1 1 0 6H12V9Z" fill="#1ABCFE" />
      <path d="M9.5 9H12v6H9.5a3 3 0 1 1 0-6Z" fill="#A259FF" />
      <path d="M9.5 15H12v3a3 3 0 1 1-2.5-3Z" fill="#0ACF83" />
    </svg>
  ),
  git: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <rect x="12" y="2.2" width="13.8" height="13.8" rx="2.5" transform="rotate(45 12 2.2)" fill="#F05032" />
      <circle cx="12" cy="9" r="1.4" fill="#fff" />
      <circle cx="12" cy="15.2" r="1.4" fill="#fff" />
      <circle cx="15.5" cy="12" r="1.4" fill="#fff" />
      <path d="M12 10.4v3.4m1-3.8 1.6 1.2" stroke="#fff" strokeWidth="1.4" />
    </svg>
  ),
  github: (props) => (
    <svg viewBox="0 0 24 24" fill="#FAFAFA" {...props}>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.59 2 12.253c0 4.53 2.865 8.374 6.839 9.73.5.095.682-.222.682-.494 0-.244-.009-.89-.014-1.747-2.782.62-3.369-1.375-3.369-1.375-.454-1.184-1.11-1.5-1.11-1.5-.908-.637.069-.624.069-.624 1.003.072 1.53 1.057 1.53 1.057.892 1.568 2.341 1.115 2.91.853.092-.663.35-1.116.636-1.372-2.22-.26-4.555-1.14-4.555-5.07 0-1.12.39-2.036 1.029-2.753-.103-.26-.446-1.304.098-2.717 0 0 .84-.276 2.75 1.052A9.38 9.38 0 0 1 12 6.84c.85.004 1.705.118 2.504.345 1.909-1.328 2.747-1.052 2.747-1.052.546 1.413.203 2.457.1 2.717.64.717 1.028 1.633 1.028 2.753 0 3.94-2.339 4.807-4.566 5.062.359.318.678.943.678 1.9 0 1.372-.012 2.478-.012 2.815 0 .275.18.594.688.493C19.138 20.623 22 16.782 22 12.253 22 6.59 17.523 2 12 2Z"
      />
    </svg>
  ),
  html5: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M4.5 3h15l-1.4 15.8L12 21l-6.1-2.2L4.5 3Z" fill="#E34F26" />
      <path d="M12 4.5v15l4.9-1.7 1.1-13.3H12Z" fill="#EF652A" />
      <path
        d="M8 8.5h8l-.2 2.1h-5.6l.2 2h5.2l-.4 4.3-3.2 1-3.2-1-.2-2.2h2l.1 1 1.3.4 1.3-.4.2-1.7H8.6L8 8.5Z"
        fill="#FAFAFA"
      />
    </svg>
  ),
  css3: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M4.5 3h15l-1.4 15.8L12 21l-6.1-2.2L4.5 3Z" fill="#1572B6" />
      <path d="M12 4.5v15l4.9-1.7 1.1-13.3H12Z" fill="#33A9DC" />
      <path
        d="M8 8.5h8l-.6 7.9-3.4 1.1-3.4-1.1-.2-2.2h2l.1 1 1.5.5 1.5-.5.2-2H8.4l-.1-1.9h5.6l.2-1H8.2L8 8.5Z"
        fill="#FAFAFA"
      />
    </svg>
  ),
  docker: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M4 13.5h15.5c-.5 4.2-3.5 6.8-8.2 6.8-4.5 0-7.5-2.6-7.3-6.8Z" fill="#2496ED" />
      <rect x="6.5" y="10" width="2.5" height="2.4" rx="0.4" fill="#2496ED" />
      <rect x="9.7" y="10" width="2.5" height="2.4" rx="0.4" fill="#2496ED" />
      <rect x="12.9" y="10" width="2.5" height="2.4" rx="0.4" fill="#2496ED" />
      <rect x="9.7" y="6.8" width="2.5" height="2.4" rx="0.4" fill="#2496ED" />
      <rect x="12.9" y="6.8" width="2.5" height="2.4" rx="0.4" fill="#2496ED" />
    </svg>
  ),
  postman: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <circle cx="12" cy="12" r="9" fill="#FF6C37" />
      <path
        d="m8.2 15.8 7.6-7.6m0 0H11m4.8 0V13"
        stroke="#fff"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  vscode: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="m17 3.5 3.5 1.7v13.6L17 20.5 7.5 12 17 3.5Z" fill="#007ACC" />
      <path d="M5 8.2 17 17v3.5L3.5 10.2 5 8.2Z" fill="#1F9CF0" />
      <path d="M5 15.8 17 7V3.5L3.5 13.8 5 15.8Z" fill="#0065A9" />
    </svg>
  ),
  restapi: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path
        d="M8.5 5.5c-1.4 0-2 .8-2 2.2v2.1c0 1-.6 1.7-1.6 2.2 1 .5 1.6 1.2 1.6 2.2v2.1c0 1.4.6 2.2 2 2.2"
        stroke="#38BDF8"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.5 5.5c1.4 0 2 .8 2 2.2v2.1c0 1 .6 1.7 1.6 2.2-1 .5-1.6 1.2-1.6 2.2v2.1c0 1.4-.6 2.2-2 2.2"
        stroke="#38BDF8"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.6 10.5h4.8m0 0-1.4-1.4m1.4 1.4-1.4 1.4M14.4 14.3H9.6m0 0 1.4-1.4m-1.4 1.4 1.4 1.4"
        stroke="#FF7A29"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  architecture: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M12 3.2 20 7.6 12 12 4 7.6 12 3.2Z" fill="#FF5C00" fillOpacity="0.28" stroke="#FF7A29" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M4 12.2 12 16.6l8-4.4" stroke="#38BDF8" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 16.4 12 20.8l8-4.4" stroke="#A78BFA" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  nextjs: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <circle cx="12" cy="12" r="9.2" fill="#111116" stroke="#FAFAFA" strokeWidth="1.5" />
      <path d="M8.5 16V8.5l8.2 10.2M15.5 8.5v5.3" stroke="#FAFAFA" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  vue: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M3 4.5h3.8L12 13.6l5.2-9.1H21L12 20 3 4.5Z" fill="#42B883" />
      <path d="M6.8 4.5h3.3L12 7.9l1.9-3.4h3.3L12 13.6 6.8 4.5Z" fill="#35495E" />
    </svg>
  ),
  angular: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M12 2.8 20.2 5.7 18.8 16.8 12 21.2 5.2 16.8 3.8 5.7 12 2.8Z" fill="#DD0031" />
      <path d="M12 6.2 7.8 16h2l.9-2.2h2.6l.9 2.2h2L12 6.2Zm.8 5.8h-1.6l.8-2.2.8 2.2Z" fill="#FAFAFA" />
    </svg>
  ),
  svelte: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path
        d="M17.2 4.7a4.6 4.6 0 0 0-6.2-1.1L7.2 6.1a4.3 4.3 0 0 0-1.7 4.7c.2.6.5 1.1.9 1.5-.3.7-.4 1.5-.2 2.3a4.5 4.5 0 0 0 6.8 2.6l3.8-2.5a4.3 4.3 0 0 0 1.7-4.7 4 4 0 0 0-.9-1.5c.3-.7.4-1.5.2-2.3a4.3 4.3 0 0 0-.6-1.5Z"
        fill="#FF3E00"
      />
      <path d="M10.5 14.5 14 12.2c.6-.4.8-1.2.4-1.8-.3-.5-1-.7-1.6-.4l-2.9 1.9c-.6.4-.8 1.2-.4 1.8.3.5.7.8 1 .8Z" fill="#FAFAFA" />
    </svg>
  ),
  redux: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <circle cx="15.8" cy="14.5" r="1.6" fill="#764ABC" />
      <circle cx="9.2" cy="15.2" r="1.6" fill="#764ABC" />
      <circle cx="11.8" cy="8.2" r="1.6" fill="#764ABC" />
      <path
        d="M15 13.4c-1.8 3.6-6.2 4.8-9.2 2.9-2.3-1.5-2.6-4.8-.6-6.9M9.5 14c-2.2-3.4-1-8 2.3-9.5 2.5-1.2 5.4.1 6.1 2.9M12.4 9.5c3.9-.2 7.2 3.1 6.7 6.8-.4 2.7-3.1 4.4-5.9 3.7"
        stroke="#9B6EF3"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  ),
  graphql: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <polygon points="12,3.5 19.4,7.8 19.4,16.2 12,20.5 4.6,16.2 4.6,7.8" stroke="#E10098" strokeWidth="1.4" />
      <polygon points="12,3.5 19.4,16.2 4.6,16.2" stroke="#E10098" strokeWidth="1.2" />
      <circle cx="12" cy="3.5" r="1.5" fill="#E10098" />
      <circle cx="19.4" cy="7.8" r="1.5" fill="#E10098" />
      <circle cx="19.4" cy="16.2" r="1.5" fill="#E10098" />
      <circle cx="12" cy="20.5" r="1.5" fill="#E10098" />
      <circle cx="4.6" cy="16.2" r="1.5" fill="#E10098" />
      <circle cx="4.6" cy="7.8" r="1.5" fill="#E10098" />
    </svg>
  ),
  sass: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <circle cx="12" cy="12" r="9.2" fill="#CC6699" fillOpacity="0.18" stroke="#CC6699" strokeWidth="1.5" />
      <path d="M15.2 9.2c-.5-1.1-1.9-1.8-3.4-1.5-1.7.3-2.9 1.6-2.5 2.9.4 1.3 2.7 1.7 3.7 2.6.9.8.9 2.2-.3 3-1.2.8-3 .7-4.1-.3" stroke="#EC8AB8" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  ),
  bootstrap: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <rect x="3" y="3.5" width="18" height="17" rx="4" fill="#7952B3" />
      <path d="M9 7.8h3.7c1.6 0 2.6.8 2.6 2 0 .9-.5 1.5-1.4 1.8 1.2.3 1.8 1 1.8 2.1 0 1.4-1.1 2.4-3 2.4H9V7.8Zm1.8 3.3h1.6c.8 0 1.2-.3 1.2-1s-.4-.9-1.2-.9h-1.6v1.9Zm0 3.6h1.8c.9 0 1.4-.4 1.4-1.1 0-.7-.5-1.1-1.4-1.1h-1.8v2.2Z" fill="#FAFAFA" />
    </svg>
  ),
  mui: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M3 6.5 9 10v4.8L5.6 12.8V10L3 8.5V6.5Z" fill="#00B0FF" />
      <path d="M9 10 15 6.5v7.8l-3.4 2v-5.6L9 12.2V10Z" fill="#0081CB" />
      <path d="M15 14.3 21 10.8v2.6l-6 3.5-3.4-2 3.4-2v1.4Z" fill="#00B0FF" />
    </svg>
  ),
  framermotion: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M5 4h14v5.3H12L5 4Z" fill="#0055FF" />
      <path d="M5 9.3h7l7 5.4H5V9.3Z" fill="#6699FF" />
      <path d="M5 14.7h7V20l-7-5.3Z" fill="#E879F9" />
    </svg>
  ),
  threejs: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <polygon points="5,4.5 20,9.5 8.5,20" stroke="#FAFAFA" strokeWidth="1.5" strokeLinejoin="round" />
      <polygon points="10.2,9.2 15.2,11 11.4,14.5" stroke="#FF7A29" strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  ),
  firebase: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M5.5 17.5 8.2 4.3a.5.5 0 0 1 .9-.2l2.8 5.2L5.5 17.5Z" fill="#FFA000" />
      <path d="M5.5 17.5 15.5 8a.5.5 0 0 1 .9.3l2.1 9.2-6.5 3.6-6.5-3.6Z" fill="#FFCA28" />
      <path d="M12 21.1 5.5 17.5l6.4-8.2 3.6-1.3-3.5 13.1Z" fill="#F57C00" fillOpacity="0.65" />
    </svg>
  ),
  supabase: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M13.3 20.5c-.5.6-1.5.2-1.5-.6v-6.6h6.7c.9 0 1.4 1 .8 1.7l-6 5.5Z" fill="#3ECF8E" />
      <path d="M10.7 3.5c.5-.6 1.5-.2 1.5.6v6.6H5.5c-.9 0-1.4-1-.8-1.7l6-5.5Z" fill="#24B47E" />
    </svg>
  ),
  redis: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M12 4.5 20 8l-8 3.5L4 8l8-3.5Z" fill="#DC382D" />
      <path d="M4 11.5 12 15l8-3.5M4 15 12 18.5 20 15" stroke="#EF4444" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  prisma: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M11.4 3.4 4.8 14.5a1 1 0 0 0 .3 1.4l4.8 3.1a1 1 0 0 0 .8.1l8-2.4a1 1 0 0 0 .6-1.4L13 3.4a1 1 0 0 0-1.6 0Z" stroke="#818CF8" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M12 4v14.8" stroke="#6366F1" strokeWidth="1.4" />
    </svg>
  ),
  sqlite: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <ellipse cx="12" cy="7" rx="6.5" ry="2.7" stroke="#38BDF8" strokeWidth="1.5" />
      <path d="M5.5 7v10c0 1.5 2.9 2.7 6.5 2.7s6.5-1.2 6.5-2.7V7" stroke="#0284C7" strokeWidth="1.5" />
      <path d="M9.5 12.5 14.5 10" stroke="#7DD3FC" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  c: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M12 2.5 20.2 7.2v9.6L12 21.5 3.8 16.8V7.2L12 2.5Z" fill="#3B82F6" fillOpacity="0.22" stroke="#60A5FA" strokeWidth="1.5" />
      <path d="M15.2 9.4a4.2 4.2 0 1 0 0 5.2" stroke="#FAFAFA" strokeWidth="2" strokeLinecap="round" />
    </svg>
  ),
  cpp: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M12 2.5 20.2 7.2v9.6L12 21.5 3.8 16.8V7.2L12 2.5Z" fill="#00599C" fillOpacity="0.3" stroke="#3B82F6" strokeWidth="1.5" />
      <path d="M11.6 9.5a3.4 3.4 0 1 0 0 5" stroke="#FAFAFA" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M13.8 12h2.4M15 10.8v2.4M16.8 12h2.2M17.9 10.9v2.2" stroke="#93C5FD" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  ),
  csharp: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M12 2.5 20.2 7.2v9.6L12 21.5 3.8 16.8V7.2L12 2.5Z" fill="#9B4F96" fillOpacity="0.3" stroke="#C084FC" strokeWidth="1.5" />
      <path d="M11.8 9.5a3.4 3.4 0 1 0 0 5" stroke="#FAFAFA" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M14.3 10.4v3.2m2-3.2v3.2m-2.8-2.2h3.6m-3.6 1.4h3.6" stroke="#E9D5FF" strokeWidth="1.15" strokeLinecap="round" />
    </svg>
  ),
  php: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <ellipse cx="12" cy="12" rx="9.5" ry="6.2" fill="#777BB4" fillOpacity="0.28" stroke="#8993BE" strokeWidth="1.5" />
      <text x="12" y="14.6" textAnchor="middle" fill="#FAFAFA" fontSize="7.5" fontWeight="700" fontFamily="system-ui, sans-serif">
        php
      </text>
    </svg>
  ),
  go: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <rect x="2.5" y="6" width="19" height="12" rx="6" fill="#00ADD8" fillOpacity="0.2" stroke="#00ADD8" strokeWidth="1.5" />
      <text x="12" y="14.7" textAnchor="middle" fill="#22D3EE" fontSize="8.5" fontWeight="800" fontFamily="system-ui, sans-serif">
        GO
      </text>
    </svg>
  ),
  rust: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <circle cx="12" cy="12" r="8.2" stroke="#DEA584" strokeWidth="1.8" strokeDasharray="3 2" />
      <text x="12" y="15.2" textAnchor="middle" fill="#FDE68A" fontSize="9.5" fontWeight="800" fontFamily="system-ui, sans-serif">
        R
      </text>
    </svg>
  ),
  kotlin: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <polygon points="4,4 20,4 12,12 20,20 4,20" fill="#7F52FF" />
      <polygon points="4,4 12.5,4 4,12.5" fill="#F88909" />
    </svg>
  ),
  swift: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <rect x="2.5" y="2.5" width="19" height="19" rx="4.5" fill="#F05138" />
      <path d="M17.5 16.5c-2.6 1.2-6 .6-8.7-1.6 1.8.3 3.4-.1 4.5-1.1-2-1.1-3.8-3-4.9-5.1 1.7 1.3 3.4 2.2 5.2 2.6-1-1.3-1.8-2.9-2.2-4.6 1.8 1.9 3.9 3.6 5.9 4.5.8 1.7.8 3.6.2 5.3Z" fill="#FAFAFA" />
    </svg>
  ),
  flutter: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <polygon points="13.5,3 5,11.5 7.8,14.3 19.1,3" fill="#54C5F8" />
      <polygon points="13.5,11.6 9.3,15.8 13.5,20 19.1,20 14.9,15.8 19.1,11.6" fill="#01579B" />
      <polygon points="9.3,15.8 12.1,18.6 14.9,15.8 12.1,13" fill="#29B6F6" />
    </svg>
  ),
  dart: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <polygon points="6.5,6.5 14.5,4 19.5,9 19.5,18 11,18 6.5,13.5" fill="#0175C2" />
      <polygon points="6.5,6.5 15,6.5 19.5,11 19.5,18 13.5,18 6.5,11" fill="#29B6F6" />
    </svg>
  ),
  springboot: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M12 3 19.8 7.5v9L12 21l-7.8-4.5v-9L12 3Z" fill="#6DB33F" fillOpacity="0.2" stroke="#6DB33F" strokeWidth="1.6" />
      <path d="M12 7.5v4.5m-2.8-2.5a4.2 4.2 0 1 0 5.6 0" stroke="#84CC16" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  ),
  django: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <rect x="2.5" y="3" width="19" height="18" rx="4" fill="#092E20" stroke="#44B78B" strokeWidth="1.4" />
      <text x="12" y="15.3" textAnchor="middle" fill="#44B78B" fontSize="9.5" fontWeight="800" fontFamily="system-ui, sans-serif">
        dj
      </text>
    </svg>
  ),
  flask: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M9.5 4h5M10.5 4v5.2L6.2 17a2 2 0 0 0 1.7 3h8.2a2 2 0 0 0 1.7-3l-4.3-7.8V4" stroke="#E4E4E7" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8 15.5h8" stroke="#38BDF8" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  fastapi: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <circle cx="12" cy="12" r="9.2" fill="#009688" />
      <path d="M13 5.8 7.8 13h4l-.8 5.2 5.2-7.2h-4l.8-5.2Z" fill="#FAFAFA" />
    </svg>
  ),
  laravel: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M4.5 6.5 9 4.5l4.5 2v7l4-2 2.5 1.3v4.4L12 20.5l-7.5-3.5v-10.5Z" stroke="#FF2D20" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M9 4.5v11.2l7-3.2" stroke="#FF2D20" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  ),
  aws: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <text x="12" y="13.2" textAnchor="middle" fill="#FAFAFA" fontSize="7.2" fontWeight="800" fontFamily="system-ui, sans-serif">
        AWS
      </text>
      <path d="M5.5 16.2c3.8 2.4 9.2 2.4 13 0m-1.8-.3 2.1.2-.7 2" stroke="#FF9900" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  vercel: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <polygon points="12,4 21,19.5 3,19.5" fill="#FAFAFA" />
    </svg>
  ),
  netlify: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <polygon points="12,3 21,12 12,21 3,12" fill="#00C7B7" fillOpacity="0.22" stroke="#00C7B7" strokeWidth="1.6" />
      <path d="M8.5 12h7M12 8.5v7" stroke="#5EEAD4" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  linux: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <rect x="3" y="4.5" width="18" height="15" rx="3" fill="#18181F" stroke="#FCC624" strokeWidth="1.5" />
      <path d="m7.5 9.5 3 2.5-3 2.5M12.5 14.5h4" stroke="#FCC624" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  kubernetes: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <circle cx="12" cy="12" r="6.8" stroke="#326CE5" strokeWidth="1.6" />
      <circle cx="12" cy="12" r="2.2" fill="#326CE5" />
      <path d="M12 2.8v4.5m0 9.4v4.5M2.8 12h4.5m9.4 0h4.5M5.5 5.5l3.2 3.2m6.6 6.6 3.2 3.2M18.5 5.5l-3.2 3.2m-6.6 6.6-3.2 3.2" stroke="#60A5FA" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  ),
  gitlab: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M12 20 3.5 13.5 6 5l2.8 6.5h6.4L18 5l2.5 8.5L12 20Z" fill="#FC6D26" />
      <path d="M12 20 8.8 11.5h6.4L12 20Z" fill="#E24329" />
    </svg>
  ),
  openai: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <circle cx="12" cy="12" r="8.5" stroke="#10A37F" strokeWidth="1.6" />
      <polygon points="12,6.8 16.5,9.4 16.5,14.6 12,17.2 7.5,14.6 7.5,9.4" stroke="#34D399" strokeWidth="1.4" />
    </svg>
  ),
  gemini: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M12 3c.7 4.9 4.1 8.3 9 9-4.9.7-8.3 4.1-9 9-.7-4.9-4.1-8.3-9-9 4.9-.7 8.3-4.1 9-9Z" fill="#60A5FA" />
    </svg>
  ),
  claude: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M12 3.5v17M3.5 12h17M6 6l12 12M18 6 6 18" stroke="#D97757" strokeWidth="2" strokeLinecap="round" />
    </svg>
  ),
  tensorflow: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M12 3.5 20 8v3.2l-5.5-3.1v3.2l3 1.7V16l-3-1.7V20l-2.5 1.4V3.5Z" fill="#FF6F00" />
      <path d="M12 3.5 4 8v3.2l5.5-3.1V20L12 21.4V3.5Z" fill="#FFA000" />
    </svg>
  ),
  pytorch: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M16.6 8.4a6.5 6.5 0 1 1-9.2 0L12 3.8l1.6 1.6-4.6 4.6a4.3 4.3 0 1 0 6 0l1.6-1.6Z" fill="#EE4C2C" />
      <circle cx="15.3" cy="6.7" r="1.2" fill="#EE4C2C" />
    </svg>
  ),
  vitest: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M4 5.5 12 20l8-14.5h-4.2L12 13 8.2 5.5H4Z" fill="#729B1B" />
      <path d="M13 4 9.5 11.5h3L11 18l5.5-8.5h-3L15.5 4H13Z" fill="#FCC72B" />
    </svg>
  ),
  jest: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <circle cx="12" cy="12" r="8.8" fill="#C21325" fillOpacity="0.2" stroke="#E11D48" strokeWidth="1.5" />
      <path d="M8.5 14.5c1 1.6 2.2 2.2 3.5 2.2 1.8 0 3.2-1.3 3.2-3.4V8h-2v5.2c0 1-.5 1.6-1.4 1.6-.7 0-1.3-.4-1.8-1.2l-1.5.9Z" fill="#FB7185" />
    </svg>
  ),
  jwt: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5 4.2 16.5" stroke="#D63AFF" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="12" cy="12" r="2.2" fill="#00F2E6" />
    </svg>
  ),
  websocket: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M4.5 9h15m0 0-3.5-3.5M19.5 9l-3.5 3.5M19.5 15h-15m0 0L8 11.5M4.5 15 8 18.5" stroke="#38BDF8" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  android: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M5.5 14a6.5 6.5 0 0 1 13 0v2.5h-13V14Z" fill="#3DDC84" />
      <path d="m8.2 7.5-1.4-2.2m9 2.2 1.4-2.2" stroke="#3DDC84" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="9.6" cy="12" r="0.9" fill="#09090B" />
      <circle cx="14.4" cy="12" r="0.9" fill="#09090B" />
    </svg>
  ),
  npm: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <rect x="3" y="6.5" width="18" height="11" rx="2" fill="#CB3837" />
      <text x="12" y="14.4" textAnchor="middle" fill="#FAFAFA" fontSize="7.4" fontWeight="800" fontFamily="system-ui, sans-serif">
        npm
      </text>
    </svg>
  ),
  expo: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path
        d="M4.2 18.8c-.7 0-1.1-.6-.8-1.3L10.6 4.7c.6-1 2.2-1 2.8 0l7.2 12.8c.3.7-.1 1.3-.8 1.3h-2.4c-.5 0-.9-.3-1.1-.7l-3.9-7.1c-.2-.4-.6-.4-.8 0l-3.9 7.1c-.2.4-.6.7-1.1.7H4.2Z"
        fill="#FAFAFA"
      />
    </svg>
  ),
  shadcn: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <rect x="2.5" y="2.5" width="19" height="19" rx="4.5" fill="#18181B" stroke="#3F3F46" strokeWidth="1.2" />
      <path d="M16.8 6.8 6.8 16.8M17.2 12.4l-4.8 4.8" stroke="#FAFAFA" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  ),
  responsivedesign: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <rect x="2.5" y="4.5" width="14" height="10.5" rx="1.8" stroke="#38BDF8" strokeWidth="1.6" fill="#38BDF8" fillOpacity="0.12" />
      <path d="M6.5 18.5h6M9.5 15v3.5" stroke="#38BDF8" strokeWidth="1.6" strokeLinecap="round" />
      <rect x="14.5" y="9" width="7" height="11" rx="1.6" fill="#111116" stroke="#FF7A29" strokeWidth="1.6" />
      <circle cx="18" cy="17.8" r="0.8" fill="#FF7A29" />
    </svg>
  ),
  adobexd: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <rect x="2.5" y="2.5" width="19" height="19" rx="4.2" fill="#470137" stroke="#FF61F6" strokeWidth="1.35" />
      <text x="12" y="15.3" textAnchor="middle" fill="#FF61F6" fontSize="9.5" fontWeight="800" fontFamily="system-ui, sans-serif">
        Xd
      </text>
    </svg>
  ),
  visualstudio: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M16.8 3.2 20.5 5v14l-3.7 1.8L8.2 12l8.6-8.8Z" fill="#8661C5" />
      <path d="M16.8 3.2 6.8 15.6 3.5 13.8V10.2l3.3-1.8L16.8 20.8v-3.6L8.8 12l8-5.2V3.2Z" fill="#B18BE8" />
      <path d="M3.5 10.2 6.8 8.4l2.8 3.6-2.8 3.6-3.3-1.8v-3.6Z" fill="#5C2D91" />
    </svg>
  ),
  dsa: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M12 7.5 6.8 12.2M12 7.5l5.2 4.7M6.8 14.5 4.8 18M6.8 14.5l2.8 3.5M17.2 14.5l-2.2 3.5M17.2 14.5l2.2 3.5" stroke="#38BDF8" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="12" cy="5.8" r="2.2" fill="#FF5C00" />
      <circle cx="6.8" cy="13.2" r="2" fill="#38BDF8" />
      <circle cx="17.2" cy="13.2" r="2" fill="#38BDF8" />
      <circle cx="4.8" cy="18.6" r="1.5" fill="#A78BFA" />
      <circle cx="9.6" cy="18.6" r="1.5" fill="#A78BFA" />
      <circle cx="15" cy="18.6" r="1.5" fill="#A78BFA" />
      <circle cx="19.4" cy="18.6" r="1.5" fill="#A78BFA" />
    </svg>
  ),
  oop: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <rect x="7.5" y="3" width="9" height="5.2" rx="1.4" fill="#A78BFA" fillOpacity="0.24" stroke="#A78BFA" strokeWidth="1.5" />
      <rect x="3" y="15.5" width="7.2" height="5.2" rx="1.4" fill="#38BDF8" fillOpacity="0.22" stroke="#38BDF8" strokeWidth="1.5" />
      <rect x="13.8" y="15.5" width="7.2" height="5.2" rx="1.4" fill="#FF7A29" fillOpacity="0.22" stroke="#FF7A29" strokeWidth="1.5" />
      <path d="M12 8.2v3.6M6.6 15.5v-3.7h10.8v3.7" stroke="#E4E4E7" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  tdd: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M12 3 19.5 6.2v5.4c0 4.6-3.1 8-7.5 9.4-4.4-1.4-7.5-4.8-7.5-9.4V6.2L12 3Z" fill="#10B981" fillOpacity="0.18" stroke="#34D399" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="m8.8 12.2 2.2 2.2 4.5-4.8" stroke="#34D399" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  problemsolving: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M9.5 16.5h5M10.2 19.5h3.6M12 3.2a6.2 6.2 0 0 0-3.6 11.2c.7.5 1.1 1.3 1.1 2.1h5c0-.8.4-1.6 1.1-2.1A6.2 6.2 0 0 0 12 3.2Z" fill="#FBBF24" fillOpacity="0.2" stroke="#FBBF24" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 7.2v2.4m-2.4 0h4.8" stroke="#FEF08A" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  ),
  debugging: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <rect x="7.5" y="7.8" width="9" height="10.8" rx="4.5" fill="#F43F5E" fillOpacity="0.2" stroke="#FB7185" strokeWidth="1.6" />
      <path d="M9.5 7.8V6.2a2.5 2.5 0 0 1 5 0v1.6M12 7.8v10.8M4.2 11h3.3m9 0h3.3M4.8 15.5l2.9-1m8.6 0 2.9 1M5.5 7.5l2.4 1.6m8.2 0 2.4-1.6" stroke="#FB7185" strokeWidth="1.45" strokeLinecap="round" />
    </svg>
  ),
  documentation: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M6 3.5h8.2L19 8.3V19a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 19V5A1.5 1.5 0 0 1 6 3.5Z" fill="#38BDF8" fillOpacity="0.16" stroke="#38BDF8" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M14 3.5v5h5M8 12.2h8M8 15.5h5.5M8 8.8h3.5" stroke="#BAE6FD" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  codereview: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <circle cx="6.5" cy="6.2" r="2.1" stroke="#A78BFA" strokeWidth="1.6" />
      <circle cx="6.5" cy="17.8" r="2.1" stroke="#A78BFA" strokeWidth="1.6" />
      <circle cx="17.5" cy="17.8" r="2.1" stroke="#34D399" strokeWidth="1.6" />
      <path d="M6.5 8.3v7.4M17.5 15.7V9.5a2.5 2.5 0 0 0-2.5-2.5h-2.5m0 0 2-2m-2 2 2 2" stroke="#E4E4E7" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  communication: (props) => (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M4 6.2A2.2 2.2 0 0 1 6.2 4h8.6A2.2 2.2 0 0 1 17 6.2v5.1a2.2 2.2 0 0 1-2.2 2.2H9l-3.4 2.7v-2.7H6.2A2.2 2.2 0 0 1 4 11.3V6.2Z" fill="#38BDF8" fillOpacity="0.2" stroke="#38BDF8" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M11 13.5v1.3a2 2 0 0 0 2 2h4.2l2.8 2.2v-2.2h.2a1.8 1.8 0 0 0 1.8-1.8v-4.2a1.8 1.8 0 0 0-1.8-1.8H17" stroke="#FF7A29" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
};

const CATEGORY_FALLBACK = {
  'programming-languages': Code2,
  'frontend-development': Layers,
  'mobile-development': Layers,
  'backend-development': Cpu,
  'database-management': Database,
  'cloud-devops-infrastructure': Cpu,
  'ai-modern-integrations': Cpu,
  'ui-ux-design': Palette,
  'tools-and-platforms': Terminal,
  'development-practices': Wrench,
  'core-concepts-soft-skills': Wrench,
};

export function TechLogo({ name, iconKey, iconUrl, categorySlug, className = 'w-7 h-7' }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (iconUrl && /^https?:\/\//i.test(iconUrl) && !imgFailed) {
    return (
      <span className={`inline-flex items-center justify-center rounded-lg bg-white p-1 ${className}`}>
        <img
          src={iconUrl}
          alt={`${name || 'Technology'} logo`}
          className="h-full w-full object-contain"
          loading="lazy"
          onError={() => setImgFailed(true)}
        />
      </span>
    );
  }

  const key = resolveTechIconKey(name, iconKey);
  const brandAssetUrl = BRAND_SVG_URLS[key];

  if (brandAssetUrl) {
    if (WHITE_BG_BRAND_KEYS.has(key)) {
      return (
        <span className={`inline-flex items-center justify-center rounded-lg bg-white p-1 ${className}`}>
          <img
            src={brandAssetUrl}
            alt=""
            aria-hidden="true"
            data-tech-icon={key}
            className="h-full w-full object-contain"
            loading="lazy"
          />
        </span>
      );
    }

    return (
      <img
        src={brandAssetUrl}
        alt=""
        aria-hidden="true"
        data-tech-icon={key}
        className={`${className} object-contain`}
        loading="lazy"
      />
    );
  }

  const IconComp = TECH_LOGOS[key];

  if (IconComp) {
    return <IconComp className={className} aria-hidden="true" data-tech-icon={key} />;
  }

  const Fallback = CATEGORY_FALLBACK[categorySlug] || Code2;
  return (
    <Fallback
      className={`${className} text-[var(--pt-accent,#ff5c00)]`}
      aria-hidden="true"
      data-tech-icon="fallback"
    />
  );
}

/**
 * Reusable technology badge displaying both the recognizable icon and accurate technology name.
 */
export function TechBadge({ name, iconKey, iconUrl, categorySlug, size = 'sm', className = '', style }) {
  const isMd = size === 'md';
  return (
    <span
      style={style}
      className={`inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#141419] font-medium text-zinc-200 ${
        isMd ? 'px-3 py-1.5 text-xs' : 'px-2.5 py-1 text-xs'
      } ${className}`}
    >
      <TechLogo
        name={name}
        iconKey={iconKey}
        iconUrl={iconUrl}
        categorySlug={categorySlug}
        className={isMd ? 'h-4 w-4 shrink-0' : 'h-3.5 w-3.5 shrink-0'}
      />
      <span>{name}</span>
    </span>
  );
}
