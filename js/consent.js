// consent.js — Consent Management Logic
// This file handles GTM consent defaults, CMP interactions, and consent state

(function() {
  'use strict';

  // ============================================================
  // GTM / Google Consent Mode v2 defaults
  // Must run BEFORE GTM loads
  // ============================================================
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;

  // Japan default: all denied
  gtag('consent', 'default', {
    'ad_storage': 'denied',
    'ad_user_data': 'denied',
    'ad_personalization': 'denied',
    'analytics_storage': 'denied',
    'region': ['JP']
  });

  // EU default: all denied
  gtag('consent', 'default', {
    'ad_storage': 'denied',
    'ad_user_data': 'denied',
    'ad_personalization': 'denied',
    'analytics_storage': 'denied',
    'region': ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE','GB','NO','IS','LI']
  });

  console.log('[CMP] Consent defaults set — all denied for JP and EU regions');

  // ============================================================
  // Consent State
  // ============================================================
  window.ConsentManager = {
    state: {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'denied',
      cmpLoaded: false,
      consentDecision: null, // null | 'accepted' | 'rejected'
      timestamp: null
    },

    // Update consent after user decision
    updateConsent: function(decision) {
      const granted = decision === 'accepted';
      this.state.consentDecision = decision;
      this.state.timestamp = new Date().toISOString();

      if (granted) {
        this.state.ad_storage = 'granted';
        this.state.ad_user_data = 'granted';
        this.state.ad_personalization = 'granted';
        this.state.analytics_storage = 'granted';

        gtag('consent', 'update', {
          'ad_storage': 'granted',
          'ad_user_data': 'granted',
          'ad_personalization': 'granted',
          'analytics_storage': 'granted'
        });

        console.log('[CMP] ✅ Consent GRANTED — updating Google Consent Mode');
      } else {
        console.log('[CMP] ❌ Consent REJECTED — all storage remains denied');
      }

      // Fire consent event for IIQ and others
      window.dispatchEvent(new CustomEvent('cmp:consentDecision', {
        detail: { decision, granted, state: this.state }
      }));

      // Update debug panel
      if (window.DebugPanel) window.DebugPanel.update();
    },

    // Mark CMP as loaded
    onCMPLoaded: function() {
      this.state.cmpLoaded = true;
      console.log('[CMP] CMP loaded and ready');
      window.dispatchEvent(new CustomEvent('cmp:loaded'));
      if (window.DebugPanel) window.DebugPanel.update();
    },

    // Read euconsent-v2 cookie (set by real TCF CMP like CookieScript)
    getEuConsent: function() {
      const match = document.cookie.match(/euconsent-v2=([^;]+)/);
      return match ? decodeURIComponent(match[1]) : null;
    }
  };

  // ============================================================
  // CookieScript consent event listeners
  // ============================================================
  // ============================================================
  // CookieScript consent event listeners
  // ============================================================
  document.addEventListener('CookieScriptLoaded', function() {
    console.log('[CookieScript] ✅ CMP loaded');
    if (typeof checkConsentAndInitIIQ === 'function') checkConsentAndInitIIQ();
  });

  document.addEventListener('CookieScriptAccept', function() {
    console.log('[CookieScript] ✅ User accepted consent');
    window.ConsentManager.updateConsent('accepted');
    window.intentIQState = 'CONSENT_GRANTED';
    if (typeof checkConsentAndInitIIQ === 'function') checkConsentAndInitIIQ();
    if (typeof updateDebugPanel === 'function') updateDebugPanel();
  });

  document.addEventListener('CookieScriptAcceptAll', function() {
    console.log('[CookieScript] ✅ User accepted all');
    window.ConsentManager.updateConsent('accepted');
    window.intentIQState = 'CONSENT_GRANTED';
    if (typeof checkConsentAndInitIIQ === 'function') checkConsentAndInitIIQ();
    if (typeof updateDebugPanel === 'function') updateDebugPanel();
  });

  document.addEventListener('CookieScriptReject', function() {
    console.log('[CookieScript] ❌ User rejected consent');
    window.ConsentManager.updateConsent('rejected');
    window.intentIQState = 'BLOCKED';
    if (typeof updateDebugPanel === 'function') updateDebugPanel();
  });

  // Expose reset function for testing
  window.resetConsent = function() {
    localStorage.removeItem('cmp_decision');
    console.log('[CMP] Consent reset — reload page to show banner again');
    location.reload();
  };

  console.log('[Consent] consent.js loaded');
})();
