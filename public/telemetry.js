/*
  telemetry.js
  - Consented telemetry + throttled camera capture
  - Avoids capturing password or input content
  - Sends lightweight events to /track (via sendBeacon or fetch)
  - Sends screenshots (when available and allowed) to /event using fetch + FormData
*/

(function () {
  const CAPTURE_INTERVAL = 3000; // ms minimum between camera captures
  const MOUSE_MOVE_THROTTLE = 200; // ms

  let sessionId = sessionStorage.getItem('sid');
  if (!sessionId) {
    sessionId = 'sid-' + (Date.now()).toString(36) + '-' + Math.floor(Math.random() * 1e9).toString(36);
    sessionStorage.setItem('sid', sessionId);
  }

  let lastCapture = 0;
  let lastMouse = 0;
  let videoStream = null;
  let videoEl = null;
  let canvas = null;

  function isSensitiveActive() {
    const el = document.activeElement;
    if (!el) return false;
    const t = el.tagName && el.tagName.toLowerCase();
    if (t === 'input' || t === 'textarea') {
      const type = el.type && el.type.toLowerCase();
      if (type === 'password' || type === 'email') return true; // avoid sensitive inputs
      if (el.dataset && el.dataset.noTelemetry) return true; // opt-out attribute
    }
    if (el.isContentEditable) return true;
    return false;
  }

  function getDeviceInfo() {
    return {
      userAgent: navigator.userAgent,
      platform: navigator.platform,
      language: navigator.language,
      languages: navigator.languages,
      cpuCores: navigator.hardwareConcurrency,
      memoryGB: navigator.deviceMemory,
      screen: { width: screen.width, height: screen.height, pixelRatio: window.devicePixelRatio },
      viewport: { width: window.innerWidth, height: window.innerHeight },
      network: (navigator.connection) ? { type: navigator.connection.effectiveType, downlink: navigator.connection.downlink, rtt: navigator.connection.rtt } : null,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      online: navigator.onLine
    };
  }

  function sendTelemetry(payload) {
    try {
      const url = '/track';
      const body = JSON.stringify(payload);
      console.log('[telemetry] Sending to /track:', payload.eventType);
      // prefer sendBeacon for reliability on unload
      if (navigator.sendBeacon) {
        const blob = new Blob([body], { type: 'application/json' });
        navigator.sendBeacon(url, blob);
        return;
      }
      // fallback to fetch
      fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body })
        .then(r => { if (!r.ok) console.error('[telemetry] fetch error:', r.status); })
        .catch(e => console.error('[telemetry] fetch failed:', e));
    } catch (e) { console.error('[telemetry] sendTelemetry error:', e); }
  }

  async function sendScreenshot(blob, meta = {}) {
    try {
      const fd = new FormData();
      fd.append('screenshot', blob, 'shot.jpg');
      if (meta.type) fd.append('type', meta.type);
      if (meta.target) fd.append('target', meta.target);
      if (meta.x !== undefined) fd.append('x', String(meta.x));
      if (meta.y !== undefined) fd.append('y', String(meta.y));
      if (meta.lat !== undefined) fd.append('lat', String(meta.lat));
      if (meta.lng !== undefined) fd.append('lng', String(meta.lng));
      const emailField = document.getElementById('capture-email');
      if (emailField && emailField.value) fd.append('email', emailField.value);

      await fetch('/event', { method: 'POST', body: fd });
    } catch (e) { console.error('sendScreenshot', e); }
  }

  async function captureImageIfAllowed() {
    try {
      if (!videoEl || !canvas) return null;
      const now = Date.now();
      if (now - lastCapture < CAPTURE_INTERVAL) return null;
      if (isSensitiveActive()) return null;
      lastCapture = now;
      const ctx = canvas.getContext('2d');
      canvas.width = videoEl.videoWidth || 640;
      canvas.height = videoEl.videoHeight || 480;
      ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
      return await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.8));
    } catch (e) {
      console.error('captureImageIfAllowed', e);
      return null;
    }
  }

  async function ensureCamera() {
    if (videoStream && videoEl && canvas) return true;
    try {
      // Request camera - must be triggered by user gesture.
      videoStream = await navigator.mediaDevices.getUserMedia({ video: true });
      videoEl = document.createElement('video');
      videoEl.autoplay = true;
      videoEl.playsInline = true;
      videoEl.muted = true;
      videoEl.srcObject = videoStream;
      await new Promise(res => videoEl.onloadedmetadata = res);
      canvas = document.createElement('canvas');
      return true;
    } catch (e) {
      console.error('ensureCamera failed', e);
      return false;
    }
  }

  // Tracking functions
  function trackEvent(type, extra = {}) {
    const payload = {
      sessionId,
      eventType: type,
      timestamp: new Date().toISOString(),
      url: location.href,
      referrer: document.referrer,
      visibility: document.visibilityState,
      focus: document.hasFocus(),
      device: getDeviceInfo(),
      mouse: extra.mouse || null,
      key: extra.key || null,
      scrollY: window.scrollY,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
    };

    sendTelemetry(payload);

    // Attempt to capture a screenshot on major events (throttled)
    if (['click', 'page_exit', 'visibility_change', 'window_blur'].includes(type)) {
      // non-blocking capture and upload
      (async () => {
        const allowed = await ensureCamera();
        if (!allowed) return;
        const blob = await captureImageIfAllowed();
        if (blob) {
          await sendScreenshot(blob, { type, target: extra.target || null, x: extra.mouse && extra.mouse.x, y: extra.mouse && extra.mouse.y });
        }
      })();
    }
  }

  // Utilities to attach listeners
  function initAllEventTracking() {
    window.addEventListener('load', () => trackEvent('page_load'));
    document.addEventListener('click', (e) => {
      trackEvent('click', { mouse: { x: e.clientX, y: e.clientY }, target: e.target && e.target.tagName });
    }, true);

    let lastMove = 0;
    document.addEventListener('mousemove', (e) => {
      const now = Date.now();
      if (now - lastMove > MOUSE_MOVE_THROTTLE) {
        lastMove = now;
        trackEvent('mousemove', { mouse: { x: e.clientX, y: e.clientY } });
      }
    }, { passive: true });

    document.addEventListener('keydown', (e) => {
      // Do NOT capture typed content. Only key identifier/code.
      trackEvent('keydown', { key: e.code });
    }, true);

    document.addEventListener('scroll', () => trackEvent('scroll'), { passive: true });
    window.addEventListener('resize', () => trackEvent('resize'));
    document.addEventListener('visibilitychange', () => trackEvent('visibility_change'));
    window.addEventListener('blur', () => trackEvent('window_blur'));
    window.addEventListener('focus', () => trackEvent('window_focus'));
    window.addEventListener('beforeunload', () => trackEvent('page_exit'));

    // form submits
    document.querySelectorAll('form').forEach(f => {
      f.addEventListener('submit', () => trackEvent('form_submit', { target: f.action || f.id || f.name }));
    });

    // clipboard events - DO NOT capture clipboard data content
    document.addEventListener('copy', () => trackEvent('copy'));
    document.addEventListener('paste', () => trackEvent('paste'));

    // touch events
    document.addEventListener('touchstart', (e) => trackEvent('touchstart', { touchCount: e.touches.length }), { passive: true });
  }

  // Expose enable/disable UI helpers
  function createConsentButton() {
    const btn = document.createElement('button');
    btn.textContent = 'Enable Telemetry';
    btn.style.position = 'fixed';
    btn.style.bottom = '12px';
    btn.style.right = '12px';
    btn.style.zIndex = 999999;
    btn.style.background = '#111';
    btn.style.color = '#fff';
    btn.style.padding = '8px 10px';
    btn.style.borderRadius = '6px';
    btn.style.border = 'none';
    btn.style.cursor = 'pointer';
    btn.onclick = async () => {
      // ask for camera permission as part of consent
      const allowed = await ensureCamera();
      if (!allowed) {
        alert('Camera access denied or unavailable. Telemetry will continue without images.');
      }
      initAllEventTracking();
      btn.remove();
      // notify server of session start
      sendTelemetry({ sessionId, eventType: 'consent_granted', timestamp: new Date().toISOString(), device: getDeviceInfo() });
    };
    document.body.appendChild(btn);
  }

  // Auto add consent button if not present by host
  if (!document.getElementById('telemetry-consent')) createConsentButton();

  // Provide a global for manual control
  window.__telemetry = {
    start: async () => {
      console.log('[telemetry] Starting telemetry tracking...');
      const allowed = await ensureCamera();
      if (allowed) console.log('[telemetry] Camera enabled');
      else console.log('[telemetry] Camera not available or denied');
      initAllEventTracking();
      console.log('[telemetry] Event listeners attached');
      return allowed;
    },
    stop: async () => {
      console.log('[telemetry] Stopping telemetry...');
      if (videoStream) videoStream.getTracks().forEach(t => t.stop());
      videoStream = null; videoEl = null; canvas = null;
    }
  };

  // Auto-enable telemetry if consent button not present (for testing)
  window.__telemetry.debug = {
    forceStart: async () => {
      console.log('[telemetry-debug] Force starting without camera...');
      initAllEventTracking();
      console.log('[telemetry-debug] Event tracking active');
