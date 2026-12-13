import type { APIRoute } from "astro";
import { json } from "../../../lib/http";

export const prerender = false;

/** Online checkout is closed. Orders are quoted by phone, WhatsApp, or the contact form. */
export const POST: APIRoute = async () => {
  return json(
    {
      ok: false,
      message: "پرداخت آنلاین فعال نیست. برای استعلام قیمت از صفحه ارتباط با ما پیام بگذارید. پرداختی انجام نشد.",
    },
    400,
  );
};
