# اجرای نسخه PARS RUSSOPEAT

این نسخه فقط از Mirrorهای تعریف‌شده برای ایمیج Node.js و npm استفاده می‌کند. فایل‌های اصلی بدون تغییر باقی مانده‌اند.

```bash
docker compose -f docker-compose.pars.yml up -d --build
docker compose -f docker-compose.pars.yml ps
docker compose -f docker-compose.pars.yml logs -f website
```

آدرس پیش‌فرض: http://localhost:4321

نسخه عادی: `docker compose -f compose.yaml up -d --build`

تنظیمات دامنه، پورت و Volume همان نسخه عادی است؛ برای جزئیات به README-Docker.md مراجعه کنید. دو نسخه جایگزین یکدیگر هستند و نباید هم‌زمان در یک پروژه Compose اجرا شوند. تگ rusopeat-website:local خروجی محلی build است و به Mirror تغییر نمی‌کند.

نسخه وابستگی‌ها و lockfile دست‌نخورده هستند. npm با registry تعیین‌شده، نشانی‌های پیش‌فرض registry.npmjs.org در lockfile را به registry جدید هدایت می‌کند. هیچ دستور نصب apt یا pip در Dockerfile اصلی وجود ندارد؛ بنابراین Mirrorهای Debian/Ubuntu/PyPI اضافه نشده‌اند.

اعتبارسنجی: ساختار YAML و برابری تنظیمات و حفظ بایت‌به‌بایت فایل‌های اصلی بررسی شده است. Build و اتصال واقعی به Mirrorها در محیط تهیه بسته تست نشده‌اند.
