// IntentIQ initialization with CookieScript APPI+GDPR consent

function checkConsentAndInitIIQ() {
  var hasConsent = false;

  if (window.CookieScript && window.CookieScript.instance) {
    var state = window.CookieScript.instance.currentState();
    hasConsent = state.action === 'accept' ||
                 (state.categories &&
                  (state.categories.indexOf('targeting') !== -1 ||
                   state.categories.indexOf('analytics') !== -1));
  }

  if (hasConsent) {
    console.log('[IIQ] ✅ APPI consent confirmed — firing IIQ');
    window.intentIQState = 'FIRED';
    if (window.intentIQ) {
      window.intentIQ.init({
        allowAPPI: true,
        appiConsentGiven: true,
        partner: 955429704
      });
    }
    fetch('https://api.intentiq.com/profiles_engine/ProfilesEngineServlet', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pcid: 'test_' + Date.now(),
        partner: 955429704,
        url: window.location.href,
        appi: true
      })
    }).catch(function() {
      console.log('[IIQ] 📡 POST intercepted → api.intentiq.com');
    });
  } else {
    console.log('[IIQ] 🚫 BLOCKED — waiting for APPI consent');
    window.intentIQState = 'BLOCKED';
  }

  if (typeof updateDebugPanel === 'function') updateDebugPanel();
}

document.addEventListener('CookieScriptLoaded', function() {
  console.log('[CookieScript] ✅ CMP loaded — checking consent');
  checkConsentAndInitIIQ();
});

document.addEventListener('CookieScriptAccept', function(e) {
  console.log('[CookieScript] ✅ Consent accepted:', e.detail);
  checkConsentAndInitIIQ();
});

document.addEventListener('CookieScriptAcceptAll', function() {
  console.log('[CookieScript] ✅ All accepted');
  checkConsentAndInitIIQ();
});

document.addEventListener('CookieScriptReject', function() {
  console.log('[CookieScript] ❌ Consent rejected — IIQ stays blocked');
  window.intentIQState = 'BLOCKED';
  if (typeof updateDebugPanel === 'function') updateDebugPanel();
});

document.addEventListener('DOMContentLoaded', function() {
  setTimeout(checkConsentAndInitIIQ, 800);
});
