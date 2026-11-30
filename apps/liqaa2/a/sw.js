// خدمة بسيطة لتثبيت الرابط كتطبيق؛ لا تخزّن شيئاً حتى تبقى البيانات حديثة دائماً
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});
