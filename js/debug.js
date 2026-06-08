// debug.js — Debug Panel for CMP/IIQ Testing

(function() {
  'use strict';

  window.DebugPanel = {
    panel: null,
    visible: true,

    init: function() {
      this.createPanel();
      this.update();

      // Auto-update every second
      setInterval(() => this.update(), 1000);
    },

    createPanel: function() {
      const toggle = document.createElement('button');
      toggle.id = 'debug-toggle';
      toggle.textContent = '🔍 Debug';
      toggle.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:99998;background:#1a1a2e;color:#00ff88;border:1px solid #00ff88;padding:8px 14px;border-radius:4px;cursor:pointer;font-family:monospace;font-size:13px;font-weight:bold;';
      toggle.onclick = () => this.toggle();
      document.body.appendChild(toggle);

      const panel = document.createElement('div');
      panel.id = 'debug-panel';
      panel.style.cssText = 'position:fixed;bottom:60px;right:20px;z-index:99997;background:#0d0d1a;color:#e0e0e0;border:1px solid #333;border-radius:8px;padding:16px;width:360px;font-family:monospace;font-size:12px;line-height:1.6;box-shadow:0 4px 24px rgba(0,0,0,0.6);max-height:70vh;overflow-y:auto;';
      document.body.appendChild(panel);
      this.panel = panel;
    },

    toggle: function() {
      this.visible = !this.visible;
      this.panel.style.display = this.visible ? 'block' : 'none';
    },

    getStatusColor: function(status) {
      switch(status) {
        case 'fired': return '#00ff88';
        case 'blocked': return '#ff4444';
        case 'firing': return '#ffaa00';
        case 'pending': return '#ffaa00';
        case 'error': return '#ff6600';
        default: return '#888';
      }
    },

    getConsentColor: function(value) {
      return value === 'granted' ? '#00ff88' : '#ff4444';
    },

    update: function() {
      if (!this.panel) return;

      const cm = window.ConsentManager ? window.ConsentManager.state : {};
      const iiq = window.IIQStatus || {};
      const euConsent = window.ConsentManager ? window.ConsentManager.getEuConsent() : null;

      let tcfVendor = '—';
      if (typeof window.__tcfapi === 'function') {
        window.__tcfapi('getTCData', 2, function(tcData, success) {
          if (success && tcData.vendor && tcData.vendor.consents) {
            tcfVendor = tcData.vendor.consents[1323] ? '✅ true' : '❌ false';
          }
        });
      }

      const iiqColor = this.getStatusColor(iiq.status);
      const adColor = this.getConsentColor(cm.ad_storage);
      const auColor = this.getConsentColor(cm.ad_user_data);

      this.panel.innerHTML = `
        <div style="color:#00aaff;font-weight:bold;font-size:13px;margin-bottom:10px;border-bottom:1px solid #333;padding-bottom:6px;">
          🔍 CMP / IIQ Debug Panel
        </div>

        <div style="margin-bottom:10px;">
          <div style="color:#888;font-size:11px;margin-bottom:4px;">CONSENT STATE</div>
          <div>ad_storage: <span style="color:${adColor};font-weight:bold;">${cm.ad_storage || 'unknown'}</span></div>
          <div>ad_user_data: <span style="color:${auColor};font-weight:bold;">${cm.ad_user_data || 'unknown'}</span></div>
          <div>ad_personalization: <span style="color:${this.getConsentColor(cm.ad_personalization)};">${cm.ad_personalization || 'unknown'}</span></div>
          <div>analytics_storage: <span style="color:${this.getConsentColor(cm.analytics_storage)};">${cm.analytics_storage || 'unknown'}</span></div>
          <div>Decision: <span style="color:${cm.consentDecision === 'accepted' ? '#00ff88' : cm.consentDecision === 'rejected' ? '#ff4444' : '#ffaa00'};">${cm.consentDecision || 'pending'}</span></div>
        </div>

        <div style="margin-bottom:10px;">
          <div style="color:#888;font-size:11px;margin-bottom:4px;">INTENT IQ STATUS</div>
          <div>Status: <span style="color:${iiqColor};font-weight:bold;">${(iiq.status || 'unknown').toUpperCase()}</span></div>
          <div style="color:#aaa;font-size:11px;word-break:break-all;">${iiq.reason || '—'}</div>
          <div>Last check: <span style="color:#888;">${iiq.lastCheck ? iiq.lastCheck.substring(11,19) : '—'}</span></div>
          <div>Vendor consent: <span style="color:${iiq.consentValue ? '#00ff88' : '#ff4444'};">${iiq.consentValue === null ? '—' : iiq.consentValue ? '✅ granted' : '❌ denied'}</span></div>
        </div>

        <div style="margin-bottom:10px;">
          <div style="color:#888;font-size:11px;margin-bottom:4px;">TCF 2.0</div>
          <div>__tcfapi: <span style="color:${typeof window.__tcfapi === 'function' ? '#00ff88' : '#ff4444'};">${typeof window.__tcfapi === 'function' ? '✅ available' : '❌ not found'}</span></div>
          <div>vendor.consents[1323]: <span style="color:#aaa;">${tcfVendor}</span></div>
        </div>

        <div style="margin-bottom:10px;">
          <div style="color:#888;font-size:11px;margin-bottom:4px;">COOKIES</div>
          <div>euconsent-v2: <span style="color:#aaa;font-size:10px;">${euConsent ? euConsent.substring(0,30) + '...' : '❌ not set'}</span></div>
          <div>cmp_decision: <span style="color:#aaa;">${localStorage.getItem('cmp_decision') || 'not set'}</span></div>
        </div>

        <div style="margin-top:10px;padding-top:8px;border-top:1px solid #333;">
          <div style="color:#888;font-size:11px;margin-bottom:6px;">ACTIONS</div>
          <button onclick="window.resetConsent()" style="background:#333;color:#fff;border:none;padding:4px 10px;border-radius:3px;cursor:pointer;font-size:11px;margin-right:6px;">Reset Consent</button>
          <button onclick="window.ConsentManager.updateConsent('accepted')" style="background:#155724;color:#fff;border:none;padding:4px 10px;border-radius:3px;cursor:pointer;font-size:11px;margin-right:6px;">Force Accept</button>
          <button onclick="window.ConsentManager.updateConsent('rejected')" style="background:#721c24;color:#fff;border:none;padding:4px 10px;border-radius:3px;cursor:pointer;font-size:11px;">Force Reject</button>
        </div>

        <div style="color:#555;font-size:10px;margin-top:8px;text-align:right;">Updated: ${new Date().toLocaleTimeString()}</div>
      `;
    }
  };

  document.addEventListener('DOMContentLoaded', function() {
    window.DebugPanel.init();
  });

  console.log('[Debug] debug.js loaded');
})();
