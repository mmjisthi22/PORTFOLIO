/**
 * Normalized technology name / icon key resolver.
 * Kept separate from TechIcons.jsx so Vite Fast Refresh only sees component exports there.
 */

export const TECH_ICON_KEYS = [
  'adobexd',
  'android',
  'angular',
  'appwrite',
  'architecture',
  'aws',
  'bootstrap',
  'c',
  'claude',
  'codereview',
  'communication',
  'cpp',
  'csharp',
  'css3',
  'dart',
  'debugging',
  'django',
  'docker',
  'documentation',
  'dsa',
  'expo',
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
  'oop',
  'openai',
  'php',
  'postgresql',
  'postman',
  'prisma',
  'problemsolving',
  'python',
  'pytorch',
  'react',
  'redis',
  'responsivedesign',
  'restapi',
  'rust',
  'sass',
  'shadcn',
  'springboot',
  'sqlite',
  'supabase',
  'svelte',
  'swift',
  'tailwindcss',
  'tdd',
  'tensorflow',
  'threejs',
  'typescript',
  'vercel',
  'visualstudio',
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
  'openai api': 'openai',
  'gemini api': 'gemini',
  'google gemini': 'gemini',
  'claude code': 'claude',
  'anthropic claude': 'claude',
  websockets: 'websocket',
  'socket.io': 'websocket',
  oauth: 'jwt',
  authentication: 'jwt',
  'shadcn ui': 'shadcn',
  'shadcn/ui': 'shadcn',
  'responsive design': 'responsivedesign',
  'adobe xd': 'adobexd',
  'visual studio': 'visualstudio',
  'data structures & algorithms': 'dsa',
  'data structures and algorithms': 'dsa',
  'oop (object-oriented programming)': 'oop',
  'object-oriented programming': 'oop',
  'tdd (test-driven development)': 'tdd',
  'test-driven development': 'tdd',
  'problem solving': 'problemsolving',
  debugging: 'debugging',
  'technical documentation': 'documentation',
  'code reviews': 'codereview',
  'code review': 'codereview',
  'cross-functional communication': 'communication',
  communication: 'communication',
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
  if (/openai|chatgpt/.test(combined)) return 'openai';
  if (/gemini/.test(combined)) return 'gemini';
  if (/expo/.test(combined)) return 'expo';
  if (/shadcn/.test(combined)) return 'shadcn';
  if (/responsive/.test(combined)) return 'responsivedesign';
  if (/adobe\s*xd/.test(combined)) return 'adobexd';
  if (/visual studio(?!\s*code)/.test(combined)) return 'visualstudio';
  if (/data structure|algorithm|\bdsa\b/.test(combined)) return 'dsa';
  if (/\boop\b|object[- ]oriented/.test(combined)) return 'oop';
  if (/\btdd\b|test[- ]driven/.test(combined)) return 'tdd';
  if (/problem solving/.test(combined)) return 'problemsolving';
  if (/debug/.test(combined)) return 'debugging';
  if (/documentation|\bdocs\b/.test(combined)) return 'documentation';
  if (/code review/.test(combined)) return 'codereview';
  if (/communication/.test(combined)) return 'communication';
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

