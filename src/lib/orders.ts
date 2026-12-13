import { randomBytes } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

export type OrderStatus = "redirected" | "paid" | "cancelled" | "failed";

export interface OrderLine {
  id: string;
  name: string;
  qty: number;
  unitToman: number;
}

export interface OrderCustomer {
  name: string;
  phone: string;
  city: string;
  address: string;
  note: string;
}

export interface Order {
  id: string;
  authority?: string;
  amountToman: number;
  currency: "IRT";
  lines: OrderLine[];
  customer: OrderCustomer;
  status: OrderStatus;
  refId?: string;
  failureMessage?: string;
  createdAt: string;
  updatedAt: string;
}

const file = path.join(process.cwd(), "data", "orders.json");
let chain: Promise<unknown> = Promise.resolve();

async function readAll(): Promise<Order[]> {
  try {
    const parsed = JSON.parse(await fs.readFile(file, "utf8")) as unknown;
    return Array.isArray(parsed) ? (parsed as Order[]) : [];
  } catch {
    return [];
  }
}

function mutate<T>(fn: (orders: Order[]) => Promise<{ orders: Order[]; value: T }> | { orders: Order[]; value: T }) {
  const run = chain.then(async () => {
    await fs.mkdir(path.dirname(file), { recursive: true });
    const current = await readAll();
    const result = await fn(current);
    const tmp = `${file}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(result.orders, null, 2));
    await fs.rename(tmp, file);
    return result.value;
  });
  chain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export function newOrderId(): string {
  return `ord_${randomBytes(9).toString("hex")}`;
}

export function saveOrder(order: Order): Promise<Order> {
  return mutate((orders) => ({ orders: [...orders.filter((item) => item.id !== order.id), order], value: order }));
}

export function getOrder(id: string): Promise<Order | undefined> {
  return readAll().then((orders) => orders.find((order) => order.id === id));
}

export function findByAuthority(authority: string): Promise<Order | undefined> {
  return readAll().then((orders) => orders.find((order) => order.authority === authority));
}

export function updateOrder(id: string, patch: Partial<Order>): Promise<Order | undefined> {
  return mutate((orders) => {
    const index = orders.findIndex((order) => order.id === id);
    if (index === -1) return { orders, value: undefined };
    const next = { ...orders[index], ...patch, updatedAt: new Date().toISOString() };
    const copy = orders.slice();
    copy[index] = next;
    return { orders: copy, value: next };
  });
}

export interface Inquiry {
  id: string;
  name: string;
  phone: string;
  product: string;
  quantity: string;
  message: string;
  kind: string;
  createdAt: string;
}

const inquiryFile = path.join(process.cwd(), "data", "inquiries.json");
let inquiryChain: Promise<unknown> = Promise.resolve();

export function saveInquiry(inquiry: Inquiry): Promise<void> {
  const run = inquiryChain.then(async () => {
    await fs.mkdir(path.dirname(inquiryFile), { recursive: true });
    let rows: Inquiry[] = [];
    try {
      const parsed = JSON.parse(await fs.readFile(inquiryFile, "utf8")) as unknown;
      if (Array.isArray(parsed)) rows = parsed as Inquiry[];
    } catch {
      rows = [];
    }
    rows.push(inquiry);
    const tmp = `${inquiryFile}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(rows, null, 2));
    await fs.rename(tmp, inquiryFile);
  });
  inquiryChain = run.then(
    () => undefined,
    () => undefined,
  );
  return run.then(() => undefined);
}
