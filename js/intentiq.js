// intentiq.js — IntentIQ Mock Integration
// Partner ID: 955429704 | Vendor ID: 1323
// Checks TCF consent before firing

(function() {
  'use strict';

  const IIQ_CONFIG = {
    partnerId: 955429704,
    vendorId: 1323,
    apiEndpoint: 'https://api.intentiq.com/profiles_engine/ProfilesEngineServlet',
  };

  window.IIQStatus = {
    status: 'pending',  // 'pending' | 'blocked' | 'fired' | 'error'
    reason: 'Waiting for CMP to load',
    lastCheck: null,
    consentValue: null
  };

  // ============================================================
  // Intercept fetch to api.intentiq.com (for logging)
  // ============================================================
  const originalFetch = window.fetch;
  window.fetch = function(url, options) {
    if (typeof url === 'string' && url.includes('intentiq.com')) {
      console.log('[IIQ] 📡 fetch() intercepted → api.intentiq.com');
      console.log('[IIQ] URL:', url);
      console.log('[IIQ] Options:', options);
      window.IIQStatus.status = 'fired';
      window.IIQStatus.reason = 'Data sent to api.intentiq.com';
      if (window.DebugPanel) window.DebugPanel.update();

      // Return mock response (don't actually call in test)
      return Promise.resolve(new Response(JSON.stringify({ status: 'ok', mock: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      }));
    }
    return originalFetch.apply(this, arguments);
  };

  // ============================================================
  // CookieScript consent check + IIQ fire logic
  // ============================================================
  function checkConsentAndInitIIQ() {
    window.IIQStatus.lastCheck = new Date().toISOString();
    var hasConsent = false;

    // Check CookieScript consent state
    if (window.CookieScript && window.CookieScript.instance) {
      var state = window.CookieScript.instance.currentState();
      hasConsent = state.action === 'accept' ||
                   (state.categories &&
                    (state.categories.indexOf('targeting') !== -1 ||
                     state.categories.indexOf('analytics') !== -1));
      window.IIQStatus.consentValue = hasConsent;
      console.log('[IIQ] CookieScript state:', state.action, '| categories:', state.categories);
    } else {
      console.log('[IIQ] CookieScript not yet available');
    }

    if (hasConsent) {
      console.log('[IIQ] ✅ CookieScript consent confirmed — firing IIQ');
      window.IIQStatus.status = 'firing';
      window.IIQStatus.reason = 'CookieScript consent OK — sending data...';
      window.intentIQState = 'FIRED';
      if (window.DebugPanel) window.DebugPanel.update();

      // Mock API call — intercepted by fetch wrapper above
      fetch('https://api.intentiq.com/mock', {
        method: 'POST',
        body: JSON.stringify({
          pcid: 'test123',
          partner: IIQ_CONFIG.partnerId,
          url: window.location.href
        })
      }).catch(function() {
        console.log('[IIQ] 📡 Mock POST to api.intentiq.com sent');
      });

    } else {
      console.log('[IIQ] 🚫 BLOCKED — waiting for CookieScript consent');
      window.IIQStatus.status = 'blocked';
      window.IIQStatus.reason = 'BLOCKED — waiting for CookieScript consent';
      window.intentIQState = 'BLOCKED';
      if (window.DebugPanel) window.DebugPanel.update();
    }

    if (typeof updateDebugPanel === 'function') updateDebugPanel();
  }

  // Expose globally so consent.js listeners can call it
  window.checkConsentAndInitIIQ = checkConsentAndInitIIQ;

  // Check on page load (with delay to let CookieScript initialise)
  document.addEventListener('DOMContentLoaded', function() {
    setTimeout(checkConsentAndInitIIQ, 1000);
  });

  // Re-check on ConsentManager bridge events (CookieScriptAccept/Reject bridge)
  window.addEventListener('cmp:consentDecision', function(e) {
    console.log('[IIQ] Received consent decision event:', e.detail.decision);
    if (e.detail.granted) {
      checkConsentAndInitIIQ();
    } else {
      window.IIQStatus.status = 'blocked';
      window.IIQStatus.reason = 'User rejected consent via CookieScript';
      window.intentIQState = 'BLOCKED';
      console.log('[IIQ] Consent rejected — IIQ will not fire');
      if (window.DebugPanel) window.DebugPanel.update();
    }
  });

  // ============================================================
  // NOTE: Real IntentIQ script tag goes here
  // Partner ID: 955429704
  // ============================================================
  // In production, the real IIQ script would be loaded conditionally:
  // <script src="https://cdn.intentiq.com/profiles_engine/resources/detectlocalstorageenabled.js"
  //   data-partner-id="955429704"
  //   data-vendor-id="1323">
  // </script>

  console.log('[IIQ] intentiq.js loaded — Partner ID: 955429704, Vendor ID: 1323');
})();
