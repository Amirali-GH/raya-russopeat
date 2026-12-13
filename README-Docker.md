# اجرای RUSSOPEAT با Docker Compose

## اجرای اولیه

Docker Engine و Docker Compose v2 لازم است. فایل ZIP را استخراج کنید و در پوشه حاوی `compose.yaml` اجرا کنید:

```bash
docker compose up -d --build
docker compose ps
docker compose logs -f website
```

آدرس محلی: http://localhost:4321

## دامنه و پورت

برای تنظیمات سفارشی فایل `.env.example` را به `.env` کپی کنید. `SITE_URL` آدرس عمومی سایت است و باید بدون اسلش انتهایی باشد. `WEBSITE_PORT` پورت میزبان است. اگر پورت محلی عوض شد، SITE_URL محلی را هم هماهنگ کنید. برای انتشار عمومی از HTTPS با reverse proxy استفاده کنید. اگر پراکسی روی همان میزبان است، می‌توانید `BIND_IP=127.0.0.1` تنظیم کنید. پراکسی باید Host و X-Forwarded-Host و X-Forwarded-Proto را مطابق دامنه و پروتکل واقعی بازنویسی کند و مقادیر ارسالی مستقیم کاربر را اعتماد نکند. نمونه تنظیمات دامنه:

```dotenv
SITE_URL=https://your-domain.example
WEBSITE_PORT=4321
BIND_IP=127.0.0.1
```

پس از تغییر دامنه یا سورس، دوباره اجرا کنید:

```bash
docker compose up -d --build
```

## داده‌ها

سفارش‌ها و فرم‌ها در `/app/data` داخل Volume به نام `website_data` ذخیره می‌شوند. توقف یا بازسازی معمول کانتینر اطلاعات را حذف نمی‌کند. از `docker compose down -v` استفاده نکنید مگر قصد حذف داده‌ها را داشته باشید. برای خروجی پشتیبان سازگار، ابتدا سرویس را متوقف کنید و سپس داده‌ها را کپی کنید:

```bash
docker compose stop website
docker compose cp website:/app/data ./rusopeat-data-backup
docker compose start website
```

به دلیل ذخیره‌سازی JSON و قفل‌های درون‌پردازه‌ای، فقط یک نمونه از سرویس اجرا کنید. قبل از فروش واقعی، پایگاه داده و پشتیبان‌گیری منظم توصیه می‌شود. از فایل‌های حاوی اطلاعات مشتریان محافظت کنید.

## درگاه و تنظیمات تجاری

پروژه فعلاً در وضعیت پیش‌نمایش، با قیمت‌ها و اطلاعات تماس نمونه و زرین‌پال Sandbox است. مقادیر واقعی در `src/data/site.ts` تنظیم می‌شوند. برای تغییرات، مجدداً build کنید. برای درگاه واقعی دامنه عمومی HTTPS، تنظیم پذیرنده و دسترسی خروجی سرور به زرین‌پال لازم است. TLS و reverse proxy در این Compose نصب نشده‌اند.

## توقف و مشاهده لاگ

```bash
docker compose down
docker compose logs --tail=100 website
```

Dockerfile با Node.js 22 و npm ci از lockfile موجود استفاده می‌کند. فایل‌های سورس اصلی تغییر نکرده‌اند. اجرای واقعی Docker در محیط تهیه این بسته امکان‌پذیر نبوده است.
