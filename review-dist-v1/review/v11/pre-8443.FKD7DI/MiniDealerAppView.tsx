import React, { useMemo, useState } from "react";
import {
  BadgeJapaneseYen, BatteryFull, CalendarDays, ChevronDown, ChevronLeft, CircleDot, ClipboardList, Coins, FileSignature, FileText,
  Flag, Gift, ListChecks, MapPin, MapPinned, Megaphone, MessageSquareMore, Minus, MoreHorizontal, Package, Plus, ReceiptText, ScanLine,
  Search, Settings, ShieldCheck, ShoppingCart, Signal, Smile, Store, Trash2, Truck, Wallet, Wifi, Wine,
} from "lucide-react";
import { AnnPage } from "./WebFilterBar";
import { MiniAddressModule } from "./MiniAddressView";

type Tab = "mall" | "profit" | "orders" | "service";
type Page = "cart" | "checkout" | "order-detail" | "contracts" | "contract-detail" | "address";
type CartLine = { id: string; qty: number; checked: boolean };
type CheckoutLine = { id: string; qty: number };
type Product = { id: string; name: string; spec: string; price: number; quota: boolean; tone: string };
type OrderLine = { id: string; qty: number; price: number; kind?: LineKind };
type Order = { code: string; time: string; amount: number; status: string; product: string; quantity: number; quota: number; invoice: string; lines: OrderLine[]; draft?: Draft };
type Draft = { lines: CheckoutLine[]; invoice: "普通" | "专用"; quotaSnapshot: number };
type NewOrder = Omit<Order, "code" | "time" | "status" | "draft">;
type ContractStatus = "待生效" | "生效中" | "已失效";
type Contract = { code: string; status: ContractStatus; customer: string; type: string; amount: string; deposit: string; period: string; created: string; quota?: string; products: { id: string; qty: number }[] };

const RED = "#e8423b";
/** 配额池快照：available 为年度可用余额，usable 为本单可拆入配额内的数量。 */
type QuotaPool = { available: number; usable: number };
const INITIAL_QUOTA: QuotaPool = { available: 180, usable: 120 };
const QUOTA_OUT_PRICE = 735;
const productOf = (id: string) => PRODUCTS.find((p) => p.id === id)!;
const money = (n: number) => `¥${n.toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const PRODUCTS: Product[] = [
  { id: "p1952", name: "52度红西凤酒（1952）", spec: "500mL×4盒", price: 730, quota: true, tone: "from-[#c91f1f] to-[#8f0e13]" },
  { id: "p1978", name: "52度红西凤酒（1978）", spec: "500ml×6盒", price: 900, quota: false, tone: "from-[#e0352d] to-[#a3141a]" },
  { id: "p1978t", name: "52度红西凤酒（1978）（品鉴酒）", spec: "500mL×4瓶", price: 500, quota: false, tone: "from-[#b8b8b8] to-[#8a8a8a]" },
  { id: "ptaste", name: "52度红西凤酒（品鉴酒）", spec: "500mL×4瓶", price: 800, quota: false, tone: "from-[#d42a24] to-[#7f1015]" },
];

const INITIAL_ORDERS: Order[] = [
  { code: "XSSQ2026113000000012", time: "2026-11-30 15:10:22", amount: 109650, status: "待审批", product: "52度红西凤酒（1952）", quantity: 150, quota: 120, invoice: "增值税专用发票",
    lines: [{ id: "p1952", qty: 120, price: 730, kind: "配额内" }, { id: "p1952", qty: 30, price: 735, kind: "超配额" }] },
  { code: "XSSQ2026111100000003", time: "2026-11-11 15:17:05", amount: 5400, status: "已完成", product: "52度红西凤酒（1978）", quantity: 6, quota: 0, invoice: "增值税专用发票",
    lines: [{ id: "p1978", qty: 6, price: 900 }] },
  { code: "XSSQ2026101400000009", time: "2026-10-14 18:03:06", amount: 73000, status: "已完成", product: "52度红西凤酒（1952）", quantity: 100, quota: 100, invoice: "增值税普通发票",
    lines: [{ id: "p1952", qty: 100, price: 730, kind: "配额内" }] },
];

const CONTRACTS: Contract[] = [
  { code: "HT2026005538", status: "待生效", customer: "富平煜轩商贸有限公司", type: "合同（B类）", amount: "¥219,000.00", deposit: "¥20,000.00", quota: "红西凤1952 · 档级 300 盒", period: "2026-12-01 ~ 2027-12-31", created: "2026-11-29 14:20", products: [{ id: "p1952", qty: 300 }] },
  { code: "HT2026000045", status: "生效中", customer: "任丘市华岐酒类有限公司", type: "合同（B类）", amount: "¥14,400.00", deposit: "¥2,000.00", period: "2026-11-11 ~ 2027-11-10", created: "2026-11-11", products: [{ id: "p1978", qty: 16 }] },
  { code: "HT2025000186", status: "已失效", customer: "任丘市华岐酒类有限公司", type: "合同（B类）", amount: "¥86,400.00", deposit: "¥10,000.00", period: "2025-01-01 ~ 2025-12-31", created: "2024-12-20", products: [{ id: "p1978", qty: 86 }, { id: "p1978t", qty: 18 }] },
];

const STATUS_STYLE: Record<ContractStatus, string> = {
  待生效: "bg-amber-50 text-amber-600",
  生效中: "bg-emerald-50 text-emerald-600",
  已失效: "bg-neutral-100 text-neutral-500",
};

function StatusBar() {
  return (
    <div className="flex items-center justify-between px-6 pb-1 pt-3 text-[13px] font-semibold text-white">
      <span>10:40</span>
      <span className="flex items-center gap-1"><Signal size={14} /><Wifi size={14} /><BatteryFull size={16} /></span>
    </div>
  );
}

function NavBar({ title, onBack }: { title: string; onBack?: () => void }) {
  return (
    <div className="relative flex h-11 items-center justify-center text-white">
      {onBack && <button onClick={onBack} className="absolute left-2 p-1" aria-label="返回"><ChevronLeft size={22} /></button>}
      <span className="text-[16px] font-semibold tracking-wide">{title}</span>
      <div className="absolute right-2 flex h-7 items-center gap-2 rounded-full bg-black/15 px-2.5">
        <MoreHorizontal size={16} /><span className="h-3.5 w-px bg-white/40" /><CircleDot size={15} />
      </div>
    </div>
  );
}

function Bottle({ tone, label, size = "md" }: { tone: string; label?: string; size?: "sm" | "md" }) {
  const box = size === "sm" ? "h-16 w-16" : "h-20 w-20";
  return (
    <div className={`relative flex ${box} shrink-0 items-end justify-center overflow-hidden rounded-lg bg-gradient-to-br from-[#fff6e8] to-[#f2dfc4]`}>
      <div className={`mb-2 h-[58%] w-[26%] rounded-[6px_6px_3px_3px] bg-gradient-to-b ${tone} shadow-md`} />
      {label && <span className="absolute bottom-0.5 text-[8px] font-medium text-[#8f0e13]">{label}</span>}
    </div>
  );
}

function BottomNav({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  const items: [Tab, string, typeof Store][] = [["mall", "商城", Store], ["profit", "分利", Coins], ["orders", "订单", Flag], ["service", "服务中心", Smile]];
  return (
    <div className="grid shrink-0 grid-cols-4 border-t border-neutral-100 bg-white pb-4 pt-1.5">
      {items.map(([key, label, Icon]) => (
        <button key={key} onClick={() => onChange(key)} className={`flex flex-col items-center gap-0.5 text-[10px] ${tab === key ? "text-[#e8423b]" : "text-neutral-400"}`}>
          <Icon size={22} strokeWidth={tab === key ? 2.4 : 1.8} />{label}
        </button>
      ))}
    </div>
  );
}

/* ---------- 商城 ---------- */
function MallScreen({ onBuy, onAddCart, onOpenCart, cartCount }: { onBuy: (p: Product) => void; onAddCart: (p: Product) => void; onOpenCart: () => void; cartCount: number }) {
  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState("红西凤");
  const shown = PRODUCTS.filter((p) => p.name.includes(keyword.trim()));
  return (
    <div className="relative flex-1 overflow-y-auto bg-[#f5f5f7]">
      <div className="bg-white px-3 pb-2 pt-3">
        <label className="flex h-9 items-center gap-2 rounded-full bg-neutral-100 px-4 text-neutral-400">
          <Search size={15} />
          <input value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="搜索商品" className="min-w-0 flex-1 bg-transparent text-[13px] text-neutral-900 outline-none" />
        </label>
        <div className="mt-2.5 flex items-center gap-1 text-[13px] text-neutral-700">公司：上海西凤酒营销管理有限公司<ChevronDown size={14} className="text-[#e8423b]" /></div>
        <div className="mt-1.5 flex items-center gap-1 text-[13px] text-neutral-700">渠道：流通<ChevronDown size={14} className="text-[#e8423b]" /></div>
      </div>
      <div className="relative h-28 overflow-hidden bg-gradient-to-r from-[#0f5c34] via-[#1a7a45] to-[#0d4d2c]">
        <div className="absolute left-6 top-1/2 h-16 w-8 -translate-y-1/2 rounded-[8px_8px_4px_4px] bg-gradient-to-b from-[#3fae6a] to-[#0d4d2c] shadow-lg ring-1 ring-amber-300/60" />
        <div className="absolute right-5 top-1/2 -translate-y-1/2 text-right">
          <div className="text-[20px] font-bold tracking-widest text-amber-300">西凤酒 珍藏版</div>
          <div className="mt-1 text-[10px] tracking-[0.3em] text-amber-100/80">国脉凤香 · 荣耀中国</div>
        </div>
      </div>
      <div className="flex">
        <div className="w-[78px] shrink-0 bg-[#f5f5f7] pt-2">
          {["1978红西凤", "红西凤", "酒海陈藏"].map((c) => (
            <button key={c} onClick={() => setCategory(c)} className={`block w-full px-2 py-4 text-center text-[13px] leading-5 ${category === c ? "bg-white font-semibold text-[#e8423b]" : "text-neutral-700"}`}>{c}</button>
          ))}
        </div>
        <div className="flex-1 space-y-2 bg-white p-2 pb-16">
          {shown.map((p) => (
            <div key={p.id} className="flex gap-2.5 rounded-lg border border-neutral-100 p-2.5">
              <Bottle tone={p.tone} label={p.id === "p1952" ? "1952" : p.id === "p1978" ? "1978" : "品鉴"} />
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-medium leading-5 text-neutral-900">{p.name}</div>
                <div className="mt-0.5 text-[11px] text-neutral-400">规格：{p.spec}</div>
                {p.quota && <span className="mt-1 inline-block rounded bg-red-50 px-1.5 py-0.5 text-[10px] text-[#d8322b]">配额产品</span>}
                <div className="mt-1.5 flex items-center justify-between">
                  <span className="text-[15px] font-semibold text-[#e8423b]">¥{p.price.toFixed(2)}</span>
                  <span className="flex items-center gap-1.5">
                    <button onClick={() => onBuy(p)} className="rounded-full border border-[#e8423b] px-2.5 py-0.5 text-[12px] text-[#e8423b] active:bg-red-50">立即购买</button>
                    <button onClick={() => onAddCart(p)} className="text-[#e8423b] active:opacity-60" aria-label="加入购物车"><ShoppingCart size={18} /></button>
                  </span>
                </div>
              </div>
            </div>
          ))}
          {!shown.length && <div className="pt-16 text-center text-[12px] text-neutral-400">未找到相关商品</div>}
        </div>
      </div>
      <div className="pointer-events-none sticky bottom-3 flex justify-end pr-3">
        <button onClick={onOpenCart} aria-label="购物车" className="pointer-events-auto relative flex h-12 w-12 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-400 shadow-md active:scale-95">
          <ShoppingCart size={20} />
          {cartCount > 0 && <span className="absolute -right-0.5 -top-0.5 rounded-full bg-[#e8423b] px-1.5 text-[10px] leading-4 text-white">{cartCount}</span>}
        </button>
      </div>
    </div>
  );
}

/* ---------- 购物车 ---------- */
function RoundStepper({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center gap-3">
      <button onClick={() => onChange(Math.max(1, value - 1))} disabled={value <= 1} className="flex h-6 w-6 items-center justify-center rounded-full border border-neutral-300 text-neutral-400 disabled:opacity-50" aria-label="减少"><Minus size={13} /></button>
      <span className="w-6 text-center text-[14px] text-neutral-900">{value}</span>
      <button onClick={() => onChange(value + 1)} className="flex h-6 w-6 items-center justify-center rounded-full text-white" style={{ background: RED }} aria-label="增加"><Plus size={13} /></button>
    </div>
  );
}

function Check({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-pressed={on} className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${on ? "border-[#e8423b] bg-[#e8423b] text-white" : "border-neutral-300 bg-white"}`}>
      {on && <svg viewBox="0 0 12 12" className="h-3 w-3"><path d="M2.5 6.2 5 8.5l4.5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>}
    </button>
  );
}

function CartScreen({ cart, setCart, onCheckout, toast }: { cart: CartLine[]; setCart: (c: CartLine[]) => void; onCheckout: () => void; toast: (m: string) => void }) {
  const allOn = cart.length > 0 && cart.every((l) => l.checked);
  const checked = cart.filter((l) => l.checked);
  const total = checked.reduce((s, l) => s + productOf(l.id).price * l.qty, 0);
  return (
    <>
      <div className="flex-1 overflow-y-auto bg-[#f5f5f7] pt-2">
        {cart.length ? (
          <div className="bg-white">
            <div className="flex items-center gap-2.5 border-b border-neutral-100 px-3 py-3 text-[14px] text-neutral-900">
              <Check on={allOn} onClick={() => setCart(cart.map((l) => ({ ...l, checked: !allOn })))} />上海西凤酒营销管理有限公司
            </div>
            {cart.map((l) => {
              const p = productOf(l.id);
              return (
                <div key={l.id} className="border-b border-neutral-50 px-3 py-3 last:border-0">
                  <div className="flex gap-2.5">
                    <Check on={l.checked} onClick={() => setCart(cart.map((x) => (x.id === l.id ? { ...x, checked: !x.checked } : x)))} />
                    <div className="flex-1 text-[13px]">
                      <div className="text-[#e8423b]">{p.name}</div>
                      <div className="mt-0.5 text-[#e8423b]">销售渠道：流通</div>
                      {p.quota && <span className="mt-1 inline-block rounded bg-red-50 px-1.5 py-0.5 text-[10px] text-[#d8322b]">配额产品 · 结算时自动拆分</span>}
                      <div className="mt-1 flex items-center justify-between">
                        <span className="text-[15px] font-semibold text-[#e8423b]">{money(p.price)}</span>
                        <RoundStepper value={l.qty} onChange={(n) => setCart(cart.map((x) => (x.id === l.id ? { ...x, qty: n } : x)))} />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-[12px] text-neutral-500">
                        <button onClick={() => setCart(cart.filter((x) => x.id !== l.id))} className="text-neutral-400">删除</button>
                        <span>合计：<b className="text-[15px] text-neutral-900">{money(p.price * l.qty)}</b></span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : <div className="pt-28 text-center text-[13px] text-neutral-400">购物车空空如也，去商城逛逛吧</div>}
      </div>
      <div className="shrink-0 border-t border-neutral-100 bg-white px-4 pb-5 pt-2.5">
        {checked.length > 0 && <div className="mb-2 text-right text-[12px] text-neutral-500">已选 {checked.length} 类，合计 <b className="text-[14px] text-[#e8423b]">{money(total)}</b></div>}
        <button onClick={() => (checked.length ? onCheckout() : toast("请先勾选商品"))} className="h-11 w-full rounded-full text-[15px] text-white" style={{ background: RED }}>去下单</button>
      </div>
    </>
  );
}

/* ---------- 订单结算 ---------- */
type LineKind = "配额内" | "超配额";
const KIND_TAG: Record<LineKind, string> = { 配额内: "bg-blue-50 text-blue-600", 超配额: "bg-orange-50 text-orange-600" };

/** 商品色块：配额内为品牌红，超配额为橙色，便于区分拆分行。 */
function SplitTile({ product, kind, small }: { product: Product; kind?: LineKind; small?: boolean }) {
  const tone = kind === "超配额" ? "from-[#ff8a0d] to-[#d9600a]" : "from-[#d4142e] to-[#8f0e20]";
  const label = product.id === "p1952" ? "1952" : product.id === "p1978" ? "1978" : "品鉴";
  return <div className={`flex ${small ? "h-10 w-10 rounded-lg text-[10px]" : "h-14 w-14 rounded-xl text-[12px]"} shrink-0 items-center justify-center bg-gradient-to-br ${tone} font-bold tracking-wide text-white shadow-sm`}>{label}</div>;
}

function BoxStepper({ value, onChange, onMinus, onPlus, invalid }: { value: number; onChange: (n: number) => void; onMinus?: () => void; onPlus?: () => void; invalid?: boolean }) {
  return (
    <div className="flex items-center">
      <button onClick={() => (onMinus ? onMinus() : onChange(Math.max(1, value - 1)))} className="flex h-7 w-7 items-center justify-center text-white" style={{ background: RED }} aria-label="减少数量"><Minus size={14} /></button>
      <input value={value || ""} placeholder="请输入" onChange={(e) => onChange(Math.max(1, Math.floor(Number(e.target.value) || 1)))} inputMode="numeric" aria-label="下单数量" className={`h-7 w-12 border-y text-center text-[13px] outline-none placeholder:text-[10px] ${invalid ? "border-[#e8423b] bg-red-50 placeholder:text-[#e8423b]" : "border-neutral-200"}`} />
      <button onClick={() => (onPlus ? onPlus() : onChange(value + 1))} className="flex h-7 w-7 items-center justify-center text-white" style={{ background: RED }} aria-label="增加数量"><Plus size={14} /></button>
    </div>
  );
}

function RegulationModal({ onAgree, onReject }: { onAgree: () => void; onReject: () => void }) {
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/55 px-7">
      <div className="w-full rounded-2xl bg-white px-5 pb-5 pt-5">
        <div className="text-center text-[18px] font-bold text-neutral-900">提示</div>
        <p className="mt-3 text-[13px] leading-6 text-neutral-700">为了进一步规范西凤酒市场销售行为，建立良好的西凤酒销售秩序和环境，保障企业和经销商的正当权益，维护西凤品牌形象和西凤企业声誉，特制定以下规定。请知晓</p>
        <p className="mt-3 text-[12px] leading-5 text-neutral-600">请您仔细阅读完整版<span className="text-[#e8423b]">《市场活动督查管理制度》</span>和<span className="text-[#e8423b]">《西凤酒市场管理规定》</span></p>
        <div className="mt-5 flex gap-3">
          <button onClick={onAgree} className="h-9 flex-1 rounded-lg border border-[#e8423b] text-[14px] text-[#e8423b]">同意并继续</button>
          <button onClick={onReject} className="h-9 flex-1 rounded-lg border border-neutral-300 text-[14px] text-neutral-700">不同意</button>
        </div>
      </div>
    </div>
  );
}

function CheckoutScreen({ initial, pool, draft, onSubmit, onSave, onReject, onEmpty, toast }: {
  initial: CheckoutLine[]; pool: QuotaPool; draft?: Draft; onSubmit: (o: NewOrder) => void; onSave: (o: NewOrder, d: Draft) => void;
  onReject: () => void; onEmpty: () => void; toast: (m: string) => void;
}) {
  const [lines, setLines] = useState<CheckoutLine[]>(draft ? draft.lines : initial);
  const [agreed, setAgreed] = useState(false);
  const [invoice, setInvoice] = useState<"普通" | "专用">(draft?.invoice ?? "专用");
  // 暂存单再次编辑：若暂存时的配额快照与当前配额池不一致，之前的拆单失效，需提示并重新输入
  const quotaChanged = !!draft && draft.quotaSnapshot !== pool.usable && draft.lines.some((l) => productOf(l.id).quota);
  const [changeNotice, setChangeNotice] = useState(quotaChanged);
  const calc = (l: CheckoutLine) => {
    const p = productOf(l.id);
    const inside = p.quota ? Math.min(l.qty, pool.usable) : l.qty;
    const outside = p.quota ? Math.max(0, l.qty - pool.usable) : 0;
    return { p, inside, outside, total: inside * p.price + outside * QUOTA_OUT_PRICE };
  };
  const rows = lines.map(calc);
  const amount = rows.reduce((s, r) => s + r.total, 0);
  const qty = lines.reduce((s, l) => s + l.qty, 0);
  const quota = rows.reduce((s, r) => s + (r.p.quota ? r.inside : 0), 0);
  const setQty = (id: string, n: number) => setLines(lines.map((l) => (l.id === id ? { ...l, qty: n } : l)));
  const remove = (id: string) => { const next = lines.filter((l) => l.id !== id); if (!next.length) onEmpty(); else setLines(next); };
  const missing = lines.some((l) => l.qty === 0);
  const confirmChange = () => {
    setLines(lines.map((l) => (productOf(l.id).quota ? { ...l, qty: 0 } : l)));
    setChangeNotice(false);
  };
  const buildOrder = (): NewOrder => ({
    amount, quantity: qty, quota, invoice: `增值税${invoice}发票`,
    product: lines.length > 1 ? `${rows[0].p.name}等${lines.length}类` : rows[0].p.name,
    lines: rows.flatMap(({ p, inside, outside }): OrderLine[] => p.quota
      ? [{ id: p.id, qty: inside, price: p.price, kind: "配额内" }, ...(outside > 0 ? [{ id: p.id, qty: outside, price: QUOTA_OUT_PRICE, kind: "超配额" as const }] : [])]
      : [{ id: p.id, qty: inside, price: p.price }]),
  });
  return (
    <>
      <div className="flex-1 overflow-y-auto bg-[#f5f5f7]">
        <div className="flex items-center gap-3 bg-white px-4 py-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-red-50 text-[#e8423b]"><MapPin size={16} /></span>
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-semibold text-neutral-900">张经理　156****9999</div>
            <div className="mt-0.5 truncate text-[11px] text-neutral-500">任丘市西环路办事处肖楼村</div>
          </div>
          <ChevronDown size={16} className="text-neutral-400" />
        </div>
        <div className="mt-2 bg-white px-4 py-3">
          <div className="flex gap-5 text-[13px]">
            {(["普通", "专用"] as const).map((k) => (
              <label key={k} className="flex cursor-pointer items-center gap-1.5"><Check on={invoice === k} onClick={() => setInvoice(k)} />增值税{k}发票</label>
            ))}
          </div>
          <div className="mt-2.5 flex h-9 items-center justify-between rounded bg-neutral-50 px-3 text-[12px] text-neutral-400">流通<ChevronDown size={14} /></div>
        </div>
        <div className="mt-2 bg-white">
          {(() => {
            let no = 0;
            return rows.map(({ p, inside, outside }) => {
              // 配额产品按可用配额拆成两行，样式与普通商品一致，仅多一个标识
              const items: { kind?: LineKind; qty: number; price: number }[] = p.quota
                ? [{ kind: "配额内", qty: inside, price: p.price }, ...(outside > 0 ? [{ kind: "超配额" as const, qty: outside, price: QUOTA_OUT_PRICE }] : [])]
                : [{ qty: inside, price: p.price }];
              return (
                <div key={p.id} className="border-b border-neutral-100 last:border-0">
                  {items.map((it) => {
                    no += 1;
                    const readonly = it.kind === "超配额";
                    return (
                      <div key={it.kind ?? "normal"} className="flex gap-2.5 border-b border-neutral-50 px-3 py-3 last:border-0">
                        <div className="flex w-[74px] shrink-0 flex-col items-center gap-2">
                          <div className="flex items-center gap-1.5"><span className="text-[12px] text-neutral-500">{no}</span><Bottle tone={p.tone} size="sm" /></div>
                        </div>
                        <div className="min-w-0 flex-1 text-[12px] text-neutral-600">
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-[13px] text-neutral-900">
                              {it.kind && <span className={`mr-1.5 inline-block rounded-full px-1.5 py-px align-[1px] text-[10px] font-medium ${KIND_TAG[it.kind]}`}>{it.kind}</span>}
                              {p.name}
                            </span>
                            <button onClick={() => (readonly ? setQty(p.id, inside) : remove(p.id))} className="shrink-0 text-amber-500" aria-label="删除商品"><Trash2 size={16} /></button>
                          </div>
                          <div className="mt-1 leading-5">销售渠道：流通<br />规格：{p.spec}<br />单位：盒</div>
                          <div className="mt-1 flex items-center gap-2">是否使用渠道折扣池：<span className="flex items-center gap-1 text-neutral-800">否<ChevronDown size={13} /></span></div>
                          <div className="mt-2 flex items-end justify-between">
                            <div className="leading-5">单价：{money(it.price)}<br />总价：<span className="text-neutral-900">{money(it.price * it.qty)}</span></div>
                            {readonly ? (
                              <span className="flex h-7 w-[104px] items-center justify-center rounded border border-neutral-200 bg-neutral-50 text-[13px] text-neutral-500" title="超配额数量由系统自动拆分，不可编辑">{it.qty}</span>
                            ) : p.quota ? (
                              <BoxStepper value={inside} invalid={inside === 0} onChange={(n) => setQty(p.id, n)} onMinus={() => (inside > 1 ? setQty(p.id, inside - 1) : inside === 0 ? undefined : remove(p.id))} onPlus={() => setQty(p.id, inside + outside + 1)} />
                            ) : (
                              <BoxStepper value={inside} onChange={(n) => setQty(p.id, n)} />
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {p.quota && inside === 0 ? (
                    <div className="mx-3 mb-3 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-[12px] leading-5 text-[#d8322b]">
                      配额池额度已变化，请重新输入下单数量<span className="ml-1 text-[10px] text-red-400">（可用配额 {pool.available} 盒）</span>
                    </div>
                  ) : p.quota && (
                    <div className="mx-3 mb-3 rounded-lg bg-[#fffaf8] px-3 py-2 text-[12px] leading-5 text-neutral-600">
                      {quotaSplitText(p, inside, outside)}
                      <span className="ml-1 text-[10px] text-neutral-400">（可用配额 {pool.available} 盒）</span>
                    </div>
                  )}
                </div>
              );
            });
          })()}
        </div>
        <div className="mt-2 bg-white px-4 py-3">
          <div className="text-[13px] text-neutral-400">备注</div>
          <textarea placeholder="输入备注信息" className="mt-2 h-20 w-full resize-none rounded-lg border border-neutral-200 p-2 text-[12px] outline-none" />
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2 border-t border-neutral-100 bg-white px-3 pb-5 pt-2.5">
        <div className="min-w-0 flex-1 leading-4">
          <div className="text-[10px] text-neutral-400">共{lines.length}类商品，数量合计{qty}件</div>
          <div className="text-[10px] text-neutral-400">渠道折扣池抵扣金额：0{quota > 0 ? `　配额占用：${quota}盒` : ""}</div>
          <div className="mt-0.5 text-[12px]">应付合计：<span className="text-[15px] font-semibold text-[#e8423b]">{money(amount)}</span></div>
        </div>
        <div className="flex overflow-hidden rounded">
          <button onClick={() => (missing ? toast("请先重新输入下单数量") : onSave(buildOrder(), { lines, invoice, quotaSnapshot: pool.usable }))} className="h-10 bg-amber-500 px-3.5 text-[14px] text-white">暂存</button>
          <button onClick={() => (missing ? toast("请先重新输入下单数量") : onSubmit(buildOrder()))} className="h-10 px-3.5 text-[14px] text-white" style={{ background: RED }}>提交</button>
        </div>
      </div>
      {!agreed && <RegulationModal onAgree={() => setAgreed(true)} onReject={onReject} />}
      {agreed && changeNotice && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/55 px-8">
          <div className="w-full rounded-2xl bg-white px-5 pb-5 pt-5 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-amber-50 text-amber-500"><ShieldCheck size={22} /></div>
            <div className="mt-3 text-[17px] font-bold text-neutral-900">提示</div>
            <p className="mt-2 text-[13px] leading-6 text-neutral-600">配额池额度发生变化，请重新输入下单数量</p>
            <div className="mt-3 rounded-lg bg-neutral-50 px-3 py-2 text-[11px] leading-5 text-neutral-500">
              暂存时可拆入配额 <b className="text-neutral-800">{draft?.quotaSnapshot} 盒</b> → 当前 <b className="text-[#d8322b]">{pool.usable} 盒</b>
            </div>
            <button onClick={confirmChange} className="mt-4 h-10 w-full rounded-full text-[14px] text-white" style={{ background: RED }}>我知道了，重新输入</button>
          </div>
        </div>
      )}
    </>
  );
}

function quotaSplitText(p: Product, inside: number, outside: number) {
  return <>
    {outside > 0 && <span className="font-medium text-neutral-800">{inside + outside} 盒将拆为：</span>}
    <span className="font-semibold text-[#d8322b]">配额内 {inside} 盒 × ¥{p.price}</span>
    {outside > 0 && <><span className="mx-1 text-neutral-300">+</span><span className="font-semibold text-amber-600">超配额 {outside} 盒 × ¥{QUOTA_OUT_PRICE}</span></>}
  </>;
}

/* ---------- 分利 ---------- */
function ProfitScreen({ toast }: { toast: (m: string) => void }) {
  const tasks: [string, string][] = [["入库扫码", "from-[#f39a7f] to-[#e8603f]"], ["出库扫码", "from-[#f39a7f] to-[#e8603f]"], ["我的协议", "from-[#5fd3c4] to-[#1aa597]"], ["资源发放", "from-[#f8c46b] to-[#ee9a2b]"], ["团购客户管理", "from-[#f8c46b] to-[#ee9a2b]"], ["消费者扫码活动", "from-[#5fd3c4] to-[#1aa597]"], ["动销提现进度查询", "from-[#5fd3c4] to-[#1aa597]"], ["库存统计", "from-[#f8c46b] to-[#ee9a2b]"], ["品鉴酒收货", "from-[#f39a7f] to-[#e8603f]"]];
  const [range, setRange] = useState<"季度" | "年度">("年度");
  return (
    <div className="flex-1 overflow-y-auto bg-[#e8423b]">
      <div className="px-4 pb-8 pt-1 text-white">
        <div className="mx-auto w-fit rounded-full bg-white/15 px-4 py-1.5 text-[13px]">任丘市华岐酒类有限公司</div>
        <div className="mt-4 flex items-center justify-between text-[13px]">
          <div>
            <div>扫码数据统计</div>
            <div className="mt-1.5 flex overflow-hidden rounded bg-white/15">
              {(["季度", "年度"] as const).map((r) => <button key={r} onClick={() => setRange(r)} className={`px-3 py-1 ${range === r ? "bg-white text-[#2563eb]" : "text-white"}`}>{r}</button>)}
            </div>
          </div>
          <div className="text-right"><div>扫码记录 ›</div><div className="mt-1.5 rounded bg-white px-3 py-1 text-left text-neutral-800">全部</div></div>
        </div>
        <div className="mt-4 text-center text-[44px] font-light leading-none">{range === "年度" ? 29 : 8}</div>
        <div className="mt-2 text-center text-[12px] text-white/90">合规扫码出库数</div>
      </div>
      <div className="rounded-t-[22px] bg-white px-3 pb-6 pt-4">
        <div className="mb-3 text-center text-[15px] font-semibold text-neutral-800">· 日常任务 ·</div>
        <div className="grid grid-cols-3 gap-y-4 rounded-xl p-2 shadow-[0_1px_6px_rgba(0,0,0,0.05)]">
          {tasks.map(([label, tone]) => (
            <button key={label} onClick={() => toast(`「${label}」为示意入口`)} className="flex flex-col items-center gap-1.5">
              <span className={`flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br ${tone} text-white shadow`}><ScanLine size={19} /></span>
              <span className="w-16 text-center text-[11px] leading-4 text-neutral-700">{label}</span>
            </button>
          ))}
        </div>
        <div className="my-3 text-center text-[15px] font-semibold text-neutral-800">· 收益管理 ·</div>
        <div className="grid grid-cols-2 rounded-xl py-4 text-center shadow-[0_1px_6px_rgba(0,0,0,0.05)]">
          <div><div className="text-[19px] font-semibold text-[#2563eb]">14010.00</div><div className="text-[11px] text-neutral-500">开票费用</div></div>
          <div><div className="text-[19px] font-semibold text-[#2563eb]">5520.00</div><div className="text-[11px] text-neutral-500">不开票费用</div></div>
        </div>
      </div>
    </div>
  );
}

/* ---------- 订单 ---------- */
const ORDER_STATUS_STYLE: Record<string, string> = { 暂存: "bg-sky-50 text-sky-600", 待审批: "bg-amber-50 text-amber-600", 已完成: "bg-emerald-50 text-emerald-600" };

function QuotaBadge() {
  return <span className="inline-flex items-center gap-0.5 rounded-full bg-gradient-to-r from-[#e8423b] to-[#ff7a45] px-2 py-0.5 text-[10px] font-medium text-white"><ShieldCheck size={10} />配额</span>;
}

function OrdersScreen({ orders, onOpen }: { orders: Order[]; onOpen: (o: Order) => void }) {
  const [keyword, setKeyword] = useState("");
  const [filter, setFilter] = useState<"全部" | "配额订单" | "普通订单">("全部");
  const shown = orders.filter((o) => o.code.includes(keyword.trim()) && (filter === "全部" || (filter === "配额订单" ? o.quota > 0 : o.quota === 0)));
  return (
    <div className="flex-1 overflow-y-auto bg-[#f5f5f7]">
      <div className="sticky top-0 z-10 bg-white px-3 pt-2.5">
        <div className="flex items-center gap-3">
          <label className="flex h-9 flex-1 items-center gap-2 rounded-full bg-neutral-100 px-4 text-neutral-400">
            <Search size={15} />
            <input value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="订单编号" className="min-w-0 flex-1 bg-transparent text-[13px] text-neutral-900 outline-none" />
          </label>
          <CalendarDays size={19} className="text-neutral-600" />
        </div>
        <div className="mt-1 grid grid-cols-3">
          {(["全部", "配额订单", "普通订单"] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={`relative py-2.5 text-[13px] ${filter === f ? "font-semibold text-[#e8423b]" : "text-neutral-500"}`}>
              {f}{filter === f && <span className="absolute bottom-0 left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full bg-[#e8423b]" />}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-3 p-3">
        {shown.map((o) => {
          const isQuota = o.quota > 0;
          return (
            <article key={o.code} onClick={() => onOpen(o)} className={`cursor-pointer overflow-hidden rounded-2xl bg-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] active:bg-neutral-50 ${isQuota ? "ring-1 ring-red-100" : ""}`}>
              <div className={`flex items-center justify-between gap-2 px-3.5 py-2.5 ${isQuota ? "bg-gradient-to-r from-[#fff3f0] to-white" : "border-b border-neutral-100"}`}>
                <span className="min-w-0 truncate text-[13px] text-neutral-900">订单：<span className="font-mono font-medium">{o.code}</span></span>
                {isQuota && <span className="shrink-0"><QuotaBadge /></span>}
              </div>
              <dl className="space-y-2.5 px-3.5 py-3 text-[12px]">
                {([
                  ["下单时间", <span className="text-neutral-700">{o.time}</span>],
                  ...(isQuota ? [["配额占用量", <b className="text-[#d8322b]">{o.quota} 盒{o.draft && <span className="ml-1 text-[10px] font-normal text-neutral-400">（暂存未占用）</span>}</b>]] : []),
                  ["订单金额", <b className="text-neutral-900">{money(o.amount)}</b>],
                  ["实际支付", <b className="text-[#d8322b]">{money(o.amount)}</b>],
                  ["收货地址", <span className="text-neutral-700">任丘市西环路办事处肖楼村 联系电话：15699919999</span>],
                  ["订单状态", <span className={`rounded-full px-2 py-0.5 text-[10px] ${ORDER_STATUS_STYLE[o.status] ?? "bg-neutral-100 text-neutral-500"}`}>{o.status}</span>],
                ] as [string, React.ReactNode][]).map(([k, v]) => (
                  <div key={k} className="flex items-start justify-between gap-4">
                    <dt className="shrink-0 text-neutral-400">{k}</dt>
                    <dd className="text-right">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="flex justify-end border-t border-dashed border-neutral-100 px-3.5 py-2.5">
                <button onClick={(e) => { e.stopPropagation(); onOpen(o); }} className={`rounded-full border px-3 py-1 text-[11px] ${o.draft ? "border-[#e8423b] text-[#e8423b]" : "border-neutral-300 text-neutral-600"}`}>{o.draft ? "继续编辑" : "订单详情"}</button>
              </div>
            </article>
          );
        })}
        {!shown.length && <div className="pt-20 text-center text-[13px] text-neutral-400">未找到相关订单</div>}
      </div>
    </div>
  );
}

/* ---------- 订单详情 ---------- */
function ProductLine({ id, qty, price, kind, extra }: { id: string; qty: number; price: number; kind?: LineKind; extra?: React.ReactNode }) {
  const p = productOf(id);
  return (
    <div className="flex gap-3 border-b border-neutral-100 py-3 last:border-0">
      <SplitTile product={p} kind={kind} />
      <div className="min-w-0 flex-1 text-[11px] text-neutral-400">
        <div className="flex items-start justify-between gap-2">
          <div className="text-[13px] font-semibold leading-5 text-neutral-900">{p.id === "p1952" ? "52度红西凤酒（公元壹玖伍贰）" : p.name}</div>
          <div className="shrink-0 text-right">
            <div className="text-[14px] font-bold text-[#d8322b]">{money(price * qty)}</div>
            <div className="text-[12px] text-neutral-400">× {qty}</div>
          </div>
        </div>
        <div className="mt-0.5">{p.spec} · 盒</div>
        {extra}
        <div className="mt-1 flex items-center gap-1.5">
          {kind && <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${KIND_TAG[kind]}`}>{kind}</span>}
          <span>单价 {money(price)}</span>
        </div>
      </div>
    </div>
  );
}

function OrderDetailScreen({ o }: { o: Order }) {
  const row = (k: string, v: React.ReactNode) => <div key={k} className="flex justify-between gap-3 border-b border-neutral-100 py-2.5 text-[12px] last:border-0"><span className="shrink-0 text-neutral-400">{k}</span><span className="text-right font-medium text-neutral-800">{v}</span></div>;
  const inside = o.lines.filter((l) => l.kind === "配额内").reduce((s, l) => s + l.qty * l.price, 0);
  const outside = o.lines.filter((l) => l.kind === "超配额").reduce((s, l) => s + l.qty * l.price, 0);
  const total = o.lines.reduce((s, l) => s + l.qty * l.price, 0);
  const statusCls = ORDER_STATUS_STYLE[o.status] ?? "bg-neutral-100 text-neutral-500";
  return (
    <div className="flex-1 space-y-3 overflow-y-auto bg-[#f5f5f7] p-3">
      <section className="rounded-xl bg-white px-3.5 py-3">
        <div className="mb-1 flex items-center justify-between">
          <span className="flex items-center gap-2 text-[13px] font-semibold text-neutral-900"><FileText size={15} className="text-[#e8423b]" />订单信息</span>
          <span className="flex items-center gap-1.5">{o.quota > 0 && <QuotaBadge />}<span className={`rounded-full px-2 py-0.5 text-[10px] ${statusCls}`}>{o.status}</span></span>
        </div>
        {row("订单编号", <span className="font-mono">{o.code}</span>)}{row("下单时间", o.time)}{row("发票类型", o.invoice)}
        {row("收货人", "赵海荣 15699919999")}{row("收货地址", "陕西省渭南市富平县庄里镇煜轩商贸")}
      </section>
      <section className="rounded-xl bg-white px-3.5 pt-3">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-[13px] font-semibold text-neutral-900"><Wine size={15} className="text-[#e8423b]" />商品信息</span>
          {o.quota > 0 && <span className="text-[10px] text-neutral-400">已按可用配额自动拆分</span>}
        </div>
        {o.lines.map((l, i) => <ProductLine key={i} {...l} />)}
        <div className="border-t border-neutral-100 py-3 text-[12px]">
          <div className="flex items-center justify-between">
            <span className="text-neutral-400">订单总金额</span>
            <b className="text-[17px] text-[#d8322b]">{money(total)}</b>
          </div>
          {o.quota > 0 && (
            <div className="mt-2 flex items-center justify-between">
              <span className="text-neutral-400">其中配额内 / 外</span>
              <b className="text-neutral-900">¥{inside.toLocaleString("zh-CN")} / ¥{outside.toLocaleString("zh-CN")}</b>
            </div>
          )}
        </div>
      </section>
      {o.quota > 0 && (
        <div className="flex gap-2 rounded-xl border border-red-100 bg-[#fff7f2] px-3.5 py-3 text-[11px] leading-5 text-neutral-600">
          <ShieldCheck size={15} className="mt-0.5 shrink-0 text-[#e8423b]" />
          <span>本单已占用配额 <b className="text-[#d8322b]">{o.quota} 盒</b>。若审批驳回，占用将自动返还；审批通过后如需退回，请联系业务人员在后台「配额池 → 调整配额」处理。</span>
        </div>
      )}
    </div>
  );
}

/* ---------- 服务中心 ---------- */
type IconT = React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
function IconCell({ label, icon: Icon, onClick, hot }: { label: string; icon: IconT; onClick: () => void; hot?: boolean }) {
  return (
    <button onClick={onClick} className="relative flex flex-col items-center gap-1.5 py-2 active:opacity-60">
      <Icon size={28} strokeWidth={2.2} className="text-[#ec4b42] drop-shadow-[0_2px_3px_rgba(236,75,66,0.25)]" />
      <span className="text-[12px] text-neutral-700">{label}</span>
      {hot && <span className="absolute right-2 top-0.5 rounded-full bg-[#ec4b42] px-1 text-[9px] leading-[14px] text-white">新</span>}
    </button>
  );
}

function ServiceScreen({ onOpen, toast }: { onOpen: (key: "orders" | "contracts" | "address") => void; toast: (m: string) => void }) {
  const tip = (l: string) => () => toast(`「${l}」为示意入口`);
  const sections: { title: string; items: [string, IconT][] }[] = [
    { title: "系统设置", items: [["公告通知", Megaphone], ["设置", Settings], ["意见反馈", MessageSquareMore], ["地址管理", MapPinned]] },
    { title: "费用中心", items: [["活动信息", Flag], ["渠道费用", BadgeJapaneseYen], ["核报信息", ReceiptText], ["费用预算", Wallet]] },
    { title: "账款中心", items: [["资金池明细", Coins], ["账户情况", Wallet], ["客户调账", ReceiptText], ["客户汇款", BadgeJapaneseYen], ["发票信息", ReceiptText], ["奖励兑付", Gift]] },
  ];
  return (
    <div className="flex-1 space-y-3 overflow-y-auto bg-gradient-to-b from-[#e5544b] via-[#f3b3ad] via-40% to-[#f5f5f7] to-60% px-3 pb-4 pt-2">
      <div className="rounded-xl bg-white px-3 pt-3">
        <div className="text-[13px] font-semibold text-neutral-900">我的账户：任丘市华岐酒类有限公司</div>
        <div className="grid grid-cols-4 py-2">
          <IconCell label="我的订单" icon={ClipboardList} onClick={() => onOpen("orders")} />
          <IconCell label="发货详情" icon={Truck} onClick={tip("发货详情")} />
          <IconCell label="要货计划" icon={ListChecks} onClick={tip("要货计划")} />
          <IconCell label="合同" icon={FileSignature} hot onClick={() => onOpen("contracts")} />
        </div>
      </div>
      {sections.map((s) => (
        <div key={s.title} className="rounded-xl bg-white px-3 pt-3">
          <div className="text-[13px] font-semibold text-neutral-900">{s.title}</div>
          <div className="grid grid-cols-4 gap-y-1 py-2">{s.items.map(([l, I]) => <IconCell key={l} label={l} icon={I} hot={l === "地址管理"} onClick={l === "地址管理" ? () => onOpen("address") : tip(l)} />)}</div>
        </div>
      ))}
    </div>
  );
}

/* ---------- 合同 ---------- */
function ContractsScreen({ onOpen }: { onOpen: (c: Contract) => void }) {
  const [tab, setTab] = useState<"全部" | "待生效" | "生效" | "失效">("全部");
  const [keyword, setKeyword] = useState("");
  const shown = useMemo(() => CONTRACTS.filter((c) => {
    const ok = tab === "全部" || (tab === "待生效" && c.status === "待生效") || (tab === "生效" && c.status === "生效中") || (tab === "失效" && c.status === "已失效");
    return ok && c.code.includes(keyword.trim());
  }), [tab, keyword]);
  return (
    <>
      <div className="shrink-0 bg-white px-3 pb-0 pt-2.5">
        <label className="flex h-9 items-center gap-2 rounded-full bg-neutral-100 px-4 text-neutral-400">
          <Search size={15} />
          <input value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="搜索合同编号" className="min-w-0 flex-1 bg-transparent text-[13px] text-neutral-900 outline-none" />
        </label>
        <div className="mt-1 grid grid-cols-4">
          {(["全部", "待生效", "生效", "失效"] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`relative py-2.5 text-[13px] ${tab === t ? "font-semibold text-[#e8423b]" : "text-neutral-500"}`}>
              {t}{tab === t && <span className="absolute bottom-0 left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full bg-[#e8423b]" />}
            </button>
          ))}
        </div>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto bg-[#f5f5f7] p-3">
        {shown.map((c) => (
          <div key={c.code} className="rounded-xl bg-white">
            <div className="flex items-center justify-between border-b border-neutral-100 px-3.5 py-2.5">
              <span className="font-mono text-[13px] font-semibold text-neutral-900">{c.code}</span>
              <div className="flex gap-1.5">
                {c.quota && <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] text-[#d8322b]">配额</span>}
                <span className={`rounded-full px-2 py-0.5 text-[10px] ${STATUS_STYLE[c.status]}`}>{c.status}</span>
              </div>
            </div>
            <div className="space-y-2 px-3.5 py-2.5 text-[12px]">
              {([["客户", c.customer], ["合同类型", c.type], ["合同金额", c.amount], ...(c.quota ? [["配额", c.quota]] : []), ["有效期", c.period]] as [string, string][]).map(([k, v]) => (
                <div key={k} className="flex gap-3"><span className="w-14 shrink-0 text-neutral-400">{k}</span><span className={k === "配额" ? "font-medium text-[#d8322b]" : "text-neutral-700"}>{v}</span></div>
              ))}
            </div>
            <div className="flex items-center justify-between border-t border-dashed border-neutral-100 px-3.5 py-2.5">
              <span className="text-[10px] text-neutral-400">创建 {c.created}</span>
              <button onClick={() => onOpen(c)} className="rounded-full border border-[#e8423b] px-3 py-1 text-[11px] text-[#d8322b]">查看详情</button>
            </div>
          </div>
        ))}
        {!shown.length && <div className="pt-20 text-center text-[13px] text-neutral-400">暂无相关合同</div>}
      </div>
    </>
  );
}

function ContractDetailScreen({ c }: { c: Contract }) {
  const row = (k: string, v: string) => <div key={k} className="flex justify-between gap-3 border-b border-neutral-100 py-2.5 text-[12px] last:border-0"><span className="text-neutral-400">{k}</span><span className="text-right font-medium text-neutral-800">{v}</span></div>;
  return (
    <div className="flex-1 space-y-3 overflow-y-auto bg-[#f5f5f7] p-3">
      <section className="rounded-xl bg-white px-3.5 py-3">
        <div className="mb-1 flex items-center gap-2 text-[13px] font-semibold text-neutral-900"><FileText size={15} className="text-[#e8423b]" />基本信息</div>
        {row("客户名称", c.customer)}{row("签订日期", c.created.slice(0, 10))}{row("合同类型", "合同")}{row("公司主体", "西安西凤酒销售有限公司")}
        {row("合同金额", c.amount)}{row("保证金", c.deposit)}{row("有效期", c.period)}{row("合同状态", c.status)}
      </section>
      <section className="rounded-xl bg-white px-3.5 pt-3">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-[13px] font-semibold text-neutral-900"><Wine size={15} className="text-[#e8423b]" />商品信息</span>
          {c.quota && <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] text-[#d8322b]">含配额</span>}
        </div>
        {c.products.map((x) => {
          const p = productOf(x.id);
          return <ProductLine key={x.id} id={x.id} qty={x.qty} price={p.price} extra={p.quota && c.quota ? (
            <div className="mt-1.5 rounded-lg bg-neutral-50 px-2 py-1.5 leading-5">配额产品组 <b className="text-neutral-800">红西凤1952</b>　档级 <b className="text-neutral-800">300 盒</b><br />配额外 ¥735.00</div>
          ) : undefined} />;
        })}
      </section>
      {c.quota && (
        <section className="rounded-xl bg-white px-3.5 py-3">
          <div className="mb-3 flex items-center gap-2 text-[13px] font-semibold text-neutral-900"><ShieldCheck size={15} className="text-[#e8423b]" />配额额度</div>
          <div className="grid grid-cols-3 divide-x divide-neutral-100 rounded-lg bg-neutral-50 py-3 text-center">
            {[["年度额度", "300"], ["已占用", "120"], ["可用", "180"]].map(([k, v]) => <div key={k}><div className="text-[18px] font-semibold text-neutral-900">{v}</div><div className="text-[10px] text-neutral-400">{k}</div></div>)}
          </div>
          <div className="mt-3 rounded-lg bg-[#fff7f2] px-3 py-2.5 text-[11px] leading-5 text-neutral-600">红西凤1952 年度配额 300 盒，按 35% / 25% / 20% / 20% 拆分：第一季度应进 105 盒、第二季度 75 盒、第三季度 60 盒、第四季度应进 60 盒。</div>
        </section>
      )}
    </div>
  );
}

/* ---------- 外壳 ---------- */
export function MiniDealerAppView() {
  return <AnnPage.Provider value="经销商小程序"><MiniDealerApp /></AnnPage.Provider>;
}

function MiniDealerApp() {
  const [tab, setTab] = useState<Tab>("mall");
  const [stack, setStack] = useState<Page[]>([]);
  const [checkoutLines, setCheckoutLines] = useState<CheckoutLine[]>([]);
  const [checkoutKey, setCheckoutKey] = useState(0);
  const [fromCart, setFromCart] = useState(false);
  const [cart, setCart] = useState<CartLine[]>([{ id: "p1978", qty: 2, checked: false }, { id: "p1978t", qty: 1, checked: false }]);
  const [contract, setContract] = useState<Contract>(CONTRACTS[0]);
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [orderView, setOrderView] = useState<Order>(INITIAL_ORDERS[0]);
  const [pool, setPool] = useState<QuotaPool>(INITIAL_QUOTA);
  const [editingDraft, setEditingDraft] = useState<Order>();
  const [toast, setToast] = useState("");
  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(""), 1800); };
  const page = stack[stack.length - 1];
  const push = (p: Page) => setStack((s) => [...s, p]);
  const back = () => setStack((s) => s.slice(0, -1));
  const switchTab = (t: Tab) => { setStack([]); setTab(t); };

  const stamp = () => {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  };
  const newCode = (time: string) => `XSSQ${time.replace(/\D/g, "").slice(0, 8)}${String(Date.now()).slice(-8)}`;
  // 保存或提交：编辑暂存单时替换原单，否则新增
  const upsert = (order: Order) => setOrders((list) => (editingDraft ? [order, ...list.filter((x) => x.code !== editingDraft.code)] : [order, ...list]));
  const afterCheckout = () => {
    if (fromCart) setCart((c) => c.filter((x) => !checkoutLines.some((l) => l.id === x.id)));
    setEditingDraft(undefined);
    switchTab("orders");
  };
  const submitOrder = (o: NewOrder) => {
    const time = stamp();
    upsert({ ...o, code: editingDraft?.code ?? newCode(time), time, status: "待审批" });
    // 提交即占用配额
    if (o.quota > 0) setPool((q) => ({ available: Math.max(0, q.available - o.quota), usable: Math.max(0, q.usable - o.quota) }));
    afterCheckout();
    flash(o.quota > 0 ? `订单已提交，占用配额 ${o.quota} 盒` : "订单已提交");
  };
  const saveDraft = (o: NewOrder, draft: Draft) => {
    const time = stamp();
    upsert({ ...o, code: editingDraft?.code ?? newCode(time), time, status: "暂存", draft });
    afterCheckout();
    flash("已暂存，暂存不占用配额");
  };

  const openCheckout = (lines: CheckoutLine[], viaCart: boolean, draftOrder?: Order) => {
    setEditingDraft(draftOrder);
    setCheckoutLines(lines);
    setFromCart(viaCart);
    setCheckoutKey((k) => k + 1);
    push("checkout");
  };
  const addCart = (p: Product) => {
    setCart((c) => (c.some((x) => x.id === p.id) ? c.map((x) => (x.id === p.id ? { ...x, qty: x.qty + 1 } : x)) : [...c, { id: p.id, qty: p.quota ? 150 : 1, checked: false }]));
    flash("已加入购物车");
  };

  const title = page === "cart" ? "购物车" : page === "checkout" ? "订单结算" : page === "order-detail" ? "订单详情" : page === "contracts" ? "合同列表" : page === "contract-detail" ? "合同详情"
    : tab === "mall" ? "商城" : tab === "profit" ? "首页" : tab === "orders" ? "订单列表" : "服务中心";

  return (
    <main className="flex flex-1 items-center justify-center overflow-auto bg-[radial-gradient(ellipse_at_top,#f4ece6,#e9e4df)] p-8">
      <div className="flex items-start gap-10">
        <div className="relative h-[780px] w-[375px] shrink-0 overflow-hidden rounded-[46px] border-[10px] border-neutral-900 bg-[#f5f5f7] shadow-[0_30px_80px_-20px_rgba(60,20,10,0.45)]">
          <div className="absolute left-1/2 top-2 z-30 h-6 w-28 -translate-x-1/2 rounded-full bg-neutral-900" />
          {page === "address" ? <MiniAddressModule onExit={back} /> : <div className="flex h-full flex-col">
            <div className="shrink-0 bg-[#e8423b]">
              <StatusBar />
              <NavBar title={title} onBack={page ? back : undefined} />
            </div>
            {page === "cart" ? (
              <CartScreen cart={cart} setCart={setCart} toast={flash} onCheckout={() => openCheckout(cart.filter((l) => l.checked).map(({ id, qty }) => ({ id, qty })), true)} />
            ) : page === "checkout" ? (
              <CheckoutScreen key={checkoutKey} initial={checkoutLines} pool={pool} draft={editingDraft?.draft} toast={flash} onSubmit={submitOrder} onSave={saveDraft} onReject={back} onEmpty={back} />
            ) : page === "contracts" ? (
              <ContractsScreen onOpen={(c) => { setContract(c); push("contract-detail"); }} />
            ) : page === "order-detail" ? (
              <OrderDetailScreen o={orderView} />
            ) : page === "contract-detail" ? (
              <ContractDetailScreen c={contract} />
            ) : tab === "mall" ? (
              <MallScreen cartCount={cart.length} onBuy={(p) => openCheckout([{ id: p.id, qty: p.quota ? 150 : 1 }], false)} onAddCart={addCart} onOpenCart={() => push("cart")} />
            ) : tab === "profit" ? (
              <ProfitScreen toast={flash} />
            ) : tab === "orders" ? (
              <OrdersScreen orders={orders} onOpen={(o) => (o.draft ? openCheckout(o.draft.lines, false, o) : (setOrderView(o), push("order-detail")))} />
            ) : (
              <ServiceScreen toast={flash} onOpen={(k) => (k === "orders" ? switchTab("orders") : push(k))} />
            )}
            {!page && <BottomNav tab={tab} onChange={switchTab} />}
          </div>}
          {toast && <div className="pointer-events-none absolute left-1/2 top-1/3 z-40 -translate-x-1/2 whitespace-nowrap rounded-xl bg-black/75 px-4 py-2.5 text-[13px] text-white">{toast}</div>}
        </div>
        <div className="hidden max-w-[280px] pt-10 text-[13px] leading-relaxed text-neutral-600 xl:block">
          <div className="mb-2 text-[11px] tracking-[0.2em] text-[#c0392b]">小程序 · 经销商</div>
          <h2 className="mb-3 text-xl font-semibold text-neutral-900">经销商小程序</h2>
          <ul className="space-y-2">
            <li>· 底部导航切换：商城 / 分利 / 订单 / 服务中心</li>
            <li>· 商城右下角购物车进入购物车：勾选商品、调整数量、删除，点「去下单」进入结算</li>
            <li>· 进入订单结算先弹出市场管理规定提示，「不同意」返回上一页</li>
            <li>· 商城点「立即购买」进入订单结算；配额产品（52度红西凤酒1952）按可占用配额自动拆分配额内与超配额</li>
            <li>· 提交后自动跳到订单列表，新订单展示「配额占用数量」</li>
            <li>· 结算页可「暂存」：暂存不占用配额并记录当时配额快照；在订单列表点「继续编辑」重新进入，若配额池额度已变化，弹窗提示并清空配额商品数量，需重新输入后才能暂存或提交</li>
            <li>· 服务中心点「我的订单」进入订单列表，点「合同」进入合同列表，按 全部 / 待生效 / 生效 / 失效 筛选并查看详情</li>
            <li>· 服务中心点「地址管理」进入地址列表：可新增、变更、查看详情、流程日志与操作日志，返回回到服务中心</li>
          </ul>
          <div className="mt-5 rounded-xl border border-dashed border-[#e8b4ae] bg-white/70 p-3">
            <div className="text-[12px] font-semibold text-neutral-800">演示：配额池（红西凤1952）</div>
            <div className="mt-1.5 text-[12px] text-neutral-600">可用配额 <b className="text-neutral-900">{pool.available}</b> 盒 · 可拆入配额内 <b className="text-neutral-900">{pool.usable}</b> 盒</div>
            <div className="mt-2.5 flex gap-2">
              <button onClick={() => { setPool((q) => ({ available: Math.max(0, q.available - 20), usable: Math.max(0, q.usable - 20) })); flash("配额池额度已变化"); }} className="rounded-full border border-[#e8423b] px-3 py-1 text-[11px] text-[#e8423b]">模拟其他订单占用 20 盒</button>
              <button onClick={() => setPool(INITIAL_QUOTA)} className="rounded-full border border-neutral-300 px-3 py-1 text-[11px] text-neutral-600">重置</button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
