import React, { useEffect, useRef, useState } from 'react';
import { EditorContent, Node, mergeAttributes, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import { Color, FontSize, TextStyle } from '@tiptap/extension-text-style';
import Highlight from '@tiptap/extension-highlight';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Code,
  Code2,
  Columns2,
  Eye,
  Highlighter,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Minus,
  Palette,
  PenLine,
  Quote,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Trash2,
  Underline as UnderlineIcon,
  Undo2,
  Unlink,
  Upload,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { storageService } from '@/services/appwrite/storageService';
import { APPWRITE_CONFIG } from '@/services/appwrite/config';
import { normalizeRichContentInput } from '@/utils/htmlSanitizer';
import { getSafeErrorMessage, sanitizeUrl } from '@/utils/security';
import { RichTextContent } from '@/components/common/RichTextContent';

/**
 * Custom TipTap Figure/Image Node supporting width resizing, alt text, and optional captions.
 * Outputs clean semantic <figure><img><figcaption></figure> HTML that renders safely via DOMPurify.
 */
const FigureImage = Node.create({
  name: 'figureImage',
  group: 'block',
  draggable: true,
  selectable: true,
  atom: true,

  addAttributes() {
    return {
      src: { default: null },
      alt: { default: '' },
      caption: { default: '' },
      width: { default: '100%' },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'figure[data-rich-figure]',
        getAttrs: (el) => {
          const img = el.querySelector('img');
          const cap = el.querySelector('figcaption');
          if (!img?.getAttribute('src')) return false;
          return {
            src: img.getAttribute('src'),
            alt: img.getAttribute('alt') || '',
            caption: cap?.textContent || '',
            width: el.getAttribute('data-width') || img.style?.width || '100%',
          };
        },
      },
      {
        tag: 'img[src]',
        getAttrs: (el) => ({
          src: el.getAttribute('src'),
          alt: el.getAttribute('alt') || '',
          caption: el.getAttribute('data-caption') || '',
          width: el.getAttribute('data-width') || el.style?.width || '100%',
        }),
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    const { src, alt, caption, width } = HTMLAttributes;
    const safeWidth = /^(?:25%|50%|75%|100%|\d{2,4}px)$/.test(String(width || '')) ? width : '100%';
    const imgAttrs = mergeAttributes({
      src,
      alt: alt || '',
      style: `width: ${safeWidth}; max-width: 100%;`,
      'data-width': safeWidth,
    });

    const children = [['img', imgAttrs]];
    if (caption && String(caption).trim()) {
      children.push(['figcaption', {}, String(caption).trim()]);
    }

    return [
      'figure',
      {
        'data-rich-figure': 'true',
        'data-width': safeWidth,
        class: 'rich-figure',
      },
      ...children,
    ];
  },

  addCommands() {
    return {
      setFigureImage:
        (options) =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: {
              src: options.src,
              alt: options.alt || '',
              caption: options.caption || '',
              width: options.width || '100%',
            },
          }),
    };
  },
});

const TEXT_COLOR_SWATCHES = [
  '#ffffff',
  '#d4d4d8',
  '#a1a1aa',
  '#ff5c00',
  '#ff8a47',
  '#f59e0b',
  '#10b981',
  '#38bdf8',
  '#60a5fa',
  '#a78bfa',
  '#fb7185',
];

const HIGHLIGHT_SWATCHES = [
  { label: 'Amber', color: 'rgba(245, 158, 11, 0.28)' },
  { label: 'Orange', color: 'rgba(255, 92, 0, 0.28)' },
  { label: 'Emerald', color: 'rgba(16, 185, 129, 0.26)' },
  { label: 'Blue', color: 'rgba(59, 130, 246, 0.28)' },
  { label: 'Violet', color: 'rgba(139, 92, 246, 0.28)' },
  { label: 'Rose', color: 'rgba(244, 63, 94, 0.26)' },
];

const FONT_SIZES = [
  { label: 'Default', value: '' },
  { label: '12px', value: '12px' },
  { label: '14px', value: '14px' },
  { label: '16px', value: '16px' },
  { label: '18px', value: '18px' },
  { label: '20px', value: '20px' },
  { label: '24px', value: '24px' },
  { label: '28px', value: '28px' },
];

function ToolbarButton({ active, disabled, onClick, title, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={title}
      aria-pressed={active || undefined}
      className={`flex h-8 min-w-8 items-center justify-center rounded-md px-1.5 text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
        active
          ? 'bg-[#ff5c00] text-white'
          : 'text-zinc-300 hover:bg-white/10 hover:text-white'
      }`}
    >
      {children}
    </button>
  );
}

function ToolbarDivider() {
  return <span className="mx-0.5 h-5 w-px shrink-0 bg-white/10" aria-hidden="true" />;
}

export function RichTextEditor({
  id = 'rich-text-editor',
  value = '',
  onChange,
  placeholder = 'Write a detailed project overview, architecture notes, key decisions, and visual walkthroughs...',
  imageBucketId = APPWRITE_CONFIG.buckets.projectScreenshots,
  previewThemeVars = null,
  previewVariant = 'project',
  minHeightClass = 'min-h-[360px]',
}) {
  const [viewMode, setViewMode] = useState('write'); // 'write' | 'split' | 'preview'
  const [activePopover, setActivePopover] = useState(null); // null | 'color' | 'highlight' | 'link' | 'image'
  const [linkUrl, setLinkUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageAlt, setImageAlt] = useState('');
  const [imageCaption, setImageCaption] = useState('');
  const [imageWidth, setImageWidth] = useState('100%');
  const [uploadingImg, setUploadingImg] = useState(false);

  const imgFileInputRef = useRef(null);
  const lastEmittedRef = useRef(normalizeRichContentInput(value));

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: false,
        underline: false,
      }),
      Underline,
      TextStyle,
      Color,
      FontSize,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: {
          rel: 'noopener noreferrer',
          target: '_blank',
        },
      }),
      Placeholder.configure({
        placeholder,
      }),
      FigureImage,
    ],
    content: normalizeRichContentInput(value),
    editorProps: {
      attributes: {
        id,
        role: 'textbox',
        'aria-multiline': 'true',
        class: `tiptap-doc project-prose focus:outline-none ${minHeightClass} px-5 py-5 sm:px-7 sm:py-6`,
      },
    },
    onUpdate: ({ editor: ed }) => {
      const html = ed.isEmpty ? '' : ed.getHTML();
      lastEmittedRef.current = html;
      onChange?.(html);
    },
  });

  // Sync external value resets (e.g. switching records or form.reset) without disrupting typing cursor
  useEffect(() => {
    if (!editor) return;
    const normalized = normalizeRichContentInput(value);
    if (normalized !== lastEmittedRef.current && normalized !== editor.getHTML()) {
      lastEmittedRef.current = normalized;
      editor.commands.setContent(normalized || '', { emitUpdate: false });
    }
  }, [value, editor]);

  const currentHeadingValue = editor?.isActive('heading', { level: 1 })
    ? 'h1'
    : editor?.isActive('heading', { level: 2 })
      ? 'h2'
      : editor?.isActive('heading', { level: 3 })
        ? 'h3'
        : 'p';

  const currentFontSize = editor?.getAttributes('textStyle')?.fontSize || '';
  const selectedFigure = editor?.isActive('figureImage') ? editor.getAttributes('figureImage') : null;

  const handleHeadingChange = (e) => {
    if (!editor) return;
    const val = e.target.value;
    if (val === 'p') editor.chain().focus().setParagraph().run();
    else if (val === 'h1') editor.chain().focus().toggleHeading({ level: 1 }).run();
    else if (val === 'h2') editor.chain().focus().toggleHeading({ level: 2 }).run();
    else if (val === 'h3') editor.chain().focus().toggleHeading({ level: 3 }).run();
  };

  const handleFontSizeChange = (e) => {
    if (!editor) return;
    const val = e.target.value;
    if (!val) {
      editor.chain().focus().unsetFontSize().run();
    } else {
      editor.chain().focus().setFontSize(val).run();
    }
  };

  const openLinkPopover = () => {
    if (!editor) return;
    const prev = editor.getAttributes('link')?.href || '';
    setLinkUrl(prev);
    setActivePopover((curr) => (curr === 'link' ? null : 'link'));
  };

  const applyLink = (e) => {
    e.preventDefault();
    if (!editor) return;
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      setActivePopover(null);
      return;
    }
    const safe = sanitizeUrl(trimmed, { allowRelative: true });
    if (!safe) {
      toast.error('Enter a valid https://, mailto:, or relative URL.');
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: safe }).run();
    setActivePopover(null);
  };

  const removeLink = () => {
    if (!editor) return;
    editor.chain().focus().extendMarkRange('link').unsetLink().run();
    setLinkUrl('');
    setActivePopover(null);
  };

  const openImagePopover = () => {
    setImageUrl('');
    setImageAlt('');
    setImageCaption('');
    setImageWidth('100%');
    setActivePopover((curr) => (curr === 'image' ? null : 'image'));
  };

  const handleUploadInlineImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const res = await storageService.uploadFile(imageBucketId, file);
      const url = storageService.getFileViewUrl(imageBucketId, res.fileId);
      setImageUrl(url);
      if (!imageAlt) {
        setImageAlt(file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '));
      }
      toast.success('Image uploaded — click Insert Image to place it in the document');
    } catch (err) {
      toast.error(getSafeErrorMessage(err, 'Image upload failed'));
    } finally {
      setUploadingImg(false);
      if (imgFileInputRef.current) imgFileInputRef.current.value = '';
    }
  };

  const insertImage = (e) => {
    e.preventDefault();
    if (!editor) return;
    const safe = sanitizeUrl(imageUrl.trim(), { allowRelative: true });
    if (!safe) {
      toast.error('Upload an image or enter a valid https:// image URL.');
      return;
    }
    editor
      .chain()
      .focus()
      .setFigureImage({
        src: safe,
        alt: imageAlt.trim() || 'Project illustration',
        caption: imageCaption.trim(),
        width: imageWidth,
      })
      .run();
    setActivePopover(null);
  };

  const plainText = editor ? editor.getText() : '';
  const wordCount = plainText.trim() ? plainText.trim().split(/\s+/).length : 0;
  const charCount = (value || '').length;

  return (
    <div className="overflow-hidden rounded-xl border border-white/12 bg-[#121219]">
      {/* Primary Formatting Toolbar */}
      <div className="sticky top-0 z-10 border-b border-white/[0.08] bg-[#16161f] px-3 py-2">
        <div className="flex flex-wrap items-center gap-1">
          {/* Undo / Redo */}
          <ToolbarButton
            title="Undo (Ctrl+Z)"
            disabled={!editor?.can().undo()}
            onClick={() => editor?.chain().focus().undo().run()}
          >
            <Undo2 className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Redo (Ctrl+Shift+Z)"
            disabled={!editor?.can().redo()}
            onClick={() => editor?.chain().focus().redo().run()}
          >
            <Redo2 className="h-3.5 w-3.5" />
          </ToolbarButton>

          <ToolbarDivider />

          {/* Block Style Selector */}
          <select
            aria-label="Text block style"
            value={currentHeadingValue}
            onChange={handleHeadingChange}
            className="h-8 rounded-md border border-white/10 bg-[#1d1d28] px-2 text-xs font-medium text-zinc-200 focus:border-[#ff5c00] focus:outline-none"
          >
            <option value="p" className="bg-[#14141c]">Paragraph</option>
            <option value="h1" className="bg-[#14141c]">Heading 1</option>
            <option value="h2" className="bg-[#14141c]">Heading 2</option>
            <option value="h3" className="bg-[#14141c]">Heading 3</option>
          </select>

          {/* Font Size Selector */}
          <select
            aria-label="Font size"
            value={currentFontSize}
            onChange={handleFontSizeChange}
            className="h-8 rounded-md border border-white/10 bg-[#1d1d28] px-2 text-xs font-medium text-zinc-200 focus:border-[#ff5c00] focus:outline-none"
          >
            {FONT_SIZES.map((sz) => (
              <option key={sz.label} value={sz.value} className="bg-[#14141c]">
                {sz.label}
              </option>
            ))}
          </select>

          <ToolbarDivider />

          {/* Inline Marks */}
          <ToolbarButton
            title="Bold (Ctrl+B)"
            active={editor?.isActive('bold')}
            onClick={() => editor?.chain().focus().toggleBold().run()}
          >
            <Bold className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Italic (Ctrl+I)"
            active={editor?.isActive('italic')}
            onClick={() => editor?.chain().focus().toggleItalic().run()}
          >
            <Italic className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Underline (Ctrl+U)"
            active={editor?.isActive('underline')}
            onClick={() => editor?.chain().focus().toggleUnderline().run()}
          >
            <UnderlineIcon className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Strikethrough"
            active={editor?.isActive('strike')}
            onClick={() => editor?.chain().focus().toggleStrike().run()}
          >
            <Strikethrough className="h-3.5 w-3.5" />
          </ToolbarButton>

          <ToolbarDivider />

          {/* Colors & Highlight */}
          <ToolbarButton
            title="Text Color"
            active={activePopover === 'color'}
            onClick={() => setActivePopover((c) => (c === 'color' ? null : 'color'))}
          >
            <Palette className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Highlight Color"
            active={activePopover === 'highlight' || editor?.isActive('highlight')}
            onClick={() => setActivePopover((c) => (c === 'highlight' ? null : 'highlight'))}
          >
            <Highlighter className="h-3.5 w-3.5" />
          </ToolbarButton>

          <ToolbarDivider />

          {/* Alignment */}
          <ToolbarButton
            title="Align Left"
            active={editor?.isActive({ textAlign: 'left' })}
            onClick={() => editor?.chain().focus().setTextAlign('left').run()}
          >
            <AlignLeft className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Align Center"
            active={editor?.isActive({ textAlign: 'center' })}
            onClick={() => editor?.chain().focus().setTextAlign('center').run()}
          >
            <AlignCenter className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Align Right"
            active={editor?.isActive({ textAlign: 'right' })}
            onClick={() => editor?.chain().focus().setTextAlign('right').run()}
          >
            <AlignRight className="h-3.5 w-3.5" />
          </ToolbarButton>

          <ToolbarDivider />

          {/* Structure */}
          <ToolbarButton
            title="Bullet List"
            active={editor?.isActive('bulletList')}
            onClick={() => editor?.chain().focus().toggleBulletList().run()}
          >
            <List className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Ordered List"
            active={editor?.isActive('orderedList')}
            onClick={() => editor?.chain().focus().toggleOrderedList().run()}
          >
            <ListOrdered className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Blockquote"
            active={editor?.isActive('blockquote')}
            onClick={() => editor?.chain().focus().toggleBlockquote().run()}
          >
            <Quote className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Horizontal Divider"
            onClick={() => editor?.chain().focus().setHorizontalRule().run()}
          >
            <Minus className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Inline Code"
            active={editor?.isActive('code')}
            onClick={() => editor?.chain().focus().toggleCode().run()}
          >
            <Code className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Code Block"
            active={editor?.isActive('codeBlock')}
            onClick={() => editor?.chain().focus().toggleCodeBlock().run()}
          >
            <Code2 className="h-3.5 w-3.5" />
          </ToolbarButton>

          <ToolbarDivider />

          {/* Link & Image */}
          <ToolbarButton
            title="Insert or Edit Link"
            active={activePopover === 'link' || editor?.isActive('link')}
            onClick={openLinkPopover}
          >
            <Link2 className="h-3.5 w-3.5" />
          </ToolbarButton>
          {editor?.isActive('link') && (
            <ToolbarButton title="Remove Link" onClick={removeLink}>
              <Unlink className="h-3.5 w-3.5 text-red-400" />
            </ToolbarButton>
          )}
          <ToolbarButton
            title="Insert Image"
            active={activePopover === 'image'}
            onClick={openImagePopover}
          >
            <ImageIcon className="h-3.5 w-3.5" />
          </ToolbarButton>
          <ToolbarButton
            title="Clear Formatting"
            onClick={() => editor?.chain().focus().unsetAllMarks().clearNodes().run()}
          >
            <RemoveFormatting className="h-3.5 w-3.5" />
          </ToolbarButton>

          {/* View Mode Toggle (Write / Split / Preview) */}
          <div className="ml-auto flex items-center rounded-lg border border-white/10 bg-[#101017] p-0.5">
            {[
              { id: 'write', label: 'Write', icon: PenLine },
              { id: 'split', label: 'Split', icon: Columns2 },
              { id: 'preview', label: 'Preview', icon: Eye },
            ].map((mode) => {
              const Icon = mode.icon;
              const active = viewMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setViewMode(mode.id)}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    active ? 'bg-[#ff5c00] text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  <span className="hidden sm:inline">{mode.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Inline Toolbar Popovers */}
        {activePopover === 'color' && (
          <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-white/10 bg-[#111118] p-2.5">
            <span className="text-[11px] font-medium text-zinc-400">Text color:</span>
            {TEXT_COLOR_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => {
                  editor?.chain().focus().setColor(hex).run();
                  setActivePopover(null);
                }}
                aria-label={`Set text color ${hex}`}
                className="h-6 w-6 rounded-full border border-white/20 transition-transform hover:scale-110"
                style={{ backgroundColor: hex }}
              />
            ))}
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-white/10 bg-[#181822] px-2 py-1 text-[11px] text-zinc-300">
              <span>Custom</span>
              <input
                type="color"
                onChange={(e) => editor?.chain().focus().setColor(e.target.value).run()}
                className="h-4 w-5 cursor-pointer bg-transparent"
              />
            </label>
            <button
              type="button"
              onClick={() => {
                editor?.chain().focus().unsetColor().run();
                setActivePopover(null);
              }}
              className="rounded-md border border-white/10 px-2 py-1 text-[11px] text-zinc-300 hover:text-white"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => setActivePopover(null)}
              aria-label="Close color panel"
              className="ml-auto rounded p-1 text-zinc-400 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {activePopover === 'highlight' && (
          <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-white/10 bg-[#111118] p-2.5">
            <span className="text-[11px] font-medium text-zinc-400">Highlight:</span>
            {HIGHLIGHT_SWATCHES.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  editor?.chain().focus().toggleHighlight({ color: item.color }).run();
                  setActivePopover(null);
                }}
                className="rounded-md border border-white/15 px-2.5 py-1 text-[11px] font-medium text-white"
                style={{ backgroundColor: item.color }}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                editor?.chain().focus().unsetHighlight().run();
                setActivePopover(null);
              }}
              className="rounded-md border border-white/10 px-2 py-1 text-[11px] text-zinc-300 hover:text-white"
            >
              Remove
            </button>
            <button
              type="button"
              onClick={() => setActivePopover(null)}
              aria-label="Close highlight panel"
              className="ml-auto rounded p-1 text-zinc-400 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {activePopover === 'link' && (
          <form
            onSubmit={applyLink}
            className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-white/10 bg-[#111118] p-2.5"
          >
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://example.com or /projects"
              className="min-w-[200px] flex-1 rounded-md border border-white/10 bg-[#171722] px-3 py-1.5 text-xs text-white focus:border-[#ff5c00] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-md bg-[#ff5c00] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#e65300]"
            >
              Apply Link
            </button>
            {editor?.isActive('link') && (
              <button
                type="button"
                onClick={removeLink}
                className="rounded-md border border-red-500/30 bg-red-950/30 px-2.5 py-1.5 text-xs text-red-300"
              >
                Remove
              </button>
            )}
            <button
              type="button"
              onClick={() => setActivePopover(null)}
              aria-label="Close link panel"
              className="rounded p-1 text-zinc-400 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </form>
        )}

        {activePopover === 'image' && (
          <form
            onSubmit={insertImage}
            className="mt-2 space-y-2.5 rounded-lg border border-white/10 bg-[#111118] p-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-white">Insert Image</span>
              <button
                type="button"
                onClick={() => setActivePopover(null)}
                aria-label="Close image panel"
                className="rounded p-1 text-zinc-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={imgFileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/avif"
                onChange={handleUploadInlineImage}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => imgFileInputRef.current?.click()}
                disabled={uploadingImg}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#1b1b26] px-3 py-1.5 text-xs font-medium text-white hover:border-[#ff5c00] disabled:opacity-60"
              >
                {uploadingImg ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#ff5c00]" />
                ) : (
                  <Upload className="h-3.5 w-3.5 text-[#ff5c00]" />
                )}
                <span>{uploadingImg ? 'Uploading...' : 'Upload Image'}</span>
              </button>

              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="Or paste https:// image URL..."
                className="min-w-[200px] flex-1 rounded-md border border-white/10 bg-[#171722] px-3 py-1.5 text-xs text-white focus:border-[#ff5c00] focus:outline-none"
              />
            </div>

            <div className="grid gap-2 sm:grid-cols-3">
              <input
                type="text"
                value={imageAlt}
                onChange={(e) => setImageAlt(e.target.value)}
                placeholder="Alternative text (accessibility)"
                className="rounded-md border border-white/10 bg-[#171722] px-3 py-1.5 text-xs text-white focus:border-[#ff5c00] focus:outline-none"
              />
              <input
                type="text"
                value={imageCaption}
                onChange={(e) => setImageCaption(e.target.value)}
                placeholder="Caption (optional)"
                className="rounded-md border border-white/10 bg-[#171722] px-3 py-1.5 text-xs text-white focus:border-[#ff5c00] focus:outline-none"
              />
              <div className="flex items-center gap-1">
                {['25%', '50%', '75%', '100%'].map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setImageWidth(w)}
                    className={`flex-1 rounded-md border py-1.5 text-[11px] font-medium ${
                      imageWidth === w
                        ? 'border-[#ff5c00] bg-[#ff5c00]/20 text-white'
                        : 'border-white/10 bg-[#171722] text-zinc-400 hover:text-white'
                    }`}
                  >
                    {w}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={!imageUrl.trim()}
                className="rounded-md bg-[#ff5c00] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#e65300] disabled:opacity-45"
              >
                Insert Image
              </button>
            </div>
          </form>
        )}

        {/* Contextual Selected Image Inspector (Resize / Caption / Alt / Delete) */}
        {selectedFigure && viewMode !== 'preview' && (
          <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-[#ff5c00]/35 bg-[#191414] px-3 py-2 text-xs">
            <span className="font-semibold text-[#ff8a47]">Image Size:</span>
            {['25%', '50%', '75%', '100%'].map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => editor?.chain().focus().updateAttributes('figureImage', { width: w }).run()}
                className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                  (selectedFigure.width || '100%') === w
                    ? 'bg-[#ff5c00] text-white'
                    : 'bg-white/[0.06] text-zinc-300 hover:text-white'
                }`}
              >
                {w}
              </button>
            ))}
            <input
              type="text"
              value={selectedFigure.alt || ''}
              onChange={(e) => editor?.chain().updateAttributes('figureImage', { alt: e.target.value }).run()}
              placeholder="Alt text..."
              aria-label="Selected image alt text"
              className="w-36 rounded border border-white/10 bg-[#121218] px-2 py-0.5 text-[11px] text-white focus:border-[#ff5c00] focus:outline-none"
            />
            <input
              type="text"
              value={selectedFigure.caption || ''}
              onChange={(e) => editor?.chain().updateAttributes('figureImage', { caption: e.target.value }).run()}
              placeholder="Caption..."
              aria-label="Selected image caption"
              className="w-44 rounded border border-white/10 bg-[#121218] px-2 py-0.5 text-[11px] text-white focus:border-[#ff5c00] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => editor?.chain().focus().deleteSelection().run()}
              aria-label="Delete selected image"
              className="ml-auto inline-flex items-center gap-1 rounded bg-red-950/50 px-2 py-1 text-[11px] text-red-300 hover:bg-red-900/60"
            >
              <Trash2 className="h-3 w-3" />
              <span>Remove</span>
            </button>
          </div>
        )}
      </div>

      {/* Document Workspace (Write / Split / Preview) */}
      <div className={viewMode === 'split' ? 'grid divide-y divide-white/[0.08] lg:grid-cols-2 lg:divide-x lg:divide-y-0' : ''}>
        {viewMode !== 'preview' && (
          <div className="bg-[#0e0e14]">
            <EditorContent editor={editor} />
          </div>
        )}

        {viewMode !== 'write' && (
          <div
            style={
              previewThemeVars
                ? {
                    ...previewThemeVars,
                    backgroundColor: 'var(--pt-surface)',
                    color: 'var(--pt-text)',
                  }
                : undefined
            }
            className={`${minHeightClass} bg-[#101016] px-5 py-5 sm:px-7 sm:py-6`}
          >
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
              Live Formatted Preview
            </p>
            {value?.trim() ? (
              <RichTextContent content={value} variant={previewVariant} />
            ) : (
              <p className="text-sm italic text-zinc-500">Start typing in the editor to preview formatted output...</p>
            )}
          </div>
        )}
      </div>

      {/* Subtle Document Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] bg-[#14141c] px-4 py-2 text-[11px] text-zinc-500">
        <span>Shortcuts: Ctrl+B Bold · Ctrl+I Italic · Ctrl+U Underline · Ctrl+Z Undo</span>
        <span className="tabular-nums">
          {wordCount} {wordCount === 1 ? 'word' : 'words'} · {charCount.toLocaleString()} / 20,000 chars
        </span>
      </div>
    </div>
  );
}
