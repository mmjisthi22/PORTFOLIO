import React from 'react';
import {
  Github,
  Linkedin,
  Mail,
  Globe,
  Twitter,
  Youtube,
  Instagram,
  Code2,
  ExternalLink,
  BookOpen,
  Facebook,
  MessageCircle,
  Phone,
  Send,
  Terminal,
  Dribbble,
} from 'lucide-react';

const SOCIAL_ICON_MAP = {
  github: Github,
  linkedin: Linkedin,
  mail: Mail,
  email: Mail,
  twitter: Twitter,
  x: Twitter,
  youtube: Youtube,
  instagram: Instagram,
  facebook: Facebook,
  dribbble: Dribbble,
  medium: BookOpen,
  dev: Code2,
  devto: Code2,
  codepen: Code2,
  stackoverflow: Terminal,
  hackerrank: Terminal,
  leetcode: Terminal,
  discord: MessageCircle,
  whatsapp: MessageCircle,
  telegram: Send,
  phone: Phone,
  website: Globe,
  portfolio: Globe,
  link: ExternalLink,
};

export function SocialIcon({ iconKey, platform, className = 'w-4 h-4' }) {
  const key = (iconKey || platform || 'link').toLowerCase().trim().replace(/[^a-z0-9]/g, '');
  const Icon = SOCIAL_ICON_MAP[key] || ExternalLink;
  return <Icon className={className} aria-hidden="true" />;
}

