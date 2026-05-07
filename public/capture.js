async function getLocationPromise() {
                return new Promise((resolve, reject) => {
                                if (!navigator.geolocation) return resolve(null);
                                navigator.geolocation.getCurrentPosition(
                                                pos => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy }),
                                                () => resolve(null),
                                                { enableHighAccuracy: true, maximumAge: 0 }
                                );
                });
}

async function capturePhoto(facingMode = 'user') {
                const constraints = { video: { facingMode }, audio: false };
                let stream;
                try {
                                stream = await navigator.mediaDevices.getUserMedia(constraints);
                } catch (e) {
                                // fallback: try enumerating devices and pick first video input
                                const devices = await navigator.mediaDevices.enumerateDevices();
                                const videoDevices = devices.filter(d => d.kind === 'videoinput');
                                if (videoDevices.length === 0) throw e;
                                const deviceId = videoDevices[0].deviceId;
                                stream = await navigator.mediaDevices.getUserMedia({ video: { deviceId }, audio: false });
                }

                const video = document.createElement('video');
                video.autoplay = true;
                video.playsInline = true;
                video.srcObject = stream;
                await new Promise(res => video.onloadedmetadata = res);

                // draw one frame
                const canvas = document.createElement('canvas');
                canvas.width = video.videoWidth || 640;
                canvas.height = video.videoHeight || 480;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

                // stop tracks
                stream.getTracks().forEach(t => t.stop());

                return await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.9));
}

document.addEventListener('DOMContentLoaded', () => {
                const frontBtn = document.getElementById('capture-front');
                const backBtn = document.getElementById('capture-back');
                const sendBtn = document.getElementById('send');
                const enableAutoBtn = document.getElementById('enable-auto');
                const status = document.getElementById('status');

                let frontBlob = null;
                let backBlob = null;

                frontBtn.addEventListener('click', async () => {
                                status.textContent = 'Capturing front camera...';
                                try {
                                                frontBlob = await capturePhoto('user');
                                                status.textContent = 'Front captured';
                                } catch (e) {
                                                console.error(e);
                                                status.textContent = 'Front capture failed: ' + e.message;
                                }
                });

                backBtn.addEventListener('click', async () => {
                                status.textContent = 'Capturing back camera...';
                                try {
                                                backBlob = await capturePhoto('environment');
                                                status.textContent = 'Back captured';
                                } catch (e) {
                                                console.error(e);
                                                status.textContent = 'Back capture failed: ' + e.message;
                                }
                });

                sendBtn.addEventListener('click', async () => {
                                status.textContent = 'Getting location...';
                                const loc = await getLocationPromise();
                                status.textContent = 'Uploading...';

                                const fd = new FormData();
                                if (frontBlob) fd.append('front', frontBlob, 'front.jpg');
                                if (backBlob) fd.append('back', backBlob, 'back.jpg');
                                if (loc) {
                                                fd.append('lat', loc.lat);
                                                fd.append('lng', loc.lng);
                                                fd.append('accuracy', loc.accuracy);
                                }
                                // include email if available in page
                                const emailField = document.getElementById('capture-email');
                                if (emailField && emailField.value) fd.append('email', emailField.value);

                                try {
                                                const resp = await fetch('/capture', { method: 'POST', body: fd });
                                                const json = await resp.json();
                                                if (json.ok) {
                                                                status.textContent = 'Upload successful';
                                                } else {
                                                                status.textContent = 'Upload failed: ' + (json.error || 'unknown');
                                                }
                                } catch (e) {
                                                console.error(e);
                                                status.textContent = 'Upload error';
                                }
                });

                // Auto-capture support
                let autoStream = null;
                let autoVideo = null;
                async function startAutoCapture(facing = 'environment') {
                                try {
                                                autoStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing }, audio: false });
                                                autoVideo = document.createElement('video');
                                                autoVideo.autoplay = true;
                                                autoVideo.playsInline = true;
                                                autoVideo.srcObject = autoStream;
                                                await new Promise(res => autoVideo.onloadedmetadata = res);
                                                status.textContent = 'Auto-capture enabled';
                                                // attach click listener to document
                                                document.addEventListener('click', handleAutoClick, true);
                                } catch (e) {
                                                console.error('Auto capture start failed', e);
                                                status.textContent = 'Auto-capture failed: ' + (e && e.message);
                                }
                }

                async function stopAutoCapture() {
                                if (autoStream) autoStream.getTracks().forEach(t => t.stop());
                                autoStream = null;
                                if (autoVideo) autoVideo.srcObject = null;
                                autoVideo = null;
                                document.removeEventListener('click', handleAutoClick, true);
                                status.textContent = 'Auto-capture stopped';
                }

                async function handleAutoClick(ev) {
                                try {
                                                // take snapshot from autoVideo
                                                if (!autoVideo) return;
                                                const canvas = document.createElement('canvas');
                                                canvas.width = autoVideo.videoWidth || 640;
                                                canvas.height = autoVideo.videoHeight || 480;
                                                const ctx = canvas.getContext('2d');
                                                ctx.drawImage(autoVideo, 0, 0, canvas.width, canvas.height);
                                                const blob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', 0.75));

                                                // location if available
                                                const loc = await getLocationPromise();

                                                const fd = new FormData();
                                                fd.append('screenshot', blob, 'event.jpg');
                                                fd.append('type', 'click');
                                                fd.append('target', ev.target && ev.target.tagName ? ev.target.tagName : String(ev.target));
                                                fd.append('x', ev.clientX || 0);
                                                fd.append('y', ev.clientY || 0);
                                                if (loc) { fd.append('lat', loc.lat); fd.append('lng', loc.lng); fd.append('accuracy', loc.accuracy); }
                                                const emailField = document.getElementById('capture-email');
                                                if (emailField && emailField.value) fd.append('email', emailField.value);

                                                await fetch('/event', { method: 'POST', body: fd });
                                } catch (e) {
                                                console.error('Auto-capture failed', e);
                                }
                }

                enableAutoBtn && enableAutoBtn.addEventListener('click', async () => {
                                if (!autoStream) {
                                                await startAutoCapture('environment');
                                                enableAutoBtn.textContent = 'Disable Auto Capture';
                                } else {
                                                await stopAutoCapture();
                                                enableAutoBtn.textContent = 'Enable Auto Capture';
                                }
                });
});
