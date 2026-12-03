import React, { useState, useSyncExternalStore } from "react";
import { X, Pencil, Send, GitCommitVertical, Check, Ban, Search, ScanLine, Store, LayoutGrid, FileBadge } from "lucide-react";
import { FilterBar, AddButton, ExportButton, exportCsv, match, inRange, A, AnnPage, SubAnn } from "./WebFilterBar";
import { FlowLog, FlowTimeline, PENDING, submitLog, now } from "./MiniAddressView";

/* ---------------- 主数据 ---------------- */
type Dim = "分公司" | "经销商" | "业务员" | "终端";
export type Item = "门头照" | "陈列照" | "商品扫码" | "营业执照";
const DIMS: Dim[] = ["分公司", "经销商", "业务员", "终端"];
const ITEMS: Item[] = ["门头照", "陈列照", "商品扫码", "营业执照"];
type Mins = Record<Item, number>;
const DEFAULT_MINS: Mins = { 门头照: 1, 陈列照: 2, 商品扫码: 5, 营业执照: 1 };
export const MIN_UNIT: Record<Item, [string, string]> = { 门头照: ["最低上传", "张"], 陈列照: ["最低上传", "张"], 商品扫码: ["扫码数量", "件"], 营业执照: ["最低上传", "张"] };
const itemText = (items: Item[], m: Mins) => items.map((it) => `${it}≥${m[it]}${MIN_UNIT[it][1]}`).join(" / ");

interface Ref { code: string; name: string; extra?: string }
const BRANCHES: Ref[] = [
  { code: "FGS001", name: "陕西分公司" },
  { code: "FGS002", name: "河北分公司" },
  { code: "FGS003", name: "河南分公司" },
];
const DEALERS: (Ref & { branch: string })[] = [
  { code: "JXS10021", name: "西安曲江酒业有限公司", branch: "FGS001" },
  { code: "JXS10035", name: "宝鸡凤鸣商贸有限公司", branch: "FGS001" },
  { code: "JXS20011", name: "任丘市华岐酒类有限公司", branch: "FGS002" },
  { code: "JXS30008", name: "郑州金水名酒商行", branch: "FGS003" },
];
const SALES: (Ref & { dealer: string })[] = [
  { code: "YW0061", name: "王海涛", dealer: "JXS10021" },
  { code: "YW0072", name: "李佳", dealer: "JXS10035" },
  { code: "YW0105", name: "高振华", dealer: "JXS20011" },
  { code: "YW0131", name: "马丽", dealer: "JXS30008" },
];
export const TERMINALS: (Ref & { sales: string; contact: string; phone: string; addr: string; dist: number })[] = [
  { code: "ZD600101", name: "曲江大雁塔名烟名酒", sales: "YW0061", contact: "刘建国", phone: "13891230561", addr: "陕西省西安市雁塔区雁南一路 18 号", dist: 128 },
  { code: "ZD600102", name: "小寨华润万家烟酒专柜", sales: "YW0061", contact: "赵敏", phone: "13709182234", addr: "陕西省西安市雁塔区长安中路 39 号华润万家 1F", dist: 860 },
  { code: "ZD600103", name: "雁塔路西凤酒专卖店", sales: "YW0061", contact: "孙立", phone: "15029967781", addr: "陕西省西安市雁塔区雁塔路北段 66 号", dist: 342 },
  { code: "ZD600201", name: "凤翔老街酒行", sales: "YW0072", contact: "周凤英", phone: "13572618890", addr: "陕西省宝鸡市凤翔区东大街 102 号", dist: 200 },
  { code: "ZD600202", name: "渭滨经二路便利店", sales: "YW0072", contact: "钱伟", phone: "18691702235", addr: "陕西省宝鸡市渭滨区经二路 47 号", dist: 200 },
  { code: "ZD130301", name: "任丘会战道烟酒超市", sales: "YW0105", contact: "吴海", phone: "13931708812", addr: "河北省沧州市任丘市会战道 210 号", dist: 200 },
  { code: "ZD130302", name: "任丘华北油田商店", sales: "YW0105", contact: "郑丽", phone: "15103171126", addr: "河北省沧州市任丘市华北油田渤海路 8 号", dist: 200 },
  { code: "ZD410401", name: "金水花园路名酒坊", sales: "YW0131", contact: "冯涛", phone: "13838025567", addr: "河南省郑州市金水区花园路 156 号", dist: 200 },
];
const POOL: Record<Dim, Ref[]> = {
  分公司: BRANCHES,
  经销商: DEALERS.map((d) => ({ ...d, extra: BRANCHES.find((b) => b.code === d.branch)?.name })),
  业务员: SALES.map((s) => ({ ...s, extra: DEALERS.find((d) => d.code === s.dealer)?.name })),
  终端: TERMINALS.map((t) => ({ ...t, extra: SALES.find((s) => s.code === t.sales)?.name })),
};
const EXTRA_LABEL: Record<Dim, string> = { 分公司: "", 经销商: "所属分公司", 业务员: "所属经销商", 终端: "负责业务员" };

const terminalsOf = (dim: Dim, codes: string[]) =>
  TERMINALS.filter((t) => {
    const s = SALES.find((x) => x.code === t.sales)!;
    const d = DEALERS.find((x) => x.code === s.dealer)!;
    return codes.includes(dim === "终端" ? t.code : dim === "业务员" ? s.code : dim === "经销商" ? d.code : d.branch);
  });

/* ---------------- 数据结构 & store ---------------- */
type TaskStatus = "暂存" | "审批中" | "已驳回" | "审批通过";
interface Task { stockQty?: number; dailyMax?: number; scanStart: string; scanEnd: string; execStart: string; execEnd: string; id: string; code: string; name: string; dim: Dim; scope: string[]; items: Item[]; mins: Mins; radius: number; status: TaskStatus; creator: string; createdAt: string; logs: FlowLog[]; reason?: string }
export type CheckStatus = "待执行" | "待检核" | "检核通过" | "检核驳回" | "过期未检核";
export type AbnormalReason = "已闭店" | "转让" | "不再合作" | "未找到终端";
export interface Scan { code: string; unit: "箱" | "瓶" | "盒"; termCode: string; termName: string; dealerCode: string; dealerName: string; prodCode: string; prodName: string }
export interface Detail { stockQty?: number; scanStart: string; scanEnd: string; execStart: string; execEnd: string; execAddr?: string; execDist?: number; detailCode: string; detailName: string; radius: number; photos?: Partial<Record<Item, number>>; license?: License; draft?: boolean; abnormalReason?: AbnormalReason; abnormalRemark?: string; rejectReason?: string; id: string; taskCode: string; taskName: string; items: Item[]; mins: Mins; termCode: string; termName: string; issuedAt: string; execCode: string; execName: string; execTime: string; status: CheckStatus; scans: Scan[]; checker?: { code: string; name: string; time: string }; seed: number }

const ME = { code: "YH0008", name: "张琳" };
const NEXT: Record<string, [string, string, string] | null> = { 区域经理审批: ["市场部审批", "赵一鸣", "市场部经理"], 市场部审批: null };
// 营业执照信息：系统中终端档案的原数据
export interface License { code: string; name: string; legal: string }
const LEGALS = ["刘建国", "赵敏", "孙立", "周凤英", "钱伟", "吴海", "郑丽", "冯涛"];
export const oldLicense = (termCode: string): License => {
  const i = Math.max(0, TERMINALS.findIndex((t) => t.code === termCode));
  const t = TERMINALS[i];
  return { code: `91610${t.code.slice(2)}MA${String(6 + i)}K${String(i * 7 + 3).padStart(2, "0")}X`, name: `${t.name.replace(/(店|行|坊|柜|超市|商店)$/, "")}商贸有限公司`, legal: LEGALS[i % LEGALS.length] };
};
export const PRODUCTS = [["XF15-500", "西凤酒 15 年 52° 500ml"], ["XF6-500", "西凤酒 6 年 45° 500ml"], ["XFHX-375", "西凤华山论剑 375ml"]];

// 执行人提交检核时的定位地址（原型：取终端地址 + 定位偏差）
export const locateAddr = (t: { addr: string }) => t.addr;
// 商品扫码溯源信息：按码值确定性生成（厂家出库 → 经销商入库 → 终端扫码）
const MFR_DEALERS = [["JXS10021", "西安曲江酒业有限公司", "西安市雁塔区曲江池东路 88 号仓库"], ["JXS10035", "宝鸡凤翔西凤酒销售有限公司", "宝鸡市凤翔区东湖路 12 号物流园"], ["JXS10048", "咸阳秦都酒业商贸有限公司", "咸阳市秦都区世纪大道 156 号"]];
export function scanTrace(s: Scan, d: { execTime?: string; execAddr?: string; issuedAt?: string }) {
  const h = [...s.code].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7);
  const md = MFR_DEALERS.find((x) => x[0] === s.dealerCode) ?? MFR_DEALERS[h % 3];
  const pad = (n: number) => String(n).padStart(2, "0");
  const t = (m: number, dd: number, hh: number) => `2026-${pad(m)}-${pad(dd)} ${pad(hh)}:${pad((h * 7) % 60)}`;
  const base = (d.execTime || d.issuedAt || "2026-10-15 10:00").slice(0, 16);
  return {
    mfrDealerCode: md[0], mfrDealerName: md[1],
    mfrOutTime: t(8, 1 + (h % 20), 8 + (h % 9)),
    dealerInTime: t(8, 22 + (h % 6), 9 + (h % 8)),
    dealerInAddr: md[2],
    termScanTime: base,
    termScanAddr: d.execAddr || "—",
    orderCode: `DD2026${pad(8 + (h % 2))}${String(h).padStart(6, "0")}`,
  };
}
const termAddr = (code: string) => TERMINALS.find((t) => t.code === code)?.addr ?? "";

function buildDetails(t: Task, issuedAt: string): Detail[] {
  return terminalsOf(t.dim, t.scope).map((term, i) => {
    const s = SALES.find((x) => x.code === term.sales)!;
    const d = DEALERS.find((x) => x.code === s.dealer)!;
    const done = i % 3 !== 2;
    return {
      id: `${t.code}-${term.code}`, detailCode: `${t.code.replace("JHRW", "JHMX")}${String(i + 1).padStart(3, "0")}`, detailName: `${t.name}-${term.name}`, taskCode: t.code, taskName: t.name, stockQty: t.stockQty, scanStart: t.scanStart, scanEnd: t.scanEnd, execStart: t.execStart, execEnd: t.execEnd, items: t.items, mins: t.mins, radius: t.radius,
      termCode: term.code, termName: term.name, issuedAt,
      execCode: s.code, execName: s.name, execTime: done ? issuedAt.replace(/\d\d:\d\d$/, `${String(10 + i).padStart(2, "0")}:${String(12 + i * 7).slice(-2)}`) : "",
      license: done && t.items.includes("营业执照") ? (() => { const o = oldLicense(term.code); return i % 2 ? { ...o, legal: "张" + o.legal.slice(1), name: o.name.replace("商贸", "酒业") } : o; })() : undefined,
      status: done ? "待检核" : "待执行", seed: i, execAddr: done ? locateAddr(term) : "", execDist: done ? term.dist : undefined,
      scans: t.items.includes("商品扫码") ? Array.from({ length: t.mins.商品扫码 + (i % 2) }, (_, k) => PRODUCTS[k % PRODUCTS.length]).map((p, k) => ({
        code: `6${term.code.slice(2)}${k}${String(i * 37 + k * 11).padStart(4, "0")}`, unit: (["箱", "瓶", "盒"] as const)[(i + k) % 3],
        termCode: term.code, termName: term.name, dealerCode: d.code, dealerName: d.name, prodCode: p[0], prodName: p[1],
      })) : [],
    };
  });
}

const T0: Task[] = [
  { id: "1", stockQty: 20, dailyMax: 30, scanStart: "2026-09-01", scanEnd: "2026-09-15", execStart: "2026-09-16", execEnd: "2026-09-30", code: "JHRW202609150001", name: "9 月陕西分公司终端形象检核", dim: "分公司", scope: ["FGS001"], items: ["门头照", "陈列照", "商品扫码", "营业执照"], mins: DEFAULT_MINS, radius: 500, status: "审批通过", creator: "张琳", createdAt: "2026-09-15 09:30",
    logs: [submitLog("张琳", "2026-09-15 09:30", false, "市场专员"), { node: "区域经理审批", operator: "刘志远", role: "区域经理", action: "同意", time: "2026-09-15 11:02" }, { node: "市场部审批", operator: "赵一鸣", role: "市场部经理", action: "同意", time: "2026-09-16 08:40" }] },
  { id: "2", stockQty: 10, dailyMax: 15, scanStart: "2026-10-01", scanEnd: "2026-10-07", execStart: "2026-10-08", execEnd: "2026-10-20", code: "JHRW202610050002", name: "华岐酒类国庆陈列专项", dim: "经销商", scope: ["JXS20011"], items: ["陈列照"], mins: DEFAULT_MINS, radius: 500, status: "审批中", creator: "张琳", createdAt: "2026-10-05 14:12",
    logs: [submitLog("张琳", "2026-10-05 14:12", false, "市场专员"), PENDING("区域经理审批", "刘志远", "区域经理")] },
  { id: "3", stockQty: 15, dailyMax: 20, scanStart: "2026-09-20", scanEnd: "2026-10-01", execStart: "2026-10-03", execEnd: "2026-10-15", code: "JHRW202610020003", name: "王海涛片区扫码抽检", dim: "业务员", scope: ["YW0061"], items: ["商品扫码"], mins: DEFAULT_MINS, radius: 500, status: "已驳回", reason: "请补充门头照检核项", creator: "张琳", createdAt: "2026-10-02 10:00",
    logs: [submitLog("张琳", "2026-10-02 10:00", false, "市场专员"), { node: "区域经理审批", operator: "刘志远", role: "区域经理", action: "驳回", time: "2026-10-02 15:26", remark: "请补充门头照检核项" }] },
  { id: "4", stockQty: 5, dailyMax: 10, scanStart: "2026-10-01", scanEnd: "2026-10-07", execStart: "2026-10-10", execEnd: "2026-10-25", code: "JHRW202610070004", name: "重点终端门头复核", dim: "终端", scope: ["ZD410401", "ZD600201"], items: ["门头照"], mins: DEFAULT_MINS, radius: 500, status: "暂存", creator: "张琳", createdAt: "2026-10-07 16:45", logs: [] },
  { id: "5", stockQty: 12, dailyMax: 25, scanStart: "2026-09-25", scanEnd: "2026-10-05", execStart: "2026-10-06", execEnd: "2026-10-31", code: "JHRW202610060005", name: "10 月雁塔片区门头陈列复检", dim: "业务员", scope: ["YW0061"], items: ["门头照", "陈列照", "商品扫码", "营业执照"], mins: { 门头照: 1, 陈列照: 2, 商品扫码: 3, 营业执照: 1 }, radius: 500, status: "审批通过", creator: "张琳", createdAt: "2026-10-06 09:10",
    logs: [submitLog("张琳", "2026-10-06 09:10", false, "市场专员"), { node: "区域经理审批", operator: "刘志远", role: "区域经理", action: "同意", time: "2026-10-06 10:30" }, { node: "市场部审批", operator: "赵一鸣", role: "市场部经理", action: "同意", time: "2026-10-06 14:05" }] },
];
// 演示：今日已检核 2 家，达到每日上限
T0.push({ id: "6", stockQty: 8, dailyMax: 2, scanStart: "2026-10-01", scanEnd: "2026-10-12", execStart: "2026-10-13", execEnd: "2026-10-31", code: "JHRW202610130006", name: "10 月雁塔片区商品扫码专项", dim: "业务员", scope: ["YW0061"], items: ["商品扫码"], mins: { 门头照: 1, 陈列照: 2, 商品扫码: 3, 营业执照: 1 }, radius: 500, status: "审批通过", creator: "张琳", createdAt: "2026-10-13 09:00",
  logs: [submitLog("张琳", "2026-10-13 09:00", false, "市场专员"), { node: "区域经理审批", operator: "刘志远", role: "区域经理", action: "同意", time: "2026-10-13 10:20" }, { node: "市场部审批", operator: "赵一鸣", role: "市场部经理", action: "同意", time: "2026-10-13 11:05" }] });
const pendingOf = (t: Task, at: string) => buildDetails(t, at).map((d) => ({ ...d, status: "待执行" as CheckStatus, execTime: "", execAddr: "", execDist: undefined, scans: [] }));
const D0 = [...buildDetails(T0[5], `${(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; })()} 08:30`), ...pendingOf(T0[4], "2026-10-06 14:05"), ...buildDetails(T0[0], "2026-09-16 08:40")];
const B = 6;
D0[B] = { ...D0[B], status: "检核通过", checker: { code: "YH0008", name: "张琳", time: "2026-09-18 10:20" } };
D0[B + 1] = { ...D0[B + 1], status: "检核驳回", rejectReason: "门头照片不清晰，请重新拍摄后提交", checker: { code: "YH0008", name: "张琳", time: "2026-09-18 10:26" } };
D0[B + 3] = { ...D0[B + 3], status: "过期未检核" };
// 演示：四种检核项全部包含的明细
T0.push({ id: "7", stockQty: 10, dailyMax: 20, scanStart: "2026-10-01", scanEnd: "2026-10-10", execStart: "2026-10-11", execEnd: "2026-10-31", code: "JHRW202610110007", name: "10 月陕西分公司终端综合检核", dim: "分公司", scope: ["FGS001"], items: ["门头照", "陈列照", "商品扫码", "营业执照"], mins: { 门头照: 1, 陈列照: 2, 商品扫码: 3, 营业执照: 1 }, radius: 500, status: "审批通过", creator: "张琳", createdAt: "2026-10-11 09:20",
  logs: [submitLog("张琳", "2026-10-11 09:20", false, "市场专员"), { node: "区域经理审批", operator: "刘志远", role: "区域经理", action: "同意", time: "2026-10-11 10:05" }, { node: "市场部审批", operator: "赵一鸣", role: "市场部经理", action: "同意", time: "2026-10-11 14:30" }] });
const FULL_ST: CheckStatus[] = ["待检核", "检核通过", "检核驳回", "检核驳回", "待检核"];
D0.unshift(...buildDetails(T0[6], "2026-10-11 14:30").map((d, i) => {
  const term = TERMINALS.find((x) => x.code === d.termCode)!;
  const o = oldLicense(d.termCode);
  const st = FULL_ST[i % FULL_ST.length];
  return {
    ...d, status: st, execTime: `2026-10-${String(12 + (i % 3)).padStart(2, "0")} ${String(9 + i).padStart(2, "0")}:${String(15 + i * 6).slice(-2)}`, execAddr: locateAddr(term), execDist: term.dist,
    photos: { 门头照: 1 + (i % 2), 陈列照: 2 + (i % 2), 营业执照: 1 },
    scans: d.scans.length ? d.scans : Array.from({ length: 3 }, (_, k) => ({ code: `6${d.termCode.slice(2)}${k}${String(i * 41 + k * 13).padStart(4, "0")}`, unit: (["箱", "瓶", "盒"] as const)[(i + k) % 3], termCode: d.termCode, termName: d.termName, dealerCode: "JXS10021", dealerName: "西安曲江酒业有限公司", prodCode: PRODUCTS[k % 3][0], prodName: PRODUCTS[k % 3][1] })),
    license: [o, { ...o, legal: "张" + o.legal.slice(1) }, { ...o, name: o.name.replace("商贸", "酒业") }, { code: o.code.replace(/X$/, "Y"), name: o.name.replace("商贸", "酒业"), legal: "李" + o.legal.slice(1) }][i % 4],
    ...(st === "检核通过" || st === "检核驳回" ? { checker: { code: "YH0008", name: "张琳", time: `2026-10-14 ${String(10 + i).padStart(2, "0")}:20` } } : {}),
    ...(st === "检核驳回" ? { rejectReason: i % 2 ? "商品扫码数量不足，请补充扫码记录后重新提交" : "门头照片拍摄模糊，无法识别终端招牌，请重新拍摄" } : {}),
  };
}));

function makeStore<T>(init: T) {
  let v = init; const subs = new Set<() => void>();
  return { get: () => v, set: (n: T) => { v = n; subs.forEach((f) => f()); }, sub: (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; } };
}
export type { Task };
export const taskStore = makeStore<Task[]>(T0);
export const detailStore = makeStore<Detail[]>(D0);
export const useStore = <T,>(s: ReturnType<typeof makeStore<T>>) => useSyncExternalStore(s.sub, s.get);

/* ---------------- 通用样式 ---------------- */
const TASK_STYLE: Record<TaskStatus, string> = {
  暂存: "bg-gray-50 text-gray-600 border-gray-200",
  审批中: "bg-amber-50 text-amber-600 border-amber-200",
  已驳回: "bg-rose-50 text-rose-600 border-rose-200",
  审批通过: "bg-emerald-50 text-emerald-600 border-emerald-200",
};
export const CHECK_STYLE: Record<CheckStatus, string> = {
  待执行: "bg-gray-50 text-gray-500 border-gray-200",
  待检核: "bg-sky-50 text-sky-600 border-sky-200",
  检核通过: "bg-emerald-50 text-emerald-600 border-emerald-200",
  检核驳回: "bg-rose-50 text-rose-600 border-rose-200",
  过期未检核: "bg-orange-50 text-orange-600 border-orange-200",
};
const Tag = ({ cls, t }: { cls: string; t: string }) => <span className={`whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] ${cls}`}>{t}</span>;
const td = "border-r px-3 py-2 whitespace-nowrap";
const th = "whitespace-nowrap border-b border-r px-3 py-2 font-medium";
const ipt = "h-8 w-full rounded border border-gray-300 px-2 text-[12px] outline-none focus:border-[#9c1f1f]";
const Section = ({ t }: { t: string }) => <div className="mb-2 mt-4 border-l-[3px] border-[#9c1f1f] pl-2 text-[13px] font-medium text-gray-800 first:mt-0"><A>{t}</A></div>;

function Toast({ msg }: { msg: string }) {
  return msg ? <div className="fixed left-1/2 top-20 z-[70] -translate-x-1/2 rounded bg-black/75 px-4 py-2 text-[13px] text-white">{msg}</div> : null;
}
function useToast() {
  const [m, setM] = useState("");
  return [m, (s: string) => { setM(s); setTimeout(() => setM(""), 1800); }] as const;
}

/* ---------------- 选择检核范围弹窗 ---------------- */
function ScopePicker({ dim, value, onClose, onOk }: { dim: Dim; value: string[]; onClose: () => void; onOk: (v: string[]) => void }) {
  const [sel, setSel] = useState(new Set(value));
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const rows = POOL[dim].filter((r) => r.code.includes(code) && r.name.includes(name));
  const all = rows.length > 0 && rows.every((r) => sel.has(r.code));
  const toggle = (c: string) => { const n = new Set(sel); n.has(c) ? n.delete(c) : n.add(c); setSel(n); };
  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center overflow-auto bg-black/30 py-16">
      <div className="flex max-h-[76vh] w-[640px] max-w-[95vw] flex-col rounded-lg bg-white shadow-xl">
        <div className="flex items-center justify-between border-b px-5 py-3">
          <div className="text-[15px] font-medium text-gray-800">选择{dim}</div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
        </div>
        <div className="flex items-center gap-3 border-b px-5 py-3">
          <label className="flex items-center gap-2 text-[12px] text-gray-600">{dim}编码<input className={`${ipt} w-36`} value={code} onChange={(e) => setCode(e.target.value)} placeholder={`请输入${dim}编码`} /></label>
          <label className="flex items-center gap-2 text-[12px] text-gray-600">{dim}名称<input className={`${ipt} w-44`} value={name} onChange={(e) => setName(e.target.value)} placeholder={`请输入${dim}名称`} /></label>
        </div>
        <div className="flex-1 overflow-auto">
          <table className="w-full border-collapse text-[12px]">
            <thead className="sticky top-0 bg-[#fafafa] text-left text-gray-600">
              <tr>
                <th className={`${th} w-10 text-center`}><input type="checkbox" checked={all} onChange={() => { const n = new Set(sel); rows.forEach((r) => (all ? n.delete(r.code) : n.add(r.code))); setSel(n); }} /></th>
                <th className={th}><A>{`${dim}编码`}</A></th>
                <th className={th}><A>{`${dim}名称`}</A></th>
                {EXTRA_LABEL[dim] && <th className={th}><A>{EXTRA_LABEL[dim]}</A></th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.code} onClick={() => toggle(r.code)} className="cursor-pointer border-b hover:bg-[#fef9f9]">
                  <td className={`${td} text-center`}><input type="checkbox" checked={sel.has(r.code)} readOnly /></td>
                  <td className={`${td} text-[#9c1f1f]`}>{r.code}</td>
                  <td className={td}>{r.name}</td>
                  {EXTRA_LABEL[dim] && <td className={td}>{r.extra}</td>}
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={4} className="py-10 text-center text-gray-400">暂无数据</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-end gap-3 border-t px-5 py-3">
          <span className="mr-auto text-[12px] text-gray-500">已选 {sel.size} 项</span>
          <button onClick={onClose} className="rounded border border-gray-300 px-5 py-1.5 text-[12px] hover:bg-gray-50">取消</button>
          <button onClick={() => onOk([...sel])} disabled={!sel.size} className="rounded bg-[#9c1f1f] px-5 py-1.5 text-[12px] text-white hover:bg-[#811919] disabled:opacity-40">确定</button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- 新增/编辑弹窗 ---------------- */
type Draft = { stockQty: number; dailyMax: number; scanStart: string; scanEnd: string; execStart: string; execEnd: string; name: string; dim: Dim | ""; scope: string[]; items: Item[]; mins: Mins; radius: number };
function TaskModal({ init, onClose, onSave }: { init?: Task; onClose: () => void; onSave: (d: Draft & { dim: Dim }, submit: boolean) => void }) {
  const [f, setF] = useState<Draft>(init ? { stockQty: init.stockQty ?? 0, dailyMax: init.dailyMax ?? 0, scanStart: init.scanStart, scanEnd: init.scanEnd, execStart: init.execStart, execEnd: init.execEnd, name: init.name, dim: init.dim, scope: init.scope, items: init.items, mins: init.mins, radius: init.radius } : { stockQty: 0, dailyMax: 0, scanStart: "", scanEnd: "", execStart: "", execEnd: "", name: "", dim: "", scope: [], items: [], mins: DEFAULT_MINS, radius: 500 });
  const [pick, setPick] = useState(false);
  const [err, setErr] = useState("");
  const lookup = (c: string) => POOL[f.dim as Dim]?.find((r) => r.code === c);

  const save = (submit: boolean) => {
    if (!f.name.trim()) return setErr("请输入检核名称");
    if (!f.dim) return setErr("请选择检核范围");
    if (!f.scope.length) return setErr(`请选择${f.dim}`);
    if (!f.items.length) return setErr("检核项目至少选择一项");
    const bad = f.items.find((it) => !(f.mins[it] >= 1));
    if (bad) return setErr(`请填写${bad}${MIN_UNIT[bad][0]}数量（≥1）`);
    if (!(f.stockQty >= 1)) return setErr("请填写终端入库数量（≥1件）");
    if (!f.scanStart || !f.scanEnd) return setErr("请选择扫码时间");
    if (f.scanStart && f.scanEnd && f.scanStart > f.scanEnd) return setErr("扫码开始时间不能晚于结束时间");
    if (!(f.radius >= 1)) return setErr("请填写执行范围（≥1m）");
    if (!f.execStart || !f.execEnd) return setErr("请选择检核执行时间");
    if (f.execStart > f.execEnd) return setErr("检核执行开始时间不能晚于结束时间");
    if (!(f.dailyMax >= 1)) return setErr("请填写每日最大检核上限（≥1家）");
    onSave({ ...f, dim: f.dim }, submit);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-auto bg-black/30 py-14">
      <div className="w-[760px] max-w-[95vw] rounded-lg bg-white shadow-xl">
        <div className="flex items-center justify-between border-b px-5 py-3">
          <div className="text-[15px] font-medium text-gray-800">{init ? "编辑检核任务" : "新增检核任务"}{init && <span className="ml-2 text-[12px] font-normal text-gray-400">{init.code}</span>}</div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
        </div>
        <div className="space-y-4 px-5 py-4 text-[12px]">
          {init?.status === "已驳回" && init.reason && <div className="rounded border border-rose-100 bg-rose-50 px-3 py-2 text-rose-600">驳回原因：{init.reason}</div>}
          <div className="flex items-center gap-3">
            <span className="w-28 shrink-0 text-right text-gray-600"><b className="mr-0.5 font-normal text-rose-500">*</b><A>检核名称</A></span>
            <input className={ipt} maxLength={50} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="请输入检核名称" />
          </div>
          <div className="flex items-center gap-3">
            <span className="w-28 shrink-0 text-right text-gray-600"><b className="mr-0.5 font-normal text-rose-500">*</b><A>检核范围</A></span>
            <div className="flex gap-2">
              {DIMS.map((d) => (
                <button key={d} onClick={() => { if (d !== f.dim) { setF({ ...f, dim: d, scope: [] }); setPick(true); } }}
                  className={`h-8 rounded border px-4 ${f.dim === d ? "border-[#9c1f1f] bg-[#fef2f2] text-[#9c1f1f]" : "border-gray-300 text-gray-700 hover:border-gray-400"}`}>{d}</button>
              ))}
            </div>
          </div>
          {f.dim && (
            <div className="flex items-start gap-3">
              <span className="w-28 shrink-0 pt-1.5 text-right text-gray-600"><b className="mr-0.5 font-normal text-rose-500">*</b><A>{`选择${f.dim}`}</A></span>
              <div className="flex-1">
                <button onClick={() => setPick(true)} className="flex h-8 items-center gap-1 rounded border border-gray-300 bg-white px-3 text-gray-900 hover:bg-gray-50"><Search size={12} />选择{f.dim}</button>
                {f.scope.length > 0 && (
                  <table className="mt-2 w-full border-collapse border-l border-t">
                    <thead className="bg-[#fafafa] text-left text-gray-600"><tr><th className={th}><A>{`${f.dim}编码`}</A></th><th className={th}><A>{`${f.dim}名称`}</A></th>{EXTRA_LABEL[f.dim] && <th className={th}><A>{EXTRA_LABEL[f.dim]}</A></th>}<th className={`${th} w-14`}>操作</th></tr></thead>
                    <tbody>
                      {f.scope.map((c) => { const r = lookup(c); return (
                        <tr key={c} className="border-b">
                          <td className={td}>{c}</td><td className={td}>{r?.name}</td>{EXTRA_LABEL[f.dim as Dim] && <td className={td}>{r?.extra}</td>}
                          <td className={td}><button onClick={() => setF({ ...f, scope: f.scope.filter((x) => x !== c) })} className="text-rose-600 hover:underline">删除</button></td>
                        </tr>); })}
                    </tbody>
                  </table>
                )}
                {f.scope.length > 0 && <div className="mt-1.5 text-gray-400">覆盖终端 {terminalsOf(f.dim, f.scope).length} 家，审批通过后按终端生成检核任务明细</div>}
              </div>
            </div>
          )}
          <div className="flex items-center gap-3">
            <span className="w-28 shrink-0 text-right text-gray-600"><b className="mr-0.5 font-normal text-rose-500">*</b><A>检核项目</A></span>
            <div className="flex gap-5">
              {ITEMS.map((it) => (
                <label key={it} className="flex cursor-pointer items-center gap-1.5 text-gray-800">
                  <input type="checkbox" className="accent-[#9c1f1f]" checked={f.items.includes(it)} onChange={() => setF({ ...f, items: f.items.includes(it) ? f.items.filter((x) => x !== it) : ITEMS.filter((x) => x === it || f.items.includes(x)) })} />
                  {it}
                </label>
              ))}
            </div>
          </div>
          {f.items.map((it) => (
            <div key={it} className="flex items-center gap-3">
              <span className="w-28 shrink-0 text-right text-gray-600"><b className="mr-0.5 font-normal text-rose-500">*</b><A>{it}</A></span>
              <span className="flex items-center gap-2 text-gray-600">
                {MIN_UNIT[it][0]}
                <input type="number" min={1} max={99} value={f.mins[it] || ""} onChange={(e) => setF({ ...f, mins: { ...f.mins, [it]: Math.min(99, Math.max(0, parseInt(e.target.value) || 0)) } })}
                  className={`${ipt} w-24 text-center`} />
                {MIN_UNIT[it][1]}
              </span>
            </div>
          ))}
          <div className="flex items-center gap-3">
            <span className="w-28 shrink-0 text-right text-gray-600"><b className="mr-0.5 font-normal text-rose-500">*</b><A>终端入库数量</A></span>
            <span className="flex items-center gap-2 text-gray-600">
              <input type="number" min={1} max={99999} value={f.stockQty || ""} onChange={(e) => setF({ ...f, stockQty: Math.min(99999, Math.max(0, parseInt(e.target.value) || 0)) })} placeholder="请输入" className={`${ipt} w-24 text-center`} />
              件
              <span className="text-gray-400">扫码时间内终端入库数量达到该值的终端纳入检核</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="w-28 shrink-0 text-right text-gray-600"><b className="mr-0.5 font-normal text-rose-500">*</b><A>扫码时间</A></span>
            <span className="flex items-center gap-2 text-gray-600">
              <input type="date" value={f.scanStart} onChange={(e) => setF({ ...f, scanStart: e.target.value })} className={`${ipt} w-36`} />
              <span className="text-gray-400">至</span>
              <input type="date" value={f.scanEnd} min={f.scanStart} onChange={(e) => setF({ ...f, scanEnd: e.target.value })} className={`${ipt} w-36`} />
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="w-28 shrink-0 text-right text-gray-600"><b className="mr-0.5 font-normal text-rose-500">*</b><A>执行范围</A></span>
            <span className="flex items-center gap-2 text-gray-600">
              <input type="number" min={1} max={99999} value={f.radius || ""} onChange={(e) => setF({ ...f, radius: Math.min(99999, Math.max(0, parseInt(e.target.value) || 0)) })} placeholder="请输入" className={`${ipt} w-24 text-center`} />
              m
              <span className="text-gray-400">执行人需在距终端 {f.radius || "—"} m 范围内才可执行检核</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="w-28 shrink-0 text-right text-gray-600"><b className="mr-0.5 font-normal text-rose-500">*</b><A>检核执行时间</A></span>
            <span className="flex items-center gap-2 text-gray-600">
              <input type="date" value={f.execStart} onChange={(e) => setF({ ...f, execStart: e.target.value })} className={`${ipt} w-36`} />
              <span className="text-gray-400">至</span>
              <input type="date" value={f.execEnd} min={f.execStart} onChange={(e) => setF({ ...f, execEnd: e.target.value })} className={`${ipt} w-36`} />
              <span className="text-gray-400">超过结束时间未执行的明细记为「过期未检核」</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="w-28 shrink-0 text-right text-gray-600"><b className="mr-0.5 font-normal text-rose-500">*</b><A>每日最大检核上限</A></span>
            <span className="flex items-center gap-2 text-gray-600">
              <input type="number" min={1} max={9999} value={f.dailyMax || ""} onChange={(e) => setF({ ...f, dailyMax: Math.min(9999, Math.max(0, parseInt(e.target.value) || 0)) })} placeholder="请输入" className={`${ipt} w-24 text-center`} />
              家/人
              <span className="text-gray-400">每个检核人每天最多可执行的检核明细数</span>
            </span>
          </div>
          {err && <div className="pl-[124px] text-rose-500">{err}</div>}
        </div>
        <div className="flex justify-end gap-3 border-t px-5 py-3">
          <button onClick={onClose} className="rounded border border-gray-300 px-5 py-1.5 text-[12px] hover:bg-gray-50">取消</button>
          <button onClick={() => save(false)} className="rounded border border-[#9c1f1f] px-5 py-1.5 text-[12px] text-[#9c1f1f] hover:bg-[#fef2f2]">暂存</button>
          <button onClick={() => save(true)} className="rounded bg-[#9c1f1f] px-5 py-1.5 text-[12px] text-white hover:bg-[#811919]">提交</button>
        </div>
      </div>
      {pick && f.dim && <SubAnn name="选择检核对象"><ScopePicker dim={f.dim} value={f.scope} onClose={() => setPick(false)} onOk={(v) => { setF({ ...f, scope: v }); setPick(false); }} /></SubAnn>}
    </div>
  );
}

/* ---------------- 检核任务详情 ---------------- */
function TaskDetailModal({ t, onClose }: { t: Task; onClose: () => void }) {
  const details = useStore(detailStore).filter((d) => d.taskCode === t.code);
  const terms = terminalsOf(t.dim, t.scope);
  const Field = ({ k, v }: { k: string; v: React.ReactNode }) => (
    <div className="flex border-b border-r"><span className="w-24 shrink-0 bg-[#fafafa] px-3 py-2 text-gray-500"><A>{k}</A></span><span className="px-3 py-2">{v}</span></div>
  );
  const cnt = (s: CheckStatus) => details.filter((d) => d.status === s).length;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-auto bg-black/30 py-10">
      <div className="w-[860px] max-w-[95vw] rounded-lg bg-white shadow-xl">
        <div className="flex items-center justify-between border-b px-5 py-3">
          <div className="flex items-center gap-2 text-[15px] font-medium text-gray-800">检核任务详情 <Tag cls={TASK_STYLE[t.status]} t={t.status} /></div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
        </div>
        <div className="max-h-[72vh] overflow-auto px-5 py-4 text-[12px]">
          {t.status === "已驳回" && t.reason && <div className="mb-3 rounded border border-rose-100 bg-rose-50 px-3 py-2 text-rose-600">驳回原因：{t.reason}</div>}
          <Section t="基础信息" />
          <div className="grid grid-cols-2 border-l border-t">
            <Field k="检核编码" v={t.code} /><Field k="检核名称" v={t.name} />
            <Field k="检核纬度" v={t.dim} /><Field k="覆盖终端" v={`${terms.length} 家`} />
            <Field k="执行范围" v={`${t.radius} m`} /><Field k="检核项目" v={itemText(t.items, t.mins)} />
            <Field k="终端入库数量" v={t.stockQty ? `${t.stockQty} 件` : "—"} /><Field k="扫码时间" v={t.scanStart ? `${t.scanStart} 至 ${t.scanEnd}` : "—"} /><Field k="检核执行时间" v={`${t.execStart} 至 ${t.execEnd}`} /><Field k="每日最大检核上限" v={t.dailyMax ? `${t.dailyMax} 家/人` : "—"} />
            <Field k="创建人" v={t.creator} /><Field k="创建时间" v={t.createdAt} />
          </div>
          <Section t="检核项目" />
          <div className="flex gap-3">
            {t.items.map((it) => (
              <div key={it} className="flex-1 rounded border px-4 py-3">
                <div className="text-gray-500">{it}</div>
                <div className="mt-1 text-gray-900">{MIN_UNIT[it][0]} <b className="text-[18px] font-semibold text-[#9c1f1f]">{t.mins[it]}</b> {MIN_UNIT[it][1]}</div>
              </div>
            ))}
          </div>
          <Section t={`检核对象（${t.dim}）`} />
          <table className="w-full border-collapse border-l border-t">
            <thead className="bg-[#fafafa] text-left text-gray-600"><tr><th className={th}><A>{`${t.dim}编码`}</A></th><th className={th}><A>{`${t.dim}名称`}</A></th>{EXTRA_LABEL[t.dim] && <th className={th}><A>{EXTRA_LABEL[t.dim]}</A></th>}</tr></thead>
            <tbody>{t.scope.map((c) => { const r = POOL[t.dim].find((x) => x.code === c); return <tr key={c} className="border-b"><td className={td}>{c}</td><td className={td}>{r?.name}</td>{EXTRA_LABEL[t.dim] && <td className={td}>{r?.extra}</td>}</tr>; })}</tbody>
          </table>
          {t.status === "审批通过" && (
            <>
              <Section t="执行概况" />
              <div className="grid grid-cols-6 border-l border-t text-center">
                {(["待执行", "待检核", "检核通过", "检核驳回", "过期未检核"] as CheckStatus[]).map((s) => (
                  <div key={s} className="border-b border-r py-2"><div className="text-gray-500">{s}</div><div className="mt-0.5 text-[16px] font-semibold text-gray-900">{cnt(s)}</div></div>
                ))}
                <div className="border-b border-r py-2"><div className="text-gray-500">合计</div><div className="mt-0.5 text-[16px] font-semibold text-[#9c1f1f]">{details.length}</div></div>
              </div>
            </>
          )}
          {t.logs.length > 0 && (<><Section t="流程日志" /><FlowTimeline logs={t.logs} /></>)}
        </div>
        <div className="flex justify-end border-t px-5 py-3">
          <button onClick={onClose} className="rounded border border-gray-300 px-5 py-1.5 text-[12px] hover:bg-gray-50">关闭</button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- 终端信息检核任务（主列表） ---------------- */
export function TerminalCheckTaskView() {
  return <AnnPage.Provider value="终端信息检核任务"><TaskPage /></AnnPage.Provider>;
}
function TaskPage() {
  const tasks = useStore(taskStore);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [q, setQ] = useState<Record<string, string>>({});
  const [modal, setModal] = useState<{ open: boolean; init?: Task }>({ open: false });
  const [logId, setLogId] = useState("");
  const [viewId, setViewId] = useState("");
  const [opinion, setOpinion] = useState("");
  const [toast, flash] = useToast();

  const rows = tasks.filter((t) => match(q, { code: t.code, name: t.name, dim: t.dim, status: t.status, creator: t.creator }) && inRange(q, "createdAt", t.createdAt));
  const viewTask = tasks.find((t) => t.id === viewId);
  const logTask = tasks.find((t) => t.id === logId);
  const pending = logTask?.logs[logTask.logs.length - 1];
  const update = (id: string, patch: Partial<Task>) => taskStore.set(taskStore.get().map((t) => (t.id === id ? { ...t, ...patch } : t)));
  const submitLogs = (t: Task | undefined, time: string) => [...(t?.logs || []), submitLog(ME.name, time, !!t?.logs.length, "市场专员"), PENDING("区域经理审批", "刘志远", "区域经理")];

  const save = (d: Draft & { dim: Dim }, submit: boolean) => {
    const t = now();
    const init = modal.init;
    const patch = { stockQty: d.stockQty, dailyMax: d.dailyMax, scanStart: d.scanStart, scanEnd: d.scanEnd, execStart: d.execStart, execEnd: d.execEnd, name: d.name.trim(), dim: d.dim, scope: d.scope, items: d.items, mins: d.mins, radius: d.radius, status: (submit ? "审批中" : init?.status === "已驳回" ? "已驳回" : "暂存") as TaskStatus, ...(submit ? { logs: submitLogs(init, t), reason: undefined } : {}) };
    if (init) update(init.id, patch);
    else {
      const seq = String(tasks.length + 1).padStart(4, "0");
      taskStore.set([{ id: String(Date.now()), code: `JHRW${t.replace(/\D/g, "").slice(0, 8)}${seq}`, creator: ME.name, createdAt: t, logs: [], ...patch }, ...tasks]);
    }
    setModal({ open: false });
    flash(submit ? "已提交，进入审批流程" : "已暂存");
  };

  const quickSubmit = (task: Task) => { update(task.id, { status: "审批中", reason: undefined, logs: submitLogs(task, now()) }); flash("已提交，进入审批流程"); };

  const approve = (ok: boolean) => {
    if (!logTask || !pending) return;
    if (!ok && !opinion.trim()) return flash("驳回时请填写审批意见");
    const t = now();
    const logs = [...logTask.logs.slice(0, -1), { ...pending, action: ok ? "同意" : "驳回", time: t, remark: opinion.trim() || undefined } as FlowLog];
    const n = ok ? NEXT[pending.node] : null;
    if (!ok) update(logTask.id, { logs, status: "已驳回", reason: opinion.trim() });
    else if (n) update(logTask.id, { logs: [...logs, PENDING(...n)] });
    else {
      update(logTask.id, { logs, status: "审批通过" });
      const gen = buildDetails(logTask, t);
      detailStore.set([...gen, ...detailStore.get().filter((x) => x.taskCode !== logTask.code)]);
      flash(`审批通过，已生成 ${gen.length} 条检核任务明细`);
    }
    setOpinion("");
  };

  const scopeText = (t: Task) => t.scope.map((c) => POOL[t.dim].find((r) => r.code === c)?.name || c).join("、");
  const HEAD = ["检核编码", "检核名称", "检核纬度", "检核对象", "检核项目", "终端入库数量", "扫码时间", "执行范围", "检核执行时间", "每日最大检核上限", "审批状态", "创建人", "创建时间"];
  const lnk = "flex items-center gap-1 hover:underline";
  const off = "flex items-center gap-1 text-gray-300 cursor-not-allowed";

  return (
    <main className="flex-1 overflow-auto p-4">
      <FilterBar
        fields={[
          { key: "code", label: "检核编码" },
          { key: "name", label: "检核名称" },
          { key: "creator", label: "创建人" },
          { key: "dim", label: "检核纬度", options: DIMS },
          { key: "status", label: "审批状态", options: ["暂存", "审批中", "已驳回", "审批通过"] },
          { key: "createdAt", label: "创建时间", range: true },
        ]}
        value={draft} onChange={setDraft} onSearch={() => setQ(draft)} onReset={() => { setDraft({}); setQ({}); }}
      />
      <div className="rounded bg-white">
        <div className="flex items-center gap-2 px-4 py-3">
          <AddButton onClick={() => setModal({ open: true })} />
          <ExportButton onClick={() => exportCsv("终端信息检核任务", HEAD, rows.map((t) => [t.code, t.name, t.dim, scopeText(t), itemText(t.items, t.mins), t.stockQty ? `${t.stockQty}件` : "", t.scanStart ? `${t.scanStart}~${t.scanEnd}` : "", `${t.radius}m`, `${t.execStart}~${t.execEnd}`, t.dailyMax ? `${t.dailyMax}家/人` : "", t.status, t.creator, t.createdAt]))} />
        </div>
        <div className="overflow-auto">
          <table className="w-full min-w-[1100px] border-collapse text-[12px]">
            <thead><tr className="bg-[#fafafa] text-left text-gray-600">{["序号", "检核编码", "检核名称", "检核纬度", "审批状态", "创建人", "创建时间", "操作"].map((h) => <th key={h} className={th}><A>{h}</A></th>)}</tr></thead>
            <tbody>
              {rows.map((t, i) => {
                const editable = t.status === "暂存" || t.status === "已驳回";
                return (
                  <tr key={t.id} className="border-b hover:bg-[#fef9f9]">
                    <td className={`${td} text-center`}>{i + 1}</td>
                    <td className={td}><button onClick={() => setViewId(t.id)} className="text-[#9c1f1f] hover:underline">{t.code}</button></td>
                    <td className={td}>
                      <div>{t.name}</div>
                      <div className="mt-0.5 max-w-[320px] truncate text-[11px] text-gray-400" title={scopeText(t)}>{scopeText(t)} · {itemText(t.items, t.mins)} · 范围 {t.radius}m</div>
                    </td>
                    <td className={td}>{t.dim}</td>
                    <td className={td}><Tag cls={TASK_STYLE[t.status]} t={t.status} /></td>
                    <td className={td}>{t.creator}</td>
                    <td className={td}>{t.createdAt}</td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <button disabled={!editable} onClick={() => setModal({ open: true, init: t })} className={editable ? `${lnk} text-[#9c1f1f]` : off} title={editable ? "" : "仅暂存/已驳回可编辑"}><Pencil size={12} />编辑</button>
                        <button disabled={!editable} onClick={() => quickSubmit(t)} className={editable ? `${lnk} text-[#9c1f1f]` : off}><Send size={12} />提交</button>
                        {t.status !== "暂存" && <button onClick={() => setLogId(t.id)} className={`${lnk} text-gray-600`}><GitCommitVertical size={12} />流程日志</button>}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && <tr><td colSpan={8} className="py-12 text-center text-gray-400">暂无数据</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-2.5 text-right text-[12px] text-gray-500">共 {rows.length} 条</div>
      </div>

      {viewTask && <SubAnn name="检核任务详情"><TaskDetailModal t={viewTask} onClose={() => setViewId("")} /></SubAnn>}
      {modal.open && <SubAnn name="新增/编辑检核任务"><TaskModal key={modal.init?.id || "new"} init={modal.init} onClose={() => setModal({ open: false })} onSave={save} /></SubAnn>}

      {logTask && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={() => { setLogId(""); setOpinion(""); }}>
          <div className="flex h-full w-[480px] max-w-[95vw] flex-col bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b px-5 py-3">
              <div className="text-[15px] font-medium text-gray-800">流程日志 · {logTask.code}</div>
              <button onClick={() => { setLogId(""); setOpinion(""); }} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
            </div>
            <div className="flex-1 overflow-auto px-5 py-4 text-[12px]">
              <div className="mb-4 space-y-1 rounded bg-gray-50 px-3 py-2 text-gray-600">
                <div className="text-[13px] text-gray-900">{logTask.name}</div>
                <div>检核纬度：{logTask.dim}　检核项目：{itemText(logTask.items, logTask.mins)}　执行范围：{logTask.radius} m</div>
                <div>检核对象：{scopeText(logTask)}</div>
              </div>
              <FlowTimeline logs={logTask.logs} />
              {logTask.status === "审批中" && pending?.action === "待审批" && (
                <div className="mt-5 rounded border border-dashed border-amber-300 bg-amber-50/40 p-3">
                  <div className="mb-2 text-gray-600">模拟审批（当前节点：{pending.node} · {pending.operator}）</div>
                  <textarea rows={2} value={opinion} onChange={(e) => setOpinion(e.target.value)} placeholder="审批意见，驳回必填" className="w-full rounded border border-gray-300 p-2 outline-none focus:border-[#9c1f1f]" />
                  <div className="mt-2 flex justify-end gap-2">
                    <button onClick={() => approve(false)} className="flex items-center gap-1 rounded border border-rose-300 bg-white px-4 py-1.5 text-rose-600 hover:bg-rose-50"><Ban size={12} />驳回</button>
                    <button onClick={() => approve(true)} className="flex items-center gap-1 rounded bg-[#9c1f1f] px-4 py-1.5 text-white hover:bg-[#811919]"><Check size={12} />同意</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      <Toast msg={toast} />
    </main>
  );
}

/* ---------------- 示意照片 ---------------- */
const HUES = ["#9c1f1f", "#b45309", "#1d4ed8", "#047857", "#7c3aed"];
export function Photo({ kind, seed, variant, label }: { kind: "门头" | "陈列" | "执照"; seed: number; variant: 0 | 1; label: string }) {
  const c = HUES[(seed + variant) % HUES.length];
  return (
    <figure className="flex-1">
      <div className="relative aspect-[4/3] overflow-hidden rounded border bg-gradient-to-b from-sky-100 to-gray-100">
        {kind === "执照" ? (
          <svg viewBox="0 0 160 120" className="h-full w-full">
            <rect x="0" y="0" width="160" height="120" fill={variant ? "#e7e5e4" : "#f5f5f4"} />
            <rect x="22" y="8" width="116" height="104" fill="#fffbeb" stroke="#b45309" strokeWidth="2" />
            <rect x="26" y="12" width="108" height="96" fill="none" stroke="#d97706" strokeWidth="0.6" />
            <circle cx="80" cy="26" r="7" fill="#dc2626" opacity="0.85" />
            <text x="80" y="46" textAnchor="middle" fontSize="10" fill="#7c2d12" fontWeight="700">营 业 执 照</text>
            {[58, 68, 78, 88].map((y, k) => <rect key={y} x="36" y={y} width={k % 2 ? 60 : 80} height="3" fill="#a8a29e" />)}
            <rect x="104" y="80" width="20" height="20" fill="#1c1917" opacity="0.8" />
            <circle cx="112" cy="98" r="10" fill="none" stroke="#dc2626" strokeWidth="1.5" opacity="0.7" />
          </svg>
        ) : kind === "门头" ? (
          <svg viewBox="0 0 160 120" className="h-full w-full">
            <rect x="0" y="96" width="160" height="24" fill="#d6d3d1" />
            <rect x="18" y="30" width="124" height="70" fill="#f5f5f4" stroke="#a8a29e" />
            <rect x="12" y="20" width="136" height="20" rx="2" fill={c} />
            <text x="80" y="34" textAnchor="middle" fontSize="10" fill="#fff" fontWeight="700">西凤酒 · 名烟名酒</text>
            <rect x="30" y="50" width="40" height="46" fill="#bae6fd" stroke="#78716c" />
            <rect x="90" y="50" width="40" height="34" fill="#bae6fd" stroke="#78716c" />
            {variant === 1 && <rect x="88" y="86" width="44" height="10" fill="#fde68a" />}
          </svg>
        ) : (
          <svg viewBox="0 0 160 120" className="h-full w-full">
            <rect x="10" y="8" width="140" height="106" fill="#e7e5e4" stroke="#a8a29e" />
            {[30, 62, 94].map((y, r) => (
              <g key={y}>
                <rect x="10" y={y} width="140" height="4" fill="#78716c" />
                {Array.from({ length: 7 - ((r + variant + seed) % 2) }).map((_, k) => (
                  <rect key={k} x={18 + k * 19} y={y - 20} width="11" height="20" rx="2" fill={k % 3 === variant ? c : "#57534e"} />
                ))}
              </g>
            ))}
          </svg>
        )}
        <span className="absolute left-1.5 top-1.5 rounded bg-black/55 px-1.5 py-0.5 text-[10px] text-white">{label}</span>
      </div>
    </figure>
  );
}

const MinBadge = ({ got, min, unit }: { got: number; min: number; unit: string }) => (
  <span className={`ml-1 rounded px-1.5 py-0.5 text-[11px] font-normal ${got >= min ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"}`}>已上传 {got}{unit} / 最低 {min}{unit}</span>
);

/* ---------------- 查看/检核弹窗 ---------------- */
function CheckModal({ d, view, onClose, onDone }: { d: Detail; view?: boolean; onClose: () => void; onDone: (ok: boolean) => void }) {
  const canAct = !view && d.status === "待检核";
  const photoCnt = (it: Item) => d.photos?.[it] ?? d.mins[it] + (d.seed % 2);
  const Field = ({ k, v }: { k: string; v: string }) => (
    <div className="flex border-b border-r"><span className="w-24 shrink-0 bg-[#fafafa] px-3 py-2 text-gray-500"><A>{k}</A></span><span className="px-3 py-2">{v || "—"}</span></div>
  );
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-auto bg-black/30 py-10">
      <div className="w-[900px] max-w-[95vw] rounded-lg bg-white shadow-xl">
        <div className="flex items-center justify-between border-b px-5 py-3">
          <div className="flex items-center gap-2 text-[15px] font-medium text-gray-800">{canAct ? "终端检核" : "检核明细详情"} <Tag cls={CHECK_STYLE[d.status]} t={d.status} /><span className="text-[12px] font-normal text-gray-400">{d.detailCode} · {d.detailName}</span></div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
        </div>
        <div className="max-h-[70vh] overflow-auto px-5 py-4 text-[12px]">
          <Section t="基础信息" />
          <div className="grid grid-cols-2 border-l border-t"><Field k="检核明细编码" v={d.detailCode} /><Field k="检核明细名称" v={d.detailName} /><Field k="终端编码" v={d.termCode} /><Field k="终端名称" v={d.termName} />
            <div className="col-span-2"><Field k="终端地址" v={termAddr(d.termCode)} /></div>
            <Field k="终端入库数量" v={d.stockQty ? `${d.stockQty} 件` : ""} /><Field k="扫码时间" v={d.scanStart ? `${d.scanStart} 至 ${d.scanEnd}` : ""} /><Field k="检核执行时间" v={`${d.execStart} 至 ${d.execEnd}`} /></div>

          <Section t="检核类型" />
          {d.status === "待执行" && <div className="rounded bg-gray-50 px-3 py-6 text-center text-gray-400">执行人尚未执行，暂无检核资料</div>}
          {d.status === "过期未检核" && <div className="mb-3 rounded border border-orange-200 bg-orange-50 px-3 py-2 text-orange-600">该明细已超过检核期限未完成检核，状态已锁定为「过期未检核」，不可再操作</div>}
          {d.status !== "待执行" && (
            <div className="space-y-3">
              {d.items.includes("门头照") && (
                <div className="rounded border p-3">
                  <div className="mb-2 flex items-center gap-1.5 font-medium text-gray-800"><Store size={14} className="text-[#9c1f1f]" /><A>门头照</A> <MinBadge got={photoCnt("门头照")} min={d.mins["门头照"]} unit="张" /></div>
                  <div className="flex gap-3">
                    <div className="w-[30%] shrink-0"><Photo kind="门头" seed={d.seed} variant={0} label="原门头照" /></div>
                    <div className="grid flex-1 grid-cols-3 gap-2 border-l pl-3">{Array.from({ length: photoCnt("门头照") }, (_, k) => <Photo key={k} kind="门头" seed={d.seed + k} variant={1} label={`检核照片 ${k + 1}`} />)}</div>
                  </div>
                </div>
              )}
              {d.items.includes("陈列照") && (
                <div className="rounded border p-3">
                  <div className="mb-2 flex items-center gap-1.5 font-medium text-gray-800"><LayoutGrid size={14} className="text-[#9c1f1f]" /><A>陈列照</A> <MinBadge got={photoCnt("陈列照")} min={d.mins["陈列照"]} unit="张" /></div>
                  <div className="flex gap-3">
                    <div className="w-[30%] shrink-0"><Photo kind="陈列" seed={d.seed} variant={0} label="原陈列照" /></div>
                    <div className="grid flex-1 grid-cols-3 gap-2 border-l pl-3">{Array.from({ length: photoCnt("陈列照") }, (_, k) => <Photo key={k} kind="陈列" seed={d.seed + k} variant={1} label={`检核照片 ${k + 1}`} />)}</div>
                  </div>
                </div>
              )}
              {d.items.includes("营业执照") && (() => {
                const o = oldLicense(d.termCode);
                const n = d.license ?? o;
                const rows: [string, keyof License][] = [["营业执照编码", "code"], ["营业执照名称", "name"], ["法人", "legal"]];
                const changed = rows.filter(([, k]) => o[k] !== n[k]).length;
                // 企查查核验结果（原型：按明细 seed 确定性生成）
                const valid = d.seed % 5 !== 3;
                const biz = ["存续（在营、开业、在册）", "存续（在营、开业、在册）", "在业", "存续（在营、开业、在册）", "吊销，未注销", "注销"][d.seed % 6];
                const bizOk = biz.startsWith("存续") || biz === "在业";
                return (
                  <div className="rounded border p-3">
                    <div className="mb-2 flex items-center gap-1.5 font-medium text-gray-800"><FileBadge size={14} className="text-[#9c1f1f]" /><A>营业执照</A> <MinBadge got={photoCnt("营业执照")} min={d.mins["营业执照"]} unit="张" />
                      <span className={`ml-1 rounded px-1.5 py-0.5 text-[11px] font-normal ${changed ? "bg-amber-50 text-amber-600" : "bg-gray-100 text-gray-500"}`}>{changed ? `${changed} 项信息有变化` : "信息无变化"}</span>
                    </div>
                    <div className="flex gap-3">
                      <div className="w-[30%] shrink-0"><Photo kind="执照" seed={d.seed} variant={0} label="原营业执照" /></div>
                      <div className="grid flex-1 grid-cols-3 gap-2 border-l pl-3">{Array.from({ length: photoCnt("营业执照") }, (_, k) => <Photo key={k} kind="执照" seed={d.seed + k} variant={1} label={`检核照片 ${k + 1}`} />)}</div>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-[12px]">
                      <div className="flex items-center gap-2 rounded border px-3 py-2"><span className="text-gray-500"><A>营业执照是否正确</A></span>
                        <span className={`ml-auto rounded px-1.5 py-0.5 font-medium ${valid ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"}`}>{valid ? "正确" : "不正确"}</span>
                        {!valid && <span className="text-[11px] text-red-500">执照编码与企业名称不匹配</span>}
                      </div>
                      <div className="flex items-center gap-2 rounded border px-3 py-2"><span className="text-gray-500"><A>企业经营状态</A></span>
                        <span className={`ml-auto rounded px-1.5 py-0.5 font-medium ${bizOk ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"}`}>{biz}</span>
                      </div>
                    </div>
                    <table className="mt-3 w-full border-collapse border text-[12px]">
                      <thead><tr className="bg-[#fafafa] text-left text-gray-500">{["字段", "原数据（终端档案）", "检核数据（本次采集）"].map((h) => <th key={h} className="border px-3 py-2 font-medium"><A>{h}</A></th>)}</tr></thead>
                      <tbody>
                        {rows.map(([l, k]) => {
                          const diff = o[k] !== n[k];
                          return (
                            <tr key={k} className={diff ? "bg-amber-50/60" : ""}>
                              <td className="w-28 border px-3 py-2 text-gray-500"><A>{l}</A></td>
                              <td className={`border px-3 py-2 ${diff ? "text-gray-400 line-through" : "text-gray-700"}`}>{o[k]}</td>
                              <td className={`border px-3 py-2 ${diff ? "font-medium text-amber-700" : "text-gray-700"}`}>{n[k]}{diff && <span className="ml-1.5 rounded bg-amber-100 px-1 text-[10px] text-amber-700">已变更</span>}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                );
              })()}
              {d.items.includes("商品扫码") && (
                <div className="rounded border p-3">
                  <div className="mb-2 flex items-center gap-1.5 font-medium text-gray-800"><ScanLine size={14} className="text-[#9c1f1f]" /><A>商品扫码</A> <MinBadge got={d.scans.length} min={d.mins.商品扫码} unit="个" /></div>
                  <div className="overflow-auto">
                    <table className="w-full min-w-[1800px] border-collapse border-l border-t">
                      <thead className="bg-[#fafafa] text-left text-gray-600"><tr>{["码值", "码值类型", "产品编码", "产品名称", "订单编码", "厂家出库经销商编码", "厂家出库经销商名称", "厂家出库时间", "入库经销商编码", "入库经销商名称", "经销商入库时间", "经销商扫码入库地址", "入库终端编码", "入库终端信息", "终端扫码时间", "终端扫码地址"].map((h) => <th key={h} className={`${th} whitespace-nowrap`}><A>{h}</A></th>)}</tr></thead>
                      <tbody>
                        {d.scans.map((s) => { const r = scanTrace(s, d); return (
                          <tr key={s.code} className="border-b whitespace-nowrap">
                            <td className={`${td} font-mono`}>{s.code}</td><td className={td}>{s.unit}</td><td className={td}>{s.prodCode}</td><td className={td}>{s.prodName}</td><td className={`${td} font-mono`}>{r.orderCode}</td>
                            <td className={td}>{r.mfrDealerCode}</td><td className={td}>{r.mfrDealerName}</td><td className={td}>{r.mfrOutTime}</td>
                            <td className={td}>{s.dealerCode}</td><td className={td}>{s.dealerName}</td><td className={td}>{r.dealerInTime}</td><td className={td}>{r.dealerInAddr}</td>
                            <td className={td}>{s.termCode}</td><td className={td}>{s.termName}</td><td className={td}>{r.termScanTime}</td><td className={td}>{r.termScanAddr}</td>
                          </tr>
                        ); })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          <Section t="检核人信息" />
          <div className="grid grid-cols-3 border-l border-t">
            <Field k="检核人编码" v={d.checker?.code || (canAct ? ME.code : "")} />
            <Field k="检核人名称" v={d.checker?.name || (canAct ? ME.name : "")} />
            <Field k="检核时间" v={d.checker?.time || ""} />
          </div>
          <div className="grid grid-cols-3 border-l">
            <div className="col-span-2"><Field k="检核地址" v={d.execAddr || ""} /></div>
            <Field k="距离误差" v={d.execDist != null ? `${d.execDist}m` : ""} />
          </div>
        </div>
        {canAct && (
          <div className="flex justify-end gap-3 border-t px-5 py-3">
            <button onClick={() => onDone(false)} className="flex items-center gap-1 rounded border border-rose-300 px-5 py-1.5 text-[12px] text-rose-600 hover:bg-rose-50"><Ban size={12} />驳回</button>
            <button onClick={() => onDone(true)} className="flex items-center gap-1 rounded bg-[#9c1f1f] px-5 py-1.5 text-[12px] text-white hover:bg-[#811919]"><Check size={12} />通过</button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- 检核任务明细 ---------------- */
export function TerminalCheckDetailView() {
  return <AnnPage.Provider value="检核任务明细"><DetailPage /></AnnPage.Provider>;
}
function DetailPage() {
  const list = useStore(detailStore);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [q, setQ] = useState<Record<string, string>>({});
  const [openId, setOpenId] = useState("");
  const [viewMode, setViewMode] = useState(false);
  const [toast, flash] = useToast();
  const rows = list.filter((d) => match(q, { detailCode: d.detailCode, detailName: d.detailName, taskCode: d.taskCode, taskName: d.taskName, termCode: d.termCode, termName: d.termName, execName: d.execName, status: d.status }) && inRange(q, "issuedAt", d.issuedAt) && inRange(q, "execTime", d.execTime));
  const cur = list.find((d) => d.id === openId);
  const HEAD = ["检核明细编码", "检核明细名称", "检核编码", "检核名称", "终端编码", "终端名称", "执行下发时间", "执行人编码", "执行人名称", "执行时间", "检核状态", "检核人编码", "检核人名称", "检核时间"];

  const done = (ok: boolean) => {
    if (!cur) return;
    detailStore.set(list.map((d) => (d.id === cur.id ? { ...d, status: ok ? "检核通过" : "检核驳回", rejectReason: ok ? d.rejectReason : "检核资料不完整，请补充清晰、有效的现场资料后重新提交", checker: { ...ME, time: now() } } : d)));
    setOpenId("");
    flash(ok ? "检核通过" : "已驳回");
  };

  return (
    <main className="flex-1 overflow-auto p-4">
      <FilterBar
        fields={[
          { key: "detailCode", label: "检核明细编码" },
          { key: "detailName", label: "检核明细名称" },
          { key: "taskCode", label: "检核编码" },
          { key: "taskName", label: "检核名称" },
          { key: "termCode", label: "终端编码" },
          { key: "termName", label: "终端名称" },
          { key: "execName", label: "执行人名称" },
          { key: "status", label: "检核状态", options: ["待执行", "待检核", "检核通过", "检核驳回", "过期未检核"] },
          { key: "issuedAt", label: "检核推送时间", range: true },
          { key: "execTime", label: "检核执行时间", range: true },
        ]}
        value={draft} onChange={setDraft} onSearch={() => setQ(draft)} onReset={() => { setDraft({}); setQ({}); }}
      />
      <div className="rounded bg-white">
        <div className="flex items-center gap-2 px-4 py-3">
          <ExportButton onClick={() => exportCsv("检核任务明细", HEAD, rows.map((d) => [d.detailCode, d.detailName, d.taskCode, d.taskName, d.termCode, d.termName, d.issuedAt, d.execCode, d.execName, d.execTime, d.status, d.checker?.code ?? "", d.checker?.name ?? "", d.checker?.time ?? ""]))} />
        </div>
        <div className="overflow-auto">
          <table className="w-full min-w-[1900px] border-collapse text-[12px]">
            <thead><tr className="bg-[#fafafa] text-left text-gray-600">{["序号", ...HEAD, "操作"].map((h) => <th key={h} className={th}><A>{h}</A></th>)}</tr></thead>
            <tbody>
              {rows.map((d, i) => (
                <tr key={d.id} className="border-b hover:bg-[#fef9f9]">
                  <td className={`${td} text-center`}>{i + 1}</td>
                  <td className={td}><button onClick={() => { setViewMode(true); setOpenId(d.id); }} className="text-[#9c1f1f] hover:underline">{d.detailCode}</button></td>
                  <td className={td}>{d.detailName}</td>
                  <td className={td}>{d.taskCode}</td>
                  <td className={td}>{d.taskName}</td>
                  <td className={td}>{d.termCode}</td>
                  <td className={td}>{d.termName}</td>
                  <td className={td}>{d.issuedAt}</td>
                  <td className={td}>{d.execCode}</td>
                  <td className={td}>{d.execName}</td>
                  <td className={td}>{d.execTime || "—"}</td>
                  <td className={td}><Tag cls={CHECK_STYLE[d.status]} t={d.status} /></td>
                  <td className={td}>{d.checker?.code || "—"}</td>
                  <td className={td}>{d.checker?.name || "—"}</td>
                  <td className={td}>{d.checker?.time || "—"}</td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    {d.status === "待检核"
                      ? <button onClick={() => { setViewMode(false); setOpenId(d.id); }} className="flex items-center gap-1 text-[#9c1f1f] hover:underline"><Check size={12} />检核</button>
                      : <span className="flex cursor-not-allowed items-center gap-1 text-gray-300" title="仅待检核状态可检核"><Check size={12} />检核</span>}
                  </td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={16} className="py-12 text-center text-gray-400">暂无数据，检核任务审批通过后自动生成</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-2.5 text-right text-[12px] text-gray-500">共 {rows.length} 条</div>
      </div>
      {cur && <SubAnn name="检核详情"><CheckModal d={cur} view={viewMode} onClose={() => setOpenId("")} onDone={done} /></SubAnn>}
      <Toast msg={toast} />
    </main>
  );
}

/* ---------------- 检核任务统计 ---------------- */
// 已检核：执行人已提交（待检核/检核通过/检核驳回）；未检核：待执行、过期未检核
const isDone = (d: Detail) => d.status !== "待执行" && d.status !== "过期未检核";
export function TerminalCheckStatView() {
  return <AnnPage.Provider value="检核任务统计"><StatPage /></AnnPage.Provider>;
}
function StatPage() {
  const tasks = useStore(taskStore);
  const details = useStore(detailStore);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [q, setQ] = useState<Record<string, string>>({});
  const [openCode, setOpenCode] = useState("");
  const [pDraft, setPDraft] = useState<Record<string, string>>({});
  const [pq, setPq] = useState<Record<string, string>>({});
  const open = (c: string) => { setPDraft({}); setPq({}); setOpenCode(c); };
  const stats = tasks.filter((t) => t.status === "审批通过").map((t) => {
    const ds = details.filter((d) => d.taskCode === t.code);
    const done = ds.filter(isDone).length;
    return { t, ds, total: ds.length, done, undone: ds.length - done };
  }).filter((s) => s.total > 0 && match(q, { code: s.t.code, name: s.t.name, dim: s.t.dim, creator: s.t.creator }) && inRange(q, "exec", s.t.execStart) && (!q.prog || (q.prog === "已完成" ? s.undone === 0 : s.undone > 0))).sort((a, b) => b.t.createdAt.localeCompare(a.t.createdAt));
  const HEAD = ["检核编码", "检核名称", "检核执行时间", "终端数量", "已检核终端数量", "未检核终端数量"];
  const cur = stats.find((s) => s.t.code === openCode);
  const people = cur ? Object.values(cur.ds.reduce<Record<string, { code: string; name: string; total: number; done: number; pending: number; expired: number }>>((m, d) => {
    const p = (m[d.execCode] ??= { code: d.execCode, name: d.execName, total: 0, done: 0, pending: 0, expired: 0 });
    p.total++;
    if (isDone(d)) p.done++; else if (d.status === "过期未检核") p.expired++; else p.pending++;
    return m;
  }, {})).filter((p) => match(pq, { code: p.code, name: p.name }) && (!pq.prog || (pq.prog === "已完成" ? p.done === p.total : p.done < p.total))) : [];
  const PHEAD = ["执行人编码", "执行人名称", "应检核终端数", "已检核终端数", "未检核终端数", "其中过期未检核"];

  return (
    <main className="flex-1 overflow-auto p-4">
      <FilterBar
        fields={[
          { key: "code", label: "检核编码" },
          { key: "name", label: "检核名称" },
          { key: "dim", label: "检核纬度", options: ["分公司", "经销商", "业务员", "终端"] },
          { key: "creator", label: "创建人" },
          { key: "prog", label: "完成情况", options: ["已完成", "未完成"] },
          { key: "exec", label: "检核执行时间", range: true },
        ]}
        value={draft} onChange={setDraft} onSearch={() => setQ(draft)} onReset={() => { setDraft({}); setQ({}); }}
      />
      <div className="rounded bg-white">
        <div className="flex items-center gap-2 px-4 py-3">
          <ExportButton onClick={() => exportCsv("检核任务统计", HEAD, stats.map((s) => [s.t.code, s.t.name, `${s.t.execStart}~${s.t.execEnd}`, s.total, s.done, s.undone]))} />
        </div>
        <div className="overflow-auto">
          <table className="w-full min-w-[1100px] border-collapse text-[12px]">
            <thead><tr className="bg-[#fafafa] text-left text-gray-600">{["序号", ...HEAD, "操作"].map((h) => <th key={h} className={th}><A>{h}</A></th>)}</tr></thead>
            <tbody>
              {stats.map((s, i) => (
                <tr key={s.t.id} className="border-b hover:bg-[#fef9f9]">
                  <td className={`${td} text-center`}>{i + 1}</td>
                  <td className={td}>{s.t.code}</td>
                  <td className={td}>{s.t.name}</td>
                  <td className={td}>{s.t.execStart} 至 {s.t.execEnd}</td>
                  <td className={`${td} font-medium`}>{s.total}</td>
                  <td className={`${td} text-emerald-600`}>{s.done}</td>
                  <td className={`${td} ${s.undone ? "text-rose-600" : "text-gray-400"}`}>{s.undone}</td>
                  <td className={td}><button onClick={() => open(s.t.code)} className="text-[#9c1f1f] hover:underline">查看明细</button></td>
                </tr>
              ))}
              {stats.length === 0 && <tr><td colSpan={8} className="py-12 text-center text-gray-400">暂无数据</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-2.5 text-right text-[12px] text-gray-500">共 {stats.length} 条</div>
      </div>

      {cur && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={() => setOpenCode("")}>
          <SubAnn name="查看明细">
          <div className="flex h-full w-[900px] max-w-[95vw] flex-col bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b px-5 py-3">
              <div className="text-[15px] font-medium text-gray-800">人员检核明细<span className="ml-2 text-[12px] font-normal text-gray-400">{cur.t.code} · {cur.t.name}</span></div>
              <button onClick={() => setOpenCode("")} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
            </div>
            <div className="flex-1 overflow-auto px-5 py-4 text-[12px]">
              <div className="-mx-1 mb-3 [&>*]:mb-0">
                <FilterBar
                  fields={[{ key: "code", label: "执行人编码" }, { key: "name", label: "执行人名称" }, { key: "prog", label: "完成情况", options: ["已完成", "未完成"] }]}
                  value={pDraft} onChange={setPDraft} onSearch={() => setPq(pDraft)} onReset={() => { setPDraft({}); setPq({}); }}
                />
              </div>
              <div className="mb-2 flex justify-end">
                <ExportButton onClick={() => exportCsv(`人员检核明细-${cur.t.code}`, PHEAD, people.map((p) => [p.code, p.name, p.total, p.done, p.pending + p.expired, p.expired]))} />
              </div>
              <table className="w-full border-collapse border-l border-t">
                <thead><tr className="bg-[#fafafa] text-left text-gray-600">{["序号", ...PHEAD].map((h) => <th key={h} className={th}><A>{h}</A></th>)}</tr></thead>
                <tbody>
                  {people.map((p, i) => (
                    <tr key={p.code} className="border-b">
                      <td className={`${td} text-center`}>{i + 1}</td>
                      <td className={td}>{p.code}</td>
                      <td className={td}>{p.name}</td>
                      <td className={`${td} font-medium`}>{p.total}</td>
                      <td className={`${td} text-emerald-600`}>{p.done}</td>
                      <td className={`${td} ${p.pending + p.expired ? "text-rose-600" : "text-gray-400"}`}>{p.pending + p.expired}</td>
                      <td className={`${td} ${p.expired ? "text-orange-600" : "text-gray-400"}`}>{p.expired}</td>
                    </tr>
                  ))}
                  {people.length === 0 && <tr><td colSpan={7} className="border-r py-10 text-center text-gray-400">暂无数据</td></tr>}
                </tbody>
              </table>
              <div className="mt-2 text-gray-400">已检核：执行人已提交（待检核、检核通过、检核驳回）；未检核：待执行、过期未检核。</div>
            </div>
          </div>
          </SubAnn>
        </div>
      )}
    </main>
  );
}
