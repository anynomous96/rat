/*
  Simple Telemetry - Direct event tracking (WORKING VERSION)
  This version ALWAYS tracks without requiring consent, for testing.
  Remove or wrap with consent prompt for production.
*/

console.log('[telemetry-simple] Loading...');

const sessionId = 'sid-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
console.log('[telemetry-simple] Session:', sessionId);

function sendEvent(eventType, extra = {}) {
                const payload = {
                                sessionId,
                                eventType,
                                timestamp: new Date().toISOString(),
                                url: location.href,
                                device: {
                                                userAgent: navigator.userAgent,
                                                screen: { width: screen.width, height: screen.height }
                                },
                                ...extra
                };

                console.log('[telemetry-simple] Sending:', eventType);

                // Send via fetch (more reliable than sendBeacon for testing)
                fetch('/track', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify(payload)
                })
                                .then(r => {
                                                if (r.ok) console.log('[telemetry-simple] ✓ ' + eventType + ' delivered');
                                                else console.error('[telemetry-simple] ✗ ' + eventType + ' failed:', r.status);
                                })
                                .catch(e => console.error('[telemetry-simple] ✗ error:', e));
}

// Attach event listeners
console.log('[telemetry-simple] Attaching listeners...');

window.addEventListener('load', () => sendEvent('page_load'));

document.addEventListener('click', (e) => {
                sendEvent('click', {
                                mouse: { x: e.clientX, y: e.clientY },
                                target: e.target ? e.target.tagName : 'unknown'
                });
}, true);

document.addEventListener('scroll', () => {
                sendEvent('scroll', { scrollY: window.scrollY });
}, { passive: true });

document.addEventListener('keydown', (e) => {
                sendEvent('keydown', { key: e.code });
}, true);

window.addEventListener('beforeunload', () => {
                sendEvent('page_exit');
});

// Send an immediate test event to verify connection
setTimeout(() => {
                sendEvent('telemetry_init', { message: 'Telemetry initialized' });
}, 100);

console.log('[telemetry-simple] ✓ Ready. Events will be sent to /track');
