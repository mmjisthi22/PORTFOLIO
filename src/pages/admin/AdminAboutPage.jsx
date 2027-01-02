import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Save } from 'lucide-react';
import { toast } from 'sonner';
import { Query } from 'appwrite';
import { portfolioService } from '@/services/appwrite/portfolioService';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { aboutSchema } from '@/utils/validation';
import { getSafeErrorMessage, parseListInput } from '@/utils/security';
import {
  AdminCard,
  AdminField,
  AdminLoadingState,
  AdminPageHeader,
  adminInputClass,
} from '@/components/admin/AdminUI';

export default function AdminAboutPage() {
  const { refresh } = usePortfolio();
  const [docId, setDocId] = useState(null);
  const [loading, setLoading] = useState(true);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(aboutSchema),
    defaultValues: {
      headline: '',
      leadParagraph: '',
      background: '',
      careerObjectives: '',
      engineeringInterestsText: '',
      strengthsText: '',
      problemSolvingApproach: '',
    },
  });

  useEffect(() => {
    portfolioService
      .listAdminCollection('aboutContent', [Query.limit(1)])
      .then(({ documents }) => {
        const doc = documents[0];
        if (doc) {
          setDocId(doc.$id);
          reset({
            headline: doc.headline || '',
            leadParagraph: doc.leadParagraph || '',
            background: doc.background || '',
            careerObjectives: doc.careerObjectives || '',
            engineeringInterestsText: (doc.engineeringInterests || []).join('\n'),
            strengthsText: (doc.strengths || []).join('\n'),
            problemSolvingApproach: doc.problemSolvingApproach || '',
          });
        }
      })
      .catch((err) => toast.error(getSafeErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [reset]);

  const onSubmit = async (values) => {
    try {
      const payload = {
        headline: values.headline,
        leadParagraph: values.leadParagraph,
        background: values.background,
        careerObjectives: values.careerObjectives,
        engineeringInterests: parseListInput(values.engineeringInterestsText, '\n'),
        strengths: parseListInput(values.strengthsText, '\n'),
        problemSolvingApproach: values.problemSolvingApproach,
      };
      const saved = await portfolioService.upsertSingletonDocument('aboutContent', 'main_about', payload, docId);
      setDocId(saved.$id);
      await refresh();
      toast.success('About section updated');
    } catch (err) {
      toast.error(getSafeErrorMessage(err, 'Failed to update About content'));
    }
  };

  if (loading) return <AdminLoadingState label="Loading About section..." />;

  return (
    <div>
      <AdminPageHeader
        eyebrow="Content Management"
        title="About Me"
        description="Edit your professional narrative, background, career objectives, strengths, and problem-solving approach."
      />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <AdminCard title="Narrative & Background">
          <div className="space-y-4">
            <AdminField label="Editorial Headline" htmlFor="headline" required error={errors.headline?.message}>
              <input id="headline" className={adminInputClass} {...register('headline')} />
            </AdminField>

            <AdminField label="Lead Introduction Paragraph" htmlFor="leadParagraph" required error={errors.leadParagraph?.message}>
              <textarea id="leadParagraph" rows={3} className={adminInputClass} {...register('leadParagraph')} />
            </AdminField>

            <AdminField label="Detailed Professional Background" htmlFor="background">
              <textarea id="background" rows={4} className={adminInputClass} {...register('background')} />
            </AdminField>

            <AdminField label="Career Objectives" htmlFor="careerObjectives">
              <textarea id="careerObjectives" rows={3} className={adminInputClass} {...register('careerObjectives')} />
            </AdminField>

            <AdminField label="Problem-Solving Approach" htmlFor="problemSolvingApproach">
              <textarea id="problemSolvingApproach" rows={3} className={adminInputClass} {...register('problemSolvingApproach')} />
            </AdminField>
          </div>
        </AdminCard>

        <AdminCard title="Engineering Strengths & Interests" subtitle="Enter one item per line.">
          <div className="grid gap-4 md:grid-cols-2">
            <AdminField label="Professional Strengths (one per line)" htmlFor="strengthsText">
              <textarea id="strengthsText" rows={5} className={adminInputClass} {...register('strengthsText')} />
            </AdminField>

            <AdminField label="Software Engineering Interests (one per line)" htmlFor="engineeringInterestsText">
              <textarea id="engineeringInterestsText" rows={5} className={adminInputClass} {...register('engineeringInterestsText')} />
            </AdminField>
          </div>
        </AdminCard>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-orange-pill inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-semibold disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>{isSubmitting ? 'Saving...' : 'Save About Section'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

