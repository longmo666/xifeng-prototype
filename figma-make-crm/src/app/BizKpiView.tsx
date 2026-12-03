import React, { useMemo, useState } from "react";
import { ArrowUpRight, ArrowDownRight, ChevronRight, Info } from "lucide-react";
import { ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell } from "recharts";
import { A } from "./WebFilterBar";

const BLUE = "#0a6cff";
const SERIES = ["#0a6cff", "#14b8a6", "#f59e0b", "#8b5cf6", "#ef6b6b", "#0ea5e9", "#84cc16", "#ec4899", "#a16207", "#6366f1", "#94a3b8"];

/* ---------------- 维度 & 模拟数据 ---------------- */
const DEALERS = ["宝鸡凤翔酒业商贸", "西安秦凤商贸", "咸阳鼎盛酒业", "汉中顺达商行", "渭南百川酒业", "延安恒通贸易"];
const CATS: Record<string, string[]> = {
  品鉴推广费: ["品鉴会", "回厂游", "赠酒品鉴"],
  终端陈列费: ["形象店陈列", "堆头陈列", "专柜陈列"],
  渠道促销费: ["开瓶扫码", "进货搭赠", "节庆促销"],
  宴席推广费: ["婚宴", "寿宴", "升学宴"],
};
// 产品系列（数量单位统一为 瓶/盒）
const SERIES_MAP: Record<string, string[]> = {
  "西凤375系列": ["国花瓷", "375·红", "375·蓝"],
  "华山论剑系列": ["20年", "30年", "15年"],
  "红西凤系列": ["红西凤·珍藏", "红西凤·典藏"],
  "绿瓶系列": ["绿瓶·光瓶", "绿瓶·盒装"],
  "凤香经典系列": ["凤香经典·6", "凤香经典·10"],
  "年份封藏系列": ["封藏·15年", "封藏·30年"],
  "七彩西凤系列": ["七彩·红", "七彩·蓝"],
  "西凤1956系列": ["1956·经典", "1956·典藏"],
  "高脖绿瓶系列": ["高脖·45度", "高脖·55度"],
};
const SERIES_NAMES = Object.keys(SERIES_MAP);
const QTY = "瓶/盒";

type Dim = "dealer" | "cat" | "sub" | "series";
type Group = "费用" | "督察" | "经销" | "终端";
type Metric = { key: string; label: string; short: string; unit: "万元" | "场" | "瓶/盒"; dims: Dim[]; base: number; badUp?: boolean; group: Group };
const METRICS: Metric[] = [
  { key: "apply", label: "费用申请总金额", short: "费用申请", unit: "万元", dims: ["dealer", "cat", "sub"], base: 1860, group: "费用" },
  { key: "ver", label: "费用核销总金额", short: "已核销", unit: "万元", dims: ["dealer", "cat", "sub"], base: 1034, group: "费用" },
  { key: "unver", label: "费用未核销总金额", short: "未核销", unit: "万元", dims: ["dealer", "cat", "sub"], base: 386, badUp: true, group: "费用" },
  { key: "overdue", label: "超期未报总金额", short: "超期未报", unit: "万元", dims: ["dealer", "cat", "sub"], base: 92, badUp: true, group: "费用" },
  { key: "ncCnt", label: "督察不合规活动总数量", short: "不合规活动", unit: "场", dims: ["dealer", "cat", "sub"], base: 47, badUp: true, group: "督察" },
  { key: "ncAmt", label: "督察不合规活动总金额", short: "不合规金额", unit: "万元", dims: ["dealer", "cat", "sub"], base: 63, badUp: true, group: "督察" },
  { key: "dShipAmt", label: "经销商发货金额", short: "发货金额", unit: "万元", dims: ["series", "dealer"], base: 9680, group: "经销" },
  { key: "dShipQty", label: "经销商发货数量", short: "发货数量", unit: QTY, dims: ["series", "dealer"], base: 486200, group: "经销" },
  { key: "dIn", label: "经销商入库数量", short: "入库数量", unit: QTY, dims: ["series", "dealer"], base: 472800, group: "经销" },
  { key: "dOut", label: "经销商出库数量", short: "出库数量", unit: QTY, dims: ["series", "dealer"], base: 431500, group: "经销" },
  { key: "dOpen", label: "消费者开瓶数量", short: "开瓶数量", unit: QTY, dims: ["series", "dealer"], base: 268400, group: "经销" },
  { key: "tIn", label: "终端入库数量", short: "终端入库", unit: QTY, dims: ["series"], base: 154600, group: "终端" },
  { key: "tOpen", label: "终端消费者开瓶数量", short: "终端开瓶", unit: QTY, dims: ["series"], base: 98300, group: "终端" },
];
const DIM_LABEL: Record<Dim, string> = { dealer: "经销商", cat: "费用大类", sub: "费用细类", series: "产品系列" };
const GROUP_LABEL: Record<Group, string> = { 费用: "费用指标", 督察: "督察指标", 经销: "经销商指标", 终端: "终端指标" };
const PERIODS = [{ k: "m", label: "本月", f: 1 / 10, n: "2026-10" }, { k: "q", label: "本季度", f: 0.3, n: "2026 Q4" }, { k: "y", label: "本年度", f: 1, n: "2026 年" }] as const;

// 确定性伪随机，保证同一指标/维度刷新后数值稳定
const rand = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 10000) / 10000; };
const split = (total: number, names: string[], seed: string) => {
  const w = names.map((n) => 0.35 + rand(seed + n));
  const sum = w.reduce((a, b) => a + b, 0);
  return names.map((n, i) => ({ name: n, value: (total * w[i]) / sum, yoy: (rand(seed + n + "y") - 0.4) * 60 })).sort((a, b) => b.value - a.value);
};
// 系列结构：全部系列按占比从高到低展示，各自独立配色
const topN = <T extends { name: string; value: number; yoy: number }>(rows: T[], _n?: number) =>
  [...rows].sort((x, y) => y.value - x.value).map((r, i) => ({ ...r, color: SERIES[i % SERIES.length], rest: 0 }));
const yoyOf = (m: Metric) => (rand(m.key + "yoy") - 0.35) * 40;
const fmt = (v: number, unit: string) => (unit === "万元" ? (v >= 1000 ? v.toLocaleString("zh-CN", { maximumFractionDigits: 0 }) : v.toFixed(1)) : Math.round(v).toLocaleString("zh-CN"));

function Yoy({ v, badUp, sm }: { v: number; badUp?: boolean; sm?: boolean }) {
  const up = v >= 0;
  const good = badUp ? !up : up;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`inline-flex items-center gap-0.5 tabular-nums ${sm ? "text-[11px]" : "text-[12px]"} ${good ? "text-emerald-600" : "text-rose-500"}`}>
      <Icon size={sm ? 12 : 13} />{Math.abs(v).toFixed(1)}%
    </span>
  );
}

/* ---------------- 主页面 ---------------- */
export function BizKpi() {
  const [period, setPeriod] = useState<(typeof PERIODS)[number]["k"]>("y");
  const [mk, setMk] = useState("apply");
  const [dim, setDim] = useState<Dim>("dealer");
  const [tab, setTab] = useState<"fee" | "sale">("fee");
  const [mixOf, setMixOf] = useState<"d" | "t">("d");
  const switchTab = (t: "fee" | "sale") => { setTab(t); setMk(t === "fee" ? "apply" : "dShipAmt"); setDim(t === "fee" ? "dealer" : "series"); };
  const p = PERIODS.find((x) => x.k === period) ?? PERIODS[2];
  const m = METRICS.find((x) => x.key === mk) ?? METRICS.find((x) => x.group === (tab === "fee" ? "费用" : "经销"))!;
  const total = (x: Metric) => x.base * p.f;
  const pick = (x: Metric) => { setMk(x.key); if (x.dims.length && !x.dims.includes(dim)) setDim(x.dims[0]); };

  const groups = tab === "fee" ? (["费用", "督察"] as const) : (["经销", "终端"] as const);
  const byKey = (k: string) => METRICS.find((x) => x.key === k)!;
  const shipAmt = total(byKey("dShipAmt")), shipQty = total(byKey("dShipQty"));
  const tIn = total(byKey("tIn")), tOpen = total(byKey("tOpen"));
  const seriesMix = split(shipQty, SERIES_NAMES, "dShipQty" + "series");
  const tInMix = split(tIn, SERIES_NAMES, "tIn" + "series");
  const apply = total(byKey("apply")), ver = total(byKey("ver")), unver = total(byKey("unver")), over = total(byKey("overdue"));

  return (
    <div className="pb-6">
      {/* 顶部：周期 + 费用执行进度 */}
      <div className="px-3 pb-4 pt-3" style={{ background: `linear-gradient(180deg, ${BLUE} 0%, #3d8bff 70%, #f2f3f5 100%)` }}>
        {/* 费用 / 销售 拆分 + 周期 */}
        <div className="flex items-end justify-between gap-2 px-1">
          <div className="flex shrink-0 gap-5">
            {([["fee", "费用指标"], ["sale", "销售指标"]] as const).map(([k, l]) => (
              <button key={k} onClick={() => switchTab(k)} className={`relative whitespace-nowrap pb-1.5 text-[15px] transition ${tab === k ? "font-semibold text-white" : "text-white/70"}`}>
                <A>{l}</A>
                {tab === k && <span className="absolute inset-x-1/4 bottom-0 h-[3px] rounded-full bg-white" />}
              </button>
            ))}
          </div>
          <div className="mb-1 flex shrink-0 rounded-full bg-white/15 p-0.5 text-[11px]">
            {PERIODS.map((x) => (
              <button key={x.k} onClick={() => setPeriod(x.k)} className={`whitespace-nowrap rounded-full px-2 py-0.5 transition ${period === x.k ? "bg-white font-medium text-[#0a6cff]" : "text-white/85"}`}>{x.label}</button>
            ))}
          </div>
        </div>
        <div className="mt-1.5 px-1 text-[11px] text-white/75">统计周期 {p.n} · 截至 10-23 · 同比{p.n.replace("2026", "2025")}</div>

        {tab === "fee" ? (
        <div className="mt-2 rounded-2xl bg-white p-4 shadow-[0_8px_24px_-12px_rgba(10,60,160,0.35)]">
          <div className="flex items-baseline justify-between">
            <span className="text-[12px] text-gray-500"><A>费用申请总金额</A>（万元）</span>
            <Yoy v={yoyOf(METRICS[0])} />
          </div>
          <div className="mt-1 text-[28px] font-semibold tabular-nums tracking-tight text-gray-900">{fmt(apply, "万元")}</div>
          {/* 申请 → 核销 进度条 */}
          <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-gray-100">
            <div style={{ width: `${(ver / apply) * 100}%`, background: BLUE }} />
            <div style={{ width: `${((unver - over) / apply) * 100}%`, background: "#93c0ff" }} />
            <div style={{ width: `${(over / apply) * 100}%`, background: "#ef6b6b" }} />
          </div>
          <div className="mt-2.5 grid grid-cols-3 gap-1 text-[11px]">
            {[
              ["已核销", ver, BLUE], ["未核销", unver, "#93c0ff"], ["超期未报", over, "#ef6b6b"],
            ].map(([l, v, c]) => (
              <div key={l as string}>
                <div className="flex items-center gap-1 text-gray-500"><span className="h-1.5 w-1.5 rounded-full" style={{ background: c as string }} /><A>{l as string}</A></div>
                <div className="mt-0.5 font-medium tabular-nums text-gray-800">{fmt(v as number, "万元")}</div>
              </div>
            ))}
          </div>
          <div className="mt-2.5 rounded-lg bg-[#f5f8ff] px-2.5 py-1.5 text-[11px] text-gray-600">
            核销率 <b className="tabular-nums text-gray-900">{((ver / apply) * 100).toFixed(1)}%</b>
          </div>
        </div>
        ) : (
        <div className="mt-2 rounded-2xl bg-white p-4 shadow-[0_8px_24px_-12px_rgba(10,60,160,0.35)]">
          {/* 精简：仅保留两项核心数量，其余指标见下方指标卡 */}
          <div className="grid grid-cols-2 divide-x divide-gray-100">
            {([["经销商", "dShipQty", shipQty], ["终端", "tIn", tIn]] as const).map(([g, k, v], i) => {
              const x = byKey(k);
              return (
                <div key={k} className={i ? "pl-3" : "pr-3"}>
                  <div className="truncate text-[11.5px] text-gray-500"><span className="text-[#0a6cff]"><A>{g}</A></span> · <A>{x.label}</A></div>
                  <div className="mt-0.5 flex items-baseline gap-1.5">
                    <span className="text-[21px] font-semibold tabular-nums tracking-tight text-gray-900">{fmt(v, x.unit)}</span>
                    <Yoy v={yoyOf(x)} sm />
                  </div>
                </div>
              );
            })}
          </div>
          {/* 系列结构：切换查看 经销商发货 / 终端入库 */}
          {(() => {
            const [mix, sum] = mixOf === "d" ? [seriesMix, shipQty] : [tInMix, tIn];
            return (
              <div className="mt-3 border-t border-gray-100 pt-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-gray-500"><A>系列结构</A></span>
                  <div className="flex rounded-full bg-gray-100 p-0.5 text-[10.5px]">
                    {([["d", "经销商发货"], ["t", "终端入库"]] as const).map(([k, l]) => (
                      <button key={k} onClick={() => setMixOf(k)} className={`rounded-full px-2 py-px transition ${mixOf === k ? "bg-white font-medium text-[#0a6cff] shadow-sm" : "text-gray-500"}`}>{l}</button>
                    ))}
                  </div>
                </div>
                {(() => {
                  const shown = topN(mix, 4);
                  return (
                    <>
                      <div className="mt-1.5 flex h-2 gap-px overflow-hidden rounded-full bg-gray-100">
                        {shown.map((x) => <div key={x.name} style={{ width: `${(x.value / sum) * 100}%`, background: x.color }} />)}
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[10.5px] text-gray-500">
                        {shown.map((x) => (
                          <span key={x.name} className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full" style={{ background: x.color }} /><A>{x.name}</A><span className="tabular-nums text-gray-700">{((x.value / sum) * 100).toFixed(1)}%</span></span>
                        ))}
                      </div>
                    </>
                  );
                })()}
              </div>
            );
          })()}
        </div>
        )}
      </div>

      {/* 指标卡 */}
      {groups.map((g) => (
        <div key={g} className="px-3 pt-3">
          <div className="mb-2 flex items-center gap-2 px-1 text-[13px] text-gray-500"><span className="h-3 w-[3px] rounded" style={{ background: BLUE }} /><A>{GROUP_LABEL[g]}</A></div>
          <div className="grid grid-cols-2 gap-2">
            {METRICS.filter((x) => x.group === g).map((x) => {
              const on = x.key === mk;
              return (
                <button key={x.key} onClick={() => pick(x)} className={`rounded-xl bg-white p-3 text-left ring-1 transition ${on ? "ring-[#0a6cff] shadow-[0_4px_14px_-6px_rgba(10,108,255,0.5)]" : "ring-transparent"}`}>
                  <div className="truncate text-[11.5px] text-gray-500"><A>{x.label}</A></div>
                  <div className="mt-1 flex items-baseline gap-1">
                    <span className="text-[18px] font-semibold tabular-nums text-gray-900">{fmt(total(x), x.unit)}</span>
                    <span className="text-[10px] text-gray-400">{x.unit}</span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between text-[10.5px] text-gray-400">同期增长<Yoy v={yoyOf(x)} badUp={x.badUp} sm /></div>
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {/* 指标明细 */}
      <div className="mx-3 mt-4 rounded-2xl bg-white p-4">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-[14px] font-medium text-gray-900"><A>{m.label}</A></div>
            <div className="mt-0.5 text-[11px] text-gray-400">{p.n} · 单位 {m.unit}</div>
          </div>
          <div className="text-right">
            <div className="text-[18px] font-semibold tabular-nums text-gray-900">{fmt(total(m), m.unit)}</div>
            <Yoy v={yoyOf(m)} badUp={m.badUp} sm />
          </div>
        </div>
        <Trend m={m} />
        {(
          <>
            {m.dims.length > 1 && (
              <div className="mt-4 flex gap-1 rounded-lg bg-gray-100 p-0.5 text-[12px]">
                {m.dims.map((d) => (
                  <button key={d} onClick={() => setDim(d)} className={`flex-1 rounded-md py-1.5 transition ${dim === d ? "bg-white font-medium text-gray-900 shadow-sm" : "text-gray-500"}`}><A>{DIM_LABEL[d]}</A></button>
                ))}
              </div>
            )}
            {(m.dims.includes(dim) ? dim : m.dims[0] ?? "dealer") === "series"
              ? <SeriesDetail m={m} total={total(m)} />
              : <Ranking m={m} dim={m.dims.includes(dim) ? dim : "dealer"} total={total(m)} />}
          </>
        )}
      </div>
      <div className="mx-4 mt-3 flex items-start gap-1.5 text-[10.5px] leading-relaxed text-gray-400">
        <Info size={12} className="mt-0.5 shrink-0" />数据范围为当前业务员负责经销商，T+1 更新；同期增长率 = (本期 − 去年同期) ÷ 去年同期。产品数量单位统一为瓶/盒。未核销、超期、不合规类指标上升以红色提示。
      </div>
    </div>
  );
}

/* 月度趋势：本年柱 + 去年同期线 */
function Trend({ m }: { m: Metric }) {
  const data = useMemo(() => Array.from({ length: 10 }, (_, i) => {
    const cur = (m.base / 10) * (0.7 + rand(m.key + "c" + i) * 0.6);
    return { name: `${i + 1}月`, 本期: +cur.toFixed(1), 同期: +(cur / (1 + yoyOf(m) / 100) * (0.85 + rand(m.key + "l" + i) * 0.3)).toFixed(1) };
  }), [m]);
  return (
    <div className="-mx-2 mt-3 h-[150px]">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid key="grid" vertical={false} stroke="#f1f5f9" />
          <XAxis key="x" dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "#94a3b8" }} interval={1} />
          <YAxis key="y" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "#94a3b8" }} width={44} />
          <Tooltip key="tip" cursor={{ fill: "#f5f8ff" }} contentStyle={{ fontSize: 11, borderRadius: 8, border: "1px solid #e5e7eb", padding: "4px 8px" }} />
          <Bar key="bar" dataKey="本期" fill={BLUE} radius={[3, 3, 0, 0]} barSize={10} />
          <Line key="line" dataKey="同期" stroke="#f59e0b" strokeWidth={1.5} dot={false} strokeDasharray="3 3" />
        </ComposedChart>
      </ResponsiveContainer>
      <div className="flex justify-center gap-4 text-[10.5px] text-gray-500">
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm" style={{ background: BLUE }} />2026 本期</span>
        <span className="flex items-center gap-1"><span className="h-px w-3 border-t border-dashed border-amber-500" />2025 同期</span>
      </div>
    </div>
  );
}

/* 维度排行：横向条 + 占比 + 同比 */
function Ranking({ m, dim, total }: { m: Metric; dim: Dim; total: number }) {
  const names = dim === "dealer" ? DEALERS : dim === "cat" ? Object.keys(CATS) : Object.values(CATS).flat();
  const rows = split(total, names, m.key + dim);
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, 6);
  const max = rows[0].value;
  const parentOf = (n: string) => Object.keys(CATS).find((k) => CATS[k].includes(n));
  return (
    <div className="mt-3">
      <div className="mb-1.5 flex justify-between px-0.5 text-[10.5px] text-gray-400"><span>{DIM_LABEL[dim]}</span><span>{m.unit === "万元" ? "金额" : "数量"} / 占比 / 同比</span></div>
      <div className="space-y-2.5">
        {shown.map((r, i) => (
          <div key={r.name}>
            <div className="flex items-center gap-2 text-[12px]">
              <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded text-[10px] tabular-nums ${i < 3 ? "bg-[#0a6cff] text-white" : "bg-gray-100 text-gray-500"}`}>{i + 1}</span>
              <span className="min-w-0 flex-1 truncate text-gray-800">{r.name}{dim === "sub" && <span className="ml-1 text-[10px] text-gray-400">{parentOf(r.name)}</span>}</span>
              <span className="tabular-nums font-medium text-gray-900">{fmt(r.value, m.unit)}</span>
              <span className="w-9 text-right tabular-nums text-[11px] text-gray-400">{((r.value / total) * 100).toFixed(0)}%</span>
              <span className="w-12 text-right"><Yoy v={r.yoy} badUp={m.badUp} sm /></span>
            </div>
            <div className="ml-6 mt-1 h-1.5 rounded-full bg-gray-100">
              <div className="h-full rounded-full" style={{ width: `${(r.value / max) * 100}%`, background: m.badUp ? "#ef6b6b" : BLUE, opacity: 1 - i * 0.08 }} />
            </div>
          </div>
        ))}
      </div>
      {rows.length > 6 && (
        <button onClick={() => setAll(!all)} className="mt-3 flex w-full items-center justify-center gap-0.5 text-[12px] text-[#0a6cff]">{all ? "收起" : `查看全部 ${rows.length} 项`}<ChevronRight size={13} className={all ? "-rotate-90" : "rotate-90"} /></button>
      )}
    </div>
  );
}

/* 按产品系列拆分：环形占比 + 本期/同期/同比明细 */
function SeriesDetail({ m, total }: { m: Metric; total: number }) {
  const rows = split(total, SERIES_NAMES, m.key + "series");
  const [open, setOpen] = useState<string | null>(null);
  const pie = topN(rows, 5);
  return (
    <div className="mt-4">
      <div className="flex items-center gap-3">
        <div className="relative h-[120px] w-[120px] shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={pie} dataKey="value" innerRadius={38} outerRadius={56} paddingAngle={2} stroke="none" startAngle={90} endAngle={-270}>
                {pie.map((r) => <Cell key={r.name} fill={r.color} />)}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[13px] font-semibold tabular-nums text-gray-900">{fmt(total, m.unit)}</span>
            <span className="text-[10px] text-gray-400">{m.unit}</span>
          </div>
        </div>
        <div className="min-w-0 flex-1 space-y-1.5">
          {pie.map((r) => (
            <div key={r.name} className="flex items-center gap-1.5 text-[11.5px]">
              <span className="h-2 w-2 shrink-0 rounded-sm" style={{ background: r.color }} />
              <span className="min-w-0 flex-1 truncate text-gray-700">{r.name}</span>
              <span className="tabular-nums text-gray-900">{((r.value / total) * 100).toFixed(1)}%</span>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-4 overflow-hidden rounded-lg border border-gray-100 text-[11.5px]">
        <div className="grid grid-cols-[1fr_62px_62px_50px] bg-gray-50 px-3 py-1.5 text-gray-500">
          <span><A>产品系列</A></span><span className="text-right"><A>本期</A></span><span className="text-right"><A>去年同期</A></span><span className="text-right"><A>同比</A></span>
        </div>
        {rows.map((r) => {
          const subs = split(r.value, SERIES_MAP[r.name], m.key + r.name);
          return (
            <div key={r.name} className="border-t border-gray-100">
              <button onClick={() => setOpen(open === r.name ? null : r.name)} className="grid w-full grid-cols-[1fr_62px_62px_50px] items-center px-3 py-2 text-left">
                <span className="flex items-center gap-0.5 truncate text-gray-800"><ChevronRight size={12} className={`shrink-0 text-gray-400 transition ${open === r.name ? "rotate-90" : ""}`} /><A>{r.name}</A></span>
                <span className="text-right tabular-nums text-gray-900">{fmt(r.value, m.unit)}</span>
                <span className="text-right tabular-nums text-gray-400">{fmt(r.value / (1 + r.yoy / 100), m.unit)}</span>
                <span className="text-right"><Yoy v={r.yoy} sm /></span>
              </button>
              {open === r.name && subs.map((x) => (
                <div key={x.name} className="grid grid-cols-[1fr_62px_62px_50px] bg-[#fafbfc] px-3 py-1.5 pl-7 text-[11px]">
                  <span className="truncate text-gray-600">{x.name}</span>
                  <span className="text-right tabular-nums text-gray-800">{fmt(x.value, m.unit)}</span>
                  <span className="text-right tabular-nums text-gray-400">{fmt(x.value / (1 + x.yoy / 100), m.unit)}</span>
                  <span className="text-right"><Yoy v={x.yoy} sm /></span>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
