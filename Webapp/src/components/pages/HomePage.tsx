import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  ArrowRight,
  UploadCloud,
  Crop,
  QrCode,
  Printer,
  ShieldCheck,
  Sparkles,
  Layers,
  CheckCircle2,
  FileText,
  AlertTriangle,
  Mail,
  Users,
  RefreshCw,
  Eye,
  Plus,
  Pencil,
  Upload,
  LayoutGrid,
  Store,
  FileBadge2,
  Clock,
} from 'lucide-react';
import { AppPage, getPageUrl } from '../../lib/navigation';
import { CARD_STUDIO_TOOLS, CardToolId } from '../../data/cardTools';
import {
  CardTemplate,
  DEFAULT_CARD_TEMPLATE_ID,
  getCardTemplate,
  useCardTemplates,
} from '../../lib/cardTemplates';
import { generateFrontCardCanvas, generateBackCardCanvas } from '../../lib/cardGenerator';
import { getSampleFarmerRecord } from '../../lib/samplePreview';
import { Header } from '../Header';
import { Footer } from '../Footer';
import { CustomDesignModal } from '../CustomDesignModal';
import { useLanguage } from '../../i18n';

interface HomePageProps {
  selectedTemplateId: string;
  onSelectTemplate: (templateId: string) => void;
  onLaunchCreateCard: (templateId?: string) => void;
  onNavigate: (page: AppPage) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  selectedTemplateId,
  onSelectTemplate,
  onLaunchCreateCard,
  onNavigate,
}) => {
  const { language, t, format } = useLanguage();
  const [previewTemplateId, setPreviewTemplateId] = useState<string>(
    selectedTemplateId || DEFAULT_CARD_TEMPLATE_ID
  );
  const [previewSide, setPreviewSide] = useState<'front' | 'back'>('front');
  const [frontCardUrl, setFrontCardUrl] = useState<string>('');
  const [backCardUrl, setBackCardUrl] = useState<string>('');
  const [isRenderingPreview, setIsRenderingPreview] = useState<boolean>(false);
  const [isCustomModalOpen, setIsCustomModalOpen] = useState<boolean>(false);
  const [editingTemplate, setEditingTemplate] = useState<CardTemplate | null>(null);

  const { all: allTemplates } = useCardTemplates();
  const activeTemplate = getCardTemplate(previewTemplateId);

  useEffect(() => {
    if (selectedTemplateId) {
      setPreviewTemplateId(selectedTemplateId);
    }
  }, [selectedTemplateId]);

  useEffect(() => {
    let mounted = true;

    const renderSampleCard = async () => {
      setIsRenderingPreview(true);
      try {
        const sampleRecord = getSampleFarmerRecord(language);
        const [frontCanvas, backCanvas] = await Promise.all([
          generateFrontCardCanvas(sampleRecord, previewTemplateId, { language }),
          generateBackCardCanvas(sampleRecord, previewTemplateId, { language }),
        ]);
        if (!mounted) return;
        setFrontCardUrl(frontCanvas.toDataURL('image/png'));
        setBackCardUrl(backCanvas.toDataURL('image/png'));
      } catch (err) {
        console.warn('Sample preview rendering warning:', err);
      } finally {
        if (mounted) setIsRenderingPreview(false);
      }
    };

    renderSampleCard();
    return () => {
      mounted = false;
    };
  }, [
    language,
    previewTemplateId,
    activeTemplate?.id,
    activeTemplate?.updatedAt,
    activeTemplate?.frontUrl,
    activeTemplate?.backUrl,
  ]);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, page: AppPage) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
    e.preventDefault();
    onNavigate(page);
  };

  const handleUseTemplate = (templateId: string) => {
    onSelectTemplate(templateId);
    onLaunchCreateCard(templateId);
  };

  const displayedPreviewSrc =
    previewSide === 'front'
      ? frontCardUrl || activeTemplate?.frontUrl
      : backCardUrl || activeTemplate?.backUrl;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 antialiased selection:bg-emerald-100 selection:text-emerald-900 dark:selection:bg-emerald-900 dark:selection:text-emerald-100">
      <Header currentPage="home" onNavigate={onNavigate} />

      <main className="flex-1">
        {/* ========================================================= */}
        {/* 1. HERO SECTION - PRODUCT BRANDING & LIVE CARD SHOWCASE   */}
        {/* ========================================================= */}
        <section className="relative overflow-hidden bg-gradient-to-b from-emerald-50/90 via-white to-slate-50 dark:from-emerald-950/50 dark:via-slate-950 dark:to-slate-950 border-b border-slate-200/80 dark:border-slate-800">
          {/* Decorative soft emerald orbs */}
          <div className="absolute -top-24 -left-24 w-96 h-96 bg-emerald-100/60 dark:bg-emerald-900/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute top-12 right-0 w-80 h-80 bg-emerald-100/40 dark:bg-emerald-900/15 rounded-full blur-3xl pointer-events-none" />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              {/* Left: Product Branding Copy & CTAs */}
              <div className="lg:col-span-6 min-w-0 space-y-6">
                <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-100/90 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-[11px] sm:text-xs font-semibold max-w-full">
                  <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-emerald-400 animate-pulse shrink-0" />
                  <span className="truncate">{t.home.heroBadge}</span>
                </div>

                <div className="space-y-3">
                  <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-slate-900 dark:text-white tracking-tight leading-[1.15]">
                    {t.home.heroTitleStart}{' '}
                    <span className="text-emerald-700 dark:text-emerald-400">{t.home.heroTitleHighlight}</span>
                  </h1>
                  <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                    <strong className="text-slate-800 dark:text-white">{t.home.heroDescBrand}</strong>{' '}
                    {t.home.heroDescText}
                  </p>
                </div>

                {/* Primary & Secondary CTAs */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => onLaunchCreateCard(previewTemplateId)}
                    className="px-6 py-3.5 bg-emerald-700 hover:bg-emerald-600 active:bg-emerald-800 text-white text-sm font-bold rounded-xl shadow-lg shadow-emerald-700/20 transition transform hover:-translate-y-0.5 flex items-center justify-center space-x-2 cursor-pointer"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>{t.common.createCard}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <a
                    href="#tools"
                    className="px-5 py-3.5 bg-white dark:bg-slate-900 hover:bg-emerald-50/70 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-600 text-sm font-bold rounded-xl shadow-sm transition flex items-center justify-center space-x-2"
                  >
                    <LayoutGrid className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                    <span>{t.home.exploreToolsBtn}</span>
                  </a>
                </div>
              </div>

              {/* Right: Live Interactive Card Preview Studio */}
              <div className="lg:col-span-6 min-w-0">
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl p-3.5 sm:p-5 space-y-4 overflow-hidden">
                  {/* Top Bar of Showcase */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center space-x-2 min-w-0">
                      <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 shrink-0">
                        <Sparkles className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                        <span>{t.home.liveCardPreview}</span>
                      </span>
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
                        {activeTemplate?.name || t.home.defaultTemplateName}
                      </span>
                    </div>

                    {/* Front / Back Switcher */}
                    <div className="inline-flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-lg border border-slate-200 dark:border-slate-700 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPreviewSide('front')}
                        className={`px-2.5 sm:px-3 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${previewSide === 'front'
                            ? 'bg-emerald-700 text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                          }`}
                      >
                        {t.common.frontSide}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewSide('back')}
                        className={`px-2.5 sm:px-3 py-1 rounded-md text-[11px] font-bold transition flex items-center space-x-1 cursor-pointer ${previewSide === 'back'
                            ? 'bg-emerald-700 text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                          }`}
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>{t.common.backSide}</span>
                      </button>
                    </div>
                  </div>

                  {/* Rendered Card Preview Stage */}
                  <div className="relative bg-gradient-to-b from-slate-100 to-slate-200/80 dark:from-slate-800/90 dark:to-slate-900 rounded-xl p-2.5 sm:p-4 border border-slate-200 dark:border-slate-700 flex items-center justify-center">
                    {displayedPreviewSrc ? (
                      <img
                        src={displayedPreviewSrc}
                        alt={`${t.home.liveCardPreview} - ${previewSide}`}
                        className={`w-full rounded-xl shadow-lg border border-slate-300/80 dark:border-slate-700 object-contain transition-opacity duration-200 ${isRenderingPreview ? 'opacity-70' : 'opacity-100'
                          }`}
                        style={{ aspectRatio: '1050 / 660' }}
                      />
                    ) : (
                      <div
                        className="w-full rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse flex items-center justify-center text-xs text-slate-500 dark:text-slate-400"
                        style={{ aspectRatio: '1050 / 660' }}
                      >
                        {t.home.renderingSample}
                      </div>
                    )}
                    <span className="absolute bottom-4 right-4 sm:bottom-5 sm:right-5 px-2 py-0.5 rounded bg-slate-900/75 text-white text-[10px] font-medium backdrop-blur-sm">
                      {t.home.illustrativeSample}
                    </span>
                  </div>

                  {/* Quick Template Selector Strip + Use Design CTA */}
                  <div className="space-y-2.5 pt-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {allTemplates.map((tpl) => {
                        const isSelected = tpl.id === previewTemplateId;
                        return (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() => {
                              setPreviewTemplateId(tpl.id);
                              onSelectTemplate(tpl.id);
                            }}
                            title={format(t.home.previewTemplateTitle, { name: tpl.name })}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer flex items-center gap-1 ${isSelected
                                ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm'
                                : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400 dark:hover:border-emerald-500 hover:bg-emerald-50/50 dark:hover:bg-slate-700'
                              }`}
                          >
                            <span>{tpl.name}</span>
                            {tpl.isCustom && (
                              <span
                                className={`text-[9px] px-1 py-0.2 rounded font-extrabold uppercase ${isSelected
                                    ? 'bg-emerald-600 text-emerald-100'
                                    : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                                  }`}
                              >
                                {t.common.custom}
                              </span>
                            )}
                          </button>
                        );
                      })}

                      <button
                        type="button"
                        onClick={() => {
                          setEditingTemplate(null);
                          setIsCustomModalOpen(true);
                        }}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold border border-dashed border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 transition flex items-center gap-1 cursor-pointer"
                        title={t.home.customDesignBtnTitle}
                      >
                        <Plus className="w-3 h-3" />
                        <span>{t.home.customDesignBtn}</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleUseTemplate(previewTemplateId)}
                      className="w-full px-4 py-2.5 bg-emerald-50 dark:bg-emerald-950/70 hover:bg-emerald-100 dark:hover:bg-emerald-900/70 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5 cursor-pointer"
                    >
                      <span>
                        {format(t.home.createWithTemplate, {
                          name: activeTemplate?.name || t.home.selectedDesignFallback,
                        })}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* 2. CARD STUDIO TOOLS HUB (LIVE + UPCOMING CSC MODULES)    */}
        {/* ========================================================= */}
        <section id="tools" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>{t.home.toolsHub.badge}</span>
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                {t.home.toolsHub.title}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {t.home.toolsHub.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <span className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-sm">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{t.home.toolsHub.browserOnlyTag}</span>
              </span>
              <span className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-sm">
                <Printer className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                <span>{t.home.toolsHub.cscTag}</span>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {CARD_STUDIO_TOOLS.map((tool) => {
              const toolCopyMap: Record<
                CardToolId,
                { title: string; desc: string; meta: string; icon: React.ReactNode }
              > = {
                'farmer-card': {
                  title: t.home.toolsHub.farmerTitle,
                  desc: t.home.toolsHub.farmerDesc,
                  meta: t.home.toolsHub.farmerMeta,
                  icon: <CreditCard className="w-5 h-5" />,
                },
                'aadhaar-print': {
                  title: t.home.toolsHub.aadhaarTitle,
                  desc: t.home.toolsHub.aadhaarDesc,
                  meta: t.home.toolsHub.aadhaarMeta,
                  icon: <FileBadge2 className="w-5 h-5" />,
                },
                'pvc-makers': {
                  title: t.home.toolsHub.pvcMakersTitle,
                  desc: t.home.toolsHub.pvcMakersDesc,
                  meta: t.home.toolsHub.pvcMakersMeta,
                  icon: <Store className="w-5 h-5" />,
                },
              };

              const accentClasses: Record<
                typeof tool.accent,
                { iconWrap: string; borderHover: string }
              > = {
                emerald: {
                  iconWrap: 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800',
                  borderHover: 'hover:border-emerald-400 dark:hover:border-emerald-600',
                },
                sky: {
                  iconWrap: 'bg-sky-100 dark:bg-sky-950/80 text-sky-700 dark:text-sky-400 border-sky-200 dark:border-sky-800',
                  borderHover: 'hover:border-sky-300 dark:hover:border-sky-600',
                },
                amber: {
                  iconWrap: 'bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800',
                  borderHover: 'hover:border-amber-300 dark:hover:border-amber-600',
                },
              };

              const copy = toolCopyMap[tool.id];
              const accent = accentClasses[tool.accent];
              const isLive = tool.status === 'live' && tool.page;

              if (isLive && tool.page) {
                return (
                  <a
                    key={tool.id}
                    href={getPageUrl(tool.page)}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
                      e.preventDefault();
                      if (tool.page === 'create-card') {
                        onLaunchCreateCard(previewTemplateId);
                      } else if (tool.page) {
                        onNavigate(tool.page);
                      }
                    }}
                    className={`group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 ${accent.borderHover} p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between gap-4`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div
                          className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${accent.iconWrap}`}
                        >
                          {copy.icon}
                        </div>
                        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400 animate-pulse" />
                          <span>{t.home.toolsHub.liveBadge}</span>
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <h3 className="text-base font-extrabold text-slate-900 dark:text-white group-hover:text-emerald-800 dark:group-hover:text-emerald-300 transition">
                          {copy.title}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {copy.desc}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                        {copy.meta}
                      </span>
                      <span className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-emerald-700 group-hover:bg-emerald-600 text-white text-xs font-bold shrink-0 transition">
                        <span>{t.home.toolsHub.openToolBtn}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </a>
                );
              }

              return (
                <div
                  key={tool.id}
                  className="bg-white/80 dark:bg-slate-900/60 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${accent.iconWrap}`}
                      >
                        {copy.icon}
                      </div>
                      <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                        <Clock className="w-3 h-3" />
                        <span>{t.home.toolsHub.comingSoonBadge}</span>
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">{copy.title}</h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{copy.desc}</p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                      {copy.meta}
                    </span>
                    <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 shrink-0">
                      {t.home.toolsHub.comingSoonNote}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ========================================================= */}
        {/* 3. PRODUCT METRICS / HIGHLIGHTS STRIP                     */}
        {/* ========================================================= */}
        <section className="bg-white dark:bg-slate-900 border-y border-slate-200 dark:border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              <div className="p-3 sm:p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
                <div className="text-lg sm:text-xl font-extrabold text-emerald-800 dark:text-emerald-400">
                  {t.home.metrics.fastPdfTitle}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{t.home.metrics.fastPdfDesc}</p>
              </div>
              <div className="p-3 sm:p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
                <div className="text-lg sm:text-xl font-extrabold text-emerald-800 dark:text-emerald-400">
                  {t.home.metrics.multipleDesignsTitle}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  {t.home.metrics.multipleDesignsDesc}
                </p>
              </div>
              <div className="p-3 sm:p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
                <div className="text-lg sm:text-xl font-extrabold text-emerald-800 dark:text-emerald-400">
                  {t.home.metrics.landRowsTitle}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{t.home.metrics.landRowsDesc}</p>
              </div>
              <div className="p-3 sm:p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
                <div className="text-lg sm:text-xl font-extrabold text-emerald-800 dark:text-emerald-400">
                  {t.home.metrics.exportFormatsTitle}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  {t.home.metrics.exportFormatsDesc}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* 3. HOW IT WORKS (3-STEP WORKFLOW)                         */}
        {/* ========================================================= */}
        <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              {t.home.workflow.badge}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {t.home.workflow.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">{t.home.workflow.subtitle}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Step 1 */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm hover:border-emerald-300 dark:hover:border-emerald-700 transition space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-700 dark:text-emerald-400">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 rounded-full">
                  {t.home.workflow.step1Label}
                </span>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {t.home.workflow.step1Title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t.home.workflow.step1Desc}
                </p>
              </div>
            </div>

            {/* Step 2 */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm hover:border-emerald-300 dark:hover:border-emerald-700 transition space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-700 dark:text-emerald-400">
                  <Crop className="w-5 h-5" />
                </div>
                <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 rounded-full">
                  {t.home.workflow.step2Label}
                </span>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {t.home.workflow.step2Title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t.home.workflow.step2Desc}
                </p>
              </div>
            </div>

            {/* Step 3 */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm hover:border-emerald-300 dark:hover:border-emerald-700 transition space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-700 dark:text-emerald-400">
                  <Printer className="w-5 h-5" />
                </div>
                <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 rounded-full">
                  {t.home.workflow.step3Label}
                </span>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {t.home.workflow.step3Title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t.home.workflow.step3Desc}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* 4. CORE CAPABILITIES GRID                                 */}
        {/* ========================================================= */}
        <section className="bg-white dark:bg-slate-900 border-y border-slate-200 dark:border-slate-800 py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-2 max-w-2xl">
                <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                  {t.home.capabilities.badge}
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  {t.home.capabilities.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onLaunchCreateCard(previewTemplateId)}
                className="self-start md:self-auto px-4 py-2.5 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold rounded-xl shadow-sm transition flex items-center space-x-2 cursor-pointer"
              >
                <span>{t.home.capabilities.tryBtn}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {t.home.capabilities.cap1Title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t.home.capabilities.cap1Desc}
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
                  <Crop className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {t.home.capabilities.cap2Title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t.home.capabilities.cap2Desc}
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
                  <Layers className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {t.home.capabilities.cap3Title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t.home.capabilities.cap3Desc}
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
                  <QrCode className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {t.home.capabilities.cap4Title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t.home.capabilities.cap4Desc}
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-sky-100 dark:bg-sky-950/80 text-sky-700 dark:text-sky-400 flex items-center justify-center">
                  <Printer className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {t.home.capabilities.cap5Title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t.home.capabilities.cap5Desc}
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {t.home.capabilities.cap6Title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t.home.capabilities.cap6Desc}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* 5. CARD DESIGN TEMPLATES GALLERY                          */}
        {/* ========================================================= */}
        <section id="designs" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              {t.home.gallery.badge}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {t.home.gallery.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">{t.home.gallery.subtitle}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Upload Custom Card Design Tile */}
            <div
              onClick={() => {
                setEditingTemplate(null);
                setIsCustomModalOpen(true);
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setEditingTemplate(null);
                  setIsCustomModalOpen(true);
                }
              }}
              className="bg-emerald-50/50 dark:bg-emerald-950/30 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 rounded-2xl border-2 border-dashed border-emerald-300 dark:border-emerald-700/70 hover:border-emerald-500 p-4 flex flex-col justify-between gap-4 transition shadow-sm hover:shadow-md cursor-pointer group"
            >
              <div className="flex-1 bg-white/80 dark:bg-slate-900/90 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 p-5 flex flex-col items-center justify-center text-center space-y-2.5">
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Upload className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {t.home.gallery.customCardTitle}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t.home.gallery.customCardDesc}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
                    {t.home.gallery.customArtwork}
                  </div>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                    {t.home.gallery.safeZoneGuideHint}
                  </p>
                </div>
                <span className="px-3 py-1.5 rounded-lg bg-emerald-700 group-hover:bg-emerald-600 text-white text-[11px] font-bold shadow-sm transition flex items-center space-x-1">
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t.common.upload}</span>
                </span>
              </div>
            </div>

            {allTemplates.map((template) => {
              const isSelected = template.id === previewTemplateId;
              return (
                <div
                  key={template.id}
                  className={`bg-white dark:bg-slate-900 rounded-2xl border p-4 space-y-4 transition shadow-sm hover:shadow-md ${isSelected
                      ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                      : 'border-slate-200 dark:border-slate-800'
                    }`}
                >
                  {/* Front & Back Thumbnails */}
                  <div className="grid grid-cols-2 gap-2.5 bg-slate-50 dark:bg-slate-800/70 p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700">
                    <div className="space-y-1">
                      <img
                        src={template.frontUrl}
                        alt={`${template.name} ${t.common.front}`}
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm object-cover bg-white"
                        style={{ aspectRatio: '1050 / 660' }}
                        loading="lazy"
                      />
                      <span className="block text-center text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                        {t.common.front}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <img
                        src={template.backUrl}
                        alt={`${template.name} ${t.common.back}`}
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm object-cover bg-white"
                        style={{ aspectRatio: '1050 / 660' }}
                        loading="lazy"
                      />
                      <span className="block text-center text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                        {t.common.back}
                      </span>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {template.name}
                        </h3>
                        {template.isCustom && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[9px] font-bold uppercase flex-shrink-0">
                            {t.common.custom}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {template.hasSeparateBack
                          ? t.home.gallery.matchedFrontBack
                          : t.home.gallery.unifiedDesign}
                      </p>
                    </div>

                    <div className="flex items-center space-x-1.5 flex-shrink-0">
                      {template.isCustom && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTemplate(template);
                            setIsCustomModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-100 dark:hover:bg-emerald-950 text-slate-600 dark:text-slate-300 hover:text-emerald-800 dark:hover:text-emerald-300 transition cursor-pointer"
                          title={t.home.gallery.editCustomTitle}
                          aria-label={`${t.common.edit} ${template.name}`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setPreviewTemplateId(template.id);
                          onSelectTemplate(template.id);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold transition flex items-center space-x-1 cursor-pointer"
                        title={t.home.gallery.previewHeroTitle}
                      >
                        <Eye className="w-3 h-3" />
                        <span>{t.common.preview}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleUseTemplate(template.id)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-[11px] font-bold shadow-sm transition flex items-center space-x-1 cursor-pointer"
                      >
                        <span>{t.common.use}</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ========================================================= */}
        {/* 6. WHO IT'S FOR & TRANSPARENCY / PAGES DIRECTORY          */}
        {/* ========================================================= */}
        <section className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Who It's For */}
              <div className="bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 rounded-2xl p-6 sm:p-7 space-y-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {t.home.audience.whoTitle}
                    </h3>
                    <p className="text-xs text-emerald-800 dark:text-emerald-300 font-medium">
                      {t.home.audience.whoSubtitle}
                    </p>
                  </div>
                </div>

                <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                  <li className="flex items-start space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      <strong className="dark:text-white">{t.home.audience.whoItem1Label}</strong>{' '}
                      {t.home.audience.whoItem1Text}
                    </span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      <strong className="dark:text-white">{t.home.audience.whoItem2Label}</strong>{' '}
                      {t.home.audience.whoItem2Text}
                    </span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      <strong className="dark:text-white">{t.home.audience.whoItem3Label}</strong>{' '}
                      {t.home.audience.whoItem3Text}
                    </span>
                  </li>
                </ul>
              </div>

              {/* Important Transparency Notice */}
              <div className="bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-2xl p-6 sm:p-7 space-y-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/80 border border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {t.home.audience.noticeTitle}
                    </h3>
                    <p className="text-xs text-amber-800 dark:text-amber-300 font-medium">
                      {t.home.audience.noticeSubtitle}
                    </p>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  <strong className="dark:text-white">{t.common.appName}</strong> {t.home.audience.noticeBody1}{' '}
                  <strong className="dark:text-white">{t.home.audience.noticeBodyHighlight1}</strong>{' '}
                  {t.home.audience.noticeBody2}{' '}
                  <strong className="dark:text-white">{t.home.audience.noticeBodyHighlight2}</strong>{' '}
                  {t.home.audience.noticeBody3}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <a
                    href={getPageUrl('disclaimer')}
                    onClick={(e) => handleLinkClick(e, 'disclaimer')}
                    className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 hover:bg-amber-100/60 dark:hover:bg-amber-950/60 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700/70 text-xs font-bold transition"
                  >
                    {t.home.audience.readDisclaimer}
                  </a>
                  <a
                    href={getPageUrl('privacy')}
                    onClick={(e) => handleLinkClick(e, 'privacy')}
                    className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-xs font-bold transition"
                  >
                    {t.home.audience.readPrivacy}
                  </a>
                </div>
              </div>
            </div>

            {/* Rest Other Pages Quick Directory */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                {t.home.directory.title}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <a
                  href={getPageUrl('terms')}
                  onClick={(e) => handleLinkClick(e, 'terms')}
                  className="group p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-emerald-50/70 dark:hover:bg-emerald-950/40 border border-slate-200 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-700 transition flex items-start space-x-3"
                >
                  <FileText className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-emerald-800 dark:group-hover:text-emerald-300 flex items-center space-x-1">
                      <span>{t.home.directory.termsTitle}</span>
                      <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition" />
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      {t.home.directory.termsDesc}
                    </p>
                  </div>
                </a>

                <a
                  href={getPageUrl('privacy')}
                  onClick={(e) => handleLinkClick(e, 'privacy')}
                  className="group p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-emerald-50/70 dark:hover:bg-emerald-950/40 border border-slate-200 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-700 transition flex items-start space-x-3"
                >
                  <ShieldCheck className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-emerald-800 dark:group-hover:text-emerald-300 flex items-center space-x-1">
                      <span>{t.home.directory.privacyTitle}</span>
                      <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition" />
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      {t.home.directory.privacyDesc}
                    </p>
                  </div>
                </a>

                <a
                  href={getPageUrl('disclaimer')}
                  onClick={(e) => handleLinkClick(e, 'disclaimer')}
                  className="group p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-emerald-50/70 dark:hover:bg-emerald-950/40 border border-slate-200 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-700 transition flex items-start space-x-3"
                >
                  <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-emerald-800 dark:group-hover:text-emerald-300 flex items-center space-x-1">
                      <span>{t.home.directory.disclaimerTitle}</span>
                      <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition" />
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      {t.home.directory.disclaimerDesc}
                    </p>
                  </div>
                </a>

                <a
                  href={getPageUrl('contact')}
                  onClick={(e) => handleLinkClick(e, 'contact')}
                  className="group p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-emerald-50/70 dark:hover:bg-emerald-950/40 border border-slate-200 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-700 transition flex items-start space-x-3"
                >
                  <Mail className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-emerald-800 dark:group-hover:text-emerald-300 flex items-center space-x-1">
                      <span>{t.home.directory.contactTitle}</span>
                      <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition" />
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      {t.home.directory.contactDesc}
                    </p>
                  </div>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* 7. FINAL BOTTOM CALL TO ACTION BANNER                     */}
        {/* ========================================================= */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-emerald-700 dark:from-emerald-950 dark:via-emerald-900 dark:to-emerald-800 dark:border dark:border-emerald-700/40 rounded-2xl p-7 sm:p-10 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center md:text-left max-w-xl">
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                {t.home.bottomCta.title}
              </h2>
              <p className="text-xs sm:text-sm text-emerald-100 leading-relaxed">
                {t.home.bottomCta.description}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onLaunchCreateCard(previewTemplateId)}
              className="shrink-0 px-6 py-3.5 bg-white hover:bg-emerald-50 text-emerald-900 text-sm font-bold rounded-xl shadow-md transition transform hover:-translate-y-0.5 flex items-center space-x-2 cursor-pointer"
            >
              <CreditCard className="w-4 h-4 text-emerald-700" />
              <span>{t.home.bottomCta.button}</span>
              <ArrowRight className="w-4 h-4 text-emerald-700" />
            </button>
          </div>
        </section>
      </main>

      <Footer onNavigate={onNavigate} openInSameTab={true} />

      <CustomDesignModal
        isOpen={isCustomModalOpen}
        onClose={() => setIsCustomModalOpen(false)}
        editingTemplate={editingTemplate}
        onSaveSuccess={(saved) => {
          setPreviewTemplateId(saved.id);
          onSelectTemplate(saved.id);
        }}
        onDeleted={(deletedId) => {
          if (previewTemplateId === deletedId) {
            setPreviewTemplateId(DEFAULT_CARD_TEMPLATE_ID);
          }
          if (selectedTemplateId === deletedId) {
            onSelectTemplate(DEFAULT_CARD_TEMPLATE_ID);
          }
        }}
      />
    </div>
  );
};
