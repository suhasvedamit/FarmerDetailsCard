import React, { useState } from 'react';
import {
  User,
  CreditCard,
  Phone,
  MapPin,
  Landmark,
  Copy,
  Check,
  ExternalLink,
  ArrowLeft,
  FileCheck,
  Layers,
} from 'lucide-react';
import { FarmerVerificationData } from '../lib/verificationUrl';
import { AppPage } from '../lib/navigation';
import { Footer } from './Footer';
import { LanguageSelector } from './LanguageSelector';
import { ThemeToggle } from './ThemeToggle';
import { useLanguage } from '../i18n';
import logoImg from '../assets/logo.png';

interface FarmerVerificationPageProps {
  data: FarmerVerificationData | null;
  onNavigateHome: () => void;
  onNavigate?: (page: AppPage) => void;
}

export const FarmerVerificationPage: React.FC<FarmerVerificationPageProps> = ({
  data,
  onNavigateHome,
  onNavigate,
}) => {
  const { language, t, format } = useLanguage();

  const handleOpenCreateCard = () => {
    if (onNavigate) {
      onNavigate('create-card');
    } else {
      onNavigateHome();
    }
  };
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      alert(format(t.verificationPage.linkCopiedAlert, { url: window.location.href }));
    }
  };

  const handleCopyText = (text: string, fieldName: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const hasVal = (value?: string | null): value is string =>
    Boolean(value && value.trim().length > 0);

  const formatLocalizedGender = (gender?: string) => {
    if (!hasVal(gender)) return '';
    const g = gender.trim().toLowerCase();
    if (g === 'male' || g === 'm' || g === 'पुरुष') return t.cardCanvas.gender.male;
    if (g === 'female' || g === 'f' || g === 'स्त्री') return t.cardCanvas.gender.female;
    if (g === 'transgender' || g === 'other' || g === 'इतर' || g === 'तृतीयपंथी') {
      return t.cardCanvas.gender.transgender;
    }
    return gender.trim();
  };

  // If no data is available in the URL
  if (!data) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-6 text-center space-y-5 relative">
          <div className="flex justify-end items-center gap-2">
            <ThemeToggle variant="light" />
            <LanguageSelector variant="light" />
          </div>

          <div className="w-16 h-16 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 rounded-2xl flex items-center justify-center mx-auto text-amber-600 dark:text-amber-400">
            <FileCheck className="w-8 h-8" />
          </div>

          <div className="space-y-1">
            <h2 className="text-xl font-bold text-slate-800 dark:text-white">
              {t.verificationPage.noDataTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.verificationPage.noDataSubtitle}
            </p>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-100 dark:border-slate-700">
            {t.verificationPage.noDataDesc}
          </p>

          <div className="pt-2 space-y-2">
            <button
              onClick={handleOpenCreateCard}
              className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold rounded-xl shadow transition flex items-center justify-center space-x-1.5"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>{t.verificationPage.goToGenerator}</span>
            </button>
            <button
              onClick={onNavigateHome}
              className="w-full py-2 px-4 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl transition flex items-center justify-center space-x-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t.verificationPage.goToHome}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const monogramFallback = language === 'mr' ? 'श' : 'F';

  const hasPhoto = hasVal(data.photo_url);
  const hasName = hasVal(data.farmer_name);
  const hasGender = hasVal(data.gender);
  const hasVillage = hasVal(data.village);
  const hasDistrict = hasVal(data.district);
  const hasFarmerId = hasVal(data.farmer_id);
  const hasEnrollmentNo = hasVal(data.enrollment_no);
  const hasDob = hasVal(data.dob);
  const hasAge = hasVal(data.age);
  const hasCaste = hasVal(data.caste_category);
  const hasMobile = hasVal(data.mobile_number);
  const hasAadhaar = hasVal(data.aadhaar_number);
  const hasPan = hasVal(data.pan_card);
  const hasSurveyNo = hasVal(data.survey_no);
  const hasKhataNo = hasVal(data.khata_no);
  const hasSubDistrict = hasVal(data.sub_district);
  const hasTotalArea = hasVal(data.total_area);
  const hasBankName = hasVal(data.bank_name);
  const hasAccountNo = hasVal(data.account_no);
  const hasIfsc = hasVal(data.ifsc_code);
  const hasAddress = hasVal(data.address);

  const hasHeaderLeft = hasPhoto || hasName || hasGender || hasVillage || hasDistrict;
  const hasIdChips = hasFarmerId || hasEnrollmentNo;
  const hasPersonalCard = hasName || hasDob || hasAge || hasGender || hasCaste;
  const hasIdentityCard = hasMobile || hasAadhaar || hasPan;
  const hasLandCard =
    hasSurveyNo || hasKhataNo || hasVillage || hasSubDistrict || hasDistrict || hasTotalArea;
  const hasBankCard = hasBankName || hasAccountNo || hasIfsc;
  const hasDetailsGrid = hasPersonalCard || hasIdentityCard || hasLandCard || hasBankCard;

  return (
    <div className="min-h-screen bg-slate-100/80 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col font-sans print:bg-white print:text-slate-800 print:p-0">
      {/* Top Government-Style Tricolor Strip */}
      <div className="h-1.5 w-full bg-gradient-to-r from-orange-500 via-white to-emerald-600 print:hidden" />

      {/* Navigation Header */}
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-40 shadow-sm print:hidden">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-white/95 border border-emerald-200 dark:border-emerald-700/60 flex items-center justify-center p-1.5 shadow-sm shrink-0">
              <img src={logoImg} alt="Logo" className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center space-x-1.5">
                <span className="font-extrabold text-sm text-slate-900 dark:text-white tracking-tight truncate">
                  {t.common.appName}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-1.5 sm:space-x-2 shrink-0">
            <ThemeToggle variant="light" />
            <LanguageSelector variant="light" />
            <button
              onClick={onNavigateHome}
              className="px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg transition flex items-center space-x-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.verificationPage.homeShort}</span>
            </button>
            <button
              onClick={handleOpenCreateCard}
              className="px-2.5 sm:px-3 py-1.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-600 rounded-lg transition flex items-center space-x-1.5 shadow-sm"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.verificationPage.makerFull}</span>
              <span className="sm:hidden">{t.verificationPage.makerShort}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-6 space-y-4 print:p-0 print:space-y-3">
        {/* Digital Identity Overview Card */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden print:bg-white print:border-slate-200">
          {(hasHeaderLeft || hasIdChips) && (
            <div className="p-4 sm:p-6 bg-gradient-to-b from-slate-50 to-white dark:from-slate-800/60 dark:to-slate-900 border-b border-slate-100 dark:border-slate-800">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                {hasHeaderLeft && (
                  <div className="flex items-center space-x-4">
                    {/* Farmer Photo (or Avatar Monogram when name is present) */}
                    {(hasPhoto || hasName) && (
                      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-800 text-white flex items-center justify-center font-extrabold text-2xl shadow-md border-2 border-white dark:border-slate-700 flex-shrink-0 overflow-hidden">
                        {hasPhoto ? (
                          <img
                            src={data.photo_url}
                            alt={data.farmer_name || ''}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span>
                            {hasName ? data.farmer_name.trim().charAt(0) : monogramFallback}
                          </span>
                        )}
                      </div>
                    )}

                    {(hasName || hasGender || hasVillage || hasDistrict) && (
                      <div>
                        {hasName && (
                          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-0.5">
                            {data.farmer_name.trim()}
                          </h2>
                        )}
                        {(hasGender || hasVillage || hasDistrict) && (
                          <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                            {hasGender && (
                              <span className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-2 py-0.5 rounded-md font-medium border border-slate-200 dark:border-slate-700">
                                {formatLocalizedGender(data.gender)}
                              </span>
                            )}
                            {hasVillage && (
                              <span className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-2 py-0.5 rounded-md font-medium border border-slate-200 dark:border-slate-700 flex items-center space-x-1">
                                <MapPin className="w-3 h-3 text-slate-500 dark:text-slate-400 inline" />
                                <span>{data.village!.trim()}</span>
                              </span>
                            )}
                            {hasDistrict && (
                              <span className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-2 py-0.5 rounded-md font-medium border border-slate-200 dark:border-slate-700">
                                {t.verificationPage.districtPrefix} {data.district!.trim()}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Farmer ID Chips */}
                {hasIdChips && (
                  <div className="w-full sm:w-auto flex flex-col gap-2 bg-slate-50 dark:bg-slate-800/80 p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
                    {hasFarmerId && (
                      <div>
                        <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block">
                          {t.verificationPage.farmerIdLabel}
                        </span>
                        <div className="flex items-center justify-between sm:justify-start space-x-2 mt-0.5">
                          <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">
                            {data.farmer_id.trim()}
                          </span>
                          <button
                            onClick={() => handleCopyText(data.farmer_id.trim(), 'farmer_id')}
                            className="text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-400 p-1 rounded hover:bg-white dark:hover:bg-slate-700 transition"
                            title={t.verificationPage.copyFarmerIdTitle}
                          >
                            {copiedField === 'farmer_id' ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    )}

                    {hasEnrollmentNo && (
                      <div className={hasFarmerId ? 'pt-2 border-t border-slate-200 dark:border-slate-700' : ''}>
                        <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block">
                          {t.verificationPage.pmKisanLabel}
                        </span>
                        <div className="flex items-center justify-between sm:justify-start space-x-2 mt-0.5">
                          <span className="font-mono font-bold text-emerald-800 dark:text-emerald-400 text-xs">
                            {data.enrollment_no.trim()}
                          </span>
                          <button
                            onClick={() => handleCopyText(data.enrollment_no.trim(), 'enrollment_no')}
                            className="text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-400 p-1 rounded hover:bg-white dark:hover:bg-slate-700 transition"
                            title={t.verificationPage.copyPmKisanTitle}
                          >
                            {copiedField === 'enrollment_no' ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Detailed Specifications Grid */}
          {hasDetailsGrid && (
            <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* 1. Personal Details */}
              {hasPersonalCard && (
                <div className="space-y-3 bg-slate-50/70 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
                  <div className="flex items-center space-x-2 text-slate-800 dark:text-slate-100 font-bold text-xs uppercase tracking-wider pb-2 border-b border-slate-200 dark:border-slate-700">
                    <User className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>{t.verificationPage.personalDetailsTitle}</span>
                  </div>

                  <div className="divide-y divide-slate-200/50 dark:divide-slate-700/60 text-xs">
                    {hasName && (
                      <div className="flex justify-between py-1.5">
                        <span className="text-slate-500 dark:text-slate-400">{t.verificationPage.farmerNameLabel}</span>
                        <span className="font-bold text-slate-900 dark:text-white text-right">
                          {data.farmer_name.trim()}
                        </span>
                      </div>
                    )}

                    {hasDob && (
                      <div className="flex justify-between py-1.5">
                        <span className="text-slate-500 dark:text-slate-400">{t.verificationPage.dobLabel}</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{data.dob!.trim()}</span>
                      </div>
                    )}

                    {hasAge && (
                      <div className="flex justify-between py-1.5">
                        <span className="text-slate-500 dark:text-slate-400">{t.verificationPage.ageLabel}</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {format(t.verificationPage.ageYears, { age: data.age!.trim() })}
                        </span>
                      </div>
                    )}

                    {hasGender && (
                      <div className="flex justify-between py-1.5">
                        <span className="text-slate-500 dark:text-slate-400">{t.verificationPage.genderLabel}</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {formatLocalizedGender(data.gender)}
                        </span>
                      </div>
                    )}

                    {hasCaste && (
                      <div className="flex justify-between py-1.5">
                        <span className="text-slate-500 dark:text-slate-400">{t.verificationPage.casteLabel}</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {data.caste_category!.trim()}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 2. Identity & Contact */}
              {hasIdentityCard && (
                <div className="space-y-3 bg-slate-50/70 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
                  <div className="flex items-center space-x-2 text-slate-800 dark:text-slate-100 font-bold text-xs uppercase tracking-wider pb-2 border-b border-slate-200 dark:border-slate-700">
                    <CreditCard className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>{t.verificationPage.identityContactTitle}</span>
                  </div>

                  <div className="divide-y divide-slate-200/50 dark:divide-slate-700/60 text-xs">
                    {hasMobile && (
                      <div className="flex justify-between items-center py-1.5">
                        <span className="text-slate-500 dark:text-slate-400">{t.verificationPage.mobileLabel}</span>
                        <div className="flex items-center space-x-2">
                          <span className="font-bold font-mono text-slate-900 dark:text-white">
                            {data.mobile_number!.trim()}
                          </span>
                          <a
                            href={`tel:${data.mobile_number!.trim()}`}
                            className="text-emerald-700 dark:text-emerald-300 hover:text-emerald-800 dark:hover:text-emerald-200 bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded text-[11px] font-semibold flex items-center space-x-1 border border-emerald-200 dark:border-emerald-800"
                            title={t.verificationPage.callTitle}
                          >
                            <Phone className="w-3 h-3" />
                            <span>{t.verificationPage.callBtn}</span>
                          </a>
                        </div>
                      </div>
                    )}

                    {hasAadhaar && (
                      <div className="flex justify-between py-1.5">
                        <span className="text-slate-500 dark:text-slate-400">{t.verificationPage.aadhaarLabel}</span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                          {data.aadhaar_number!.trim()}
                        </span>
                      </div>
                    )}

                    {hasPan && (
                      <div className="flex justify-between py-1.5">
                        <span className="text-slate-500 dark:text-slate-400">{t.verificationPage.panLabel}</span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                          {data.pan_card!.trim()}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 3. Land Records */}
              {hasLandCard && (
                <div className="space-y-3 bg-slate-50/70 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
                  <div className="flex items-center space-x-2 text-slate-800 dark:text-slate-100 font-bold text-xs uppercase tracking-wider pb-2 border-b border-slate-200 dark:border-slate-700">
                    <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>{t.verificationPage.landRecordsTitle}</span>
                  </div>

                  <div className="divide-y divide-slate-200/50 dark:divide-slate-700/60 text-xs">
                    {hasSurveyNo && (
                      <div className="flex justify-between py-1.5">
                        <span className="text-slate-500 dark:text-slate-400">{t.verificationPage.surveyNoLabel}</span>
                        <span className="font-bold font-mono text-emerald-800 dark:text-emerald-400 text-sm">
                          {data.survey_no!.trim()}
                        </span>
                      </div>
                    )}

                    {hasKhataNo && (
                      <div className="flex justify-between py-1.5">
                        <span className="text-slate-500 dark:text-slate-400">{t.verificationPage.khataNoLabel}</span>
                        <span className="font-bold font-mono text-slate-900 dark:text-white">
                          {data.khata_no!.trim()}
                        </span>
                      </div>
                    )}

                    {hasVillage && (
                      <div className="flex justify-between py-1.5">
                        <span className="text-slate-500 dark:text-slate-400">{t.verificationPage.villageLabel}</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {data.village!.trim()}
                        </span>
                      </div>
                    )}

                    {hasSubDistrict && (
                      <div className="flex justify-between py-1.5">
                        <span className="text-slate-500 dark:text-slate-400">{t.verificationPage.talukaLabel}</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {data.sub_district!.trim()}
                        </span>
                      </div>
                    )}

                    {hasDistrict && (
                      <div className="flex justify-between py-1.5">
                        <span className="text-slate-500 dark:text-slate-400">{t.verificationPage.districtLabel}</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {data.district!.trim()}
                        </span>
                      </div>
                    )}

                    {hasTotalArea && (
                      <div className="flex justify-between py-1.5">
                        <span className="text-slate-500 dark:text-slate-400">{t.verificationPage.totalAreaLabel}</span>
                        <span className="font-bold text-slate-900 dark:text-white">
                          {format(t.verificationPage.hectareUnit, {
                            area: data.total_area!.trim(),
                          })}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 4. Bank Details */}
              {hasBankCard && (
                <div className="space-y-3 bg-slate-50/70 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
                  <div className="flex items-center space-x-2 text-slate-800 dark:text-slate-100 font-bold text-xs uppercase tracking-wider pb-2 border-b border-slate-200 dark:border-slate-700">
                    <Landmark className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>{t.verificationPage.bankDetailsTitle}</span>
                  </div>

                  <div className="divide-y divide-slate-200/50 dark:divide-slate-700/60 text-xs">
                    {hasBankName && (
                      <div className="flex justify-between py-1.5">
                        <span className="text-slate-500 dark:text-slate-400">
                          {t.verificationPage.bankNameBranchLabel}
                        </span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200 text-right">
                          {data.bank_name!.trim()}
                        </span>
                      </div>
                    )}

                    {hasAccountNo && (
                      <div className="flex justify-between py-1.5">
                        <span className="text-slate-500 dark:text-slate-400">{t.verificationPage.accountNoLabel}</span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                          {data.account_no!.trim()}
                        </span>
                      </div>
                    )}

                    {hasIfsc && (
                      <div className="flex justify-between py-1.5">
                        <span className="text-slate-500 dark:text-slate-400">{t.verificationPage.ifscLabel}</span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                          {data.ifsc_code!.trim()}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Full Address Bar */}
          {hasAddress && (
            <div className="p-4 sm:p-6 border-t border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30">
              <div className="flex items-start space-x-3 text-xs">
                <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-400 flex-shrink-0 mt-0.5">
                  <MapPin className="w-4 h-4" />
                </div>
                <div className="space-y-0.5">
                  <span className="font-bold text-slate-700 dark:text-slate-300 uppercase text-[10px] tracking-wider block">
                    {t.verificationPage.fullAddressLabel}
                  </span>
                  <p className="text-slate-800 dark:text-slate-200 font-medium text-xs leading-relaxed">
                    {data.address!.trim()}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Notice & Link Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400 pt-2 print:text-[10px]">
          <p className="text-center sm:text-left">
            {t.verificationPage.footerNote}
          </p>

          <div className="flex items-center space-x-2 print:hidden">
            <button
              onClick={handleCopyLink}
              className="px-3 py-1.5 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-lg font-medium transition flex items-center space-x-1.5"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>{t.verificationPage.linkCopied}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>{t.verificationPage.copyLink}</span>
                </>
              )}
            </button>

            <button
              onClick={handleOpenCreateCard}
              className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg font-bold transition flex items-center space-x-1.5 shadow-sm"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{t.verificationPage.openCardMaker}</span>
            </button>
          </div>
        </div>
      </main>

      <Footer onNavigate={onNavigate} openInSameTab={true} />
    </div>
  );
};
