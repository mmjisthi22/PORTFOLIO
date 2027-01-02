import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Save } from 'lucide-react';
import { toast } from 'sonner';
import { Query } from 'appwrite';
import { portfolioService } from '@/services/appwrite/portfolioService';
import { APPWRITE_CONFIG } from '@/services/appwrite/config';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { profileSchema } from '@/utils/validation';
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

export default function AdminProfilePage() {
  const { refresh } = usePortfolio();
  const [docId, setDocId] = useState(null);
  const [avatarFileId, setAvatarFileId] = useState('');
  const [resumeFileId, setResumeFileId] = useState('');
  const [resumeFileName, setResumeFileName] = useState('Resume.pdf');
  const [loading, setLoading] = useState(true);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: '',
      monogram: 'MJ',
      roleTitle: '',
      location: '',
      timezone: 'Asia/Colombo',
      email: '',
      phone: '',
      availabilityStatus: '',
      availableForWork: true,
      shortBio: '',
    },
  });

  useEffect(() => {
    portfolioService
      .listAdminCollection('profile', [Query.limit(1)])
      .then(({ documents }) => {
        const doc = documents[0];
        if (doc) {
          setDocId(doc.$id);
          setAvatarFileId(doc.avatarFileId || '');
          setResumeFileId(doc.resumeFileId || '');
          setResumeFileName(doc.resumeFileName || 'Resume.pdf');
          reset({
            fullName: doc.fullName || '',
            monogram: doc.monogram || 'MJ',
            roleTitle: doc.roleTitle || '',
            location: doc.location || '',
            timezone: doc.timezone || 'Asia/Colombo',
            email: doc.email || '',
            phone: doc.phone || '',
            availabilityStatus: doc.availabilityStatus || '',
            availableForWork: Boolean(doc.availableForWork),
            shortBio: doc.shortBio || '',
          });
        }
      })
      .catch((err) => toast.error(getSafeErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [reset]);

  const onSubmit = async (values) => {
    try {
      const saved = await portfolioService.upsertSingletonDocument(
        'profile',
        'main_profile',
        {
          ...values,
          avatarFileId,
          resumeFileId,
          resumeFileName,
        },
        docId,
      );
      setDocId(saved.$id);
      await refresh();
      toast.success('Profile and resume settings saved');
    } catch (err) {
      toast.error(getSafeErrorMessage(err, 'Failed to save profile'));
    }
  };

  if (loading) return <AdminLoadingState label="Loading profile settings..." />;

  return (
    <div>
      <AdminPageHeader
        eyebrow="Contact & Identity"
        title="Contact Information & Resume"
        description="Manage personal branding, contact details, availability status, avatar, and downloadable CV PDF."
      />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <AdminCard title="Identity & Contact Information">
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField label="Full Name" htmlFor="fullName" required error={errors.fullName?.message}>
              <input id="fullName" className={adminInputClass} {...register('fullName')} />
            </AdminField>

            <AdminField label="Personal Monogram" htmlFor="monogram" required error={errors.monogram?.message}>
              <input id="monogram" className={adminInputClass} {...register('monogram')} placeholder="MJ" />
            </AdminField>

            <AdminField label="Professional Designation" htmlFor="roleTitle" required error={errors.roleTitle?.message}>
              <input id="roleTitle" className={adminInputClass} {...register('roleTitle')} />
            </AdminField>

            <AdminField label="Public Email Address" htmlFor="email" required error={errors.email?.message}>
              <input id="email" type="email" className={adminInputClass} {...register('email')} />
            </AdminField>

            <AdminField label="Location" htmlFor="location" error={errors.location?.message}>
              <input id="location" className={adminInputClass} {...register('location')} placeholder="Colombo, Sri Lanka" />
            </AdminField>

            <AdminField label="IANA Timezone" htmlFor="timezone" hint="Used for live header clock (e.g. Asia/Colombo, America/New_York)">
              <input id="timezone" className={adminInputClass} {...register('timezone')} />
            </AdminField>

            <AdminField label="Phone (Optional)" htmlFor="phone">
              <input id="phone" className={adminInputClass} {...register('phone')} />
            </AdminField>

            <AdminField label="Availability Status Label" htmlFor="availabilityStatus">
              <input id="availabilityStatus" className={adminInputClass} {...register('availabilityStatus')} />
            </AdminField>
          </div>

          <div className="mt-4 space-y-4">
            <AdminToggle
              id="availableForWork"
              label="Display Open-to-Work / Availability Indicator"
              description="Shows an active orange status badge across the header, footer, and contact section."
              checked={watch('availableForWork')}
              onChange={(val) => setValue('availableForWork', val)}
            />

            <AdminField label="Short Professional Bio" htmlFor="shortBio" error={errors.shortBio?.message}>
              <textarea id="shortBio" rows={3} className={adminInputClass} {...register('shortBio')} />
            </AdminField>
          </div>
        </AdminCard>

        <AdminCard title="Profile Photo & Resume PDF" subtitle="Stored securely in dedicated Appwrite Storage buckets.">
          <div className="grid gap-6 md:grid-cols-2">
            <FileUploadField
              label="Profile Photo"
              bucketId={APPWRITE_CONFIG.buckets.profileImages}
              fileId={avatarFileId}
              onUploaded={(fid) => setAvatarFileId(fid)}
              onRemove={() => setAvatarFileId('')}
              hint="PNG, JPG, WebP, or AVIF up to 5 MB."
            />

            <FileUploadField
              label="Resume / CV Document (PDF)"
              bucketId={APPWRITE_CONFIG.buckets.resumeFiles}
              fileId={resumeFileId}
              accept="application/pdf"
              isPdf
              onUploaded={(fid, meta) => {
                setResumeFileId(fid);
                if (meta?.name) setResumeFileName(meta.name);
              }}
              onRemove={() => setResumeFileId('')}
              hint="PDF only, max 10 MB. Automatically updates Resume download buttons."
            />
          </div>
        </AdminCard>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-orange-pill inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-semibold disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>{isSubmitting ? 'Saving...' : 'Save Profile'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

