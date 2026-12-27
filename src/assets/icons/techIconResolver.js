/**
 * Normalized technology name / icon key resolver.
 * Kept separate from TechIcons.jsx so Vite Fast Refresh only sees component exports there.
 */

export const TECH_ICON_KEYS = [
  'android',
  'angular',
  'appwrite',
  'architecture',
  'aws',
  'bootstrap',
  'c',
  'claude',
  'cpp',
  'csharp',
  'css3',
  'dart',
  'django',
  'docker',
  'express',
  'fastapi',
  'figma',
  'firebase',
  'flask',
  'flutter',
  'framermotion',
  'gemini',
  'git',
  'github',
  'gitlab',
  'go',
  'graphql',
  'gsap',
  'html5',
  'java',
  'javascript',
  'jest',
  'jwt',
  'kotlin',
  'kubernetes',
  'laravel',
  'linux',
  'mongodb',
  'mui',
  'mysql',
  'netlify',
  'nextjs',
  'nodejs',
  'npm',
  'openai',
  'php',
  'postgresql',
  'postman',
  'prisma',
  'python',
  'pytorch',
  'react',
  'redis',
  'restapi',
  'rust',
  'sass',
  'springboot',
  'sqlite',
  'supabase',
  'svelte',
  'swift',
  'tailwindcss',
  'tensorflow',
  'threejs',
  'typescript',
  'vercel',
  'vite',
  'vitest',
  'vscode',
  'vue',
  'websocket',
];

const KNOWN_KEY_SET = new Set(TECH_ICON_KEYS);

const ALIAS_MAP = {
  'react.js': 'react',
  reactjs: 'react',
  'react native': 'react',
  reactnative: 'react',
  js: 'javascript',
  'javascript (es6+)': 'javascript',
  es6: 'javascript',
  ts: 'typescript',
  'next.js': 'nextjs',
  next: 'nextjs',
  'vue.js': 'vue',
  vuejs: 'vue',
  scss: 'sass',
  tailwind: 'tailwindcss',
  'tailwind css': 'tailwindcss',
  'material ui': 'mui',
  materialui: 'mui',
  'framer motion': 'framermotion',
  'three.js': 'threejs',
  'node.js': 'nodejs',
  node: 'nodejs',
  'express.js': 'express',
  expressjs: 'express',
  postgres: 'postgresql',
  sql: 'postgresql',
  mongo: 'mongodb',
  html: 'html5',
  css: 'css3',
  'vs code': 'vscode',
  'visual studio code': 'vscode',
  'rest api': 'restapi',
  'rest apis': 'restapi',
  'rest api design': 'restapi',
  restful: 'restapi',
  'restful api': 'restapi',
  api: 'restapi',
  agile: 'architecture',
  'clean architecture': 'architecture',
  'agile & clean architecture': 'architecture',
  'system design': 'architecture',
  'c++': 'cpp',
  'c#': 'csharp',
  '.net': 'csharp',
  dotnet: 'csharp',
  golang: 'go',
  'spring boot': 'springboot',
  spring: 'springboot',
  k8s: 'kubernetes',
  'amazon web services': 'aws',
  'google gemini': 'gemini',
  'claude code': 'claude',
  'anthropic claude': 'claude',
  websockets: 'websocket',
  'socket.io': 'websocket',
  oauth: 'jwt',
  authentication: 'jwt',
};

/**
 * Resolves a skill or technology label into a known built-in SVG icon key.
 */
export function resolveTechIconKey(name = '', iconKey = '') {
  const candidates = [iconKey, name].filter(Boolean);

  for (const raw of candidates) {
    const rawLower = String(raw).toLowerCase().trim();
    const compact = rawLower.replace(/[\s._-]+/g, '');

    if (KNOWN_KEY_SET.has(rawLower)) return rawLower;
    if (ALIAS_MAP[rawLower]) return ALIAS_MAP[rawLower];
    if (KNOWN_KEY_SET.has(compact)) return compact;
    if (ALIAS_MAP[compact]) return ALIAS_MAP[compact];
  }

  const combined = `${iconKey} ${name}`.toLowerCase();
  if (/\brest\b|restful|\bapi\b/.test(combined)) return 'restapi';
  if (/agile|architecture|design pattern/.test(combined)) return 'architecture';
  if (/react/.test(combined)) return 'react';
  if (/tailwind/.test(combined)) return 'tailwindcss';
  if (/node/.test(combined)) return 'nodejs';
  if (/express/.test(combined)) return 'express';
  if (/typescript/.test(combined)) return 'typescript';
  if (/javascript/.test(combined)) return 'javascript';
  if (/python/.test(combined)) return 'python';
  if (/postgres/.test(combined)) return 'postgresql';
  if (/mysql/.test(combined)) return 'mysql';
  if (/mongo/.test(combined)) return 'mongodb';
  if (/docker/.test(combined)) return 'docker';
  if (/github/.test(combined)) return 'github';
  if (/\bgit\b/.test(combined)) return 'git';
  if (/figma/.test(combined)) return 'figma';
  if (/gsap/.test(combined)) return 'gsap';
  if (/appwrite/.test(combined)) return 'appwrite';
  if (/firebase/.test(combined)) return 'firebase';
  if (/supabase/.test(combined)) return 'supabase';
  if (/next/.test(combined)) return 'nextjs';

  return '';
}

export const AVAILABLE_TECH_ICON_KEYS = TECH_ICON_KEYS;

