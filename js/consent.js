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

    // Read euconsent-v2 cookie
    getEuConsent: function() {
      const match = document.cookie.match(/euconsent-v2=([^;]+)/);
      return match ? decodeURIComponent(match[1]) : null;
    },

    // Simulate __tcfapi (TCF 2.0 stub)
    // Real webtru CMP will replace this
    initTCFStub: function() {
      const self = this;
      window.__tcfapi = function(command, version, callback, parameter) {
        if (command === 'getTCData') {
          const granted = self.state.consentDecision === 'accepted';
          callback({
            tcString: granted ? 'MOCK_TC_STRING_' + Date.now() : '',
            cmpId: 999,
            cmpVersion: 1,
            gdprApplies: true,
            vendor: {
              consents: {
                1323: granted  // IntentIQ vendor ID
              }
            },
            purpose: {
              consents: {
                1: granted,
                2: granted,
                3: granted,
                4: granted
              }
            }
          }, true);
        } else if (command === 'addEventListener') {
          // Minimal stub — real CMP handles this
          callback({ gdprApplies: true, eventStatus: 'tcloaded' }, true);
        }
      };
      console.log('[CMP] __tcfapi stub initialized');
    }
  };

  // Initialize TCF stub
  window.ConsentManager.initTCFStub();

  // ============================================================
  // Mock CMP Banner (placeholder for webtru)
  // ============================================================
  // In production, remove this mock and insert webtru script tag below
  document.addEventListener('DOMContentLoaded', function() {
    console.log('[CMP] Page loaded — showing consent banner');
    window.ConsentManager.onCMPLoaded();
    showMockBanner();
  });

  function showMockBanner() {
    // Only show if no prior decision stored
    if (localStorage.getItem('cmp_decision')) {
      const stored = localStorage.getItem('cmp_decision');
      console.log('[CMP] Prior decision found in localStorage: ' + stored);
      window.ConsentManager.updateConsent(stored);
      return;
    }

    const banner = document.createElement('div');
    banner.id = 'mock-cmp-banner';
    banner.innerHTML = `
      <div style="position:fixed;bottom:0;left:0;right:0;z-index:99999;background:#1a1a2e;color:#fff;padding:20px 24px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;box-shadow:0 -4px 20px rgba(0,0,0,0.4);font-family:sans-serif;font-size:14px;">
        <div style="flex:1;min-width:300px;">
          <div style="font-size:13px;color:#aaa;margin-bottom:4px;">⚠️ MOCK CMP BANNER — Replace with webtru script</div>
          <strong>Privacy Settings</strong> — This site uses cookies and similar technologies. We share data with partners such as Intent IQ LLC for ad personalisation and analytics.
        </div>
        <div style="display:flex;gap:10px;flex-shrink:0;">
          <button onclick="window.ConsentManager.updateConsent('rejected');localStorage.setItem('cmp_decision','rejected');document.getElementById('mock-cmp-banner').remove();" style="padding:10px 20px;background:#444;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:14px;">Reject All</button>
          <button onclick="window.ConsentManager.updateConsent('accepted');localStorage.setItem('cmp_decision','accepted');document.getElementById('mock-cmp-banner').remove();" style="padding:10px 20px;background:#c0392b;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:14px;font-weight:bold;">Accept All</button>
        </div>
      </div>`;
    document.body.appendChild(banner);
  }

  // Expose reset function for testing
  window.resetConsent = function() {
    localStorage.removeItem('cmp_decision');
    console.log('[CMP] Consent reset — reload page to show banner again');
    location.reload();
  };

  console.log('[Consent] consent.js loaded');
})();
