import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { A, AnnPage } from "./WebFilterBar";
import { ChevronLeft, Plus, MapPin, Phone, User, Pencil, Crosshair, MoreHorizontal, CircleDot, Signal, Wifi, BatteryFull, ChevronRight, GitCommitVertical, ClipboardList, Truck, ListChecks, FileSignature, Megaphone, Settings, MessageSquareMore, BadgeJapaneseYen, Wallet, ReceiptText, Store, Coins, Flag, Smile, MapPinned, History, Search } from "lucide-react";

export type Status = "审批中" | "已驳回" | "审批通过";
export type BillType = "新增" | "变更";
export interface Addr {
  billType?: BillType; // 单据类型，缺省为新增
  srcId?: string; // 变更单据关联的原审批通过地址
  replacedBy?: string; // 已被某变更单据替代
  remark?: string;
  dealer?: string; // 客户名称（经销商）
  initiator?: string; // 发起人
  initiatorRole?: "经销商" | "业务员";
  branch?: string; // 发起人分公司
  id: string;
  name: string;
  phone: string;
  province: string;
  city: string;
  district: string;
  detail: string;
  status: Status;
  reason?: string;
  createdAt: string;
  logs: FlowLog[];
}

export interface FlowLog {
  node: string;
  operator: string;
  role: string;
  action: "提交" | "同意" | "驳回" | "待审批";
  time?: string;
  remark?: string;
}

export const DEALER_ACCOUNT = "任丘市华岐酒类有限公司";
// 业务员王海涛负责的经销商
export const MY_DEALERS = [
  { code: "JXS610023", name: "西安曲江酒业有限公司" },
  { code: "JXS610037", name: "宝鸡凤鸣商贸有限公司" },
  { code: "JXS610052", name: "咸阳秦都酒类经营部" },
  { code: "JXS130018", name: DEALER_ACCOUNT },
];
export const submitLog = (name: string, time: string, again?: boolean, role = "经销商"): FlowLog => ({ node: again ? "重新提交" : "发起申请", operator: name, role, action: "提交", time });
export const PENDING = (node: string, operator: string, role: string): FlowLog => ({ node, operator, role, action: "待审批" });

export const REGIONS: Record<string, Record<string, string[]>> = {
  陕西省: {
    西安市: ["雁塔区", "碑林区", "未央区", "长安区", "高新区"],
    宝鸡市: ["凤翔区", "渭滨区", "金台区", "岐山县"],
    咸阳市: ["秦都区", "渭城区", "兴平市"],
  },
  河北省: {
    邢台市: ["任丘市", "襄都区", "信都区"],
    石家庄市: ["长安区", "桥西区", "裕华区"],
  },
  河南省: {
    郑州市: ["金水区", "二七区", "中原区"],
    洛阳市: ["西工区", "老城区", "涧西区"],
  },
};

const INIT: Addr[] = [
  { id: "1", remark: "仓库收货时间 8:30-17:30", name: "张建国", phone: "13891234567", province: "陕西省", city: "宝鸡市", district: "凤翔区", detail: "柳林镇西凤路 88 号 西凤酒厂南门仓库", status: "审批通过", createdAt: "2026-09-12 10:24", logs: [submitLog("任丘市华岐酒类有限公司", "2026-09-12 10:24"), { node: "区域经理审批", operator: "刘志远", role: "区域经理", action: "同意", time: "2026-09-12 14:10", remark: "地址核实无误" }, { node: "物流部审批", operator: "陈晓东", role: "物流专员", action: "同意", time: "2026-09-13 09:02" }] },
  { id: "2", remark: "到达前请提前电话联系", name: "李秀兰", phone: "13700298811", province: "陕西省", city: "西安市", district: "雁塔区", detail: "科技路 33 号 华岐商贸大厦 1 层", status: "审批中", createdAt: "2026-10-06 15:02", logs: [submitLog("任丘市华岐酒类有限公司", "2026-10-06 15:02"), { node: "区域经理审批", operator: "刘志远", role: "区域经理", action: "同意", time: "2026-10-07 10:36" }, PENDING("物流部审批", "陈晓东", "物流专员")] },
  { id: "3", name: "王立强", phone: "15132007788", province: "河北省", city: "邢台市", district: "任丘市", detail: "会战道东段 任丘市华岐酒类有限公司", status: "已驳回", reason: "详细地址缺少门牌号，请补充后重新提交", createdAt: "2026-10-02 09:41", logs: [submitLog("任丘市华岐酒类有限公司", "2026-10-02 09:41"), { node: "区域经理审批", operator: "刘志远", role: "区域经理", action: "驳回", time: "2026-10-02 16:20", remark: "详细地址缺少门牌号，请补充后重新提交" }] },
  { id: "4", name: "赵敏", phone: "18603715520", province: "河南省", city: "郑州市", district: "金水区", detail: "花园路 126 号 金水仓储中心 B 座", status: "审批通过", createdAt: "2026-08-28 17:16", logs: [submitLog("任丘市华岐酒类有限公司", "2026-08-28 17:16"), { node: "区域经理审批", operator: "孙浩", role: "区域经理", action: "同意", time: "2026-08-29 08:45" }, { node: "物流部审批", operator: "陈晓东", role: "物流专员", action: "同意", time: "2026-08-29 11:30" }] },
  { id: "5", dealer: "西安曲江酒业有限公司", initiator: "王海涛", initiatorRole: "业务员", branch: "陕西分公司", name: "周鹏", phone: "13991870023", province: "陕西省", city: "西安市", district: "雁塔区", detail: "曲江池东路 199 号 曲江酒业物流园 3 号库", remark: "业务员代经销商维护", status: "审批中", createdAt: "2026-10-07 11:18", logs: [submitLog("王海涛", "2026-10-07 11:18", false, "业务员"), PENDING("区域经理审批", "刘志远", "区域经理")] },
  { id: "6", dealer: "宝鸡凤鸣商贸有限公司", initiator: "王海涛", initiatorRole: "业务员", branch: "陕西分公司", name: "杜文静", phone: "18729105566", province: "陕西省", city: "宝鸡市", district: "渭滨区", detail: "经二路 56 号 凤鸣商贸配送中心", status: "审批通过", createdAt: "2026-09-20 09:05", logs: [submitLog("王海涛", "2026-09-20 09:05", false, "业务员"), { node: "区域经理审批", operator: "刘志远", role: "区域经理", action: "同意", time: "2026-09-20 15:40" }, { node: "物流部审批", operator: "陈晓东", role: "物流专员", action: "同意", time: "2026-09-21 10:12" }] },
  { id: "7", billType: "变更", srcId: "4", remark: "原仓库租约到期，迁至新仓，收货人同步更换", name: "周凯", phone: "13633851290", province: "河南省", city: "郑州市", district: "管城回族区", detail: "商都路 18 号 豫中物流园 3 号库", status: "审批中", createdAt: "2026-10-12 09:18", logs: [submitLog("任丘市华岐酒类有限公司", "2026-10-12 09:18"), PENDING("区域经理审批", "刘志远", "区域经理")] },
  { id: "8", billType: "变更", srcId: "6", dealer: "宝鸡凤鸣商贸有限公司", initiator: "王海涛", initiatorRole: "业务员", branch: "陕西分公司", remark: "配送中心联系人变更，地址补充门牌", name: "杜文静", phone: "18729107788", province: "陕西省", city: "宝鸡市", district: "渭滨区", detail: "经二路 56 号 凤鸣商贸配送中心 2 号门", status: "审批中", createdAt: "2026-10-13 10:42", logs: [submitLog("王海涛", "2026-10-13 10:42", false, "业务员"), { node: "区域经理审批", operator: "刘志远", role: "区域经理", action: "同意", time: "2026-10-13 15:06", remark: "已电话核实" }, PENDING("物流部审批", "陈晓东", "物流专员")] },
];

// 小程序与后台审批页共享的地址数据
let STORE: Addr[] = INIT;
const subs = new Set<() => void>();
export const addrStore = {
  get: () => STORE,
  set: (next: Addr[]) => { STORE = next; subs.forEach((f) => f()); },
  sub: (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; },
};
export const useAddrList = () => useSyncExternalStore(addrStore.sub, addrStore.get);

// 地址操作日志：记录谁在何时新增 / 修改了地址
export type OpAction = "新增" | "修改";
export interface OpChange { field: string; before: string; after: string }
export interface OpLog { id: string; addrId: string; action: OpAction; operator: string; role: string; dealer: string; time: string; prevStatus?: Status; changes: OpChange[] }
const OP_FIELDS: [keyof Addr, string][] = [["name", "收货人"], ["phone", "手机号"], ["province", "省"], ["city", "市"], ["district", "区"], ["detail", "详细地址"], ["remark", "备注"]];
export const diffAddr = (a: Partial<Addr> | undefined, b: Partial<Addr>): OpChange[] =>
  OP_FIELDS.map(([k, label]) => ({ field: label, before: a ? String(a[k] ?? "") : "", after: String(b[k] ?? "") })); // 保留完整快照，展示时再按需过滤
const SEED_OPS: OpLog[] = [
  ...INIT.map((a) => ({ id: "op" + a.id, addrId: a.id, action: (a.srcId ? "修改" : "新增") as OpAction, prevStatus: a.srcId ? ("审批通过" as const) : undefined, operator: a.initiator ?? a.dealer ?? DEALER_ACCOUNT, role: a.initiatorRole ?? "经销商", dealer: a.dealer ?? DEALER_ACCOUNT, time: a.logs[0].time!, changes: diffAddr(a.srcId ? INIT.find((x) => x.id === a.srcId) : undefined, a) })),
  { id: "op1m", addrId: "1", action: "修改", operator: "王芳", role: "经销商", dealer: DEALER_ACCOUNT, time: "2026-10-09 14:30", prevStatus: "审批通过", changes: diffAddr({ ...INIT[0], name: "李伟", phone: "13909171234", district: "凤翔区", detail: "城关镇南大街12号", remark: "客户要求仓库改至西凤酒厂南门，联系人与手机号同步变更。" }, { ...INIT[0], detail: "柳林镇西凤路88号西凤酒厂南门仓库", remark: "客户要求仓库改至西凤酒厂南门，联系人与手机号同步变更。" }) },
  { id: "op3m", addrId: "3", action: "修改", operator: DEALER_ACCOUNT, role: "经销商", dealer: DEALER_ACCOUNT, time: "2026-10-02 09:41", prevStatus: "审批通过", changes: diffAddr({ ...INIT[2], detail: "会战道 任丘市华岐酒类有限公司" }, INIT[2]) },
];
SEED_OPS[2].time = "2026-09-25 14:30"; // 地址 3 先新增后被修改
let OPS: OpLog[] = SEED_OPS.sort((x, y) => y.time.localeCompare(x.time));
const opSubs = new Set<() => void>();
export const opLogStore = {
  get: () => OPS,
  add: (l: Omit<OpLog, "id">) => { OPS = [{ ...l, id: "op" + Date.now() }, ...OPS]; opSubs.forEach((f) => f()); },
  sub: (f: () => void) => { opSubs.add(f); return () => { opSubs.delete(f); }; },
};
export const opSnapshot = (l: OpLog, side: "before" | "after") => {
  const v = (f: string) => l.changes.find((c) => c.field === f)?.[side] ?? "";
  return { addr: `${v("省")}${v("市")}${v("区")}${v("详细地址")}`, name: v("收货人"), phone: v("手机号"), remark: v("备注") };
};
export const useOpLogs = () => useSyncExternalStore(opLogStore.sub, opLogStore.get);
// 只有被驳回的单据可以在原单上修改；审批通过的地址需新建「变更」单据
export const canEdit = (a: Addr) => a.status === "已驳回";
// 可被变更的地址：审批通过、未被替代、且没有进行中的变更单据
export const changeable = (all: Addr[]) => all.filter((a) => a.status === "审批通过" && !a.replacedBy && !all.some((b) => b.srcId === a.id && b.status !== "审批通过"));
export const opsOf = (a: Addr) => (l: OpLog) => l.addrId === a.id || (!!a.srcId && l.addrId === a.srcId);
export function BillTag({ a }: { a: Addr }) {
  return <>
    {a.replacedBy && <span className="mr-1 shrink-0 rounded border border-neutral-200 bg-neutral-50 px-1.5 py-0.5 text-[11px] text-neutral-400">已变更</span>}
    <span className={`mr-1 shrink-0 rounded px-1.5 py-0.5 text-[11px] ${a.billType === "变更" ? "bg-amber-50 text-amber-600" : "bg-sky-50 text-sky-600"}`}>{a.billType ?? "新增"}</span>
  </>;
}
export const fullAddr = (a: Addr) => `${a.province}${a.city}${a.district}${a.detail}`;

export const STATUS_STYLE: Record<Status, string> = {
  审批中: "bg-amber-50 text-amber-600 border-amber-200",
  已驳回: "bg-rose-50 text-rose-600 border-rose-200",
  审批通过: "bg-emerald-50 text-emerald-600 border-emerald-200",
};

export const now = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

function StatusBar({ light }: { light?: boolean }) {
  return (
    <div className={`flex items-center justify-between px-6 pt-3 pb-1 text-[13px] font-semibold ${light ? "text-white" : "text-neutral-900"}`}>
      <span>17:00</span>
      <span className="flex items-center gap-1">
        <Signal size={14} /> <Wifi size={14} /> <BatteryFull size={16} />
      </span>
    </div>
  );
}

function NavBar({ title, onBack, right, dark }: { title: string; onBack?: () => void; right?: React.ReactNode; dark?: boolean }) {
  return (
    <div className={`relative flex h-11 items-center justify-center ${dark ? "text-neutral-800" : "text-white"}`}>
      {onBack && (
        <button onClick={onBack} className="absolute left-2 p-1">
          <ChevronLeft size={22} />
        </button>
      )}
      <span className="text-[16px] font-semibold tracking-wide">{title}</span>
      <div className="absolute right-2 flex items-center gap-2">
        {right}
        <div className={`flex h-7 items-center gap-2 rounded-full px-2.5 ${dark ? "border border-neutral-200" : "bg-black/15"}`}>
          <MoreHorizontal size={16} />
          <span className={`h-3.5 w-px ${dark ? "bg-neutral-200" : "bg-white/40"}`} />
          <CircleDot size={15} />
        </div>
      </div>
    </div>
  );
}

export function DragMap({ onMove, extra, hint = "拖动地图选择收货位置", places, onPick }: { onMove: (dx: number, dy: number) => void; extra?: React.ReactNode; hint?: string; places?: string[][]; onPick?: (i: number) => void }) {
  const [off, setOff] = useState({ x: 0, y: 0 });
  const [kw, setKw] = useState("");
  const [focus, setFocus] = useState(false);
  const hits = places && kw.trim() ? places.map((p, i) => ({ p, i })).filter(({ p }) => p.join("").includes(kw.trim())) : [];
  const pick = (i: number) => {
    const o = { x: ((i % 3) - 1) * 120, y: (Math.floor(i / 3) - 0.5) * 120 };
    setOff(o); onMove(o.x, o.y); onPick?.(i);
    setKw(places![i][3]); setFocus(false);
  };
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  const down = (e: React.PointerEvent) => {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    start.current = { x: e.clientX, y: e.clientY, ox: off.x, oy: off.y };
    setDragging(true);
  };
  const move = (e: React.PointerEvent) => {
    if (!start.current) return;
    setOff({ x: start.current.ox + e.clientX - start.current.x, y: start.current.oy + e.clientY - start.current.y });
  };
  const up = () => {
    if (start.current) onMove(off.x, off.y);
    start.current = null;
    setDragging(false);
  };

  return (
    <div
      className="relative h-full w-full touch-none select-none overflow-hidden bg-[#eef1e8] cursor-grab active:cursor-grabbing"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      <svg
        className="absolute"
        width={1200}
        height={1200}
        style={{ left: -420 + off.x, top: -460 + off.y }}
      >
        <defs>
          <pattern id="blk" width="120" height="120" patternUnits="userSpaceOnUse">
            <rect width="120" height="120" fill="#eef1e8" />
            <rect x="10" y="10" width="46" height="40" rx="3" fill="#e2e6da" />
            <rect x="64" y="10" width="46" height="40" rx="3" fill="#e5e2d8" />
            <rect x="10" y="62" width="100" height="46" rx="3" fill="#e2e6da" />
          </pattern>
        </defs>
        <rect width="1200" height="1200" fill="url(#blk)" />
        <rect x="160" y="300" width="260" height="180" rx="20" fill="#cfe5c4" />
        <rect x="760" y="620" width="200" height="260" rx="24" fill="#cfe5c4" />
        <path d="M0 760 C300 700 500 860 1200 720" stroke="#a9cdea" strokeWidth="38" fill="none" />
        {[120, 360, 600, 840, 1080].map((v) => (
          <g key={v}>
            <line x1={v} y1="0" x2={v} y2="1200" stroke="#fff" strokeWidth={v === 600 ? 18 : 9} />
            <line x1="0" y1={v} x2="1200" y2={v} stroke="#fff" strokeWidth={v === 600 ? 18 : 9} />
          </g>
        ))}
        <line x1="600" y1="0" x2="600" y2="1200" stroke="#f6d38a" strokeWidth="10" />
        <text x="612" y="540" fontSize="13" fill="#8a8f86">西凤路</text>
        <text x="380" y="590" fontSize="13" fill="#8a8f86">雍城大道</text>
        <text x="200" y="400" fontSize="12" fill="#6f8f63">东湖公园</text>
        <text x="790" y="760" fontSize="12" fill="#6f8f63">凤鸣湿地</text>
        <text x="700" y="250" fontSize="12" fill="#8a8f86">西凤酒厂</text>
      </svg>

      {/* fixed center pin */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full">
        <div className={`flex flex-col items-center transition-transform ${dragging ? "-translate-y-2" : ""}`}>
          <MapPin size={36} className="fill-[#e23b33] text-white drop-shadow" strokeWidth={1.5} />
        </div>
      </div>
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-1.5 w-3 -translate-x-1/2 rounded-full bg-black/25 blur-[1px]" />

      <button
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => { setOff({ x: 0, y: 0 }); onMove(0, 0); }}
        className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-neutral-700 shadow"
      >
        <Crosshair size={18} />
      </button>
      {places ? (
        <div className="absolute left-3 right-[76px] top-3 z-10" onPointerDown={(e) => e.stopPropagation()}>
          <div className="flex h-8 items-center gap-1.5 rounded-full bg-white px-3 shadow">
            <Search size={14} className="shrink-0 text-neutral-400" />
            <input value={kw} onChange={(e) => setKw(e.target.value)} onFocus={() => setFocus(true)} placeholder="搜索地址、地标" className="min-w-0 flex-1 bg-transparent text-[12px] outline-none placeholder:text-neutral-400" />
            {kw && <button onClick={() => setKw("")} className="text-[11px] text-neutral-400">清除</button>}
          </div>
          {focus && kw.trim() && (
            <div className="mt-1 max-h-40 overflow-auto rounded-xl bg-white py-1 shadow-lg">
              {hits.map(({ p, i }) => (
                <button key={i} onClick={() => pick(i)} className="flex w-full items-start gap-2 px-3 py-2 text-left active:bg-neutral-50">
                  <MapPin size={13} className="mt-0.5 shrink-0 text-neutral-400" />
                  <span className="min-w-0"><span className="block truncate text-[12px] text-neutral-900">{p[3]}</span><span className="block text-[11px] text-neutral-400">{p[0]}{p[1]}{p[2]}</span></span>
                </button>
              ))}
              {!hits.length && <div className="px-3 py-3 text-center text-[12px] text-neutral-400">未搜索到相关地址</div>}
            </div>
          )}
        </div>
      ) : (
        <div className="pointer-events-none absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-[11px] text-neutral-600 shadow-sm">
          {hint}
        </div>
      )}
      {extra}
    </div>
  );
}

const MAP_GEO = [
  ["陕西省", "宝鸡市", "凤翔区", "柳林镇西凤路88号西凤酒厂南门仓库"], ["陕西省", "宝鸡市", "凤翔区", "城关镇南大街12号"], ["陕西省", "宝鸡市", "渭滨区", "经二路56号凤鸣商贸配送中心"],
  ["陕西省", "西安市", "雁塔区", "科技路33号华岐商贸大厦1层"], ["陕西省", "西安市", "雁塔区", "曲江池东路199号曲江酒业物流园3号库"],
];
export function AddressForm({ init, onCancel, onSubmit, dealer, onPickDealer, accent, sources = [] }: { init?: Addr; onCancel: () => void; onSubmit: (a: Omit<Addr, "id" | "status" | "createdAt" | "logs">) => void; dealer?: string; onPickDealer?: () => void; accent?: string; sources?: Addr[] }) {
  const all = useAddrList();
  const [billType, setBillType] = useState<BillType>(init?.billType ?? "新增");
  const [src, setSrc] = useState<Addr | undefined>(init?.srcId ? all.find((a) => a.id === init.srcId) : undefined);
  const [srcPick, setSrcPick] = useState(false);
  const color = accent ?? "#e23b33";
  // 先选经销商，变更时只能选该经销商名下审批通过的地址
  const srcList = dealer !== undefined ? sources.filter((x) => (x.dealer ?? DEALER_ACCOUNT) === dealer) : sources;
  useEffect(() => { if (!init && src && dealer !== undefined && (src.dealer ?? DEALER_ACCOUNT) !== dealer) setSrc(undefined); }, [dealer]);
  const [f, setF] = useState({
    name: init?.name || "",
    phone: init?.phone || "",
    province: init?.province || "",
    city: init?.city || "",
    district: init?.district || "",
    detail: init?.detail || "",
    remark: init?.remark || "",
  });
  const [err, setErr] = useState("");
  const [coord, setCoord] = useState("107.3892, 34.5216");
  const [off, setOff] = useState({ x: 0, y: 0 });
  const [picked, setPicked] = useState(-1);
  // 原型：按地图拖动位置模拟逆地址解析，回填省市区与详细地址
  const confirmLoc = () => {
    const g = picked >= 0 ? MAP_GEO[picked] : MAP_GEO[Math.abs(Math.round(off.x / 40) + Math.round(off.y / 40) * 3) % MAP_GEO.length];
    setF((p) => ({ ...p, province: g[0], city: g[1], district: g[2], detail: g[3] }));
    setErr("");
  };

  const cities = f.province ? Object.keys(REGIONS[f.province]) : [];
  const districts = f.province && f.city ? REGIONS[f.province][f.city] : [];

  const pickSrc = (a: Addr) => {
    setSrc(a);
    setF({ name: a.name, phone: a.phone, province: a.province, city: a.city, district: a.district, detail: a.detail, remark: a.remark || "" });
    setSrcPick(false);
    setErr("");
  };
  const submit = () => {
    if (onPickDealer && !dealer) return setErr("请选择经销商");
    if (billType === "变更" && !src) return setErr("请选择需要变更的原地址");
    if (!f.province || !f.city || !f.district) return setErr("请选择省市区");
    if (!f.detail.trim()) return setErr("请填写详细地址");
    if (!f.name.trim()) return setErr("请填写收货人姓名");
    if (!/^1\d{10}$/.test(f.phone)) return setErr("请输入正确的 11 位手机号");
    if (src && !diffAddr(src, f).some((c) => c.before !== c.after)) return setErr("未修改任何信息，无需提交变更");
    onSubmit({ ...f, billType, srcId: billType === "变更" ? src?.id : undefined, ...(billType === "变更" && src ? { dealer: src.dealer ?? DEALER_ACCOUNT } : {}) });
  };

  const sel = "w-full appearance-none bg-transparent text-[14px] text-neutral-900 outline-none";
  const row = "flex items-center gap-3 border-b border-neutral-100 px-4 py-3.5";
  const label = "w-[72px] shrink-0 text-[14px] text-neutral-500";

  return (
    <div className="relative flex h-full flex-col">
      <div className="h-[42%] shrink-0">
        <DragMap
          places={MAP_GEO}
          onPick={setPicked}
          onMove={(dx, dy) => { setPicked(-1); setOff({ x: dx, y: dy }); setCoord(`${(107.3892 - dx * 0.0001).toFixed(4)}, ${(34.5216 + dy * 0.0001).toFixed(4)}`); }}
          extra={<button onPointerDown={(e) => e.stopPropagation()} onClick={confirmLoc} style={accent ? { background: accent } : undefined} className="absolute right-3 top-3 rounded-full bg-[#e23b33] px-4 py-1.5 text-[13px] font-medium text-white shadow">确认</button>}
        />
      </div>
      <div className="-mt-3 flex-1 overflow-y-auto rounded-t-2xl bg-white relative z-10">
        <div className="mx-4 mt-3 flex items-center gap-2 rounded-lg bg-neutral-50 px-3 py-2 text-[12px] text-neutral-500">
          <MapPin size={14} className="text-[#e23b33]" /> 当前定位坐标 {coord}
        </div>
        {init?.status === "已驳回" && init.reason && (
          <div className="mx-4 mt-2 rounded-lg border border-rose-100 bg-rose-50 px-3 py-2 text-[12px] text-rose-600">驳回原因：{init.reason}</div>
        )}
        <div className="mt-1">
          {dealer !== undefined && (
            <button type="button" onClick={init ? undefined : onPickDealer} className={`${row} w-full text-left`}>
              <span className={label}><A>经销商</A></span>
              <span className={`flex-1 text-[14px] ${dealer ? "text-neutral-900" : "text-neutral-300"}`}>{dealer || "请选择负责的经销商"}</span>
              {!init && <ChevronRight size={16} className="text-neutral-300" />}
            </button>
          )}
          <div className={row}>
            <span className={label}><A>单据类型</A></span>
            {init ? <span className="text-[14px] text-neutral-900">{billType}</span> : (
              <div className="flex flex-1 gap-2">
                {(["新增", "变更"] as const).map((t) => (
                  <button key={t} type="button" onClick={() => { setBillType(t); setErr(""); if (t === "新增") setSrc(undefined); }}
                    style={billType === t ? { borderColor: color, color, background: `${color}12` } : undefined}
                    className="h-8 flex-1 rounded-full border border-neutral-200 text-[13px] text-neutral-600">{t === "新增" ? "新增地址" : "变更已有地址"}</button>
                ))}
              </div>
            )}
          </div>
          {billType === "变更" && (
            <button type="button" onClick={init ? undefined : () => (dealer === "" ? setErr("请先选择经销商") : setSrcPick(true))} className={`${row} w-full items-start text-left`}>
              <span className={`${label} pt-0.5`}><A>原地址</A></span>
              <span className="min-w-0 flex-1">
                {src ? <>
                  <span className="block text-[14px] text-neutral-900">{fullAddr(src)}</span>
                  <span className="block text-[12px] text-neutral-400">{src.dealer ?? DEALER_ACCOUNT} · {src.name} {src.phone}</span>
                </> : <span className="text-[14px] text-neutral-300">{dealer === "" ? "请先选择经销商" : "请选择该经销商审批通过的地址"}</span>}
              </span>
              {!init && <ChevronRight size={16} className="mt-0.5 text-neutral-300" />}
            </button>
          )}
          {billType === "变更" && <div className="flex items-center gap-1.5 bg-[#f5f5f7] px-4 pb-1.5 pt-3 text-[13px] font-medium text-neutral-700"><span className="h-3 w-[3px] rounded" style={{ background: color }} />变更后地址：</div>}
          <div className={row}>
            <span className={label}><A>所在省份</A></span>
            <select className={sel} value={f.province} onChange={(e) => setF({ ...f, province: e.target.value, city: "", district: "" })}>
              <option value="">请选择省</option>
              {Object.keys(REGIONS).map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>
          <div className={row}>
            <span className={label}><A>所在城市</A></span>
            <select className={sel} value={f.city} disabled={!f.province} onChange={(e) => setF({ ...f, city: e.target.value, district: "" })}>
              <option value="">请选择市</option>
              {cities.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className={row}>
            <span className={label}><A>所在区县</A></span>
            <select className={sel} value={f.district} disabled={!f.city} onChange={(e) => setF({ ...f, district: e.target.value })}>
              <option value="">请选择区/县</option>
              {districts.map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
          <div className={`${row} items-start`}>
            <span className={`${label} pt-0.5`}>详细地址</span>
            <textarea rows={2} value={f.detail} onChange={(e) => setF({ ...f, detail: e.target.value })} placeholder="街道、门牌号、楼栋等" className="w-full resize-none text-[14px] outline-none placeholder:text-neutral-300" />
          </div>
          <div className={row}>
            <span className={label}><A>收货人</A></span>
            <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="请输入收货人姓名" className="w-full text-[14px] outline-none placeholder:text-neutral-300" />
          </div>
          <div className={row}>
            <span className={label}><A>手机号</A></span>
            <input value={f.phone} inputMode="numeric" maxLength={11} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, "") })} placeholder="请输入手机号" className="w-full text-[14px] outline-none placeholder:text-neutral-300" />
          </div>
          <div className={`${row} items-start`}>
            <span className={`${label} pt-0.5`}><A>备注</A></span>
            <div className="w-full">
              <textarea rows={2} maxLength={200} value={f.remark} onChange={(e) => setF({ ...f, remark: e.target.value })} placeholder="选填，如收货时间、注意事项" className="w-full resize-none text-[14px] outline-none placeholder:text-neutral-300" />
              <div className="text-right text-[11px] text-neutral-300">{f.remark.length}/200</div>
            </div>
          </div>
        </div>
        {err && <p className="px-4 pt-2 text-[12px] text-rose-500">{err}</p>}
        <div className="flex gap-3 px-4 pb-6 pt-5">
          <button onClick={onCancel} className="h-11 flex-1 rounded-full border border-neutral-200 text-[15px] text-neutral-600 active:bg-neutral-50">取消</button>
          <button onClick={submit} style={accent ? { background: accent, boxShadow: "none" } : undefined} className="h-11 flex-[1.4] rounded-full bg-gradient-to-r from-[#f0524a] to-[#d8322b] text-[15px] font-medium text-white shadow-[0_6px_16px_-6px_rgba(216,50,43,0.7)] active:opacity-90">提交审批</button>
        </div>
      </div>
      {srcPick && (
        <div className="absolute inset-0 z-30 flex flex-col bg-[#f5f5f7]">
          <div className="flex items-center justify-between bg-white px-4 py-3 text-[14px]">
            <span className="font-medium text-neutral-900">选择需要变更的地址</span>
            <button onClick={() => setSrcPick(false)} className="text-[13px] text-neutral-500">取消</button>
          </div>
          <div className="flex-1 space-y-2.5 overflow-auto p-3">
            {srcList.map((a) => (
              <button key={a.id} onClick={() => pickSrc(a)} className="w-full rounded-xl bg-white p-3.5 text-left active:bg-neutral-50">
                <div className="text-[12px]" style={{ color }}>{a.dealer ?? DEALER_ACCOUNT}</div>
                <div className="mt-1 text-[14px] text-neutral-900">{fullAddr(a)}</div>
                <div className="mt-1 text-[12px] text-neutral-500">{a.name} · {a.phone}</div>
              </button>
            ))}
            {!srcList.length && <div className="pt-20 text-center text-[13px] text-neutral-400">暂无可变更的审批通过地址</div>}
          </div>
        </div>
      )}
    </div>
  );
}

type IconT = React.ComponentType<{ size?: number; className?: string; strokeWidth?: number }>;
const HOME_SECTIONS: { title: string; items: { label: string; icon: IconT; key?: string }[] }[] = [
  { title: "系统设置", items: [
    { label: "公告通知", icon: Megaphone },
    { label: "设置", icon: Settings },
    { label: "意见反馈", icon: MessageSquareMore },
    { label: "地址管理", icon: MapPinned, key: "address" },
  ] },
  { title: "费用中心", items: [
    { label: "活动信息", icon: BadgeJapaneseYen },
    { label: "渠道费用", icon: Wallet },
    { label: "核报信息", icon: BadgeJapaneseYen },
    { label: "费用预算", icon: BadgeJapaneseYen },
  ] },
  { title: "账款中心", items: [
    { label: "资金池明细", icon: BadgeJapaneseYen },
    { label: "账户情况", icon: ReceiptText },
    { label: "客户调账", icon: Wallet },
    { label: "客户汇款", icon: Wallet },
    { label: "发票信息", icon: Wallet },
    { label: "奖励兑付", icon: BadgeJapaneseYen },
  ] },
];

function IconCell({ label, icon: Icon, onClick, hot }: { label: string; icon: IconT; onClick?: () => void; hot?: boolean }) {
  return (
    <button onClick={onClick} className="relative flex flex-col items-center gap-1.5 py-2 active:opacity-60">
      <Icon size={30} strokeWidth={2.2} className="text-[#ec4b42] drop-shadow-[0_2px_3px_rgba(236,75,66,0.25)]" />
      <span className="text-[12px] text-neutral-700">{label}</span>
      {hot && <span className="absolute right-2 top-0.5 rounded-full bg-[#ec4b42] px-1 text-[9px] leading-[14px] text-white">新</span>}
    </button>
  );
}

function HomeScreen({ onOpen, toast }: { onOpen: (k: string) => void; toast: (m: string) => void }) {
  const tip = (l: string) => () => toast(`「${l}」为示意入口`);
  return (
    <div className="flex h-full flex-col bg-gradient-to-b from-[#e5544b] via-[#f3b3ad] via-40% to-[#f5f5f7] to-60%">
      <div className="flex-1 space-y-3 overflow-y-auto px-3 pb-4 pt-2">
        <div className="rounded-xl bg-white px-3 pt-3">
          <div className="text-[13px] font-semibold text-neutral-900">我的账户：任丘市华岐酒类有限公司</div>
          <div className="grid grid-cols-4 py-2">
            {[["我的订单", ClipboardList], ["发货详情", Truck], ["要货计划", ListChecks], ["合同", FileSignature]].map(([l, I]) => (
              <IconCell key={l as string} label={l as string} icon={I as IconT} onClick={tip(l as string)} />
            ))}
          </div>
        </div>
        {HOME_SECTIONS.map((sec) => (
          <div key={sec.title} className="rounded-xl bg-white px-3 pt-3">
            <div className="text-[13px] font-semibold text-neutral-900">{sec.title}</div>
            <div className="grid grid-cols-4 gap-y-1 py-2">
              {sec.items.map((it) => (
                <IconCell key={it.label} label={it.label} icon={it.icon} hot={!!it.key} onClick={it.key ? () => onOpen(it.key!) : tip(it.label)} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="grid shrink-0 grid-cols-4 border-t border-neutral-100 bg-white pb-4 pt-1.5">
        {[["商城", Store], ["分利", Coins], ["订单", Flag], ["服务中心", Smile]].map(([l, I], i) => {
          const Ic = I as IconT;
          return (
            <div key={l as string} className={`flex flex-col items-center gap-0.5 text-[10px] ${i === 3 ? "text-[#ec4b42]" : "text-neutral-400"}`}>
              <Ic size={22} strokeWidth={i === 3 ? 2.4 : 1.8} />
              {l as string}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DragFab({ onClick }: { onClick: () => void }) {
  const [pos, setPos] = useState({ r: 18, b: 28 });
  const st = useRef<{ x: number; y: number; r: number; b: number; moved: boolean } | null>(null);
  return (
    <button
      aria-label="新增地址"
      onPointerDown={(e) => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); st.current = { x: e.clientX, y: e.clientY, r: pos.r, b: pos.b, moved: false }; }}
      onPointerMove={(e) => {
        const s0 = st.current; if (!s0) return;
        const dx = e.clientX - s0.x, dy = e.clientY - s0.y;
        if (Math.abs(dx) + Math.abs(dy) > 4) s0.moved = true;
        setPos({ r: Math.min(300, Math.max(6, s0.r - dx)), b: Math.min(560, Math.max(6, s0.b - dy)) });
      }}
      onPointerUp={() => { const m = st.current?.moved; st.current = null; if (!m) onClick(); }}
      style={{ right: pos.r, bottom: pos.b }}
      className="absolute z-30 flex h-14 w-14 touch-none items-center justify-center rounded-full bg-gradient-to-br from-[#f0605a] to-[#d42e27] text-white shadow-[0_10px_24px_-6px_rgba(212,46,39,0.7)] active:scale-95"
    >
      <Plus size={26} strokeWidth={2.4} />
    </button>
  );
}

const ACTION_STYLE: Record<FlowLog["action"], { dot: string; text: string }> = {
  提交: { dot: "bg-sky-500", text: "text-sky-600" },
  同意: { dot: "bg-emerald-500", text: "text-emerald-600" },
  驳回: { dot: "bg-rose-500", text: "text-rose-600" },
  待审批: { dot: "bg-amber-400 ring-4 ring-amber-100", text: "text-amber-600" },
};

export function FlowTimeline({ logs }: { logs: FlowLog[] }) {
  return (
    <ol className="relative">
      {logs.map((l, i) => {
        const st = ACTION_STYLE[l.action];
        const last = i === logs.length - 1;
        return (
          <li key={i} className="relative flex gap-3 pb-5 last:pb-0">
            {!last && <span className="absolute left-[5px] top-4 h-full w-px bg-neutral-200" />}
            <span className={`relative mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full ${st.dot}`} />
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="text-[14px] font-medium text-neutral-900">{l.node}</span>
                <span className={`text-[12px] font-medium ${st.text}`}>{l.action === "待审批" ? "审批中" : l.action === "提交" ? "已提交" : l.action === "同意" ? "已同意" : "已驳回"}</span>
              </div>
              <div className="mt-0.5 text-[12px] text-neutral-500">{l.operator} · {l.role}</div>
              {l.time && <div className="mt-0.5 text-[11px] text-neutral-400">{l.time}</div>}
              {l.remark && <div className={`mt-1.5 rounded-lg px-2.5 py-1.5 text-[12px] ${l.action === "驳回" ? "bg-rose-50 text-rose-600" : "bg-neutral-50 text-neutral-600"}`}>审批意见：{l.remark}</div>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function DetailScreen({ a, onLog, onOpLog, onEdit }: { a: Addr; onLog: () => void; onOpLog: () => void; onEdit: () => void }) {
  const ops = useOpLogs().filter(opsOf(a)).length;
  const rows: [string, string][] = [
    ["单据类型", a.billType ?? "新增"],
    ...(a.srcId ? [["原地址", (() => { const o = addrStore.get().find((x) => x.id === a.srcId); return o ? fullAddr(o) : "—"; })()] as [string, string]] : []),
    ["经销商", a.dealer ?? DEALER_ACCOUNT],
    ["收货人", a.name],
    ["手机号", a.phone],
    ["所在地区", `${a.province} ${a.city} ${a.district}`],
    ["详细地址", a.detail],
    ["备注", a.remark || "—"],
    ["提交时间", a.createdAt],
  ];
  const cur = a.logs[a.logs.length - 1];
  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 space-y-3 overflow-y-auto px-3 py-3">
        <div className="rounded-2xl bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-[13px] text-neutral-500">审批状态</span>
            <BillTag a={a} /><span className={`rounded-full border px-2.5 py-0.5 text-[12px] ${STATUS_STYLE[a.status]}`}>{a.status}</span>
          </div>
          <div className="mt-2 text-[12px] text-neutral-400">当前节点：{cur.node}{cur.action === "待审批" ? `（${cur.operator}处理中）` : ""}</div>
          {a.status === "已驳回" && a.reason && <div className="mt-2 rounded-lg bg-rose-50 px-2.5 py-1.5 text-[12px] text-rose-600">驳回原因：{a.reason}</div>}
        </div>
        <div className="overflow-hidden rounded-2xl bg-white">
          <div className="flex h-24 items-center justify-center bg-[repeating-linear-gradient(90deg,#eef1e8_0_38px,#fff_38px_44px),repeating-linear-gradient(0deg,#eef1e8_0_38px,#fff_38px_44px)] bg-blend-multiply">
            <MapPin size={30} className="fill-[#e23b33] text-white drop-shadow" strokeWidth={1.5} />
          </div>
          {rows.map(([k, v]) => (
            <div key={k} className="flex gap-3 border-t border-neutral-100 px-4 py-3 text-[14px]">
              <span className="w-[72px] shrink-0 text-neutral-500"><A>{k}</A></span>
              <span className="flex-1 text-neutral-900">{v}</span>
            </div>
          ))}
        </div>
        <button onClick={onLog} className="flex w-full items-center justify-between rounded-2xl bg-white px-4 py-3.5 text-[14px] active:bg-neutral-50">
          <span className="flex items-center gap-2 text-neutral-900"><GitCommitVertical size={16} className="text-[#e23b33]" />流程日志</span>
          <span className="flex items-center text-[12px] text-neutral-400">{a.logs.length} 个节点<ChevronRight size={16} /></span>
        </button>
        <button onClick={onOpLog} className="flex w-full items-center justify-between rounded-2xl bg-white px-4 py-3.5 text-[14px] active:bg-neutral-50">
          <span className="flex items-center gap-2 text-neutral-900"><History size={16} className="text-[#e23b33]" />操作日志</span>
          <span className="flex items-center text-[12px] text-neutral-400">{ops} 条记录<ChevronRight size={16} /></span>
        </button>
      </div>
      {canEdit(a) && (
        <div className="shrink-0 bg-white px-4 pb-6 pt-3">
          <button onClick={onEdit} className="h-11 w-full rounded-full bg-gradient-to-r from-[#f0524a] to-[#d8322b] text-[15px] font-medium text-white">编辑并重新提交</button>
        </div>
      )}
    </div>
  );
}

export function OpLogScreen({ a }: { a: Addr }) {
  const ops = useOpLogs().filter(opsOf(a));
  const F = ({ k, v }: { k: string; v: string }) => (
    <div className="flex gap-2 text-[13px] leading-6">
      <span className="shrink-0 text-[12px] text-neutral-400"><A>{k}</A>：</span>
      <span className="flex-1 break-all text-neutral-900">{v || "—"}</span>
    </div>
  );
  const H = ({ t }: { t: string }) => <div className="mb-1.5 mt-5 text-[14px] font-bold text-[#0a6cff]"><A>{t}</A></div>;
  return (
    <div className="h-full space-y-3 overflow-y-auto bg-white px-4 py-4">
      {ops.map((l) => {
        const o = opSnapshot(l, "before"), n = opSnapshot(l, "after"), add = l.action === "新增";
        return (
          <div key={l.id} className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <span className="inline-flex items-center gap-1.5 text-[13px] text-slate-500"><span className="h-2 w-2 rounded-full bg-[#3b82f6]" />{add ? "新增" : "编辑"}</span>
            <div className="mt-3 flex items-center justify-between gap-2 rounded-lg bg-neutral-50 px-3 py-2">
              <span className="text-[13px]"><span className="text-[12px] text-neutral-400"><A>操作人</A>：</span><span className="text-neutral-900">{l.operator}</span></span>
              <span className="text-[13px]"><span className="text-[12px] text-neutral-400"><A>操作时间</A>：</span><span className="text-neutral-900">{l.time}</span></span>
            </div>
            <H t="原信息" />
            <F k="原收货地址" v={add ? "" : o.addr} />
            <F k="原联系人" v={add ? "" : o.name} />
            <F k="原联系人手机号" v={add ? "" : o.phone} />
            <H t="修改后信息" />
            <F k="修改后收货地址" v={n.addr} />
            <F k="修改后联系人" v={n.name} />
            <F k="修改后手机号" v={n.phone} />
            <H t="备注" />
            <div className="min-h-[64px] whitespace-pre-wrap rounded-lg bg-neutral-50 px-3 py-2.5 text-[13px] leading-6 text-neutral-900">{n.remark || "无"}</div>
          </div>
        );
      })}
      {!ops.length && <div className="pt-20 text-center text-[13px] text-neutral-400">暂无操作记录</div>}
    </div>
  );
}

export function LogScreen({ a }: { a: Addr }) {
  return (
    <div className="h-full overflow-y-auto px-3 py-3">
      <div className="mb-3 rounded-2xl bg-white px-4 py-3">
        <div className="text-[14px] font-medium text-neutral-900">{a.detail}</div>
        <div className="mt-1 text-[12px] text-neutral-500">{a.province} {a.city} {a.district} · {a.name}</div>
      </div>
      <div className="rounded-2xl bg-white p-4">
        <div className="mb-4 text-[13px] font-semibold text-neutral-900">审批流程</div>
        <FlowTimeline logs={a.logs} />
      </div>
    </div>
  );
}

export function MiniAddressView() {
  return <AnnPage.Provider value="小程序-服务中心"><MiniAddressPage /></AnnPage.Provider>;
}

/** 地址管理模块：独立页面从服务中心首页进入；嵌入经销商小程序时直接进入列表，列表返回调用 onExit。 */
export function MiniAddressModule({ onExit }: { onExit?: () => void }) {
  const all = useAddrList();
  const list = all.filter((a) => (a.dealer ?? DEALER_ACCOUNT) === DEALER_ACCOUNT);
  const setList = addrStore.set;
  const [page, setPage] = useState<"home" | "list" | "form" | "detail" | "log" | "oplog">(onExit ? "list" : "home");
  const [viewId, setViewId] = useState("");
  const [logFrom, setLogFrom] = useState<"list" | "detail">("list");
  const [editing, setEditing] = useState<Addr | undefined>();
  const [tab, setTab] = useState<"全部" | Status>("全部");
  const [toast, setToast] = useState("");

  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(""), 1800); };

  const shown = tab === "全部" ? list : list.filter((a) => a.status === tab);

  const viewing = list.find((a) => a.id === viewId);
  const openLog = (id: string, from: "list" | "detail", to: "log" | "oplog" = "log") => { setViewId(id); setLogFrom(from); setPage(to); };

  const submit = (v: Omit<Addr, "id" | "status" | "createdAt" | "logs">) => {
    const t = now();
    const pending = PENDING("区域经理审批", "刘志远", "区域经理");
    if (editing) {
      setList(all.map((a) => (a.id === editing.id ? { ...a, ...v, status: "审批中", reason: undefined, createdAt: t, logs: [...a.logs, submitLog(DEALER_ACCOUNT, t, true), pending] } : a)));
      opLogStore.add({ addrId: editing.id, action: "修改", operator: DEALER_ACCOUNT, role: "经销商", dealer: DEALER_ACCOUNT, time: t, prevStatus: editing.status, changes: diffAddr(editing, v) });
    } else {
      const id = String(Date.now());
      const src = v.srcId ? all.find((a) => a.id === v.srcId) : undefined;
      setList([{ ...v, id, dealer: DEALER_ACCOUNT, initiatorRole: "经销商", status: "审批中", createdAt: t, logs: [submitLog(DEALER_ACCOUNT, t), pending] }, ...all]);
      opLogStore.add({ addrId: id, action: src ? "修改" : "新增", operator: DEALER_ACCOUNT, role: "经销商", dealer: DEALER_ACCOUNT, time: t, prevStatus: src?.status, changes: diffAddr(src, v) });
    }
    setEditing(undefined);
    setPage("list");
    flash("已提交，进入审批流程");
  };

  return (
          <div className="flex h-full flex-col">
            <div className={page === "oplog" ? "border-b border-neutral-100 bg-white" : "bg-gradient-to-b from-[#e2443b] to-[#e5544b]"}>
              <StatusBar light={page !== "oplog"} />
              <NavBar
                dark={page === "oplog"}
                title={page === "home" ? "服务中心" : page === "list" ? "地址管理" : page === "detail" ? "地址详情" : page === "log" ? "流程日志" : page === "oplog" ? "收货地址变更详情" : editing ? "编辑地址" : "新增地址"}
                onBack={page === "form" ? () => { setEditing(undefined); setPage("list"); } : page === "list" ? () => (onExit ? onExit() : setPage("home")) : page === "detail" ? () => setPage("list") : page === "log" || page === "oplog" ? () => setPage(logFrom) : undefined}
              />
              {page === "list" && (
                <div className="flex gap-1 px-3 pb-3 pt-1">
                  {(["全部", "审批中", "已驳回", "审批通过"] as const).map((t) => (
                    <button key={t} onClick={() => setTab(t)} className={`flex-1 rounded-full py-1.5 text-[12px] transition ${tab === t ? "bg-white font-semibold text-[#d8322b]" : "text-white/85"}`}>
                      {t}
                      <span className="ml-0.5 opacity-70">{t === "全部" ? list.length : list.filter((a) => a.status === t).length}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="relative flex-1 overflow-hidden">
              {page === "home" ? (
                <HomeScreen onOpen={() => setPage("list")} toast={flash} />
              ) : page === "detail" && viewing ? (
                <DetailScreen a={viewing} onLog={() => openLog(viewing.id, "detail")} onOpLog={() => openLog(viewing.id, "detail", "oplog")} onEdit={() => { setEditing(viewing); setPage("form"); }} />
              ) : page === "oplog" && viewing ? (
                <OpLogScreen a={viewing} />
              ) : page === "log" && viewing ? (
                <LogScreen a={viewing} />
              ) : page === "list" ? (
                <>
                <DragFab onClick={() => { setEditing(undefined); setPage("form"); }} />
                <div className="h-full space-y-3 overflow-y-auto px-3 py-3">
                  {shown.length === 0 && <div className="pt-20 text-center text-[13px] text-neutral-400">暂无地址</div>}
                  {shown.map((a) => (
                    <div key={a.id} onClick={() => { setViewId(a.id); setPage("detail"); }} className="cursor-pointer rounded-2xl bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] active:bg-neutral-50">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-[13px] text-neutral-500">{a.province} {a.city} {a.district}</div>
                        <BillTag a={a} /><span className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] ${STATUS_STYLE[a.status]}`}>{a.status}</span>
                      </div>
                      <div className="mt-1.5 text-[15px] font-medium leading-snug text-neutral-900">{a.detail}</div>
                      <div className="mt-2 flex items-center gap-4 text-[13px] text-neutral-600">
                        <span className="flex items-center gap-1"><User size={13} />{a.name}</span>
                        <span className="flex items-center gap-1"><Phone size={13} />{a.phone.replace(/(\d{3})\d{4}(\d{4})/, "$1****$2")}</span>
                      </div>
                      <div className="mt-1.5 text-[11px] text-neutral-400">提交于 {a.createdAt}</div>
                      {a.status === "已驳回" && a.reason && (
                        <div className="mt-2.5 rounded-lg bg-rose-50 px-2.5 py-1.5 text-[12px] text-rose-600">驳回原因：{a.reason}</div>
                      )}
                      <div className="mt-3 flex items-center justify-end border-t border-dashed border-neutral-100 pt-2.5">
                        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        <button onClick={() => openLog(a.id, "list")} className="flex items-center gap-1 rounded-full border border-neutral-200 px-3 py-1 text-[12px] text-neutral-600">
                          <GitCommitVertical size={12} /> 流程日志
                        </button>
                        <button onClick={() => openLog(a.id, "list", "oplog")} className="flex items-center gap-1 rounded-full border border-neutral-200 px-3 py-1 text-[12px] text-neutral-600">
                          <History size={12} /> 操作日志
                        </button>
                        {canEdit(a) && (
                          <button onClick={() => { setEditing(a); setPage("form"); }} className="flex items-center gap-1 rounded-full border border-[#e23b33] px-3 py-1 text-[12px] text-[#e23b33]">
                            <Pencil size={12} /> 编辑
                          </button>
                        )}
                        </div>
                      </div>
                    </div>
                  ))}
                  <div className="py-2 pb-24 text-center text-[11px] text-neutral-300">— 没有更多了 —</div>
                </div>
                </>
              ) : (
                <AddressForm key={editing?.id || "new"} init={editing} sources={changeable(all).filter((a) => (a.dealer ?? DEALER_ACCOUNT) === DEALER_ACCOUNT)} onCancel={() => { setEditing(undefined); setPage("list"); }} onSubmit={submit} />
              )}
              {toast && (
                <div className="pointer-events-none absolute left-1/2 top-1/3 z-40 -translate-x-1/2 rounded-xl bg-black/75 px-4 py-2.5 text-[13px] text-white">{toast}</div>
              )}
            </div>
          </div>
  );
}

function MiniAddressPage() {
  return (
    <main className="flex flex-1 items-center justify-center overflow-auto bg-[radial-gradient(ellipse_at_top,#f4ece6,#e9e4df)] p-8">
      <div className="flex items-start gap-10">
        <div className="relative h-[780px] w-[375px] shrink-0 overflow-hidden rounded-[46px] border-[10px] border-neutral-900 bg-[#f5f5f7] shadow-[0_30px_80px_-20px_rgba(60,20,10,0.45)]">
          <div className="absolute left-1/2 top-2 z-30 h-6 w-28 -translate-x-1/2 rounded-full bg-neutral-900" />
          <MiniAddressModule />
        </div>

        <div className="hidden max-w-[260px] pt-10 text-[13px] leading-relaxed text-neutral-600 xl:block">
          <div className="mb-2 text-[11px] tracking-[0.2em] text-[#c0392b]">小程序 · 系统设置</div>
          <h2 className="mb-3 text-xl font-semibold text-neutral-900">地址管理</h2>
          <ul className="space-y-2">
            <li>· 首页为「服务中心」，点击系统设置中的「地址管理」进入</li>
            <li>· 列表展示历史维护地址，可按状态筛选</li>
            <li>· 右下角悬浮「+」（可拖动）新增：上半屏拖动地图定位，下半屏选择省市区并填写详细地址、收货人、手机号</li>
            <li>· 点击地址卡片查看详情；卡片上「流程日志」可查看审批节点</li>
            <li>· 取消不保存；提交后进入审批流并返回列表</li>
            <li>· 状态：审批中 / 已驳回 / 审批通过，「已驳回」「审批通过」均可编辑，修改后重新走审批</li>
          </ul>
        </div>
      </div>
    </main>
  );
}
