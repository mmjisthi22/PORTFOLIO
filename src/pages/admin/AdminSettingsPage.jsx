import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Globe, Save, Sliders } from 'lucide-react';
import { toast } from 'sonner';
import { Query } from 'appwrite';
import { portfolioService } from '@/services/appwrite/portfolioService';
import { APPWRITE_CONFIG } from '@/services/appwrite/config';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { seoMetadataSchema, siteSettingsSchema } from '@/utils/validation';
import { getSafeErrorMessage } from '@/utils/security';
import {
  AdminCard,
  AdminField,
  AdminLoadingState,
  AdminPageHeader,
  AdminToggle,
  adminInputClass,
} from '@/components/admin/AdminUI';
import { FileUploadField } from '@/components/admin/FileUploadField';

const SEO_PAGE_KEYS = [
  { key: 'default', label: 'Global Default SEO' },
  { key: 'home', label: 'Home Page (/)' },
  { key: 'about', label: 'About Page (/about)' },
  { key: 'projects', label: 'Projects Page (/projects)' },
  { key: 'blog', label: 'Blog Page (/blog)' },
  { key: 'contact', label: 'Contact Page (/contact)' },
];

export default function AdminSettingsPage() {
  const { refresh } = usePortfolio();
  const [tab, setTab] = useState('site'); // 'site' | 'seo'
  const [loading, setLoading] = useState(true);

  const [settingsDocId, setSettingsDocId] = useState(null);
  const [seoRecords, setSeoRecords] = useState([]);
  const [activeSeoKey, setActiveSeoKey] = useState('default');
  const [ogImageFileId, setOgImageFileId] = useState('');

  const siteForm = useForm({
    resolver: zodResolver(siteSettingsSchema),
    defaultValues: {
      siteName: 'MJ Portfolio',
      siteTagline: '',
      enableBlog: true,
      showAboutSection: true,
      showSkillsSection: true,
      showProjectsSection: true,
      showExperienceSection: true,
      showEducationSection: true,
      showCertificationsSection: true,
      showContactSection: true,
      enableCustomCursor: true,
      footerNote: '',
    },
  });

  const seoForm = useForm({
    resolver: zodResolver(seoMetadataSchema),
    defaultValues: {
      pageKey: 'default',
      siteTitle: '',
      metaDescription: '',
      keywords: '',
      canonicalDomain: '',
      twitterHandle: '',
    },
  });

  const hydrateSeoForm = (records, key) => {
    const rec = records.find((r) => r.pageKey === key);
    setOgImageFileId(rec?.ogImageFileId || '');
    seoForm.reset({
      pageKey: key,
      siteTitle: rec?.siteTitle || '',
      metaDescription: rec?.metaDescription || '',
      keywords: rec?.keywords || '',
      canonicalDomain: rec?.canonicalDomain || '',
      twitterHandle: rec?.twitterHandle || '',
    });
  };

  useEffect(() => {
    Promise.all([
      portfolioService.listAdminCollection('siteSettings', [Query.limit(1)]),
      portfolioService.listAdminCollection('seoMetadata', [Query.limit(30)]),
    ])
      .then(([siteRes, seoRes]) => {
        const sDoc = siteRes.documents[0];
        if (sDoc) {
          setSettingsDocId(sDoc.$id);
          siteForm.reset({
            siteName: sDoc.siteName || 'MJ Portfolio',
            siteTagline: sDoc.siteTagline || '',
            enableBlog: Boolean(sDoc.enableBlog),
            showAboutSection: sDoc.showAboutSection !== false,
            showSkillsSection: sDoc.showSkillsSection !== false,
            showProjectsSection: sDoc.showProjectsSection !== false,
            showExperienceSection: sDoc.showExperienceSection !== false,
            showEducationSection: sDoc.showEducationSection !== false,
            showCertificationsSection: sDoc.showCertificationsSection !== false,
            showContactSection: sDoc.showContactSection !== false,
            enableCustomCursor: sDoc.enableCustomCursor !== false,
            footerNote: sDoc.footerNote || '',
          });
        }
        setSeoRecords(seoRes.documents);
        hydrateSeoForm(seoRes.documents, 'default');
      })
      .catch((err) => toast.error(getSafeErrorMessage(err)))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectSeoKey = (key) => {
    setActiveSeoKey(key);
    hydrateSeoForm(seoRecords, key);
  };

  const onSaveSite = async (values) => {
    try {
      const saved = await portfolioService.upsertSingletonDocument(
        'siteSettings',
        'global_settings',
        values,
        settingsDocId,
      );
      setSettingsDocId(saved.$id);
      await refresh();
      toast.success('Site settings updated');
    } catch (err) {
      toast.error(getSafeErrorMessage(err));
    }
  };

  const onSaveSeo = async (values) => {
    const existing = seoRecords.find((r) => r.pageKey === activeSeoKey);
    const payload = { ...values, pageKey: activeSeoKey, ogImageFileId };
    try {
      const saved = await portfolioService.upsertSingletonDocument(
        'seoMetadata',
        `seo_${activeSeoKey}`,
        payload,
        existing?.$id,
      );
      setSeoRecords((prev) => {
        const idx = prev.findIndex((r) => r.pageKey === activeSeoKey);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = saved;
          return next;
        }
        return [...prev, saved];
      });
      await refresh();
      toast.success(`SEO metadata saved for "${activeSeoKey}"`);
    } catch (err) {
      toast.error(getSafeErrorMessage(err));
    }
  };

  if (loading) return <AdminLoadingState label="Loading settings & SEO metadata..." />;

  return (
    <div>
      <AdminPageHeader
        eyebrow="Appearance & System"
        title="Settings & SEO"
        description="Toggle website modules and sections dynamically, and configure global and page-specific SEO metadata."
      />

      <div className="mb-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('site')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold ${
            tab === 'site' ? 'bg-[#ff5c00] text-white' : 'border border-white/10 bg-[#14141b] text-zinc-400 hover:text-white'
          }`}
        >
          <Sliders className="h-3.5 w-3.5" /> Site &amp; Sections
        </button>
        <button
          type="button"
          onClick={() => setTab('seo')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold ${
            tab === 'seo' ? 'bg-[#ff5c00] text-white' : 'border border-white/10 bg-[#14141b] text-zinc-400 hover:text-white'
          }`}
        >
          <Globe className="h-3.5 w-3.5" /> SEO Metadata
        </button>
      </div>

      {tab === 'site' ? (
        <form onSubmit={siteForm.handleSubmit(onSaveSite)} className="space-y-6">
          <AdminCard title="General Branding">
            <div className="grid gap-4 sm:grid-cols-2">
              <AdminField label="Site Name" htmlFor="st-name" required error={siteForm.formState.errors.siteName?.message}>
                <input id="st-name" className={adminInputClass} {...siteForm.register('siteName')} />
              </AdminField>
              <AdminField label="Footer Note" htmlFor="st-foot">
                <input id="st-foot" className={adminInputClass} {...siteForm.register('footerNote')} />
              </AdminField>
            </div>
            <div className="mt-4">
              <AdminField label="Site Tagline" htmlFor="st-tag">
                <input id="st-tag" className={adminInputClass} {...siteForm.register('siteTagline')} />
              </AdminField>
            </div>
          </AdminCard>

          <AdminCard title="Section & Feature Visibility" subtitle="Toggle homepage modules dynamically without modifying source code.">
            <div className="grid gap-3 sm:grid-cols-2">
              <AdminToggle id="t-blog" label="Enable Blog / Technical Articles" description="Shows Blog navigation link, preview section, and /blog routes." checked={siteForm.watch('enableBlog')} onChange={(v) => siteForm.setValue('enableBlog', v)} />
              <AdminToggle id="t-cursor" label="Desktop Custom Cursor" description="Subtle GSAP ring & dot cursor on desktop pointer devices." checked={siteForm.watch('enableCustomCursor')} onChange={(v) => siteForm.setValue('enableCustomCursor', v)} />
              <AdminToggle id="t-about" label="Show About Section" checked={siteForm.watch('showAboutSection')} onChange={(v) => siteForm.setValue('showAboutSection', v)} />
              <AdminToggle id="t-skills" label="Show Skills Section" checked={siteForm.watch('showSkillsSection')} onChange={(v) => siteForm.setValue('showSkillsSection', v)} />
              <AdminToggle id="t-projects" label="Show Projects Section" checked={siteForm.watch('showProjectsSection')} onChange={(v) => siteForm.setValue('showProjectsSection', v)} />
              <AdminToggle id="t-exp" label="Show Experience Section" checked={siteForm.watch('showExperienceSection')} onChange={(v) => siteForm.setValue('showExperienceSection', v)} />
              <AdminToggle id="t-edu" label="Show Education Section" checked={siteForm.watch('showEducationSection')} onChange={(v) => siteForm.setValue('showEducationSection', v)} />
              <AdminToggle id="t-cert" label="Show Certifications Section" checked={siteForm.watch('showCertificationsSection')} onChange={(v) => siteForm.setValue('showCertificationsSection', v)} />
              <AdminToggle id="t-contact" label="Show Contact Section" checked={siteForm.watch('showContactSection')} onChange={(v) => siteForm.setValue('showContactSection', v)} />
            </div>
          </AdminCard>

          <div className="flex justify-end">
            <button type="submit" disabled={siteForm.formState.isSubmitting} className="btn-orange-pill inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-semibold">
              <Save className="h-4 w-4" />
              <span>{siteForm.formState.isSubmitting ? 'Saving...' : 'Save Site Settings'}</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {SEO_PAGE_KEYS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => handleSelectSeoKey(item.key)}
                className={`rounded-xl px-3.5 py-2 text-xs font-medium ${
                  activeSeoKey === item.key
                    ? 'bg-white text-black font-semibold'
                    : 'border border-white/10 bg-[#14141b] text-zinc-400 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <form onSubmit={seoForm.handleSubmit(onSaveSeo)}>
            <AdminCard title={`SEO Metadata — ${activeSeoKey.toUpperCase()}`}>
              <div className="space-y-4">
                <AdminField label="Page / Website Title" htmlFor="seo-title" required error={seoForm.formState.errors.siteTitle?.message}>
                  <input id="seo-title" className={adminInputClass} {...seoForm.register('siteTitle')} />
                </AdminField>

                <AdminField label="Meta Description" htmlFor="seo-desc" required error={seoForm.formState.errors.metaDescription?.message} hint="Recommended 120–160 characters for optimal search snippets.">
                  <textarea id="seo-desc" rows={3} className={adminInputClass} {...seoForm.register('metaDescription')} />
                </AdminField>

                <div className="grid gap-4 sm:grid-cols-2">
                  <AdminField label="Canonical Domain" htmlFor="seo-dom" error={seoForm.formState.errors.canonicalDomain?.message}>
                    <input id="seo-dom" className={adminInputClass} {...seoForm.register('canonicalDomain')} placeholder="https://yourdomain.com" />
                  </AdminField>
                  <AdminField label="Twitter / X Handle (Optional)" htmlFor="seo-tw">
                    <input id="seo-tw" className={adminInputClass} {...seoForm.register('twitterHandle')} placeholder="@yourhandle" />
                  </AdminField>
                </div>

                <AdminField label="Keywords (comma-separated)" htmlFor="seo-kw">
                  <input id="seo-kw" className={adminInputClass} {...seoForm.register('keywords')} />
                </AdminField>

                <FileUploadField
                  label="Social Sharing (Open Graph) Preview Image"
                  bucketId={APPWRITE_CONFIG.buckets.profileImages}
                  fileId={ogImageFileId}
                  onUploaded={(fid) => setOgImageFileId(fid)}
                  onRemove={() => setOgImageFileId('')}
                  hint="Recommended 1200×630 PNG or WebP."
                />
              </div>

              <div className="mt-6 flex justify-end">
                <button type="submit" disabled={seoForm.formState.isSubmitting} className="btn-orange-pill inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-semibold">
                  <Save className="h-4 w-4" />
                  <span>{seoForm.formState.isSubmitting ? 'Saving...' : `Save "${activeSeoKey}" SEO`}</span>
                </button>
              </div>
            </AdminCard>
          </form>
        </div>
      )}
    </div>
  );
}

