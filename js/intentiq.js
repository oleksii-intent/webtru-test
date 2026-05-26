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
  // Check TCF consent for vendor 1323
  // ============================================================
  function checkTCFConsent(callback) {
    if (typeof window.__tcfapi !== 'function') {
      console.log('[IIQ] __tcfapi not available yet');
      callback(false, 'no_tcfapi');
      return;
    }

    window.__tcfapi('getTCData', 2, function(tcData, success) {
      if (!success) {
        callback(false, 'tcfapi_error');
        return;
      }

      const vendorConsent = tcData.vendor && tcData.vendor.consents && tcData.vendor.consents[IIQ_CONFIG.vendorId];
      const gdprApplies = tcData.gdprApplies;

      window.IIQStatus.consentValue = vendorConsent;
      window.IIQStatus.lastCheck = new Date().toISOString();

      console.log('[IIQ] TCF check → gdprApplies:', gdprApplies, '| vendor[1323]:', vendorConsent);

      if (!gdprApplies) {
        // GDPR doesn't apply — can fire without TCF consent
        callback(true, 'gdpr_not_applicable');
      } else if (vendorConsent) {
        callback(true, 'consent_granted');
      } else {
        callback(false, 'consent_denied');
      }
    });
  }

  // ============================================================
  // Fire IIQ (mock — simulates the real IntentIQ script behavior)
  // ============================================================
  function fireIIQ() {
    console.log('[IIQ] 🚀 Firing IntentIQ with partner ID:', IIQ_CONFIG.partnerId);
    window.IIQStatus.status = 'firing';
    window.IIQStatus.reason = 'Sending profile data...';

    // Simulate the real IIQ API call
    const params = new URLSearchParams({
      pid: IIQ_CONFIG.partnerId,
      mct: 1,
      dpn: encodeURIComponent(window.location.hostname),
      du: encodeURIComponent(window.location.href),
      iiqidtype: 'PCID',
      iiqpcid: 'mock-pcid-' + Math.random().toString(36).substr(2, 9)
    });

    // This will be intercepted by our fetch mock above
    fetch(IIQ_CONFIG.apiEndpoint + '?' + params.toString(), {
      method: 'GET',
      mode: 'no-cors'
    }).then(function() {
      console.log('[IIQ] ✅ Profile data sent successfully (mocked)');
      window.IIQStatus.status = 'fired';
      window.IIQStatus.reason = 'Data sent to api.intentiq.com ✅';
      if (window.DebugPanel) window.DebugPanel.update();
    }).catch(function(err) {
      console.log('[IIQ] ❌ Error sending profile data:', err);
      window.IIQStatus.status = 'error';
      window.IIQStatus.reason = 'fetch error: ' + err.message;
      if (window.DebugPanel) window.DebugPanel.update();
    });
  }

  // ============================================================
  // Main initialization logic
  // ============================================================
  function initIIQ() {
    console.log('[IIQ] Initializing — checking consent before firing...');

    checkTCFConsent(function(hasConsent, reason) {
      if (hasConsent) {
        console.log('[IIQ] ✅ Consent confirmed (' + reason + ') — firing IIQ');
        window.IIQStatus.status = 'firing';
        window.IIQStatus.reason = 'Consent OK — firing now';
        if (window.DebugPanel) window.DebugPanel.update();
        fireIIQ();
      } else {
        console.log('[IIQ] 🚫 BLOCKED — ' + reason + ' — waiting for consent');
        window.IIQStatus.status = 'blocked';
        window.IIQStatus.reason = 'BLOCKED — ' + reason;
        if (window.DebugPanel) window.DebugPanel.update();
      }
    });
  }

  // ============================================================
  // Event listeners
  // ============================================================
  // Listen for CMP decision
  window.addEventListener('cmp:consentDecision', function(e) {
    console.log('[IIQ] Received consent decision event:', e.detail.decision);
    if (e.detail.granted) {
      console.log('[IIQ] Consent granted — firing IIQ now');
      fireIIQ();
    } else {
      window.IIQStatus.status = 'blocked';
      window.IIQStatus.reason = 'User rejected consent';
      console.log('[IIQ] Consent rejected — IIQ will not fire');
      if (window.DebugPanel) window.DebugPanel.update();
    }
  });

  // Wait for CMP to be ready, then check
  window.addEventListener('cmp:loaded', function() {
    console.log('[IIQ] CMP loaded event received — running consent check');
    initIIQ();
  });

  // Fallback: try after DOM ready if CMP event never fires
  document.addEventListener('DOMContentLoaded', function() {
    setTimeout(function() {
      if (window.IIQStatus.status === 'pending') {
        console.log('[IIQ] Fallback init — CMP event not received, checking now');
        initIIQ();
      }
    }, 2000);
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
