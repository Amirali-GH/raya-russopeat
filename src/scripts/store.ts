type CatalogProduct = {
  id: string;
  slug: string;
  name: string;
  priceToman: number;
  volumeLiters: number;
  grade: string;
  color: string;
  treatment: string;
};

type Catalog = {
  storageKey: string;
  pricesAreSample: boolean;
  products: CatalogProduct[];
};

type Line = { id: string; qty: number };

function faNum(value: number): string {
  return new Intl.NumberFormat("fa-IR").format(value);
}

function toman(value: number): string {
  return `${faNum(value)} تومان`;
}

function catalog(): Catalog {
  const node = document.getElementById("store-catalog");
  if (!node?.textContent) return { storageKey: "peat-cart", pricesAreSample: true, products: [] };
  return JSON.parse(node.textContent) as Catalog;
}

function readCart(): Line[] {
  try {
    const raw = localStorage.getItem(catalog().storageKey);
    const parsed = raw ? (JSON.parse(raw) as Line[]) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((line) => line && typeof line.id === "string" && line.qty > 0);
  } catch {
    return [];
  }
}

function writeCart(lines: Line[]) {
  localStorage.setItem(catalog().storageKey, JSON.stringify(lines));
  paintCount();
}

function clampQty(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(200, Math.max(1, Math.round(value)));
}

export function addToCart(id: string, qty = 1) {
  const lines = readCart();
  const found = lines.find((line) => line.id === id);
  if (found) found.qty = clampQty(found.qty + qty);
  else lines.push({ id, qty: clampQty(qty) });
  writeCart(lines);
}

function paintCount() {
  const count = readCart().reduce((sum, line) => sum + line.qty, 0);
  document.querySelectorAll<HTMLElement>("[data-cart-count]").forEach((node) => {
    node.textContent = faNum(count);
    node.dataset.empty = count === 0 ? "true" : "false";
  });
}

function toast(message: string) {
  const node = document.getElementById("toast");
  if (!node) return;
  node.textContent = message;
  node.dataset.show = "true";
  window.setTimeout(() => {
    node.dataset.show = "false";
  }, 2400);
}

function productById(id: string) {
  return catalog().products.find((product) => product.id === id);
}

let booted = false;

export function bootStore() {
  if (booted) return;
  booted = true;
  paintCount();

  const toggle = document.querySelector<HTMLButtonElement>(".nav-toggle");
  const nav = document.getElementById("site-nav");
  const closeNav = () => {
    nav?.classList.remove("is-open");
    toggle?.setAttribute("aria-expanded", "false");
  };
  toggle?.addEventListener("click", () => {
    const open = nav?.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  });
  nav?.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeNav));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeNav();
  });

  document.addEventListener("click", (event) => {
    const target = event.target as HTMLElement | null;
    if (!target) return;
    const dec = target.closest<HTMLButtonElement>("[data-qty-dec]");
    const inc = target.closest<HTMLButtonElement>("[data-qty-inc]");
    if (dec || inc) {
      const wrap = (dec || inc)?.closest(".qty");
      const input = wrap?.querySelector<HTMLInputElement>("[data-qty]");
      if (input) input.value = String(clampQty(Number(input.value) + (inc ? 1 : -1)));
    }
    const add = target.closest<HTMLButtonElement>("[data-add]");
    if (add?.dataset.id) {
      const box = add.closest(".buybox");
      const input = box?.querySelector<HTMLInputElement>("[data-qty]");
      const qty = input ? clampQty(Number(input.value)) : 1;
      addToCart(add.dataset.id, qty);
      const product = productById(add.dataset.id);
      toast(product ? `${product.name} به سبد اضافه شد` : "به سبد اضافه شد");
    }
  });
}

function lineRows() {
  return readCart()
    .map((line) => {
      const product = productById(line.id);
      if (!product) return null;
      return { ...line, product, lineTotal: product.priceToman * line.qty };
    })
    .filter((row): row is NonNullable<typeof row> => row !== null);
}

export function renderCartPage() {
  bootStore();
  const root = document.getElementById("cart-root");
  if (!root) return;
  const rows = lineRows();
  if (rows.length === 0) {
    const tel = root.dataset.tel || "";
    const phone = root.dataset.phone || "";
    const waNum = (root.dataset.wa || "").replace(/\D/g, "");
    const wa = `https://wa.me/${waNum}?text=${encodeURIComponent("سلام، برای سفارش پیت ماس پیام می‌دهم.")}`;
    root.innerHTML = `<div class="empty-panel">
      <h2>سبد خالی است</h2>
      <p>یک بسته را از فهرست انتخاب کنید، یا برای عمده مستقیم پیام بدهید.</p>
      <div class="btn-row">
        <a class="btn btn-dark" href="/kharid-pit-mas">مشاهده بسته‌ها</a>
        <a class="btn btn-ghost" href="tel:${tel}">تماس ${escapeHtml(phone)}</a>
        <a class="btn btn-wa" href="${wa}">واتساپ</a>
      </div>
    </div>`;
    return;
  }
  const total = rows.reduce((sum, row) => sum + row.lineTotal, 0);
  const sample = catalog().pricesAreSample
    ? `<p class="sample-note">مبلغ‌ها قیمت نمونه هستند و در فایل پیکربندی عوض می‌شوند. کرایه حمل جداست.</p>`
    : "";
  root.innerHTML = `
    ${sample}
    <div class="cart-table" role="table" aria-label="سبد خرید">
      ${rows
        .map(
          (row) => `<div class="cart-line" role="row">
            <div>
              <a href="/kharid-pit-mas/${row.product.slug}">${escapeHtml(row.product.name)}</a>
              <p class="muted">${faNum(row.product.volumeLiters)} لیتر · دانه‌بندی ${escapeHtml(row.product.grade)} · ${escapeHtml(row.product.color)} · روسیه</p>
            </div>
            <div class="qty">
              <button type="button" data-line-dec="${row.product.id}" aria-label="کم کردن">−</button>
              <span>${faNum(row.qty)}</span>
              <button type="button" data-line-inc="${row.product.id}" aria-label="افزودن">+</button>
            </div>
            <strong>${toman(row.lineTotal)}</strong>
            <button type="button" class="text-btn" data-line-remove="${row.product.id}">حذف</button>
          </div>`,
        )
        .join("")}
    </div>
    <div class="cart-total">
      <span>جمع کالا، بدون کرایه</span>
      <strong>${toman(total)}</strong>
    </div>
    <div class="btn-row">
      <a class="btn btn-dark" href="/pardakht">ادامه و پرداخت</a>
      <a class="btn btn-ghost" href="/kharid-pit-mas">افزودن کالا</a>
    </div>`;

  root.onclick = (event) => {
    const target = event.target as HTMLElement;
    const dec = target.closest<HTMLElement>("[data-line-dec]")?.getAttribute("data-line-dec");
    const inc = target.closest<HTMLElement>("[data-line-inc]")?.getAttribute("data-line-inc");
    const remove = target.closest<HTMLElement>("[data-line-remove]")?.getAttribute("data-line-remove");
    if (!dec && !inc && !remove) return;
    const id = dec || inc || remove || "";
    const lines = readCart();
    const line = lines.find((item) => item.id === id);
    if (!line) return;
    if (remove) writeCart(lines.filter((item) => item.id !== id));
    else line.qty = clampQty(line.qty + (inc ? 1 : -1));
    if (!remove) writeCart(lines);
    renderCartPage();
  };
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] || char);
}

export function renderCheckout() {
  bootStore();
  const form = document.getElementById("pay-form") as HTMLFormElement | null;
  const summary = document.getElementById("pay-summary");
  const alertBox = document.getElementById("pay-alert");
  if (!form || !summary) return;
  const rows = lineRows();
  if (rows.length === 0) {
    form.querySelectorAll("label, button, .alert, .fine, .hp, h2").forEach((node) => {
      (node as HTMLElement).hidden = true;
    });
    const tel = form.dataset.tel || "";
    const phone = form.dataset.phone || "";
    summary.innerHTML = `<div class="empty-panel"><h2>سبدی برای پرداخت نیست</h2><p>اول بسته را انتخاب کنید. اگر عجله دارید، تلفنی سفارش دهید.</p><div class="btn-row"><a class="btn btn-dark" href="/sabad">بازگشت به سبد</a><a class="btn btn-ghost" href="/kharid-pit-mas">مشاهده بسته‌ها</a><a class="btn btn-ghost" href="tel:${tel}">تماس ${escapeHtml(phone)}</a></div></div>`;
    return;
  }
  const total = rows.reduce((sum, row) => sum + row.lineTotal, 0);
  summary.innerHTML = `
    <ul class="plain-list">
      ${rows.map((row) => `<li><span>${escapeHtml(row.product.name)} × ${faNum(row.qty)}</span><span>${toman(row.lineTotal)}</span></li>`).join("")}
    </ul>
    <p class="cart-total"><span>مبلغ قابل پرداخت</span><strong>${toman(total)}</strong></p>
    <p class="muted">کرایه حمل در این مبلغ نیست. ${catalog().pricesAreSample ? "قیمت‌ها نمونه هستند." : ""}</p>`;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector<HTMLButtonElement>("[type=submit]");
    if (alertBox) alertBox.hidden = true;
    const data = new FormData(form);
    const payload = {
      company: String(data.get("company") || ""),
      customer: {
        name: String(data.get("name") || ""),
        phone: String(data.get("phone") || ""),
        city: String(data.get("city") || ""),
        address: String(data.get("address") || ""),
        note: String(data.get("note") || ""),
      },
      items: readCart().map((line) => ({ id: line.id, qty: line.qty })),
    };
    if (button) button.disabled = true;
    try {
      const response = await fetch("/api/payment/request", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await response.json()) as { ok?: boolean; redirectUrl?: string; message?: string };
      if (body.ok && body.redirectUrl) {
        window.location.href = body.redirectUrl;
        return;
      }
      if (alertBox) {
        alertBox.hidden = false;
        alertBox.textContent = body.message || "پرداخت آغاز نشد. هیچ مبلغی دریافت نشده است.";
      }
    } catch {
      if (alertBox) {
        alertBox.hidden = false;
        alertBox.textContent = "ارتباط با سرور فروشگاه قطع شد. پرداختی انجام نشد.";
      }
    } finally {
      if (button) button.disabled = false;
    }
  });
}

const inquiryForm = () => {
  const form = document.getElementById("inquiry-form") as HTMLFormElement | null;
  if (!form) return;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const alertBox = document.getElementById("inquiry-alert");
    const data = new FormData(form);
    const button = form.querySelector<HTMLButtonElement>("[type=submit]");
    if (button) button.disabled = true;
    try {
      const response = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          company: String(data.get("company") || ""),
          kind: String(data.get("kind") || "order"),
          name: String(data.get("name") || ""),
          phone: String(data.get("phone") || ""),
          product: String(data.get("product") || ""),
          quantity: String(data.get("quantity") || ""),
          message: String(data.get("message") || ""),
        }),
      });
      const body = (await response.json()) as { ok?: boolean; message?: string; whatsapp?: string };
      if (alertBox) {
        alertBox.hidden = false;
        alertBox.classList.toggle("alert-ok", Boolean(body.ok));
        alertBox.innerHTML = body.ok
          ? `${escapeHtml(body.message || "")}${body.whatsapp ? ` <a href="${escapeHtml(body.whatsapp)}">ادامه در واتساپ</a>` : ""}`
          : escapeHtml(body.message || "ثبت درخواست انجام نشد.");
      }
      if (body.ok) form.reset();
    } catch {
      if (alertBox) {
        alertBox.hidden = false;
        alertBox.textContent = "ارتباط قطع شد. لطفاً تلفنی پیام بگذارید.";
      }
    } finally {
      if (button) button.disabled = false;
    }
  });
};

document.addEventListener("DOMContentLoaded", () => {
  bootStore();
  if (document.getElementById("cart-root")) renderCartPage();
  if (document.getElementById("pay-form")) renderCheckout();
  inquiryForm();
});
