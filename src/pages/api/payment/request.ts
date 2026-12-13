import type { APIRoute } from "astro";
import { getProductById, site } from "../../../data/site";
import { cleanText, clampQty, enDigits, isMobile } from "../../../lib/format";
import { json, publicOrigin, tooMany } from "../../../lib/http";
import { newOrderId, saveOrder, type Order } from "../../../lib/orders";
import { requestPayment } from "../../../lib/zarinpal";

export const prerender = false;

interface Payload {
  company?: string;
  customer?: { name?: string; phone?: string; city?: string; address?: string; note?: string };
  items?: { id?: string; qty?: number }[];
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  if (tooMany(clientAddress || "unknown")) {
    return json({ ok: false, message: "درخواست‌های پرداخت خیلی زیاد شده است. چند دقیقه بعد دوباره تلاش کنید. پرداختی انجام نشد." }, 429);
  }

  let payload: Payload;
  try {
    payload = (await request.json()) as Payload;
  } catch {
    return json({ ok: false, message: "اطلاعات سفارش خوانده نشد. پرداختی انجام نشد." }, 400);
  }

  if (payload.company) return json({ ok: false, message: "درخواست رد شد." }, 400);

  const customer = {
    name: cleanText(payload.customer?.name || "", 80),
    phone: enDigits(payload.customer?.phone || "").replace(/[\s-]/g, ""),
    city: cleanText(payload.customer?.city || "", 40),
    address: cleanText(payload.customer?.address || "", 400),
    note: cleanText(payload.customer?.note || "", 500),
  };

  if (customer.name.length < 3) return json({ ok: false, message: "نام را کامل وارد کنید." }, 400);
  if (!isMobile(customer.phone)) return json({ ok: false, message: "شماره موبایل را با ۰۹ و ۱۱ رقم وارد کنید." }, 400);
  if (customer.city.length < 2) return json({ ok: false, message: "شهر را بنویسید." }, 400);
  if (customer.address.length < 10) return json({ ok: false, message: "نشانی را دقیق‌تر بنویسید." }, 400);
  if (!payload.items?.length) return json({ ok: false, message: "سبد خالی است." }, 400);

  const lines = [];
  for (const item of payload.items) {
    const product = item.id ? getProductById(item.id) : undefined;
    if (!product) return json({ ok: false, message: "یکی از کالاهای سبد دیگر در فهرست نیست." }, 400);
    const qty = clampQty(Number(item.qty));
    lines.push({ id: product.id, name: product.name, qty, unitToman: product.priceToman });
  }

  const amountToman = lines.reduce((sum, line) => sum + line.unitToman * line.qty, 0);
  if (!Number.isSafeInteger(amountToman) || amountToman < 1000) {
    return json({ ok: false, message: "مبلغ سفارش برای درگاه معتبر نیست. پرداختی انجام نشد." }, 400);
  }

  const orderId = newOrderId();
  const origin = publicOrigin(request);
  const gateway = await requestPayment({
    amountToman,
    callbackUrl: `${origin}/api/payment/callback`,
    description: `سفارش ${orderId} از ${site.brand.name}`,
    mobile: customer.phone,
    orderId,
  });

  if (!gateway.ok) return json({ ok: false, message: gateway.message }, 502);

  const now = new Date().toISOString();
  const order: Order = {
    id: orderId,
    authority: gateway.authority,
    amountToman,
    currency: "IRT",
    lines,
    customer,
    status: "redirected",
    createdAt: now,
    updatedAt: now,
  };
  await saveOrder(order);

  return json({ ok: true, orderId, redirectUrl: gateway.redirectUrl });
};
