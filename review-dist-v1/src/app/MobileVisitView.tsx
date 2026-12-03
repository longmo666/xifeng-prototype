import React, { useState, useSyncExternalStore } from "react";
import {
  ChevronLeft, MoreHorizontal, CircleDot, Signal, Wifi, BatteryFull, Volume2, CalendarCheck, LogOut, MapPin, FileClock,
  UserRoundCog, Plane, AlarmClockPlus, UserRoundPlus, Navigation, Phone, User, Camera, ScanLine, X, Lock, Store,
  LayoutGrid, FileBadge, LayoutDashboard, UserRound, ClipboardCheck, ChevronRight, Trash2, LocateFixed, Building2, QrCode, Users, MapPinned, BarChart3, Search, Plus, Pencil, GitCommitVertical, History, Check,
} from "lucide-react";
import { detailStore, taskStore, oldLicense, type License, type Task, useStore, TERMINALS, locateAddr, MIN_UNIT, PRODUCTS, Photo, type AbnormalReason, type Detail, type Item, type Scan } from "./TerminalCheckView";
import { now, addrStore, useAddrList, opLogStore, diffAddr, canEdit, submitLog, PENDING, STATUS_STYLE, MY_DEALERS, DEALER_ACCOUNT, changeable, BillTag, AddressForm, DragMap, DetailScreen, LogScreen, OpLogScreen, type Addr, type Status } from "./MiniAddressView";
import { A, AnnTag, AnnPage } from "./WebFilterBar";
import { NewTerminal } from "./NewTerminalView";
import { BizKpi } from "./BizKpiView";
import { VisitDistOrders } from "./VisitDistOrders";
import { ClipboardList } from "lucide-react";

// 当前登录业务员
const ME = { code: "YW0061", name: "王海涛" };
const BLUE = "#0a6cff";

function StatusBar() {
  return (
    <div className="flex items-center justify-between px-6 pb-1 pt-3 text-[13px] font-semibold text-white">
      <span>17:47</span>
      <span className="flex items-center gap-1"><Signal size={14} /> <Wifi size={14} /> <BatteryFull size={16} /></span>
    </div>
  );
}
function NavBar({ title, onBack }: { title: string; onBack?: () => void }) {
  return (
    <div className="relative flex h-11 items-center justify-center text-white">
      {onBack && <button onClick={onBack} className="absolute left-2 p-1"><ChevronLeft size={22} /></button>}
      <span className="text-[17px] font-semibold tracking-wide">{title}</span>
      <div className="absolute right-2 flex h-7 items-center gap-2 rounded-full bg-black/15 px-2.5">
        <MoreHorizontal size={16} /><span className="h-3.5 w-px bg-white/40" /><CircleDot size={15} />
      </div>
    </div>
  );
}

/* ---------------- 工作台 ---------------- */
type IconT = React.ComponentType<{ size?: number; className?: string }>;
const SECTIONS: { title: string; items: { label: string; icon: IconT; key?: string }[] }[] = [
  { title: "考勤中心", items: [
    { label: "上班签到", icon: CalendarCheck }, { label: "下班签退", icon: LogOut }, { label: "自由签到", icon: MapPin }, { label: "考勤历史", icon: FileClock },
    { label: "请假申请", icon: UserRoundCog }, { label: "出差申请", icon: Plane }, { label: "补打卡申请", icon: AlarmClockPlus }, { label: "加班/值班申请", icon: UserRoundCog },
    { label: "调休申请", icon: CalendarCheck },
  ] },
  { title: "客户中心", items: [
    { label: "分销下单", icon: ClipboardList, key: "distribution" },
    { label: "新增终端", icon: UserRoundPlus, key: "newterm" }, { label: "客户对接人变更", icon: Users }, { label: "上下级变更审批", icon: CalendarCheck }, { label: "个人建档", icon: User },
    { label: "企业建档", icon: Building2 }, { label: "二维码新增终端", icon: QrCode }, { label: "批量修改供货关系", icon: CalendarCheck },
    { label: "终端检核", icon: ClipboardCheck, key: "check" },
    { label: "经销商地址维护", icon: MapPinned, key: "addr" },
    { label: "终端扫码地址维护", icon: LocateFixed, key: "taddr" },
  ] },
  { title: "数据中心", items: [
    { label: "业务指标", icon: BarChart3, key: "kpi" },
  ] },
];
function Home({ onOpen, pending, toast }: { onOpen: (k: string) => void; pending: number; toast: (m: string) => void }) {
  return (
    <div className="space-y-3 p-3">
      <div className="flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-[14px]">
        <Volume2 size={18} className="text-amber-500" /><span className="text-gray-800">公告</span><span className="h-4 w-px bg-gray-200" />
        <span className="flex-1 text-center text-gray-700">测试文件下载</span>
      </div>
      {SECTIONS.map((s) => (
        <div key={s.title} className="rounded-xl bg-white px-3 pb-2 pt-4">
          <div className="mb-3 flex items-center gap-2 px-1 text-[15px] text-gray-900"><span className="h-4 w-[3px] rounded" style={{ background: BLUE }} />{s.title}</div>
          <div className="grid grid-cols-4 gap-y-4">
            {s.items.map((it) => (
              <button key={it.label} onClick={() => (it.key ? onOpen(it.key) : toast(`「${it.label}」演示暂未开放`))} className="flex flex-col items-center gap-1.5">
                <span className="relative flex h-11 w-11 items-center justify-center rounded-xl text-white" style={{ background: BLUE }}>
                  <it.icon size={22} />
                  {it.key === "check" && pending > 0 && <span className="absolute -right-1.5 -top-1.5 min-w-[18px] rounded-full bg-rose-500 px-1 text-center text-[10px] leading-[18px] text-white ring-2 ring-white">{pending}</span>}
                </span>
                <span className="px-0.5 text-center text-[11.5px] leading-tight text-gray-800">{it.label}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
      <div className="rounded-xl bg-white px-4 py-4 text-[15px] text-gray-900"><span className="mr-2 inline-block h-4 w-[3px] rounded align-[-2px]" style={{ background: BLUE }} />日常工作</div>
    </div>
  );
}

/* ---------------- 经销商地址维护 ---------------- */
const BRANCH = "陕西分公司";
function DealerPicker({ value, onPick }: { value?: string; onPick: (name: string) => void }) {
  const [kw, setKw] = useState("");
  const list = MY_DEALERS.filter((d) => !kw.trim() || d.code.toLowerCase().includes(kw.trim().toLowerCase()) || d.name.includes(kw.trim()));
  return (
    <div className="flex h-full flex-col bg-[#f2f3f5]">
      <div className="bg-white px-3 py-2.5">
        <div className="flex h-9 items-center gap-2 rounded-full bg-gray-100 px-3">
          <Search size={15} className="text-gray-400" />
          <input autoFocus value={kw} onChange={(e) => setKw(e.target.value)} placeholder="搜索经销商编码 / 名称" className="flex-1 bg-transparent text-[13px] outline-none placeholder:text-gray-400" />
          {kw && <button onClick={() => setKw("")}><X size={14} className="text-gray-400" /></button>}
        </div>
      </div>
      <div className="px-4 pb-1 pt-3 text-[12px] text-gray-400">我负责的经销商（{list.length}）</div>
      <div className="flex-1 overflow-auto">
        <div className="mx-3 overflow-hidden rounded-xl bg-white">
          {list.map((d) => (
            <button key={d.code} onClick={() => onPick(d.name)} className="flex w-full items-center gap-3 border-b border-gray-100 px-4 py-3 text-left last:border-0 active:bg-gray-50">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0a6cff]/10 text-[#0a6cff]"><Building2 size={18} /></span>
              <span className="flex-1">
                <span className="block text-[14px] text-gray-900">{d.name}</span>
                <span className="block text-[12px] text-gray-400"><AnnTag name="经销商编码" />{d.code}</span>
              </span>
              {value === d.name && <Check size={18} className="text-[#0a6cff]" />}
            </button>
          ))}
          {!list.length && <div className="py-12 text-center text-[13px] text-gray-400">未找到匹配的经销商</div>}
        </div>
      </div>
    </div>
  );
}

function AddrList({ list, onAdd, onOpen, onLog, onOpLog, onEdit }: { list: Addr[]; onAdd: () => void; onOpen: (a: Addr) => void; onLog: (a: Addr) => void; onOpLog: (a: Addr) => void; onEdit: (a: Addr) => void }) {
  const [dealer, setDealer] = useState("");
  const [tab, setTab] = useState<"全部" | Status>("全部");
  const byDealer = list.filter((a) => !dealer || a.dealer === dealer);
  const shown = byDealer.filter((a) => tab === "全部" || a.status === tab);
  const btn = "flex items-center gap-1 rounded-full border px-3 py-1 text-[12px]";
  return (
    <div className="flex h-full flex-col">
      <div className="space-y-2 bg-white px-3 pb-2 pt-2.5">
        <label className="flex h-9 items-center gap-2 rounded-lg bg-gray-100 px-3 text-[13px]">
          <Building2 size={15} className="shrink-0 text-gray-400" />
          <span className="shrink-0 text-gray-500"><A>经销商</A></span>
          <select value={dealer} onChange={(e) => setDealer(e.target.value)} className="min-w-0 flex-1 appearance-none bg-transparent text-gray-900 outline-none">
            <option value="">全部经销商</option>
            {MY_DEALERS.map((d) => <option key={d.code} value={d.name}>{d.name}</option>)}
          </select>
          <ChevronRight size={14} className="rotate-90 text-gray-400" />
        </label>
        <div className="flex gap-1">
          {(["全部", "审批中", "已驳回", "审批通过"] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`flex-1 rounded-full py-1.5 text-[12px] ${tab === t ? "bg-[#0a6cff]/10 font-semibold text-[#0a6cff]" : "text-gray-500"}`}>
              {t}<span className="ml-0.5 opacity-70">{t === "全部" ? byDealer.length : byDealer.filter((a) => a.status === t).length}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="relative flex-1 overflow-auto">
        <div className="space-y-3 p-3 pb-24">
          {shown.map((a) => (
            <div key={a.id} onClick={() => onOpen(a)} className="cursor-pointer rounded-xl bg-white p-4 active:bg-gray-50">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-1.5 text-[13px] font-medium text-[#0a6cff]"><Building2 size={13} className="shrink-0" /><span className="truncate">{a.dealer}</span></div>
                <BillTag a={a} /><span className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] ${STATUS_STYLE[a.status]}`}>{a.status}</span>
              </div>
              <div className="mt-1.5 text-[12px] text-gray-500">{a.province} {a.city} {a.district}</div>
              <div className="mt-0.5 text-[15px] font-medium leading-snug text-gray-900">{a.detail}</div>
              <div className="mt-2 flex items-center gap-4 text-[13px] text-gray-600">
                <span className="flex items-center gap-1"><User size={13} />{a.name}</span>
                <span className="flex items-center gap-1"><Phone size={13} />{a.phone.replace(/(\d{3})\d{4}(\d{4})/, "$1****$2")}</span>
              </div>
              <div className="mt-1.5 text-[11px] text-gray-400">提交于 {a.createdAt}</div>
              {a.status === "已驳回" && a.reason && <div className="mt-2 rounded-lg bg-rose-50 px-2.5 py-1.5 text-[12px] text-rose-600">驳回原因：{a.reason}</div>}
              <div className="mt-3 flex justify-end gap-2 border-t border-dashed border-gray-100 pt-2.5" onClick={(e) => e.stopPropagation()}>
                <button onClick={() => onLog(a)} className={`${btn} border-gray-200 text-gray-600`}><GitCommitVertical size={12} />流程日志</button>
                <button onClick={() => onOpLog(a)} className={`${btn} border-gray-200 text-gray-600`}><History size={12} />操作日志</button>
                {canEdit(a) && <button onClick={() => onEdit(a)} className={`${btn} border-[#0a6cff] text-[#0a6cff]`}><Pencil size={12} />编辑</button>}
              </div>
            </div>
          ))}
          {!shown.length && <div className="pt-16 text-center text-[13px] text-gray-400">暂无地址</div>}
        </div>
      </div>
      <button onClick={onAdd} className="absolute bottom-6 right-5 flex h-12 items-center gap-1 rounded-full bg-[#0a6cff] px-5 text-[14px] font-medium text-white shadow-[0_8px_20px_-6px_rgba(10,108,255,0.6)]"><Plus size={18} />新增地址</button>
    </div>
  );
}

/* ---------------- 终端扫码地址维护 ---------------- */
const termHit = (kw: string, code: string, name: string) => { const k = kw.trim().toLowerCase(); return !k || code.toLowerCase().includes(k) || name.toLowerCase().includes(k); };
function TermSearch({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="bg-white px-3 py-2">
      <div className="flex h-9 items-center gap-2 rounded-full bg-gray-100 px-3">
        <Search size={15} className="text-gray-400" />
        <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="搜索终端编码 / 终端名称" className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-gray-400" />
        {value && <button onClick={() => onChange("")}><X size={14} className="text-gray-400" /></button>}
      </div>
    </div>
  );
}
type TStatus = "审批中" | "已驳回" | "审批通过";
interface TermAddrReq { id: string; termCode: string; termName: string; oldAddr: string; province: string; city: string; district: string; detail: string; remark: string; status: TStatus; createdAt: string; coord: string }
let TREQ: TermAddrReq[] = [
  { id: "t2", termCode: "ZD600103", termName: "雁塔路西凤酒专卖店", oldAddr: "陕西省西安市雁塔区雁塔路北段 66 号", province: "陕西省", city: "西安市", district: "雁塔区", detail: "雁塔路北段 68 号临街商铺", remark: "门店搬至隔壁，扫码定位偏移", status: "审批中", createdAt: "2026-10-08 16:20", coord: "108.9644, 34.2318" },
  { id: "t1", termCode: "ZD600101", termName: "曲江大雁塔名烟名酒", oldAddr: "陕西省西安市雁塔区雁南一路 18 号", province: "陕西省", city: "西安市", district: "雁塔区", detail: "雁南一路 18 号大雁塔北广场东侧", remark: "", status: "审批通过", createdAt: "2026-09-27 10:05", coord: "108.9640, 34.2195" },
];
const tSubs = new Set<() => void>();
const treqStore = { get: () => TREQ, set: (n: TermAddrReq[]) => { TREQ = n; tSubs.forEach((f) => f()); }, sub: (f: () => void) => { tSubs.add(f); return () => { tSubs.delete(f); }; } };
const T_STYLE: Record<TStatus, string> = { 审批中: "bg-amber-50 text-amber-600 border-amber-200", 已驳回: "bg-rose-50 text-rose-600 border-rose-200", 审批通过: "bg-emerald-50 text-emerald-600 border-emerald-200" };
// 原型：按地图拖动位置模拟腾讯地图逆地址解析
const GEO = [
  ["陕西省", "西安市", "雁塔区", "雁塔路北段 68 号临街商铺"], ["陕西省", "西安市", "雁塔区", "小寨东路 126 号百隆广场 1F"], ["陕西省", "西安市", "碑林区", "南门外环城南路 21 号"],
  ["陕西省", "西安市", "雁塔区", "曲江池西路 9 号"], ["陕西省", "西安市", "长安区", "西长安街 302 号"],
];
const myTerms = TERMINALS.filter((t) => t.sales === ME.code);

function TerminalPicker({ value, onPick }: { value?: string; onPick: (code: string) => void }) {
  const [kw, setKw] = useState("");
  const k = kw.trim().toLowerCase();
  const list = myTerms.filter((t) => !k || t.code.toLowerCase().includes(k) || t.name.toLowerCase().includes(k));
  return (
    <div className="flex h-full flex-col bg-[#f2f3f5]">
      <div className="bg-white px-3 py-2.5">
        <div className="flex h-9 items-center gap-2 rounded-full bg-gray-100 px-3">
          <Search size={15} className="text-gray-400" />
          <input autoFocus value={kw} onChange={(e) => setKw(e.target.value)} placeholder="搜索终端编码 / 终端名称" className="flex-1 bg-transparent text-[13px] outline-none placeholder:text-gray-400" />
          {kw && <button onClick={() => setKw("")}><X size={14} className="text-gray-400" /></button>}
        </div>
      </div>
      <div className="px-4 pb-1 pt-3 text-[12px] text-gray-400">我负责的终端（{list.length}）</div>
      <div className="flex-1 overflow-auto px-3 pb-4">
        <div className="overflow-hidden rounded-xl bg-white">
          {list.map((t) => (
            <button key={t.code} onClick={() => onPick(t.code)} className="flex w-full items-center gap-3 border-b border-gray-100 px-4 py-3 text-left last:border-0 active:bg-gray-50">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0a6cff]/10 text-[#0a6cff]"><Store size={18} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] text-gray-900">{t.name}</span>
                <span className="block text-[12px] text-gray-400">{t.code}</span>
                <span className="block truncate text-[12px] text-gray-400">{t.addr}</span>
              </span>
              {value === t.code && <Check size={18} className="text-[#0a6cff]" />}
            </button>
          ))}
          {!list.length && <div className="py-12 text-center text-[13px] text-gray-400">未找到匹配的终端</div>}
        </div>
      </div>
    </div>
  );
}

function TermAddrForm({ termCode, onPickTerm, onCancel, onSubmit }: { termCode: string; onPickTerm: () => void; onCancel: () => void; onSubmit: (v: Omit<TermAddrReq, "id" | "status" | "createdAt" | "termName" | "oldAddr">) => void }) {
  const [off, setOff] = useState({ x: 0, y: 0 });
  const [picked, setPicked] = useState(-1);
  const [loc, setLoc] = useState({ province: "", city: "", district: "", detail: "", coord: "" });
  const [remark, setRemark] = useState("");
  const [err, setErr] = useState("");
  const coord = `${(108.9644 - off.x * 0.0001).toFixed(4)}, ${(34.2318 + off.y * 0.0001).toFixed(4)}`;
  const t = myTerms.find((x) => x.code === termCode);
  const confirm = () => {
    const g = picked >= 0 ? GEO[picked] : GEO[Math.abs(Math.round(off.x / 40) + Math.round(off.y / 40) * 3) % GEO.length];
    setLoc({ province: g[0], city: g[1], district: g[2], detail: g[3], coord });
    setErr("");
  };
  const submit = () => {
    if (!termCode) return setErr("请选择终端");
    if (!loc.detail) return setErr("请拖动地图或搜索后点击右上角「确定」获取地址");
    onSubmit({ termCode, ...loc, remark: remark.trim() });
  };
  const row = "flex items-center gap-3 border-b border-gray-100 px-4 py-3.5 text-[14px]";
  const label = "w-[72px] shrink-0 text-gray-500";
  const val = (v: string, ph: string) => <span className={`flex-1 ${v ? "text-gray-900" : "text-gray-300"}`}>{v || ph}</span>;
  return (
    <div className="flex h-full flex-col">
      <div className="relative h-[45%] shrink-0">
        <DragMap
          onMove={(dx, dy) => { setPicked(-1); setOff({ x: dx, y: dy }); }}
          places={GEO}
          onPick={setPicked}
          extra={
            <>
              <button onPointerDown={(e) => e.stopPropagation()} onClick={confirm} className="absolute right-3 top-3 rounded-full bg-[#0a6cff] px-4 py-1.5 text-[13px] font-medium text-white shadow">确定</button>
              <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-1 rounded bg-white/90 px-2 py-0.5 text-[10px] text-gray-500"><span className="font-semibold text-[#0a6cff]">腾讯地图</span>{coord}</div>
            </>
          }
        />
      </div>
      <div className="relative z-10 -mt-3 flex-1 overflow-y-auto rounded-t-2xl bg-white">
        <div className="mt-1">
          <button onClick={onPickTerm} className={`${row} w-full text-left`}>
            <span className={label}><A>终端</A></span>
            <span className="min-w-0 flex-1">
              {t ? <><span className="block text-gray-900">{t.name}</span><span className="block text-[12px] text-gray-400">{t.code} · 原地址：{t.addr}</span></> : <span className="text-gray-300">请选择负责的终端</span>}
            </span>
            <ChevronRight size={16} className="text-gray-300" />
          </button>
          <div className={row}><span className={label}><A>所在省份</A></span>{val(loc.province, "地图确定后自动带出")}</div>
          <div className={row}><span className={label}><A>所在城市</A></span>{val(loc.city, "地图确定后自动带出")}</div>
          <div className={row}><span className={label}><A>所在区县</A></span>{val(loc.district, "地图确定后自动带出")}</div>
          <div className={`${row} items-start`}><span className={label}><A>详细地址</A></span>{val(loc.detail, "地图确定后自动带出")}</div>
          <div className={`${row} items-start`}>
            <span className={`${label} pt-0.5`}><A>备注</A></span>
            <div className="w-full">
              <textarea rows={2} maxLength={200} value={remark} onChange={(e) => setRemark(e.target.value)} placeholder="选填，如变更原因" className="w-full resize-none outline-none placeholder:text-gray-300" />
              <div className="text-right text-[11px] text-gray-300">{remark.length}/200</div>
            </div>
          </div>
        </div>
        {err && <p className="px-4 pt-2 text-[12px] text-rose-500">{err}</p>}
        <div className="flex gap-3 px-4 pb-6 pt-5">
          <button onClick={onCancel} className="h-11 flex-1 rounded-full border border-gray-200 text-[15px] text-gray-600 active:bg-gray-50">取消</button>
          <button onClick={submit} className="h-11 flex-[1.4] rounded-full bg-[#0a6cff] text-[15px] font-medium text-white active:opacity-90">提交审批</button>
        </div>
      </div>
    </div>
  );
}

function TermAddrList({ onAdd }: { onAdd: () => void }) {
  const [kw, setKw] = useState("");
  const list = [...useSyncExternalStore(treqStore.sub, treqStore.get)].filter((r) => termHit(kw, r.termCode, r.termName)).sort((x, y) => y.createdAt.localeCompare(x.createdAt));
  return (
    <div className="relative flex h-full flex-col">
      <TermSearch value={kw} onChange={setKw} />
      <div className="flex-1 space-y-3 overflow-auto p-3 pb-24">
        {list.map((r) => (
          <div key={r.id} className="rounded-xl bg-white p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0"><div className="truncate text-[15px] font-medium text-gray-900">{r.termName}</div><div className="text-[12px] text-gray-400">{r.termCode}</div></div>
              <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] ${T_STYLE[r.status]}`}>{r.status}</span>
            </div>
            <div className="mt-2.5 space-y-1 rounded-lg bg-gray-50 px-3 py-2 text-[12px]">
              <div className="flex gap-2"><span className="shrink-0 text-gray-400"><AnnTag name="原地址" />原地址</span><span className="text-gray-500 line-through decoration-gray-300">{r.oldAddr}</span></div>
              <div className="flex gap-2"><span className="shrink-0 text-gray-400">新地址</span><span className="text-gray-900">{r.province}{r.city}{r.district}{r.detail}</span></div>
              {r.remark && <div className="flex gap-2"><span className="shrink-0 text-gray-400">备　注</span><span className="text-gray-700">{r.remark}</span></div>}
            </div>
            <div className="mt-2 text-[11px] text-gray-400">提交于 {r.createdAt}</div>
          </div>
        ))}
        {!list.length && <div className="pt-16 text-center text-[13px] text-gray-400">{kw ? "未找到匹配的终端" : "暂无记录"}</div>}
      </div>
      <button onClick={onAdd} aria-label="新增" className="absolute bottom-6 right-5 flex h-14 w-14 items-center justify-center rounded-full bg-[#0a6cff] text-white shadow-[0_8px_20px_-6px_rgba(10,108,255,0.6)]"><Plus size={26} /></button>
    </div>
  );
}

/* ---------------- 终端检核列表 ---------------- */
const term = (code: string) => TERMINALS.find((t) => t.code === code)!;
const ABNORMAL_REASONS: AbnormalReason[] = ["已闭店", "转让", "不再合作", "未找到终端"];
type MobileCheckStatus = "审批中" | "审批通过" | "审批驳回" | "已过期" | AbnormalReason;
type MobileFilterStatus = "审批中" | "审批通过" | "审批驳回" | "异常终端" | "已过期";
const mobileStatus = (d: Detail): MobileCheckStatus => d.abnormalReason ?? (d.status === "检核通过" ? "审批通过" : d.status === "检核驳回" ? "审批驳回" : d.status === "过期未检核" ? "已过期" : "审批中");
const mobileFilterStatus = (d: Detail): MobileFilterStatus => d.abnormalReason ? "异常终端" : mobileStatus(d) as MobileFilterStatus;
const MOBILE_STATUS_STYLE: Record<MobileCheckStatus, string> = {
  审批中: "bg-amber-50 text-amber-600",
  审批通过: "bg-emerald-50 text-emerald-600",
  审批驳回: "bg-rose-50 text-rose-600",
  已过期: "bg-gray-100 text-gray-500",
  已闭店: "bg-orange-50 text-orange-600",
  转让: "bg-violet-50 text-violet-600",
  不再合作: "bg-rose-50 text-rose-600",
  未找到终端: "bg-gray-100 text-gray-600",
};

function CheckList({ list, onNav, onOpen, onAbnormal }: { list: Detail[]; onNav: (d: Detail) => void; onOpen: (d: Detail) => void; onAbnormal: (d: Detail, reason: AbnormalReason, remark: string) => void }) {
  const [tab, setTab] = useState<"todo" | "done">("todo");
  const [kw, setKw] = useState("");
  const [status, setStatus] = useState<"全部状态" | MobileFilterStatus>("全部状态");
  const [abnormal, setAbnormal] = useState<Detail>();
  const [reason, setReason] = useState<AbnormalReason>();
  const [abnormalRemark, setAbnormalRemark] = useState("");
  const [log, setLog] = useState<Detail>();
  const hit = list.filter((d) => termHit(kw, d.termCode, d.termName));
  const todo = hit.filter((d) => d.status === "待执行" || d.status === "检核驳回");
  const done = hit.filter((d) => d.status !== "待执行" && d.status !== "检核驳回");
  const shown = tab === "todo" ? todo : done.filter((d) => status === "全部状态" || mobileFilterStatus(d) === status);
  const openAbnormal = (d: Detail) => { setAbnormal(d); setReason(undefined); setAbnormalRemark(""); };
  const confirmAbnormal = () => {
    if (!abnormal || !reason) return;
    onAbnormal(abnormal, reason, abnormalRemark.trim());
    setAbnormal(undefined);
    setTab("done");
    setStatus("异常终端");
  };
  return (
    <div className="relative flex min-h-full flex-col">
      <div className="sticky top-0 z-10">
      <TermSearch value={kw} onChange={setKw} />
      <div className="flex bg-white text-[14px]">
        {([["todo", `待检核 ${todo.length}`], ["done", `已提交 ${done.length}`]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`relative flex-1 py-3 ${tab === k ? "font-medium text-[#0a6cff]" : "text-gray-500"}`}>
            {l}{tab === k && <span className="absolute bottom-0 left-1/2 h-[3px] w-8 -translate-x-1/2 rounded-full bg-[#0a6cff]" />}
          </button>
        ))}
      </div>
      {tab === "done" && (
        <div className="border-t border-gray-100 bg-white px-3 py-2">
          <label className="flex h-9 items-center gap-2 rounded-lg bg-gray-100 px-3 text-[13px]">
            <span className="shrink-0 text-gray-500"><A>状态筛选</A></span>
            <select value={status} onChange={(e) => setStatus(e.target.value as "全部状态" | MobileFilterStatus)} className="min-w-0 flex-1 appearance-none bg-transparent text-gray-900 outline-none">
              <option>全部状态</option>
              {(["审批中", "审批通过", "审批驳回", "异常终端", "已过期"] as MobileFilterStatus[]).map((s) => <option key={s}>{s}</option>)}
            </select>
            <ChevronRight size={14} className="rotate-90 text-gray-400" />
          </label>
        </div>
      )}
      </div>
      <div className="space-y-3 p-3">
        {shown.map((d) => {
          const t = term(d.termCode);
          return (
            <div key={d.id} className="overflow-hidden rounded-xl bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
              <button onClick={() => onOpen(d)} className="block w-full px-4 pb-3 pt-3.5 text-left">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-[15px] font-semibold text-gray-900">{d.termName}<AnnTag name="终端名称" /></div>
                    <div className="mt-0.5 text-[12px] text-gray-400">{d.termCode}<AnnTag name="终端编码" /></div>
                  </div>
                  {d.status === "待执行"
                    ? d.draft ? <span className="shrink-0 rounded bg-amber-50 px-1.5 py-0.5 text-[11px] text-amber-600">已暂存</span> : <span className="shrink-0 rounded bg-blue-50 px-1.5 py-0.5 text-[11px] text-[#0a6cff]">待检核</span>
                    : d.status === "检核驳回"
                    ? <span className="shrink-0 rounded bg-rose-50 px-1.5 py-0.5 text-[11px] text-rose-600">已驳回</span>
                    : <span className={`flex shrink-0 items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] ${MOBILE_STATUS_STYLE[mobileStatus(d)]}`}><Lock size={10} />{mobileStatus(d)}</span>}
                </div>
                <div className="mt-2.5 space-y-1.5 text-[13px] text-gray-600">
                  <div className="flex items-center gap-2"><User size={13} className="shrink-0 text-gray-400" />{t.contact}<AnnTag name="联系人姓名" /></div>
                  <div className="flex items-center gap-2"><Phone size={13} className="shrink-0 text-gray-400" />{t.phone}<AnnTag name="联系人电话" /></div>
                  <div className="flex items-start gap-2"><MapPin size={13} className="mt-0.5 shrink-0 text-gray-400" /><span className="leading-snug">{t.addr}<AnnTag name="地址" /></span></div>
                </div>
              </button>
              <div className="flex items-center justify-between border-t border-gray-100 px-4 py-2.5">
                <span className="truncate pr-2 text-[11.5px] text-gray-400">{d.detailCode}<AnnTag name="检核明细编码" /></span>
                <div className="flex shrink-0 gap-2">
                  <button onClick={() => onNav(d)} className="flex items-center gap-1 rounded-full border border-[#0a6cff] px-3 py-1 text-[12px] text-[#0a6cff]"><Navigation size={12} />导航</button><AnnTag name="导航" />
                  {d.status === "待执行"
                    ? <><button onClick={() => openAbnormal(d)} className="rounded-full border border-rose-400 px-3 py-1 text-[12px] text-rose-500">异常终端</button><AnnTag name="异常终端" /><button onClick={() => onOpen(d)} className="rounded-full bg-[#0a6cff] px-3.5 py-1 text-[12px] text-white">{d.draft ? "继续检核" : "去检核"}</button></>
                    : d.status === "检核驳回"
                    ? <><button onClick={() => setLog(d)} className="flex items-center gap-1 rounded-full border border-gray-200 px-3 py-1 text-[12px] text-gray-600"><GitCommitVertical size={12} />流程日志</button><AnnTag name="流程日志" /><button onClick={() => onOpen(d)} className="rounded-full bg-[#0a6cff] px-3.5 py-1 text-[12px] text-white">重新检核</button></>
                    : <><button onClick={() => setLog(d)} className="flex items-center gap-1 rounded-full border border-gray-200 px-3 py-1 text-[12px] text-gray-600"><GitCommitVertical size={12} />流程日志</button><AnnTag name="流程日志" /><button onClick={() => onOpen(d)} className="rounded-full bg-[#0a6cff] px-3.5 py-1 text-[12px] text-white">查看</button></>}
                </div>
              </div>
            </div>
          );
        })}
        {shown.length === 0 && <div className="py-20 text-center text-[13px] text-gray-400">{kw ? "未找到匹配的终端" : tab === "todo" ? "暂无待检核终端" : "暂无已提交记录"}</div>}
      </div>
      {abnormal && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/40 px-8">
          <div className="w-full overflow-hidden rounded-2xl bg-white">
            <div className="px-5 pb-4 pt-5">
              <div className="text-center text-[16px] font-semibold text-gray-900">请选择异常原因</div>
              <div className="mt-1 text-center text-[12px] text-gray-400">异常原因（必选）</div>
              <label className="mt-4 block">
                <span className="mb-2 block text-[13px] text-gray-600"><b className="mr-0.5 font-normal text-rose-500">*</b><A>异常原因</A></span>
                <span className="flex h-11 items-center rounded-lg border border-gray-200 px-3">
                  <select value={reason ?? ""} onChange={(e) => setReason((e.target.value || undefined) as AbnormalReason | undefined)} className={`min-w-0 flex-1 appearance-none bg-transparent text-[14px] outline-none ${reason ? "text-gray-900" : "text-gray-400"}`}>
                    <option value="" disabled>请选择异常原因</option>
                    {ABNORMAL_REASONS.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                  <ChevronRight size={15} className="rotate-90 text-gray-400" />
                </span>
              </label>
              <label className="mt-3 block">
                <span className="mb-2 block text-[13px] text-gray-600"><A>备注</A><span className="ml-1 text-[11px] text-gray-400">选填</span></span>
                <textarea value={abnormalRemark} onChange={(e) => setAbnormalRemark(e.target.value.slice(0, 200))} rows={3} placeholder="请输入异常情况说明" className="w-full resize-none rounded-lg border border-gray-200 px-3 py-2.5 text-[13px] text-gray-900 outline-none placeholder:text-gray-300 focus:border-[#0a6cff]" />
                <span className="mt-1 block text-right text-[11px] text-gray-300">{abnormalRemark.length}/200</span>
              </label>
              <div className="mt-4 rounded-lg bg-amber-50 px-3 py-2.5 text-[12px] leading-relaxed text-amber-700">
                终端被标记为异常后，该终端检核任务将直接结束，不可恢复。是否确认提交？
              </div>
            </div>
            <div className="flex border-t border-gray-100 text-[15px]">
              <button onClick={() => setAbnormal(undefined)} className="flex-1 py-3 text-gray-600">取消</button>
              <button disabled={!reason} onClick={confirmAbnormal} className={`flex-1 border-l border-gray-100 py-3 font-medium ${reason ? "text-[#0a6cff]" : "text-gray-300"}`}>确认</button>
            </div>
          </div>
        </div>
      )}
      {log && (
        <div className="absolute inset-0 z-40 flex items-end bg-black/40" onClick={() => setLog(undefined)}>
          <div className="w-full rounded-t-2xl bg-white px-5 pb-7 pt-4" onClick={(e) => e.stopPropagation()}>
            <div className="mb-5 flex items-center justify-between"><div className="text-[16px] font-semibold text-gray-900">流程日志</div><button onClick={() => setLog(undefined)} className="p-1 text-gray-400"><X size={18} /></button></div>
            <div className="mb-4 text-[12px] text-gray-400">{log.termName} · {log.termCode}</div>
            <div className="space-y-0">
              <div className="relative flex gap-3 pb-5 before:absolute before:left-[7px] before:top-4 before:h-full before:w-px before:bg-blue-100">
                <span className="relative z-10 mt-1 h-4 w-4 shrink-0 rounded-full border-[4px] border-blue-100 bg-[#0a6cff]" />
                <div><div className="text-[13px] font-medium text-gray-900">{log.abnormalReason ? "提交异常终端" : "提交终端检核"}</div><div className="mt-1 text-[12px] text-gray-500">王海涛（业务员）{log.abnormalReason ? ` · 异常原因：${log.abnormalReason}` : ""}</div><div className="mt-1 text-[11px] text-gray-400">{log.execTime || "—"}</div></div>
              </div>
              <div className="relative flex gap-3">
                <span className={`relative z-10 mt-1 h-4 w-4 shrink-0 rounded-full border-[4px] ${mobileStatus(log) === "审批中" ? "border-amber-100 bg-amber-500" : mobileStatus(log) === "审批驳回" ? "border-rose-100 bg-rose-500" : "border-emerald-100 bg-emerald-500"}`} />
                <div><div className="text-[13px] font-medium text-gray-900">{log.abnormalReason ? "异常状态已记录" : mobileStatus(log)}</div><div className="mt-1 text-[12px] text-gray-500">{log.abnormalReason ? `系统已将终端标记为“${log.abnormalReason}”` : log.checker ? `${log.checker.name}（检核专员）` : "等待检核专员审批"}</div>{log.abnormalReason && log.abnormalRemark && <div className="mt-2 rounded-lg bg-gray-50 px-3 py-2 text-[12px] leading-relaxed text-gray-600">备注：{log.abnormalRemark}</div>}{log.status === "检核驳回" && <div className="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-[12px] leading-relaxed text-rose-600">驳回原因：{log.rejectReason || "检核资料不符合要求，请修改后重新提交"}</div>}{log.checker && <div className="mt-1 text-[11px] text-gray-400">{log.checker.time}</div>}</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- 检核任务（审批通过） ---------------- */
const today = () => now().slice(0, 10);
// 当前业务员该任务今日已提交的检核数
const doneToday = (list: Detail[], code: string) => list.filter((d) => d.taskCode === code && d.status !== "待执行" && d.status !== "检核驳回" && d.execTime.startsWith(today())).length;
function TaskList({ tasks, list, onOpen }: { tasks: Task[]; list: Detail[]; onOpen: (t: Task) => void }) {
  return (
    <div className="space-y-3 p-3">
      {tasks.map((t) => {
        const ds = list.filter((d) => d.taskCode === t.code);
        const n = doneToday(list, t.code);
        const full = !!t.dailyMax && n >= t.dailyMax;
        const todo = ds.filter((d) => d.status === "待执行" || d.status === "检核驳回").length;
        return (
          <button key={t.id} onClick={() => onOpen(t)} className="block w-full rounded-xl bg-white px-4 pb-3 pt-3.5 text-left shadow-[0_1px_2px_rgba(0,0,0,0.04)] active:bg-gray-50">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[15px] font-semibold leading-snug text-gray-900">{t.name}<AnnTag name="检核任务名称" /></div>
                <div className="mt-0.5 text-[12px] text-gray-400">{t.code}<AnnTag name="检核任务编码" /></div>
              </div>
              {full ? <span className="shrink-0 rounded bg-rose-50 px-1.5 py-0.5 text-[11px] text-rose-500">今日已达上限</span> : <span className="shrink-0 rounded bg-blue-50 px-1.5 py-0.5 text-[11px] text-[#0a6cff]">进行中</span>}
            </div>
            <div className="mt-3 grid grid-cols-3 rounded-lg bg-[#f6f8fb] py-2.5 text-center">
              <div><div className="text-[17px] font-semibold text-gray-900">{t.dailyMax ?? "—"}</div><div className="mt-0.5 text-[11px] text-gray-400">每日检核上限<AnnTag name="每日检核上限" /></div></div>
              <div className="border-x border-gray-200"><div className={`text-[17px] font-semibold ${full ? "text-rose-500" : "text-[#0a6cff]"}`}>{n}</div><div className="mt-0.5 text-[11px] text-gray-400">今日已检核</div></div>
              <div><div className="text-[17px] font-semibold text-gray-900">{todo}</div><div className="mt-0.5 text-[11px] text-gray-400">待检核终端</div></div>
            </div>
            <div className="mt-2.5 flex items-center justify-between text-[12px] text-gray-400">
              <span>执行时间 {t.execStart} 至 {t.execEnd}</span>
              <ChevronRight size={14} />
            </div>
          </button>
        );
      })}
      {tasks.length === 0 && <div className="py-20 text-center text-[13px] text-gray-400">暂无可执行的检核任务</div>}
    </div>
  );
}

/* ---------------- 导航 ---------------- */
const MAPS = ["腾讯地图", "高德地图", "百度地图"];
function NavSheet({ onPick, onClose }: { onPick: (m: string) => void; onClose: () => void }) {
  return (
    <div className="absolute inset-0 z-40 flex items-end bg-black/40" onClick={onClose}>
      <div className="w-full rounded-t-2xl bg-[#f5f5f7] pb-6" onClick={(e) => e.stopPropagation()}>
        <div className="py-3 text-center text-[12px] text-gray-400">选择地图进行导航</div>
        <div className="mx-3 overflow-hidden rounded-xl bg-white">
          {MAPS.map((m) => <button key={m} onClick={() => onPick(m)} className="block w-full border-b border-gray-100 py-3.5 text-[15px] text-gray-900 last:border-0">{m}</button>)}
        </div>
        <button onClick={onClose} className="mx-3 mt-2 block w-[calc(100%-24px)] rounded-xl bg-white py-3.5 text-[15px] text-gray-600">取消</button>
      </div>
    </div>
  );
}
function NavPage({ d, app }: { d: Detail; app: string }) {
  const t = term(d.termCode);
  return (
    <div className="relative h-full">
      <svg viewBox="0 0 355 520" className="absolute inset-0 h-full w-full bg-[#eef1ec]">
        {[60, 150, 250, 360, 450].map((y) => <rect key={y} x="0" y={y} width="355" height="14" fill="#fff" />)}
        {[40, 140, 250, 320].map((x) => <rect key={x} x={x} y="0" width="12" height="520" fill="#fff" />)}
        <rect x="160" y="170" width="70" height="60" rx="4" fill="#d9e8d3" />
        <path d="M146 430 L146 257 L256 257 L256 157" stroke={BLUE} strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="146" cy="430" r="9" fill="#fff" stroke={BLUE} strokeWidth="4" />
      </svg>
      <div className="absolute left-[244px] top-[118px] flex flex-col items-center">
        <span className="rounded bg-white px-1.5 py-0.5 text-[10px] text-gray-700 shadow">{t.name}</span>
        <MapPin size={26} className="fill-rose-500 text-white" />
      </div>
      <div className="absolute inset-x-3 top-3 rounded-xl bg-white px-4 py-3 shadow">
        <div className="text-[11px] text-gray-400">{app} · 驾车</div>
        <div className="mt-0.5 text-[18px] font-semibold text-gray-900">{(t.dist / 1000 + 1.6).toFixed(1)} 公里 · {Math.round(t.dist / 120 + 6)} 分钟</div>
      </div>
      <div className="absolute inset-x-3 bottom-4 rounded-xl bg-white p-4 shadow">
        <div className="text-[15px] font-semibold text-gray-900">{t.name}</div>
        <div className="mt-1 text-[12px] leading-snug text-gray-500">{t.addr}</div>
        <button className="mt-3 w-full rounded-full bg-[#0a6cff] py-2.5 text-[14px] text-white">开始导航</button>
      </div>
    </div>
  );
}

/* ---------------- 执行检核 ---------------- */
type Form = { photos: Record<"门头照" | "陈列照" | "营业执照", number>; scans: Scan[]; license: License };
function Execute({ d, onSave, toast }: { d: Detail; onSave: (f: Form, submit: boolean) => void; toast: (m: string) => void }) {
  const t = term(d.termCode);
  const locked = d.status !== "待执行" && d.status !== "检核驳回";
  const [f, setF] = useState<Form>({ photos: { 门头照: d.photos?.门头照 ?? 0, 陈列照: d.photos?.陈列照 ?? 0, 营业执照: d.photos?.营业执照 ?? 0 }, scans: d.scans, license: d.license ?? { code: "", name: "", legal: "" } });
  const [confirm, setConfirm] = useState(false);
  const inRange = t.dist <= d.radius;
  const count = (it: Item) => (it === "商品扫码" ? f.scans.length : f.photos[it]);
  const lack = d.items.filter((it) => count(it) < d.mins[it]);

  const scan = () => {
    const p = PRODUCTS[f.scans.length % PRODUCTS.length];
    const k = f.scans.length;
    setF({ ...f, scans: [...f.scans, { code: `6${d.termCode.slice(2)}${Date.now().toString().slice(-6)}${k}`, unit: (["箱", "瓶", "盒"] as const)[k % 3], termCode: d.termCode, termName: d.termName, dealerCode: "JXS10021", dealerName: "西安曲江酒业有限公司", prodCode: p[0], prodName: p[1] }] });
    toast("扫码成功");
  };
  const submit = () => {
    if (!inRange) return toast(`不在执行范围内（需 ${d.radius}m 内）`);
    if (lack.length) return toast(`${lack[0]}未达到最低数量`);
    if (d.items.includes("营业执照")) {
      if (!f.license.code.trim()) return toast("请填写营业执照编码");
      if (!f.license.name.trim()) return toast("请填写营业执照名称");
      if (!f.license.legal.trim()) return toast("请填写法人");
    }
    setConfirm(true);
  };

  const PhotoBlock = ({ it }: { it: "门头照" | "陈列照" | "营业执照" }) => (
    <div className="grid grid-cols-3 gap-2">
      {Array.from({ length: f.photos[it] }, (_, k) => (
        <div key={k} className="relative">
          <Photo kind={it === "门头照" ? "门头" : it === "营业执照" ? "执照" : "陈列"} seed={d.seed + k} variant={1} label={`${k + 1}`} />
          {!locked && <button onClick={() => setF({ ...f, photos: { ...f.photos, [it]: f.photos[it] - 1 } })} className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white"><X size={11} /></button>}
        </div>
      ))}
      {!locked && f.photos[it] < 9 && (
        <button onClick={() => setF({ ...f, photos: { ...f.photos, [it]: f.photos[it] + 1 } })} className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded border border-dashed border-gray-300 bg-gray-50 text-gray-400">
          <Camera size={20} /><span className="text-[11px]">拍照</span>
        </button>
      )}
    </div>
  );

  return (
    <div className="flex min-h-full flex-col">
      <div className="flex-1 space-y-3 p-3 pb-24">
        <div className="rounded-xl bg-white p-4">
          <div className="text-[15px] font-semibold text-gray-900">{d.termName}</div>
          <div className="mt-0.5 text-[12px] text-gray-400">{d.termCode} · {t.contact} {t.phone}</div>
          <div className="mt-1 text-[12px] leading-snug text-gray-500">{t.addr}</div>
          <div className={`mt-3 flex items-center gap-1.5 rounded-lg px-3 py-2 text-[12px] ${inRange ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"}`}>
            <LocateFixed size={13} /><AnnTag name="执行范围" />当前距终端 {t.dist}m，{inRange ? "在" : "不在"}执行范围（{d.radius}m）内
          </div>
        </div>
        {d.status === "检核驳回" && <div className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-[12px] leading-relaxed text-rose-600"><div className="font-medium">检核已驳回，请修改后重新提交</div><div className="mt-1">驳回原因：{d.rejectReason || "检核资料不符合要求，请修改后重新提交"}</div></div>}
        {locked && <div className="flex items-center gap-1.5 rounded-xl bg-gray-100 px-4 py-2.5 text-[12px] text-gray-500"><Lock size={12} />已于 {d.execTime} 提交，不可编辑</div>}
        {d.items.map((it) => {
          const ok = count(it) >= d.mins[it];
          const Icon = it === "门头照" ? Store : it === "陈列照" ? LayoutGrid : it === "营业执照" ? FileBadge : ScanLine;
          return (
            <div key={it} className="rounded-xl bg-white p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[14px] font-medium text-gray-900"><Icon size={15} className="text-[#0a6cff]" /><A>{it}</A></span>
                <span className={`text-[12px] ${ok ? "text-emerald-600" : "text-gray-400"}`}>{count(it)} / {MIN_UNIT[it][0].replace("最低", "至少")} {d.mins[it]}{MIN_UNIT[it][1]}</span>
              </div>
              {it === "商品扫码" ? (
                <div className="space-y-2">
                  {f.scans.map((s, k) => (
                    <div key={s.code} className="flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2">
                      <span className="rounded bg-blue-50 px-1 text-[10px] text-[#0a6cff]">{s.unit}</span>
                      <div className="min-w-0 flex-1"><div className="truncate text-[12.5px] text-gray-800">{s.prodName}</div><div className="font-mono text-[11px] text-gray-400">{s.code}</div></div>
                      {!locked && <button onClick={() => setF({ ...f, scans: f.scans.filter((_, j) => j !== k) })} className="p-1 text-gray-400"><Trash2 size={14} /></button>}
                    </div>
                  ))}
                  {!locked && <button onClick={scan} className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#0a6cff]/50 bg-blue-50/40 py-2.5 text-[13px] text-[#0a6cff]"><ScanLine size={15} />扫一扫</button>}
                  {locked && f.scans.length === 0 && <div className="text-[12px] text-gray-400">无</div>}
                </div>
              ) : it === "营业执照" ? (() => {
                const o = oldLicense(d.termCode);
                const ocr = () => { setF({ ...f, photos: { ...f.photos, 营业执照: Math.max(1, f.photos.营业执照) }, license: { ...o } }); toast("识别成功，请核对信息"); };
                const fld = (k: keyof License, l: string) => (
                  <label key={k} className="flex items-center border-b border-gray-100 py-2.5 last:border-0">
                    <span className="w-24 shrink-0 text-[13px] text-gray-500"><b className="mr-0.5 font-normal text-rose-500">*</b><A>{l}</A></span>
                    {locked ? <span className="flex-1 text-[13px] text-gray-900">{f.license[k] || "—"}</span>
                      : <input value={f.license[k]} onChange={(e) => setF({ ...f, license: { ...f.license, [k]: e.target.value } })} placeholder={`请输入${l}`} className="min-w-0 flex-1 bg-transparent text-[13px] text-gray-900 outline-none placeholder:text-gray-300" />}
                  </label>
                );
                return (
                  <div>
                    <PhotoBlock it="营业执照" />
                    {!locked && <button onClick={ocr} className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#0a6cff]/50 bg-blue-50/40 py-2 text-[12.5px] text-[#0a6cff]"><ScanLine size={14} />拍照识别营业执照信息</button>}
                    <div className="mt-2 rounded-lg bg-gray-50 px-3">
                      {fld("code", "营业执照编码")}{fld("name", "营业执照名称")}{fld("legal", "法人")}
                    </div>
                    <div className="mt-1.5 text-[11px] text-gray-400">档案信息：{o.name} · 法人 {o.legal}</div>
                  </div>
                );
              })() : <PhotoBlock it={it} />}
            </div>
          );
        })}
      </div>
      {!locked && (
        <div className="sticky bottom-0 flex gap-3 border-t border-gray-100 bg-white px-4 pb-5 pt-3">
          <button onClick={() => onSave(f, false)} className="flex-1 rounded-full border border-[#0a6cff] py-2.5 text-[14px] text-[#0a6cff]">暂存<AnnTag name="暂存" /></button>
          <button onClick={submit} className="flex-1 rounded-full bg-[#0a6cff] py-2.5 text-[14px] text-white">提交<AnnTag name="提交" /></button>
        </div>
      )}
      {confirm && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/40 px-10">
          <div className="w-full overflow-hidden rounded-2xl bg-white text-center">
            <div className="px-5 pb-4 pt-5"><div className="text-[16px] font-semibold text-gray-900">确认提交</div><div className="mt-2 text-[13px] text-gray-500">提交后将不能再修改，是否确认？</div></div>
            <div className="flex border-t border-gray-100 text-[15px]">
              <button onClick={() => setConfirm(false)} className="flex-1 py-3 text-gray-600">取消</button>
              <button onClick={() => { setConfirm(false); onSave(f, true); }} className="flex-1 border-l border-gray-100 py-3 font-medium text-[#0a6cff]">确认</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- 主视图 ---------------- */
export function MobileVisitView() {
  return <AnnPage.Provider value="移动访销-终端检核"><MobileVisitPage /></AnnPage.Provider>;
}
function MobileVisitPage() {
  const [distribution, setDistribution] = useState(false);
  const all = useStore(detailStore);
  const tasks = useStore(taskStore);
  const [taskCode, setTaskCode] = useState("");
  const mine = all.filter((d) => d.execCode === ME.code && ["待执行", "待检核", "检核通过", "检核驳回", "过期未检核"].includes(d.status));
  const myTasks = tasks.filter((t) => t.status === "审批通过" && mine.some((d) => d.taskCode === t.code)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const curTask = tasks.find((t) => t.code === taskCode);
  const reached = (t?: Task) => !!t?.dailyMax && doneToday(mine, t.code) >= t.dailyMax;
  const openTask = (t: Task) => { if (reached(t)) return toast("该任务已达每日检核上限"); setTaskCode(t.code); setPage("list"); };
  const [page, setPage] = useState<"home" | "tasks" | "list" | "exec" | "nav" | "addr" | "addrForm" | "addrDetail" | "addrLog" | "addrOp" | "taddr" | "taddrForm" | "nt1" | "nt2" | "kpi">("home");
  const [tTerm, setTTerm] = useState("");
  const [tPicker, setTPicker] = useState(false);
  const submitTAddr = (v: Omit<TermAddrReq, "id" | "status" | "createdAt" | "termName" | "oldAddr">) => {
    const t = TERMINALS.find((x) => x.code === v.termCode)!;
    treqStore.set([{ ...v, id: String(Date.now()), termName: t.name, oldAddr: t.addr, status: "审批中", createdAt: now() }, ...treqStore.get()]);
    setPage("taddr");
    toast("已提交，进入审批流程");
  };
  const addrs = useAddrList();
  const myAddrs = addrs.filter((a) => MY_DEALERS.some((d) => d.name === a.dealer)).sort((x, y) => y.createdAt.localeCompare(x.createdAt));
  const [addrId, setAddrId] = useState("");
  const [editing, setEditing] = useState<Addr | undefined>();
  const [pickDealer, setPickDealer] = useState("");
  const [picker, setPicker] = useState(false);
  const [addrFrom, setAddrFrom] = useState<"addr" | "addrDetail">("addr");
  const curAddr = addrs.find((a) => a.id === addrId);
  const openAddr = (a: Addr, p: "addrDetail" | "addrLog" | "addrOp", from: "addr" | "addrDetail" = "addr") => { setAddrId(a.id); setAddrFrom(from); setPage(p); };
  const startAdd = () => { setEditing(undefined); setPickDealer(""); setPage("addrForm"); };
  const startEdit = (a: Addr) => { setEditing(a); setPickDealer(a.dealer ?? ""); setPage("addrForm"); };
  const submitAddr = (v: Omit<Addr, "id" | "status" | "createdAt" | "logs">) => {
    const t = now();
    const logs = [submitLog(ME.name, t, !!editing, "业务员"), PENDING("区域经理审批", "刘志远", "区域经理")];
    const base = { ...v, remark: v.remark || undefined, dealer: v.dealer ?? pickDealer, initiator: ME.name, initiatorRole: "业务员" as const, branch: BRANCH, status: "审批中" as const, reason: undefined, createdAt: t };
    if (editing) {
      addrStore.set(addrs.map((a) => (a.id === editing.id ? { ...a, ...base, logs: [...a.logs, ...logs] } : a)));
      opLogStore.add({ addrId: editing.id, action: "修改", operator: ME.name, role: "业务员", dealer: base.dealer, time: t, prevStatus: editing.status, changes: diffAddr(editing, base) });
    } else {
      const id = String(Date.now());
      const src = v.srcId ? addrs.find((a) => a.id === v.srcId) : undefined;
      addrStore.set([{ ...base, id, logs }, ...addrs]);
      opLogStore.add({ addrId: id, action: src ? "修改" : "新增", operator: ME.name, role: "业务员", dealer: base.dealer, time: t, prevStatus: src?.status, changes: diffAddr(src, base) });
    }
    setEditing(undefined);
    setPage("addr");
    toast("已提交，进入审批流程");
  };
  const [curId, setCurId] = useState("");
  const [sheet, setSheet] = useState(false);
  const [mapApp, setMapApp] = useState("");
  const [msg, setMsg] = useState("");
  const toast = (m: string) => { setMsg(m); setTimeout(() => setMsg(""), 1600); };
  const cur = all.find((d) => d.id === curId);

  const save = (f: Form, submit: boolean) => {
    if (!cur) return;
    detailStore.set(detailStore.get().map((d) => d.id === cur.id
      ? { ...d, photos: f.photos, scans: f.scans, license: d.items.includes("营业执照") ? f.license : undefined, draft: !submit, ...(submit ? { status: "待检核" as const, execTime: now(), execAddr: locateAddr(TERMINALS.find((x) => x.code === cur.termCode)!), execDist: TERMINALS.find((x) => x.code === cur.termCode)!.dist } : {}) }
      : d));
    toast(submit ? (curTask?.dailyMax && doneToday(detailStore.get().filter((d) => d.execCode === ME.code), cur.taskCode) >= curTask.dailyMax ? "提交成功，今日已达该任务检核上限" : "提交成功") : "已暂存，可继续编辑");
    setPage("list");
  };
  const submitAbnormal = (d: Detail, reason: AbnormalReason, remark: string) => {
    detailStore.set(detailStore.get().map((item) => item.id === d.id ? { ...item, abnormalReason: reason, abnormalRemark: remark || undefined, draft: false, status: "待检核" as const, execTime: now(), execAddr: locateAddr(term(d.termCode)), execDist: term(d.termCode).dist } : item));
    toast(`已提交异常原因：${reason}`);
  };

  const title = tPicker ? "选择终端" : picker ? "选择经销商" : { kpi: "业务指标", nt1: "终端采集", nt2: "终端采集", taddr: "终端扫码地址维护", taddrForm: "修改地址", home: "工作台", tasks: "终端检核", list: curTask?.name ?? "检核任务", exec: cur?.status === "待执行" || cur?.status === "检核驳回" ? "执行检核" : "检核详情", nav: "导航", addr: "经销商地址维护", addrForm: editing ? "编辑地址" : "新增地址", addrDetail: "地址详情", addrLog: "流程日志", addrOp: "收货地址变更详情" }[page];
  const back = page === "home" ? undefined
    : tPicker ? () => setTPicker(false)
    : picker ? () => setPicker(false)
    : page === "nt1" || page === "kpi" ? () => setPage("home")
    : page === "nt2" ? () => setPage("nt1")
    : page === "taddr" ? () => setPage("home")
    : page === "taddrForm" ? () => setPage("taddr")
    : page === "addr" ? () => setPage("home")
    : page === "addrForm" ? () => { setEditing(undefined); setPage("addr"); }
    : page === "addrDetail" ? () => setPage("addr")
    : page === "addrLog" || page === "addrOp" ? () => setPage(addrFrom)
    : page === "tasks" ? () => setPage("home")
    : () => setPage(page === "list" ? "tasks" : "list");

  return (
    <main className="flex flex-1 items-center justify-center overflow-auto bg-[radial-gradient(ellipse_at_top,#e6eefb,#dfe5ee)] p-8">
      <div className="relative h-[780px] w-[375px] shrink-0 overflow-hidden rounded-[46px] border-[10px] border-neutral-900 bg-[#f2f3f5] shadow-[0_30px_80px_-20px_rgba(10,40,100,0.45)]">
        <div className="absolute left-1/2 top-2 z-30 h-6 w-28 -translate-x-1/2 rounded-full bg-neutral-900" />
        <div className="flex h-full flex-col">
          {distribution ? <><div style={{ background: BLUE }}><StatusBar /></div><VisitDistOrders actor={ME.name} onExit={() => setDistribution(false)} /></> : <>
          <div style={{ background: BLUE }}><StatusBar /><NavBar title={title} onBack={back} /></div>
          <div className="relative flex-1 overflow-auto">
            {page === "home" && <Home onOpen={(k) => k === "distribution" ? setDistribution(true) : setPage(k === "addr" ? "addr" : k === "taddr" ? "taddr" : k === "newterm" ? "nt1" : k === "kpi" ? "kpi" : "tasks")} pending={mine.filter((d) => d.status === "待执行" || d.status === "检核驳回").length} toast={toast} />}
            {page === "tasks" && <TaskList tasks={myTasks} list={mine} onOpen={openTask} />}
            {page === "list" && <CheckList list={mine.filter((d) => d.taskCode === taskCode)} onNav={(d) => { setCurId(d.id); setSheet(true); }} onOpen={(d) => { if (d.status === "待执行" && reached(curTask)) return toast("该任务已达每日检核上限"); setCurId(d.id); setPage("exec"); }} onAbnormal={submitAbnormal} />}
            {page === "exec" && cur && <Execute key={cur.id} d={cur} onSave={save} toast={toast} />}
            {page === "nav" && cur && <NavPage d={cur} app={mapApp} />}
            {page === "addr" && <AddrList list={myAddrs} onAdd={startAdd} onOpen={(a) => openAddr(a, "addrDetail")} onLog={(a) => openAddr(a, "addrLog")} onOpLog={(a) => openAddr(a, "addrOp")} onEdit={startEdit} />}
            {page === "addrForm" && <AddressForm key={editing?.id || "new"} init={editing} sources={changeable(addrStore.get()).filter((a) => MY_DEALERS.some((d) => d.name === (a.dealer ?? DEALER_ACCOUNT)))} dealer={pickDealer} onPickDealer={() => setPicker(true)} accent={BLUE} onCancel={() => { setEditing(undefined); setPage("addr"); }} onSubmit={submitAddr} />}
            {page === "addrDetail" && curAddr && <DetailScreen a={curAddr} onLog={() => openAddr(curAddr, "addrLog", "addrDetail")} onOpLog={() => openAddr(curAddr, "addrOp", "addrDetail")} onEdit={() => startEdit(curAddr)} />}
            {page === "addrLog" && curAddr && <LogScreen a={curAddr} />}
            {page === "addrOp" && curAddr && <OpLogScreen a={curAddr} />}
            {(page === "nt1" || page === "nt2") && <NewTerminal step={page === "nt1" ? 1 : 2} setStep={(s) => setPage(s === 1 ? "nt1" : "nt2")} toast={toast} onDone={() => setPage("home")} />}
            {page === "kpi" && <BizKpi />}
            {page === "taddr" && <TermAddrList onAdd={() => { setTTerm(""); setPage("taddrForm"); }} />}
            {page === "taddrForm" && <TermAddrForm termCode={tTerm} onPickTerm={() => setTPicker(true)} onCancel={() => setPage("taddr")} onSubmit={submitTAddr} />}
            {tPicker && <div className="absolute inset-0 z-20"><TerminalPicker value={tTerm} onPick={(c) => { setTTerm(c); setTPicker(false); }} /></div>}
            {picker && <div className="absolute inset-0 z-20"><DealerPicker value={pickDealer} onPick={(n) => { setPickDealer(n); setPicker(false); }} /></div>}
          </div>
          {page === "home" && (
            <div className="flex border-t border-gray-100 bg-white pb-4 pt-2 text-[11px]">
              <span className="flex flex-1 flex-col items-center gap-0.5 text-[#0a6cff]"><LayoutDashboard size={22} />工作台</span>
              <span className="flex flex-1 flex-col items-center gap-0.5 text-gray-400"><UserRound size={22} />我的</span>
            </div>
          )}</>}
        </div>
        {sheet && <NavSheet onClose={() => setSheet(false)} onPick={(m) => { setSheet(false); setMapApp(m); setPage("nav"); }} />}
        {msg && <div className="absolute left-1/2 top-1/2 z-50 -translate-x-1/2 rounded-lg bg-black/75 px-4 py-2.5 text-[13px] text-white">{msg}</div>}
      </div>
      <div className="ml-10 hidden w-64 space-y-2 text-[12px] leading-relaxed text-gray-500 xl:block">
        <div className="text-[14px] font-medium text-gray-800">移动访销 · 终端检核</div>
        <div>当前登录：业务员 {ME.name}（{ME.code}）</div>
        <div>检核内容、照片/扫码最低数量、执行范围均来自 Web 端「终端信息检核任务」配置。</div>
        <div>提交后进入 Web 端「检核任务明细」，状态变为待检核，不可再编辑；暂存可继续编辑。</div>
        <button onClick={() => setPage("tasks")} className="mt-2 flex items-center gap-1 text-[#0a6cff]">直接进入终端检核 <ChevronRight size={12} /></button>
      </div>
    </main>
  );
}
