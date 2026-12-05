import React, { useState, useEffect, useCallback, useRef, Suspense, lazy } from 'react';
import { AppPage, getPageFromUrl, navigateToPage } from './lib/navigation';
import { trackEvent, trackPageView } from './lib/analytics';
import { DEFAULT_CARD_TEMPLATE_ID, getCardTemplateById } from './lib/cardTemplates';
import {
  getSavedSelectedTemplateId,
  hydrateCustomCardTemplates,
  persistSelectedTemplateId,
} from './lib/customTemplatesStorage';
import {
  CardDraftState,
  clearCardDraft,
  createInitialCardDraft,
  hasFarmerRecordContent,
  loadCardDraft,
  loadDisclaimerAccepted,
  saveCardDraft,
  saveDisclaimerAccepted,
} from './lib/cardDraftStorage';
import {
  isVerificationMode,
  extractVerificationDataFromUrl,
  FarmerVerificationData,
} from './lib/verificationUrl';
import { useLanguage } from './i18n';

// Lazy-loaded page components for optimal code splitting & chunk sizes
const HomePage = lazy(() => import('./components/pages/HomePage').then((m) => ({ default: m.HomePage })));
const CreateCardPage = lazy(() => import('./components/pages/CreateCardPage').then((m) => ({ default: m.CreateCardPage })));
const PvcMakersPage = lazy(() => import('./components/pages/PvcMakersPage').then((m) => ({ default: m.PvcMakersPage })));
const FarmerVerificationPage = lazy(() => import('./components/FarmerVerificationPage').then((m) => ({ default: m.FarmerVerificationPage })));
const TermsPage = lazy(() => import('./components/pages/TermsPage').then((m) => ({ default: m.TermsPage })));
const PrivacyPage = lazy(() => import('./components/pages/PrivacyPage').then((m) => ({ default: m.PrivacyPage })));
const ContactPage = lazy(() => import('./components/pages/ContactPage').then((m) => ({ default: m.ContactPage })));
const DisclaimerPage = lazy(() => import('./components/pages/DisclaimerPage').then((m) => ({ default: m.DisclaimerPage })));

const PageLoader: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
    <div className="flex flex-col items-center gap-3">
      <div className="w-9 h-9 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin" />
    </div>
  </div>
);

export const App: React.FC = () => {
  const { t } = useLanguage();
  // Navigation & Page routing state
  const [currentPage, setCurrentPage] = useState<AppPage>(() => getPageFromUrl());

  // Selected card template persists across Home showcase, Create Card studio, and reloads
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    () => getSavedSelectedTemplateId() || DEFAULT_CARD_TEMPLATE_ID
  );

  useEffect(() => {
    let active = true;
    hydrateCustomCardTemplates().then(() => {
      if (!active) return;
      setSelectedTemplateId((currentId) => {
        if (currentId && getCardTemplateById(currentId)) {
          return currentId;
        }
        return DEFAULT_CARD_TEMPLATE_ID;
      });
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSelectTemplate = (templateId: string) => {
    setSelectedTemplateId(templateId);
    persistSelectedTemplateId(templateId);
    trackEvent('template_selected', { template_id: templateId });
  };

  // Disclaimer state for accessing the Card Maker Studio
  const [hasAcceptedDisclaimer, setHasAcceptedDisclaimer] = useState<boolean>(
    () => loadDisclaimerAccepted()
  );

  // Active card draft preserved across in-app navigation and refreshes
  const [cardDraft, setCardDraft] = useState<CardDraftState>(() => loadCardDraft());
  const [autoOpenPreview, setAutoOpenPreview] = useState<boolean>(false);

  useEffect(() => {
    if (hasFarmerRecordContent(cardDraft.data) || cardDraft.dataSource === 'pdf') {
      saveCardDraft(cardDraft);
    } else {
      clearCardDraft();
    }
  }, [cardDraft]);

  const handleAcceptDisclaimer = useCallback(() => {
    setHasAcceptedDisclaimer(true);
    saveDisclaimerAccepted(true);
  }, []);

  const handleUpdateDraft = useCallback(
    (updater: (prev: CardDraftState) => CardDraftState) => {
      setCardDraft(updater);
    },
    []
  );

  const handleResetDraft = useCallback(() => {
    clearCardDraft();
    setCardDraft(createInitialCardDraft());
  }, []);

  const handleConsumedAutoOpenPreview = useCallback(() => {
    setAutoOpenPreview(false);
  }, []);

  // Check if page opened via QR code scan (or verification URL parameter)
  const [isVerifying, setIsVerifying] = useState<boolean>(
    () => isVerificationMode() || getPageFromUrl() === 'verify'
  );
  const [verificationData, setVerificationData] = useState<FarmerVerificationData | null>(() =>
    isVerificationMode() || getPageFromUrl() === 'verify'
      ? extractVerificationDataFromUrl()
      : null
  );

  const lastTrackedPageRef = useRef<AppPage | null>(null);

  useEffect(() => {
    const appName = t.common.appName;
    const pageTitleMap: Record<AppPage, string> = {
      home: t.meta.pageTitle,
      'create-card': `${t.createCard.breadcrumbStudio} — ${appName}`,
      'pvc-makers': `${t.pvcMakersPage.breadcrumbTitle} — ${appName}`,
      verify: `${t.verificationPage.personalDetailsTitle} — ${appName}`,
      terms: `${t.termsPage.title} — ${appName}`,
      privacy: `${t.privacyPage.title} — ${appName}`,
      contact: `${t.contactPage.title} — ${appName}`,
      disclaimer: `${t.disclaimerPage.title} — ${appName}`,
    };
    const nextTitle = pageTitleMap[currentPage] || t.meta.pageTitle;
    document.title = nextTitle;

    if (lastTrackedPageRef.current !== currentPage) {
      lastTrackedPageRef.current = currentPage;
      trackPageView(currentPage, nextTitle);
    }
  }, [currentPage, t]);

  useEffect(() => {
    const handleLocationChange = () => {
      const page = getPageFromUrl();
      setCurrentPage(page);
      const verifying = isVerificationMode() || page === 'verify';
      setIsVerifying(verifying);
      if (verifying) {
        setVerificationData(extractVerificationDataFromUrl());
      }
    };

    window.addEventListener('popstate', handleLocationChange);
    return () => window.removeEventListener('popstate', handleLocationChange);
  }, []);

  const handleNavigate = (page: AppPage) => {
    navigateToPage(page, false);
    setCurrentPage(page);
    if (page === 'verify') {
      setIsVerifying(true);
      setVerificationData(extractVerificationDataFromUrl());
    } else {
      setIsVerifying(false);
    }
  };

  const handleLaunchCreateCard = (templateId?: string) => {
    if (templateId) {
      handleSelectTemplate(templateId);
    }
    handleNavigate('create-card');
  };

  const handleNavigateHome = () => {
    handleNavigate('home');
  };

  const handleBackToPreview = () => {
    setAutoOpenPreview(true);
    handleNavigate('create-card');
  };

  const renderCurrentPage = () => {
    // Dedicated Informational & Policy Pages
    if (currentPage === 'terms') {
      return <TermsPage onNavigate={handleNavigate} />;
    }
    if (currentPage === 'privacy') {
      return <PrivacyPage onNavigate={handleNavigate} />;
    }
    if (currentPage === 'contact') {
      return <ContactPage onNavigate={handleNavigate} />;
    }
    if (currentPage === 'disclaimer') {
      return <DisclaimerPage onNavigate={handleNavigate} />;
    }
    if (currentPage === 'pvc-makers') {
      return (
        <PvcMakersPage
          activeRecord={cardDraft.data}
          selectedTemplateId={selectedTemplateId}
          onNavigate={handleNavigate}
          onBackToPreview={handleBackToPreview}
        />
      );
    }

    // QR Verification Page
    if (isVerifying || currentPage === 'verify') {
      return (
        <FarmerVerificationPage
          data={verificationData}
          onNavigateHome={handleNavigateHome}
          onNavigate={handleNavigate}
        />
      );
    }

    // Create Card Page (Card Maker Studio)
    if (currentPage === 'create-card') {
      return (
        <CreateCardPage
          hasAcceptedDisclaimer={hasAcceptedDisclaimer}
          onAcceptDisclaimer={handleAcceptDisclaimer}
          selectedTemplateId={selectedTemplateId}
          onSelectTemplate={handleSelectTemplate}
          onNavigate={handleNavigate}
          draft={cardDraft}
          onUpdateDraft={handleUpdateDraft}
          onResetDraft={handleResetDraft}
          autoOpenPreview={autoOpenPreview}
          onConsumedAutoOpenPreview={handleConsumedAutoOpenPreview}
        />
      );
    }

    // Default Home Page (Showcase & Overview)
    return (
      <HomePage
        selectedTemplateId={selectedTemplateId}
        onSelectTemplate={handleSelectTemplate}
        onLaunchCreateCard={handleLaunchCreateCard}
        onNavigate={handleNavigate}
      />
    );
  };

  return (
    <Suspense fallback={<PageLoader />}>
      {renderCurrentPage()}
    </Suspense>
  );
};

export default App;
