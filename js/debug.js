// debug.js — Debug Panel for CookieScript / IIQ Testing

(function() {
  'use strict';

  function updateDebugPanel() {
    if (window.DebugPanel) window.DebugPanel.update();
  }
  window.updateDebugPanel = updateDebugPanel;

  window.DebugPanel = {
    panel: null,
    visible: true,

    init: function() {
      this.createPanel();
      this.update();

      // Auto-update every second
      setInterval(function() { window.DebugPanel.update(); }, 1000);
    },

    createPanel: function() {
      var toggle = document.createElement('button');
      toggle.id = 'debug-toggle';
      toggle.textContent = '🔍 Debug';
      toggle.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:99998;background:#1a1a2e;color:#00ff88;border:1px solid #00ff88;padding:8px 14px;border-radius:4px;cursor:pointer;font-family:monospace;font-size:13px;font-weight:bold;';
      toggle.onclick = function() { window.DebugPanel.toggle(); };
      document.body.appendChild(toggle);

      var panel = document.createElement('div');
      panel.id = 'debug-panel';
      panel.style.cssText = 'position:fixed;bottom:60px;right:20px;z-index:99997;background:#0d0d1a;color:#e0e0e0;border:1px solid #333;border-radius:8px;padding:16px;width:360px;font-family:monospace;font-size:12px;line-height:1.6;box-shadow:0 4px 24px rgba(0,0,0,0.6);max-height:70vh;overflow-y:auto;';
      document.body.appendChild(panel);
      this.panel = panel;
    },

    toggle: function() {
      this.visible = !this.visible;
      this.panel.style.display = this.visible ? 'block' : 'none';
    },

    getCookieScriptState: function() {
      if (window.CookieScript && window.CookieScript.instance) {
        try {
          return window.CookieScript.instance.currentState();
        } catch(e) { return null; }
      }
      return null;
    },

    update: function() {
      if (!this.panel) return;

      var csState = this.getCookieScriptState();
      var csAction = csState ? (csState.action || 'null') : 'null';
      var csCategories = csState && csState.categories && csState.categories.length
        ? csState.categories.join(', ')
        : 'none';
      var iiqState = window.intentIQState || 'unknown';

      var actionColor = csAction === 'accept' ? '#00ff88' : csAction === 'reject' ? '#ff4444' : '#ffaa00';
      var iiqColor = iiqState === 'FIRED' ? '#00ff88' : iiqState === 'BLOCKED' ? '#ff4444' : '#ffaa00';
      var cmpAvail = (window.CookieScript && window.CookieScript.instance) ? '✅ available' : '❌ not loaded';
      var cmpAvailColor = (window.CookieScript && window.CookieScript.instance) ? '#00ff88' : '#ff4444';

      var tcfVendor = '—';
      if (typeof window.__tcfapi === 'function') {
        window.__tcfapi('getTCData', 2, function(tcData, success) {
          if (success && tcData.vendor && tcData.vendor.consents) {
            tcfVendor = tcData.vendor.consents[1323] ? '✅ true' : '❌ false';
          }
        });
      }

      this.panel.innerHTML =
        '<div style="color:#00aaff;font-weight:bold;font-size:13px;margin-bottom:10px;border-bottom:1px solid #333;padding-bottom:6px;">' +
          '🔍 CookieScript / IIQ Debug Panel' +
        '</div>' +

        '<div style="margin-bottom:10px;">' +
          '<div style="color:#888;font-size:11px;margin-bottom:4px;">COOKIESCRIPT CMP</div>' +
          '<div>CMP loaded: <span style="color:' + cmpAvailColor + ';font-weight:bold;">' + cmpAvail + '</span></div>' +
          '<div>Action: <span style="color:' + actionColor + ';font-weight:bold;">' + csAction + '</span></div>' +
          '<div>Consented categories: <span style="color:#aaa;">' + csCategories + '</span></div>' +
        '</div>' +

        '<div style="margin-bottom:10px;">' +
          '<div style="color:#888;font-size:11px;margin-bottom:4px;">INTENT IQ STATUS</div>' +
          '<div>IIQ state: <span style="color:' + iiqColor + ';font-weight:bold;">' + iiqState + '</span></div>' +
        '</div>' +

        '<div style="margin-bottom:10px;">' +
          '<div style="color:#888;font-size:11px;margin-bottom:4px;">TCF 2.0</div>' +
          '<div>__tcfapi: <span style="color:' + (typeof window.__tcfapi === 'function' ? '#00ff88' : '#ff4444') + ';">' + (typeof window.__tcfapi === 'function' ? '✅ available' : '❌ not found') + '</span></div>' +
          '<div>vendor.consents[1323]: <span style="color:#aaa;">' + tcfVendor + '</span></div>' +
        '</div>' +

        '<div style="margin-bottom:10px;">' +
          '<div style="color:#888;font-size:11px;margin-bottom:4px;">GOOGLE CONSENT MODE</div>' +
          '<div style="color:#aaa;font-size:11px;">Defaults set inline (JP: all denied).<br>Check dataLayer in console for updates.</div>' +
        '</div>' +

        '<div style="margin-top:10px;padding-top:8px;border-top:1px solid #333;">' +
          '<div style="color:#888;font-size:11px;margin-bottom:6px;">ACTIONS</div>' +
          '<button onclick="window.resetConsent && window.resetConsent()" style="background:#333;color:#fff;border:none;padding:4px 10px;border-radius:3px;cursor:pointer;font-size:11px;">Reset Consent</button>' +
        '</div>' +

        '<div style="color:#555;font-size:10px;margin-top:8px;text-align:right;">Updated: ' + new Date().toLocaleTimeString() + '</div>';
    }
  };

  document.addEventListener('DOMContentLoaded', function() {
    window.DebugPanel.init();
  });

  console.log('[Debug] debug.js loaded');
})();
