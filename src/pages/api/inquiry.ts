import type { APIRoute } from "astro";
import { randomBytes } from "node:crypto";
import { site } from "../../data/site";
import { cleanText, isMobile, whatsappHref } from "../../lib/format";
import { json, tooMany } from "../../lib/http";
import { saveInquiry } from "../../lib/orders";

export const prerender = false;

export const POST: APIRoute = async ({ request, clientAddress }) => {
  if (tooMany(`${clientAddress || "unknown"}:inquiry`, 12)) {
    return json({ ok: false, message: "تعداد درخواست زیاد است. لطفاً تلفنی پیام بگذارید." }, 429);
  }
  let body: Record<string, string>;
  try {
    body = (await request.json()) as Record<string, string>;
  } catch {
    return json({ ok: false, message: "فرم خوانده نشد." }, 400);
  }
  if (body.company) return json({ ok: false, message: "درخواست رد شد." }, 400);

  const name = cleanText(body.name || "", 80);
  const phone = cleanText(body.phone || "", 20);
  const product = cleanText(body.product || "", 120);
  const quantity = cleanText(body.quantity || "", 40);
  const message = cleanText(body.message || "", 1000);
  const kind = body.kind === "wholesale" ? "wholesale" : "order";

  if (name.length < 3) return json({ ok: false, message: "نام را کامل وارد کنید." }, 400);
  if (!isMobile(phone)) return json({ ok: false, message: "شماره موبایل را با ۰۹ و ۱۱ رقم وارد کنید." }, 400);
  if (message.length < 8 && quantity.length < 1) {
    return json({ ok: false, message: "مقدار یا توضیح سفارش را بنویسید." }, 400);
  }

  await saveInquiry({
    id: `inq_${randomBytes(6).toString("hex")}`,
    name,
    phone,
    product,
    quantity,
    message,
    kind,
    createdAt: new Date().toISOString(),
  });

  const text = `سلام، درخواست ${kind === "wholesale" ? "عمده" : "سفارش"} پیت ماس:\nنام: ${name}\nموبایل: ${phone}\nکالا: ${product || "نامشخص"}\nمقدار: ${quantity || "نامشخص"}\n${message}`;
  return json({
    ok: true,
    message: `درخواست روی این سرور ذخیره شد. ایمیل خودکار هنوز وصل نیست؛ برای پیگیری همین متن را در واتساپ ${site.brand.name} بفرستید یا تماس بگیرید.`,
    whatsapp: whatsappHref(site.contact.whatsapp, text),
  });
};
