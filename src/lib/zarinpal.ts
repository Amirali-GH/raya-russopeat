import { site, SANDBOX_DEMO_MERCHANT_ID } from "../data/site";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function merchantProblem(): string | null {
  const id = site.payment.merchantId.trim();
  if (!UUID.test(id)) {
    return "شناسه پذیرنده زرین‌پال معتبر نیست. یک کد ۳۶ کاراکتری از پنل زرین‌پال در src/data/site.ts وارد کنید. پرداختی انجام نشد.";
  }
  if (!site.payment.sandbox && id === SANDBOX_DEMO_MERCHANT_ID) {
    return "شناسه آزمایشی سندباکس برای درگاه واقعی قابل استفاده نیست. شناسه پذیرنده خودتان را بگذارید. پرداختی انجام نشد.";
  }
  return null;
}

function endpoints() {
  if (site.payment.sandbox) {
    return {
      request: "https://sandbox.zarinpal.com/pg/v4/payment/request.json",
      verify: "https://sandbox.zarinpal.com/pg/v4/payment/verify.json",
      start: "https://sandbox.zarinpal.com/pg/StartPay/",
    };
  }
  return {
    request: "https://payment.zarinpal.com/pg/v4/payment/request.json",
    verify: "https://payment.zarinpal.com/pg/v4/payment/verify.json",
    start: "https://payment.zarinpal.com/pg/StartPay/",
  };
}

interface ZarinpalBody {
  data?: { code?: number; message?: string; authority?: string; ref_id?: number | string };
  errors?: { code?: number; message?: string } | { message?: string }[];
}

function failureText(body: ZarinpalBody, fallback: string): string {
  const code = body.data?.code && body.data.code !== 100 ? body.data.code : undefined;
  let message = "";
  if (Array.isArray(body.errors)) {
    message = body.errors.map((item) => item.message || "").filter(Boolean).join("، ");
  } else if (body.errors?.message) {
    message = body.errors.message;
    if (!code && body.errors.code) message = `${message} (کد ${body.errors.code})`;
  }
  const suffix = code ? ` (کد ${code})` : "";
  return `${fallback}${suffix}${message ? `: ${message}` : ""}. پرداختی انجام نشد.`;
}

export function startPayUrl(authority: string): string {
  const url = new URL(`${endpoints().start}${authority}`);
  const expected = site.payment.sandbox ? "sandbox.zarinpal.com" : "payment.zarinpal.com";
  if (url.protocol !== "https:" || url.hostname !== expected || !url.pathname.startsWith("/pg/StartPay/")) {
    throw new Error("unexpected gateway url");
  }
  return url.href;
}

export async function requestPayment(input: {
  amountToman: number;
  callbackUrl: string;
  description: string;
  mobile: string;
  orderId: string;
}): Promise<{ ok: true; authority: string; redirectUrl: string } | { ok: false; message: string }> {
  const problem = merchantProblem();
  if (problem) return { ok: false, message: problem };
  if (!Number.isInteger(input.amountToman) || input.amountToman < 1000) {
    return { ok: false, message: "مبلغ سفارش برای درگاه معتبر نیست. پرداختی انجام نشد." };
  }

  let response: Response;
  try {
    response = await fetch(endpoints().request, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        merchant_id: site.payment.merchantId.trim(),
        currency: "IRT",
        amount: input.amountToman,
        callback_url: input.callbackUrl,
        description: input.description.slice(0, 255),
        metadata: { mobile: input.mobile, order_id: input.orderId },
      }),
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    return { ok: false, message: "ارتباط با زرین‌پال برقرار نشد. پرداختی انجام نشد. می‌توانید تلفنی سفارش دهید." };
  }

  let body: ZarinpalBody;
  try {
    body = (await response.json()) as ZarinpalBody;
  } catch {
    return { ok: false, message: "پاسخ درگاه نامفهوم بود. پرداختی انجام نشد." };
  }

  const authority = body.data?.authority;
  if (body.data?.code === 100 && authority) {
    try {
      return { ok: true, authority, redirectUrl: startPayUrl(authority) };
    } catch {
      return { ok: false, message: "آدرس بازگشت درگاه نامعتبر بود. پرداختی انجام نشد." };
    }
  }
  return { ok: false, message: failureText(body, "زرین‌پال درخواست پرداخت را نپذیرفت") };
}

export async function verifyPayment(input: {
  amountToman: number;
  authority: string;
}): Promise<{ ok: true; refId: string } | { ok: false; message: string }> {
  const problem = merchantProblem();
  if (problem) return { ok: false, message: problem };

  let response: Response;
  try {
    response = await fetch(endpoints().verify, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        merchant_id: site.payment.merchantId.trim(),
        amount: input.amountToman,
        authority: input.authority,
      }),
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    return { ok: false, message: "تأیید پرداخت با زرین‌پال ممکن نشد. وضعیت سفارش پرداخت‌شده نیست." };
  }

  let body: ZarinpalBody;
  try {
    body = (await response.json()) as ZarinpalBody;
  } catch {
    return { ok: false, message: "پاسخ تأیید درگاه نامفهوم بود. وضعیت سفارش پرداخت‌شده نیست." };
  }

  const code = body.data?.code;
  if ((code === 100 || code === 101) && body.data?.ref_id) {
    return { ok: true, refId: String(body.data.ref_id) };
  }
  return { ok: false, message: failureText(body, "پرداخت در زرین‌پال تأیید نشد") };
}
