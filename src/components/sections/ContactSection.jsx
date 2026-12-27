import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Check, CheckCircle2, Copy, Loader2, Mail, MapPin, Send } from 'lucide-react';
import { toast } from 'sonner';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { ScrollReveal } from '@/components/animations/ScrollReveal';
import { SectionBlock } from '@/components/common/SectionBlock';
import { SocialIcon } from '@/components/common/SocialIcon';
import { contactFormSchema } from '@/utils/validation';
import { contactService } from '@/services/email/contactService';
import { getSafeErrorMessage, sanitizeProjectUrl, sanitizeUrl } from '@/utils/security';

export function ContactSection({ standalone = false }) {
  const { profile, socialLinks } = usePortfolio();
  const [searchParams] = useSearchParams();
  const [copied, setCopied] = useState(false);
  const [submitState, setSubmitState] = useState({
    status: 'idle',
    message: '',
    senderEmail: '',
    senderName: '',
    emailSent: false,
    confirmationSent: false,
    submittedAt: '',
  });
  const formLoadedAt = useRef(Date.now());
  const submittingLockRef = useRef(false);

  const prefilledEmail = searchParams.get('email') || '';

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      name: '',
      email: prefilledEmail,
      subject: '',
      message: '',
      website: '',
    },
  });

  useEffect(() => {
    if (prefilledEmail) {
      setValue('email', prefilledEmail);
    }
  }, [prefilledEmail, setValue]);

  const handleCopyEmail = async () => {
    if (!profile?.email) return;
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      toast.success('Email address copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Unable to copy email');
    }
  };

  const onSubmit = async (values) => {
    if (submittingLockRef.current) return;
    submittingLockRef.current = true;
    setSubmitState({
      status: 'submitting',
      message: '',
      senderEmail: '',
      senderName: '',
      emailSent: false,
      confirmationSent: false,
      submittedAt: '',
    });

    try {
      const res = await contactService.submitMessage(values, {
        formLoadedAt: formLoadedAt.current,
      });
      setSubmitState({
        status: 'success',
        message: res.message,
        senderEmail: values.email.trim(),
        senderName: values.name.trim(),
        emailSent: Boolean(res.emailSent),
        confirmationSent: Boolean(res.confirmationSent),
        submittedAt: res.submittedAt || new Date().toISOString(),
      });
      toast.success(res.message);
      reset({
        name: '',
        email: '',
        subject: '',
        message: '',
        website: '',
      });
      formLoadedAt.current = Date.now();
    } catch (err) {
      const msg = getSafeErrorMessage(err, 'Unable to send your message right now.');
      setSubmitState({
        status: 'error',
        message: msg,
        senderEmail: '',
        senderName: '',
        emailSent: false,
        confirmationSent: false,
        submittedAt: '',
      });
      toast.error(msg);
    } finally {
      submittingLockRef.current = false;
    }
  };

  const onInvalid = (formErrors) => {
    const firstKey = Object.keys(formErrors || {})[0];
    const firstMsg = formErrors?.[firstKey]?.message || 'Please check the highlighted form fields.';
    if (firstKey === 'website') {
      // Browser autofill occasionally populates hidden honeypot inputs; clear it cleanly and retry.
      setValue('website', '');
      toast.error('Please click Send Message again.');
      return;
    }
    toast.error(firstMsg);
  };

  const validSocialLinks = socialLinks
    .map((social) => {
      const href = social.url?.startsWith('mailto:')
        ? sanitizeUrl(social.url, { allowRelative: false })
        : sanitizeProjectUrl(social.url, 'social');
      return href ? { ...social, href } : null;
    })
    .filter(Boolean);

  const busy = isSubmitting || submitState.status === 'submitting';

  const cardMarkup = (
    /* Streamlined High-Readability Contact Panel */
    <div className="editorial-frame editorial-frame-glow grid gap-8 p-6 sm:p-8 lg:grid-cols-12 lg:gap-12 lg:p-12">
      {/* Left Column: Direct Details & Social Links */}
      <div className="flex min-w-0 flex-col justify-between gap-8 lg:col-span-5">
        <div>
          {standalone ? (
            <h1 className="text-2xl font-semibold text-white sm:text-3xl">Get in Touch</h1>
          ) : (
            <h2 className="text-2xl font-semibold text-white sm:text-3xl">Get in Touch</h2>
          )}
          <p className="mt-2.5 text-base leading-relaxed text-zinc-400">
            Send a message directly using the form or connect through the links below.
          </p>

          <div className="mt-8 space-y-5">
            {profile?.email && (
              <div className="flex items-center justify-between gap-3 border-b border-white/[0.1] pb-4">
                <div className="flex min-w-0 items-center gap-3.5">
                  <Mail className="h-5 w-5 shrink-0 text-[#ff5c00]" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-xs uppercase tracking-wider text-zinc-500">Email</p>
                    <a
                      href={`mailto:${profile.email}`}
                      className="block truncate text-base font-medium text-white hover:text-[#ff7a29]"
                    >
                      {profile.email}
                    </a>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  aria-label="Copy email address"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-zinc-300 transition-colors hover:border-[#ff5c00] hover:text-white"
                >
                  {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
            )}

            {profile?.location && (
              <div className="flex items-center gap-3.5 border-b border-white/[0.1] pb-4">
                <MapPin className="h-5 w-5 shrink-0 text-[#ff5c00]" aria-hidden="true" />
                <div>
                  <p className="text-xs uppercase tracking-wider text-zinc-500">Location</p>
                  <p className="text-base font-medium text-white">{profile.location}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {validSocialLinks.length > 0 && (
          <div className="flex flex-wrap gap-3">
            {validSocialLinks.map((social, idx) => {
              const external = social.href.startsWith('http');
              return (
                <a
                  key={social.$id || social.label}
                  href={social.href}
                  target={external ? '_blank' : undefined}
                  rel={external ? 'noopener noreferrer' : undefined}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-all ${
                    idx === 0
                      ? 'bg-gradient-to-br from-[#ff8a3d] to-[#ff5c00] text-white'
                      : 'border border-white/15 bg-white/[0.04] text-zinc-200 hover:border-[#ff5c00] hover:text-white'
                  }`}
                >
                  <SocialIcon iconKey={social.iconKey} platform={social.platform} className="h-4 w-4" />
                  <span>{social.label || social.platform}</span>
                </a>
              );
            })}
          </div>
        )}
      </div>

      {/* Right Column: Validated Contact Form */}
      <form
        onSubmit={handleSubmit(onSubmit, onInvalid)}
        noValidate
        aria-busy={busy}
        className="min-w-0 space-y-5 lg:col-span-7"
      >
        {/* Hidden Spam Honeypot (readOnly + non-semantic id prevents browser autofill false positives) */}
        <div className="sr-only" aria-hidden="true">
          <input
            id="cf-hp-trap"
            type="text"
            tabIndex={-1}
            readOnly
            autoComplete="new-password"
            data-lpignore="true"
            data-1p-ignore="true"
            data-bwignore="true"
            data-form-type="other"
            className="w-0"
            {...register('website')}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="contact-name" className="mb-2 block text-sm font-medium text-zinc-300">
              Full Name <span className="text-[#ff5c00]">*</span>
            </label>
            <input
              id="contact-name"
              type="text"
              autoComplete="name"
              disabled={busy}
              placeholder="Your name"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'contact-name-error' : undefined}
              {...register('name')}
              className="w-full rounded-xl border border-white/15 bg-[#14141a] px-4 py-3.5 text-base text-white placeholder-zinc-500 transition-colors focus:border-[#ff5c00] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
            />
            {errors.name && (
              <p id="contact-name-error" role="alert" className="mt-1.5 text-sm text-red-400">
                {errors.name.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="contact-email" className="mb-2 block text-sm font-medium text-zinc-300">
              Email Address <span className="text-[#ff5c00]">*</span>
            </label>
            <input
              id="contact-email"
              type="email"
              autoComplete="email"
              disabled={busy}
              placeholder="you@example.com"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'contact-email-error' : undefined}
              {...register('email')}
              className="w-full rounded-xl border border-white/15 bg-[#14141a] px-4 py-3.5 text-base text-white placeholder-zinc-500 transition-colors focus:border-[#ff5c00] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
            />
            {errors.email && (
              <p id="contact-email-error" role="alert" className="mt-1.5 text-sm text-red-400">
                {errors.email.message}
              </p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="contact-subject" className="mb-2 block text-sm font-medium text-zinc-300">
            Subject <span className="text-[#ff5c00]">*</span>
          </label>
          <input
            id="contact-subject"
            type="text"
            disabled={busy}
            placeholder="Project inquiry, collaboration, or opportunity"
            aria-invalid={Boolean(errors.subject)}
            aria-describedby={errors.subject ? 'contact-subject-error' : undefined}
            {...register('subject')}
            className="w-full rounded-xl border border-white/15 bg-[#14141a] px-4 py-3.5 text-base text-white placeholder-zinc-500 transition-colors focus:border-[#ff5c00] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          />
          {errors.subject && (
            <p id="contact-subject-error" role="alert" className="mt-1.5 text-sm text-red-400">
              {errors.subject.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="contact-message" className="mb-2 block text-sm font-medium text-zinc-300">
            Message <span className="text-[#ff5c00]">*</span>
          </label>
          <textarea
            id="contact-message"
            rows={5}
            disabled={busy}
            placeholder="Tell me about your project, question, or how we can work together..."
            aria-invalid={Boolean(errors.message)}
            aria-describedby={errors.message ? 'contact-message-error' : undefined}
            {...register('message')}
            className="w-full resize-y rounded-xl border border-white/15 bg-[#14141a] px-4 py-3.5 text-base text-white placeholder-zinc-500 transition-colors focus:border-[#ff5c00] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          />
          {errors.message && (
            <p id="contact-message-error" role="alert" className="mt-1.5 text-sm text-red-400">
              {errors.message.message}
            </p>
          )}
        </div>

        {submitState.status === 'success' && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-start gap-3.5 rounded-2xl border border-emerald-500/35 bg-emerald-950/35 px-4 py-4 text-sm text-emerald-200"
          >
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold text-emerald-100">
                  {submitState.emailSent ? 'Email Delivered Successfully' : 'Message Received'}
                </p>
                {submitState.emailSent && (
                  <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-200">
                    Confirmed
                  </span>
                )}
              </div>
              <p className="text-emerald-200/90">{submitState.message}</p>
              {submitState.senderEmail && (
                <p className="text-xs text-emerald-300/80">
                  {submitState.confirmationSent
                    ? `A confirmation copy has been sent to ${submitState.senderEmail}.`
                    : `I will reply directly to ${submitState.senderEmail} as soon as possible.`}
                </p>
              )}
            </div>
          </div>
        )}

        {submitState.status === 'error' && (
          <div
            role="alert"
            aria-live="assertive"
            className="flex items-start gap-3 rounded-xl border border-red-500/35 bg-red-950/35 px-4 py-3.5 text-sm text-red-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
            <div className="flex-1 space-y-1">
              <p className="font-medium text-red-100">{submitState.message}</p>
              {profile?.email && (
                <p className="text-xs text-red-200/80">
                  You can also email directly at{' '}
                  <a href={`mailto:${profile.email}`} className="underline hover:text-white">
                    {profile.email}
                  </a>
                  .
                </p>
              )}
            </div>
          </div>
        )}

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={busy}
            className="group btn-orange-pill inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-base font-medium disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Sending Message...</span>
              </>
            ) : (
              <>
                <span>Send Message</span>
                <Send
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );

  if (standalone) {
    return (
      <section id="contact" className="site-container pt-2 pb-10 sm:pt-4 sm:pb-12">
        {cardMarkup}
      </section>
    );
  }

  return (
    <SectionBlock id="contact">
      <ScrollReveal>{cardMarkup}</ScrollReveal>
    </SectionBlock>
  );
}
