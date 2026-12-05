import { AppPage } from './navigation';

const PLACEHOLDER_GA_IDS = new Set(['G-XXXXXXXXXX', 'G-XXXXXXXX']);

const CLEAN_PAGE_PATHS: Record<AppPage, string> = {
  home: '/',
  'create-card': '/farmer',
  'pvc-makers': '/pvc-makers',
  verify: '/verify',
  terms: '/terms',
  privacy: '/privacy',
  contact: '/contact',
  disclaimer: '/disclaimer',
};

let initializedMeasurementId: string | null = null;

/**
 * Returns the configured GA4 Measurement ID, or an empty string if unset/placeholder.
 */
export function getGaMeasurementId(): string {
  if (typeof window === 'undefined') return '';
  const win = window as any;
  const raw =
    win.__ENV__?.VITE_GA_MEASUREMENT_ID ||
    win.VITE_GA_MEASUREMENT_ID ||
    import.meta.env.VITE_GA_MEASUREMENT_ID ||
    '';
  const id = String(raw).trim();
  if (!id || PLACEHOLDER_GA_IDS.has(id.toUpperCase())) {
    return '';
  }
  return id;
}

export function isAnalyticsEnabled(): boolean {
  return Boolean(getGaMeasurementId());
}

function ensureGtagQueue(): (...args: unknown[]) => void {
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag(..._args: unknown[]) {
      // GA4 gtag.js expects `arguments` objects pushed onto dataLayer
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer!.push(arguments);
    };
  }
  return window.gtag;
}

/**
 * Initializes Google Analytics 4 (gtag.js) once when a valid Measurement ID is configured.
 * Disables automatic initial page_view so SPA route tracking never double-counts,
 * and disables Google Signals / ad personalization to match our privacy commitment.
 */
export function initAnalytics(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const measurementId = getGaMeasurementId();
  if (!measurementId) return;
  if (initializedMeasurementId === measurementId) return;

  try {
    const gtag = ensureGtagQueue();
    const scriptSelector = `script[src^="https://www.googletagmanager.com/gtag/js?id="]`;
    const alreadyInjected = Boolean(document.querySelector(scriptSelector));

    if (!alreadyInjected) {
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
      document.head.appendChild(script);

      gtag('js', new Date());
      gtag('config', measurementId, {
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
      });
    }

    initializedMeasurementId = measurementId;
  } catch (err) {
    console.warn('[Analytics] Initialization skipped:', err);
  }
}

/**
 * Sends a privacy-safe SPA page_view event using canonical route paths
 * (stripping query params such as ?data= or ?farmer_id= on /verify).
 */
export function trackPageView(page: AppPage, title?: string): void {
  if (typeof window === 'undefined') return;
  if (!isAnalyticsEnabled()) return;

  try {
    initAnalytics();
    if (typeof window.gtag !== 'function') return;

    const cleanPath = CLEAN_PAGE_PATHS[page] || '/';
    window.gtag('event', 'page_view', {
      page_title: title || document.title,
      page_path: cleanPath,
      page_location: `${window.location.origin}${cleanPath}`,
      app_page: page,
    });
  } catch {
    // non-fatal analytics failure
  }
}

export type AnalyticsEventParams = Record<string, string | number | boolean | undefined>;

/**
 * Sends a custom Google Analytics 4 event if GA is configured.
 * Never pass PII (names, phone numbers, IDs, addresses, or filenames) in params.
 */
export function trackEvent(eventName: string, params?: AnalyticsEventParams): void {
  if (typeof window === 'undefined') return;
  if (!isAnalyticsEnabled()) return;

  try {
    initAnalytics();
    if (typeof window.gtag !== 'function') return;

    if (params) {
      const sanitized: Record<string, string | number | boolean> = {};
      for (const [key, val] of Object.entries(params)) {
        if (val !== undefined) {
          sanitized[key] = val;
        }
      }
      window.gtag('event', eventName, sanitized);
    } else {
      window.gtag('event', eventName);
    }
  } catch {
    // non-fatal analytics failure
  }
}
