import React, { useState } from 'react';
import { PageLayout } from '../PageLayout';
import { AppPage } from '../../lib/navigation';
import { Mail, Clock, Copy, Check } from 'lucide-react';
import { useLanguage } from '../../i18n';

interface ContactPageProps {
  onNavigate?: (page: AppPage) => void;
}

export const ContactPage: React.FC<ContactPageProps> = ({ onNavigate }) => {
  const { t } = useLanguage();
  const [copiedEmail, setCopiedEmail] = useState(false);
  const supportEmail = 'sairajservice7@gmail.com';

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(supportEmail);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2500);
    } catch {
      // Fallback
    }
  };

  return (
    <PageLayout
      currentPage="contact"
      title={t.contactPage.title}
      subtitle={t.contactPage.subtitle}
      onNavigate={onNavigate}
    >
      <div className="space-y-8 text-slate-700 dark:text-slate-300 leading-relaxed text-sm sm:text-base">
        {/* Contact Channels Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Email Channel Card */}
          <div className="bg-white dark:bg-slate-800/50 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm hover:border-emerald-300 dark:hover:border-emerald-600 transition space-y-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-100/80 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-700 dark:text-emerald-400">
              <Mail className="w-6 h-6" />
            </div>

            <div>
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider block">
                {t.contactPage.primaryChannel}
              </span>
              <h4 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                {t.contactPage.emailSupportTitle}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {t.contactPage.emailSupportDesc}
              </p>
            </div>

            <div className="pt-1 space-y-2">
              <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                <a
                  href={`mailto:${supportEmail}`}
                  className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white hover:text-emerald-700 dark:hover:text-emerald-400 transition truncate"
                >
                  {supportEmail}
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg transition shrink-0"
                  title={t.contactPage.copyEmailTitle}
                  aria-label={t.contactPage.copyEmailTitle}
                >
                  {copiedEmail ? (
                    <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>

              {copiedEmail && (
                <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold text-center">
                  {t.contactPage.emailCopied}
                </p>
              )}
            </div>
          </div>

          {/* Response Time Card */}
          <div className="bg-white dark:bg-slate-800/50 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm hover:border-emerald-300 dark:hover:border-emerald-600 transition space-y-4">
            <div className="w-12 h-12 rounded-xl bg-amber-100/80 dark:bg-amber-950/80 border border-amber-200 dark:border-amber-800 flex items-center justify-center text-amber-700 dark:text-amber-400">
              <Clock className="w-6 h-6" />
            </div>

            <div>
              <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider block">
                {t.contactPage.turnaroundTime}
              </span>
              <h4 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                {t.contactPage.supportHoursTitle}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {t.contactPage.supportHoursDesc}
              </p>
            </div>

            <div className="space-y-2 pt-1 text-xs text-slate-600 dark:text-slate-300">
              <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1">
                <div className="flex items-center justify-between text-slate-800 dark:text-slate-200 font-semibold">
                  <span>{t.contactPage.monFriLabel}</span>
                  <span>{t.contactPage.monFriHours}</span>
                </div>
                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px]">
                  <span>{t.contactPage.satSunLabel}</span>
                  <span>{t.contactPage.satSunHours}</span>
                </div>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {t.contactPage.typicalReplyPrefix}{' '}
                <strong className="dark:text-slate-200">{t.contactPage.typicalReplyHighlight}</strong>
              </p>
            </div>
          </div>
        </div>
      </div>
    </PageLayout>
  );
};
