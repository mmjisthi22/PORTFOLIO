import React, { useMemo } from 'react';
import { renderSafeRichHtml } from '@/utils/htmlSanitizer';

/**
 * Secure rich-text renderer for Project Descriptions, Blog Articles, and Admin Live Previews.
 * Handles both TipTap HTML and legacy plain-text descriptions cleanly with DOMPurify XSS protection.
 */
export function RichTextContent({ content, variant = 'project', className = '' }) {
  const safeHtml = useMemo(() => renderSafeRichHtml(content), [content]);

  if (!safeHtml) return null;

  const baseClass = variant === 'project' ? 'project-prose' : 'article-prose';

  return (
    <div
      className={`${baseClass} ${className}`.trim()}
      // Strictly sanitized via hardened DOMPurify whitelist in renderSafeRichHtml()
      dangerouslySetInnerHTML={{ __html: safeHtml }}
    />
  );
}
