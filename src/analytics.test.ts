import { describe, it, expect, beforeEach } from 'vitest';
import { initAnalytics, trackEvent, resetAnalyticsForTesting } from './analytics';
import { useAppStore } from './store';

describe('analytics', () => {
  beforeEach(() => {
    resetAnalyticsForTesting();
    document.getElementById('gtm-script')?.remove();
    delete window.dataLayer;

    const state = useAppStore.getState();
    state.clearImages();
    state.clearMarkers();
    state.clearRectangles();
  });

  it('does not load GTM when container ID is missing or blank', () => {
    expect(initAnalytics(undefined)).toBe(false);
    expect(initAnalytics('')).toBe(false);
    expect(initAnalytics('   ')).toBe(false);
    expect(document.getElementById('gtm-script')).toBeNull();
    expect(window.dataLayer).toBeUndefined();
  });

  it('does not initialize by default outside production', () => {
    expect(initAnalytics()).toBe(false);
    expect(document.getElementById('gtm-script')).toBeNull();
  });

  it('injects the GTM script and pushes gtm.js start event once', () => {
    expect(initAnalytics('GTM-MPJMBSDF')).toBe(true);
    expect(initAnalytics('GTM-MPJMBSDF')).toBe(false);

    const scripts = document.querySelectorAll('#gtm-script');
    expect(scripts).toHaveLength(1);
    const script = scripts[0] as HTMLScriptElement;
    expect(script.async).toBe(true);
    expect(script.src).toBe('https://www.googletagmanager.com/gtm.js?id=GTM-MPJMBSDF');

    expect(window.dataLayer).toHaveLength(1);
    expect(window.dataLayer?.[0].event).toBe('gtm.js');
    expect(typeof window.dataLayer?.[0]['gtm.start']).toBe('number');
  });

  it('pushes custom events to dataLayer and safely no-ops when uninitialized', () => {
    expect(() => trackEvent('project_load')).not.toThrow();

    window.dataLayer = [];

    trackEvent('project_save', { mode: 'save' });
    trackEvent('project_load');

    expect(window.dataLayer).toEqual([
      { event: 'project_save', mode: 'save' },
      { event: 'project_load' },
    ]);
  });

  it('tracks store actions for image uploads, markers, and areas', () => {
    window.dataLayer = [];

    const file = new File(['data'], 'sample.jpg', { type: 'image/jpeg' });
    useAppStore.getState().setImage1File(file, 'data:image/jpeg;base64,abc');
    useAppStore.getState().setImage2File(file, 'data:image/jpeg;base64,def');
    useAppStore.getState().addMarker(1, { id: 'm1', x: 10, y: 20, label: 'M1', color: '#ef4444' });
    useAppStore.getState().addRectangle(2, {
      id: 'r1',
      x: 0,
      y: 0,
      width: 50,
      height: 50,
      label: 'A1',
      color: '#1db954',
    });

    expect(window.dataLayer).toEqual([
      { event: 'image_upload', slot: 'reference' },
      { event: 'image_upload', slot: 'comparison' },
      { event: 'marker_added', slot: 'reference' },
      { event: 'area_added', slot: 'comparison' },
    ]);
  });
});
