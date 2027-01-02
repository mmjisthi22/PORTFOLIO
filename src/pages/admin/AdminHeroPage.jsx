import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Save } from 'lucide-react';
import { toast } from 'sonner';
import { Query } from 'appwrite';
import { portfolioService } from '@/services/appwrite/portfolioService';
import { APPWRITE_CONFIG } from '@/services/appwrite/config';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { heroSchema } from '@/utils/validation';
import { getSafeErrorMessage } from '@/utils/security';
import {
  AdminCard,
  AdminField,
  AdminLoadingState,
  AdminPageHeader,
  adminInputClass,
} from '@/components/admin/AdminUI';
import { FileUploadField } from '@/components/admin/FileUploadField';

export default function AdminHeroPage() {
  const { refresh } = usePortfolio();
  const [docId, setDocId] = useState(null);
  const [portraitFileId, setPortraitFileId] = useState('');
  const [loading, setLoading] = useState(true);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(heroSchema),
    defaultValues: {
      displayTextLeft: 'MJ',
      displayTextRight: 'DEV',
      topLeftTag: '2026',
      topRightTag: 'Software Engineering Undergraduate',
      badgeText: 'Available for Internships & Projects',
      headlinePrefix: 'Engineering Modern',
      headlineMain: 'Software Systems',
      highlightLabel: 'Full-Stack · AI · UI/UX',
      subStatement: '',
      primaryCtaLabel: 'View Projects',
      primaryCtaHref: '/projects',
      secondaryCtaLabel: 'Contact Me',
      secondaryCtaHref: '/contact',
    },
  });

  useEffect(() => {
    portfolioService
      .listAdminCollection('heroContent', [Query.limit(1)])
      .then(({ documents }) => {
        const doc = documents[0];
        if (doc) {
          setDocId(doc.$id);
          setPortraitFileId(doc.portraitFileId || '');
          reset({
            displayTextLeft: doc.displayTextLeft || 'MJ',
            displayTextRight: doc.displayTextRight || 'DEV',
            topLeftTag: doc.topLeftTag || '',
            topRightTag: doc.topRightTag || '',
            badgeText: doc.badgeText || '',
            headlinePrefix: doc.headlinePrefix || '',
            headlineMain: doc.headlineMain || '',
            highlightLabel: doc.highlightLabel || '',
            subStatement: doc.subStatement || '',
            primaryCtaLabel: doc.primaryCtaLabel || 'View Projects',
            primaryCtaHref: doc.primaryCtaHref || '/projects',
            secondaryCtaLabel: doc.secondaryCtaLabel || 'Contact Me',
            secondaryCtaHref: doc.secondaryCtaHref || '/contact',
          });
        }
      })
      .catch((err) => toast.error(getSafeErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [reset]);

  const onSubmit = async (values) => {
    try {
      const saved = await portfolioService.upsertSingletonDocument(
        'heroContent',
        'main_hero',
        { ...values, portraitFileId },
        docId,
      );
      setDocId(saved.$id);
      await refresh();
      toast.success('Hero section updated');
    } catch (err) {
      toast.error(getSafeErrorMessage(err, 'Failed to save hero section'));
    }
  };

  if (loading) return <AdminLoadingState label="Loading hero content..." />;

  return (
    <div>
      <AdminPageHeader
        eyebrow="Appearance & System"
        title="Website Appearance & Hero"
        description="Customize the giant split backdrop typography, cutout portrait, opening headline, and hero CTAs."
      />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <AdminCard title="Backdrop Display Typography & Tags">
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField label="Display Text (Left of Portrait)" htmlFor="displayTextLeft" required error={errors.displayTextLeft?.message}>
              <input id="displayTextLeft" className={adminInputClass} {...register('displayTextLeft')} />
            </AdminField>
            <AdminField label="Display Text (Right of Portrait)" htmlFor="displayTextRight" required error={errors.displayTextRight?.message}>
              <input id="displayTextRight" className={adminInputClass} {...register('displayTextRight')} />
            </AdminField>
            <AdminField label="Top-Left Micro Tag" htmlFor="topLeftTag">
              <input id="topLeftTag" className={adminInputClass} {...register('topLeftTag')} />
            </AdminField>
            <AdminField label="Top-Right Micro Tag" htmlFor="topRightTag">
              <input id="topRightTag" className={adminInputClass} {...register('topRightTag')} />
            </AdminField>
          </div>
        </AdminCard>

        <AdminCard title="Headlines & Call-To-Actions">
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField label="Availability Badge Text" htmlFor="badgeText">
              <input id="badgeText" className={adminInputClass} {...register('badgeText')} />
            </AdminField>
            <AdminField label="Highlight Label (next to orange >)" htmlFor="highlightLabel">
              <input id="highlightLabel" className={adminInputClass} {...register('highlightLabel')} />
            </AdminField>
            <AdminField label="Headline Prefix" htmlFor="headlinePrefix">
              <input id="headlinePrefix" className={adminInputClass} {...register('headlinePrefix')} />
            </AdminField>
            <AdminField label="Main Headline" htmlFor="headlineMain" required error={errors.headlineMain?.message}>
              <input id="headlineMain" className={adminInputClass} {...register('headlineMain')} />
            </AdminField>
            <AdminField label="Primary CTA Label" htmlFor="primaryCtaLabel" required error={errors.primaryCtaLabel?.message}>
              <input id="primaryCtaLabel" className={adminInputClass} {...register('primaryCtaLabel')} />
            </AdminField>
            <AdminField label="Primary CTA Link" htmlFor="primaryCtaHref" error={errors.primaryCtaHref?.message}>
              <input id="primaryCtaHref" className={adminInputClass} {...register('primaryCtaHref')} />
            </AdminField>
            <AdminField label="Secondary CTA Label" htmlFor="secondaryCtaLabel" required error={errors.secondaryCtaLabel?.message}>
              <input id="secondaryCtaLabel" className={adminInputClass} {...register('secondaryCtaLabel')} />
            </AdminField>
            <AdminField label="Secondary CTA Link" htmlFor="secondaryCtaHref" error={errors.secondaryCtaHref?.message}>
              <input id="secondaryCtaHref" className={adminInputClass} {...register('secondaryCtaHref')} />
            </AdminField>
          </div>

          <div className="mt-4">
            <AdminField label="Short Professional Statement" htmlFor="subStatement">
              <textarea id="subStatement" rows={3} className={adminInputClass} {...register('subStatement')} />
            </AdminField>
          </div>
        </AdminCard>

        <AdminCard title="Hero Portrait Cutout" subtitle="Transparent PNG or WebP portrait layered over the fluted orange backdrop.">
          <FileUploadField
            bucketId={APPWRITE_CONFIG.buckets.profileImages}
            fileId={portraitFileId}
            onUploaded={(fid) => setPortraitFileId(fid)}
            onRemove={() => setPortraitFileId('')}
            hint="Leave empty to keep the bundled assets/HERO.png portrait."
          />
        </AdminCard>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-orange-pill inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-semibold disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>{isSubmitting ? 'Saving...' : 'Save Hero Section'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

