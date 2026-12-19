const GTM_SCRIPT_ID = 'gtm-script';

export type AnalyticsEventParams = Record<string, string | number | boolean>;

let initializedContainerId: string | null = null;

function getDefaultContainerId(): string | undefined {
  if (!import.meta.env.PROD) {
    return undefined;
  }
  return import.meta.env.VITE_GTM_ID?.trim() || undefined;
}

export function initAnalytics(containerId: string | undefined = getDefaultContainerId()): boolean {
  const id = containerId?.trim();
  if (!id || typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  if (initializedContainerId === id || document.getElementById(GTM_SCRIPT_ID)) {
    return false;
  }

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    'gtm.start': new Date().getTime(),
    event: 'gtm.js',
  });

  const script = document.createElement('script');
  script.id = GTM_SCRIPT_ID;
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(id)}`;
  document.head.appendChild(script);

  initializedContainerId = id;
  return true;
}

export function trackEvent(eventName: string, params?: AnalyticsEventParams): void {
  if (typeof window === 'undefined' || !Array.isArray(window.dataLayer)) {
    return;
  }

  window.dataLayer.push({
    event: eventName,
    ...params,
  });
}

export function resetAnalyticsForTesting(): void {
  initializedContainerId = null;
}
