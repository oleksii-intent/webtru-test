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
  // CookieHub consent check + IIQ fire logic
  // ============================================================
  function checkConsentAndInitIIQ() {
    window.IIQStatus.lastCheck = new Date().toISOString();

    if (window.cookiehub && window.cookiehub.hasConsented('analytics')) {
      console.log('[IIQ] ✅ CookieHub consent confirmed — firing IIQ');
      window.IIQStatus.status = 'firing';
      window.IIQStatus.reason = 'CookieHub consent OK — sending data...';
      window.intentIQState = 'FIRED';
      if (window.DebugPanel) window.DebugPanel.update();

      // Mock API call — intercepted by fetch wrapper above
      fetch('https://api.intentiq.com/mock', {
        method: 'POST',
        body: JSON.stringify({ pcid: 'test123', partner: IIQ_CONFIG.partnerId })
      }).catch(function() {});

    } else {
      console.log('[IIQ] 🚫 BLOCKED — waiting for CookieHub consent');
      window.IIQStatus.status = 'blocked';
      window.IIQStatus.reason = 'BLOCKED — waiting for CookieHub consent';
      window.intentIQState = 'BLOCKED';
      if (window.DebugPanel) window.DebugPanel.update();
    }

    if (typeof updateDebugPanel === 'function') updateDebugPanel();
  }

  // Check on DOMContentLoaded
  document.addEventListener('DOMContentLoaded', checkConsentAndInitIIQ);

  // Also re-check when CookieHub fires consent decision (via ConsentManager bridge)
  window.addEventListener('cmp:consentDecision', function(e) {
    console.log('[IIQ] Received consent decision event:', e.detail.decision);
    if (e.detail.granted) {
      // Re-run check now that consent is granted
      checkConsentAndInitIIQ();
    } else {
      window.IIQStatus.status = 'blocked';
      window.IIQStatus.reason = 'User rejected consent via CookieHub';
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
