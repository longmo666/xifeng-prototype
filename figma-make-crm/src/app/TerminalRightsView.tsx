import React, { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, MoreHorizontal, CircleDot, Signal, Wifi, BatteryFull, Volume2, ArrowLeftRight, Phone, Lock, Crown, X, Home, Store, ShoppingBag, Smile, ScanLine, Check, Clock } from "lucide-react";
import { A, AnnPage } from "./WebFilterBar";
import { toPng } from "html-to-image";
import JSZip from "jszip";

/* ---------------- 数据 ---------------- */
const THRESH = [0, 200, 500, 1000, 2000, 3500, 5000, 8000, 12000, 20000];
const LV = THRESH.map((_, i) => `F${i}`);
type RewardKind = "实物" | "积分" | "统一发放";
interface Reward { title: string; sub?: string; kind: RewardKind; img: "绿瓶" | "红盒" | "老绿瓶" | "礼" }
// 每年的等级奖励配置（历史年份保留当年配置）
const CONFIG: Record<number, Reward[][]> = {
  2026: [
    [{ title: "此权益由公司统一发放，不可自行领取", kind: "统一发放", img: "绿瓶" }, { title: "消费者会员500积分", kind: "积分", img: "礼" }],
    [{ title: "52度金奖老绿瓶1瓶", kind: "实物", img: "老绿瓶" }, { title: "美的养生壶1个", sub: "您将获得美的养生壶1个", kind: "实物", img: "礼" }, { title: "消费者会员2600积分", kind: "积分", img: "礼" }],
    [{ title: "52度红西凤（1978）1瓶", kind: "实物", img: "红盒" }, { title: "华为FreeBuds7i耳机一个", sub: "您将获得华为FreeBuds7i耳机", kind: "实物", img: "礼" }, { title: "消费者会员5200积分", kind: "积分", img: "礼" }],
    [{ title: "52度红西凤（1978）2瓶", kind: "实物", img: "红盒" }, { title: "消费者会员8000积分", kind: "积分", img: "礼" }],
    [{ title: "西凤酒15年 52° 500ml 2瓶", kind: "实物", img: "红盒" }, { title: "消费者会员12000积分", kind: "积分", img: "礼" }],
    [{ title: "门店形象升级补贴", sub: "由区域经理对接落地", kind: "统一发放", img: "礼" }],
    [{ title: "跳阶折扣权益 9.5折", kind: "统一发放", img: "礼" }, { title: "品鉴酒支持 6瓶", kind: "实物", img: "老绿瓶" }],
    [{ title: "跳阶折扣权益 9.2折", kind: "统一发放", img: "礼" }, { title: "品鉴酒支持 12瓶", kind: "实物", img: "老绿瓶" }],
    [{ title: "跳阶折扣权益 9折", kind: "统一发放", img: "礼" }, { title: "品鉴酒支持 24瓶", kind: "实物", img: "老绿瓶" }],
    [{ title: "跳阶折扣权益 8.8折", kind: "统一发放", img: "礼" }, { title: "品鉴酒支持 36瓶", kind: "实物", img: "红盒" }],
  ],
  2025: [
    [{ title: "此权益由公司统一发放，不可自行领取", kind: "统一发放", img: "绿瓶" }, { title: "消费者会员300积分", kind: "积分", img: "礼" }],
    [{ title: "45度西凤绿瓶1瓶", kind: "实物", img: "绿瓶" }, { title: "九阳电热水壶1个", sub: "您将获得九阳电热水壶1个", kind: "实物", img: "礼" }, { title: "消费者会员2000积分", kind: "积分", img: "礼" }],
    [{ title: "52度金奖老绿瓶2瓶", kind: "实物", img: "老绿瓶" }, { title: "小米手环9一个", sub: "您将获得小米手环9", kind: "实物", img: "礼" }, { title: "消费者会员4000积分", kind: "积分", img: "礼" }],
    [{ title: "52度红西凤（1978）1瓶", kind: "实物", img: "红盒" }, { title: "美的电饭煲1台", sub: "您将获得美的电饭煲1台", kind: "实物", img: "礼" }, { title: "消费者会员6500积分", kind: "积分", img: "礼" }],
    ...Array.from({ length: 6 }, (_, i) => [{ title: `${LV[i + 4]} 等级专属礼包`, kind: "实物" as const, img: "红盒" as const }]),
  ],
  2024: [
    [{ title: "此权益由公司统一发放，不可自行领取", kind: "统一发放", img: "绿瓶" }],
    [{ title: "45度西凤绿瓶1瓶", kind: "实物", img: "绿瓶" }, { title: "消费者会员1500积分", kind: "积分", img: "礼" }],
    [{ title: "52度金奖老绿瓶1瓶", kind: "实物", img: "老绿瓶" }, { title: "消费者会员3000积分", kind: "积分", img: "礼" }],
    ...Array.from({ length: 7 }, (_, i) => [{ title: `${LV[i + 3]} 等级专属礼包`, kind: "实物" as const, img: "红盒" as const }]),
  ],
};
const CUR_YEAR = 2026;
const CUR_SCORE = 0;
// 历史年度香值：年度结束时的最终香值，仅可兑换当年配置的奖励；兑换截止为次年 12-31
const HISTORY = [
  { year: 2025, score: 1380, deadline: "2026-12-31 23:59:59" },
  { year: 2024, score: 620, deadline: "2025-12-31 23:59:59" },
];
const levelOf = (s: number) => THRESH.reduce((l, t, i) => (s >= t ? i : l), 0);
const expired = (d: string) => d < "2026-10-15";

/* ---------------- 小组件 ---------------- */
function StatusBar() {
  return (
    <div className="flex items-center justify-between px-6 pb-1 pt-3 text-[13px] font-semibold text-white">
      <span>01:25</span>
      <span className="flex items-center gap-1"><Signal size={14} /><span className="text-[11px]">5G</span><BatteryFull size={16} /></span>
    </div>
  );
}
function NavBar({ title, onBack }: { title: string; onBack?: () => void }) {
  return (
    <div className="relative flex h-11 items-center justify-center text-white">
      {onBack && <button onClick={onBack} className="absolute left-2 p-1"><ChevronLeft size={22} /></button>}
      <span className="text-[16px] font-semibold tracking-wide">{title}</span>
      <div className="absolute right-2 flex h-7 items-center gap-2 rounded-full bg-black/20 px-2.5">
        <MoreHorizontal size={16} /><span className="h-3.5 w-px bg-white/40" /><CircleDot size={15} />
      </div>
    </div>
  );
}
function Medal({ lv, locked, small }: { lv: number; locked?: boolean; small?: boolean }) {
  const star = lv >= 5;
  const sz = small ? "h-9 w-9" : "h-11 w-11";
  return (
    <span className={`relative inline-flex ${sz}`}>
      <svg viewBox="0 0 48 48" className="h-full w-full drop-shadow-[0_2px_2px_rgba(120,60,0,0.25)]">
        <defs>
          <radialGradient id={`mg${lv}`} cx="40%" cy="35%"><stop offset="0" stopColor="#fff6d6" /><stop offset="0.6" stopColor="#e6c785" /><stop offset="1" stopColor="#b38a44" /></radialGradient>
        </defs>
        {star && <path d="M24 2l5 9 10-3-3 10 9 6-9 6 3 10-10-3-5 9-5-9-10 3 3-10-9-6 9-6-3-10 10 3z" fill="#e8cf95" />}
        <circle cx="24" cy="24" r={star ? 14 : 19} fill={`url(#mg${lv})`} stroke="#c7a25c" strokeWidth="1.5" />
        <path d={star ? "M18 27c3-6 9-7 12-3-3-1-6 0-7 3z" : "M15 28c4-8 13-10 18-4-4-2-9-1-11 4z"} fill="#9a7436" opacity="0.7" />
      </svg>
      {locked && <span className="absolute -bottom-0.5 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#7a5a2a] text-white ring-2 ring-[#fbf3e4]"><Lock size={8} /></span>}
    </span>
  );
}
function RewardImg({ img }: { img: Reward["img"] }) {
  if (img === "礼") return <div className="flex h-[64px] w-[64px] shrink-0 items-center justify-center bg-[#d7001a] font-serif text-[34px] text-white">礼</div>;
  return (
    <div className="h-[64px] w-[64px] shrink-0 bg-gradient-to-b from-gray-200 to-gray-300">
      <svg viewBox="0 0 64 64" className="h-full w-full">
        {img === "红盒" && <><rect x="30" y="10" width="22" height="46" fill="#c8102e" /><rect x="33" y="16" width="16" height="4" fill="#e9c46a" /><text x="41" y="40" textAnchor="middle" fontSize="7" fill="#f5d38a" writingMode="tb">红西凤</text></>}
        {(img === "绿瓶" || img === "老绿瓶") && <path d="M42 8h4v10c4 3 5 6 5 10v28h-14V28c0-4 1-7 5-10z" fill="#1f6b3a" />}
        <path d="M18 6h5v12c4 3 6 6 6 11v27H12V29c0-5 2-8 6-11z" fill={img === "红盒" ? "#b3122b" : "#1e7a40"} />
        <rect x="13" y="34" width="15" height="12" fill={img === "老绿瓶" ? "#f2e3b3" : "#d63a2f"} />
        <rect x="18" y="4" width="5" height="4" fill="#d4a63a" />
      </svg>
    </div>
  );
}

function RightsEntry({ pending, onClick, light }: { pending: number; onClick: () => void; light?: boolean }) {
  return (
    <button onClick={onClick} className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left ${light ? "border border-[#ecd3b8] bg-gradient-to-r from-[#fff7e6] to-[#f6e3bd]" : "bg-gradient-to-r from-[#fff3d6] to-[#e9c98a]"}`}>
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#b8141c] font-serif text-[15px] text-[#fbe3b0]">历</span>
      <span className="flex-1">
        <span className="block text-[13.5px] font-semibold text-[#6b4a17]"><A>历史权益</A></span>
        <span className="block text-[11px] text-[#8a6a35]">往年凤香值按当年等级领取对应奖品</span>
      </span>
      {pending > 0 && <span className="rounded-full bg-[#b8141c] px-2 py-0.5 text-[11px] text-white">{pending}项待领取</span>}
      <ChevronRight size={15} className="text-[#8a6a35]" />
    </button>
  );
}

/* ---------------- 首页 ---------------- */
function HomeScreen({ onMore, onRights, pending, onNotice, unread = 0 }: { onMore: (lv: number) => void; onRights: () => void; pending: number; onNotice?: () => void; unread?: number }) {
  const lv = levelOf(CUR_SCORE);
  return (
    <div className="relative h-full overflow-auto bg-[#a8121b] pb-20">
      <div className="bg-[radial-gradient(circle_at_70%_10%,#f3dfa6,#c9a45a_55%,#a98140)] pb-10">
        <button onClick={onNotice} className="mx-3 flex h-9 w-[calc(100%-1.5rem)] items-center gap-2 rounded-lg border border-white/40 bg-white/25 px-3 text-[13px] text-[#5a3d12]"><Volume2 size={14} />消息通知{unread > 0 && <span className="ml-auto rounded-full bg-[#d4202a] px-1.5 text-[10px] leading-4 text-white">{unread}</span>}<ChevronRight size={14} className={unread > 0 ? "" : "ml-auto"} /></button>
        <div className="mx-3 mt-3 rounded-xl bg-gradient-to-br from-[#fffaf0] to-[#f4e4c3] p-3.5 shadow">
          <div className="flex items-start justify-between">
            <div><div className="text-[15px] font-bold text-[#5a3d12]">ZD01578578</div><div className="mt-0.5 text-[13px] font-semibold text-[#5a3d12]">测试营业执照</div></div>
            <span className="flex items-center gap-1 rounded-l-full bg-[#e9d29a] px-2.5 py-1 text-[11px] text-[#5a3d12]"><ArrowLeftRight size={11} />切换门店</span>
          </div>
          <div className="mt-2 flex items-center gap-2 text-[12px] text-[#5a3d12]"><span className="h-6 w-6 rounded-full bg-gradient-to-br from-gray-200 to-gray-800" /><b>测试</b>15885858585<Phone size={12} /></div>
        </div>
      </div>
      <div className="relative -mt-6 rounded-t-[50%_24px] bg-gradient-to-b from-[#c81e25] to-[#a8121b] px-4 pt-6 text-center text-white">
        <div className="flex items-end justify-center gap-10 text-[12px] text-white/70">
          {[lv, lv + 1, lv + 2].map((l, i) => <span key={l} className={i === 0 ? "text-[16px] font-bold text-white" : ""}>{i === 0 && <span className="mb-1 block text-[#f2c14e]">◆</span>}{LV[l]}</span>)}
        </div>
        <div className="mt-2 text-[40px] font-bold leading-none text-[#f6d48a]">{CUR_SCORE}</div>
        <div className="mt-2 flex items-center justify-between text-[12px]">
          <span className="rounded-full border border-white/60 px-4 py-1">{CUR_YEAR}年</span>
          <span>当前<b className="mx-0.5 font-serif text-[16px]">凤</b>香值</span>
          <span className="flex items-center opacity-90">查看已领取奖励<ChevronRight size={12} /></span>
        </div>
        <div className="mt-4"><RightsEntry pending={pending} onClick={onRights} /></div>
        <div className="mt-3 rounded-xl bg-white/10 p-2 pb-3">
          <button onClick={() => onMore(lv)} className="ml-auto flex items-center text-[12px] text-[#fbe3b0]"><A>更多权益</A><ChevronRight size={12} /></button>
          <div className="mt-2 flex rounded-lg bg-[#fbf3e4] py-3 text-[#7a5a2a]">
            <div className="flex w-12 flex-col items-center justify-center text-[13px] font-semibold"><Crown size={14} className="text-[#d4a63a]" />权益<br />总览</div>
            <div className="grid flex-1 grid-cols-5 gap-y-3">
              {LV.slice(0, 5).map((l, i) => <button key={l} onClick={() => onMore(i)} className="flex flex-col items-center gap-1 text-[12px] font-semibold">{l}<Medal lv={i} small locked={i > lv} /></button>)}
            </div>
          </div>
          <div className="mt-2 rounded-lg bg-[#fbf3e4] py-3 text-[#7a5a2a]">
            <div className="mb-2 text-[11px]">— F6–F9享跳阶折扣权益、品鉴酒支持 —</div>
            <div className="grid grid-cols-5">
              {LV.slice(5).map((l, i) => <button key={l} onClick={() => onMore(i + 5)} className="flex flex-col items-center gap-1 text-[12px] font-semibold">{l}<Medal lv={i + 5} small locked={i + 5 > lv} /></button>)}
            </div>
          </div>
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 flex h-16 items-center justify-around border-t bg-white text-[11px] text-gray-500">
        <span className="flex flex-col items-center text-[#b8892f]"><Home size={20} />首页</span>
        <span className="flex flex-col items-center"><Store size={20} />工作台</span>
        <span className="-mt-8 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-b from-[#f3dfa6] to-[#b38a44] text-white ring-4 ring-white"><ScanLine size={24} /></span>
        <span className="flex flex-col items-center"><ShoppingBag size={20} />商城</span>
        <span className="flex flex-col items-center"><Smile size={20} />我的</span>
      </div>
    </div>
  );
}

/* ---------------- 凤香等级 ---------------- */
function RewardCard({ r, action }: { r: Reward; action?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <RewardImg img={r.img} />
      <div className="min-w-0 flex-1">
        <div className={`text-[13.5px] leading-snug ${r.sub ? "font-semibold text-gray-900" : "text-gray-700"}`}>{r.title}</div>
        {r.sub && <div className="mt-1 text-[12px] text-gray-500">{r.sub}</div>}
      </div>
      {action}
    </div>
  );
}
function LevelScreen({ start, onHistory, onRights, pending }: { start: number; onHistory: () => void; onRights: () => void; pending: number }) {
  const [idx, setIdx] = useState(start);
  const ref = useRef<HTMLDivElement>(null);
  const cur = levelOf(CUR_SCORE);
  useEffect(() => { const el = ref.current; if (el) el.scrollLeft = start * (el.clientWidth * 0.86); }, [start]);
  const onScroll = () => { const el = ref.current; if (el) setIdx(Math.round(el.scrollLeft / (el.clientWidth * 0.86))); };
  const target = Math.max(1, idx);
  return (
    <div className="h-full overflow-auto bg-[#f4f4f4]">
      <div className="bg-gradient-to-b from-[#b8141c] to-[#8e0f15] pb-16">
        <div className="flex items-center justify-between px-4 pt-2">
          <span className="flex h-8 w-[150px] items-center gap-3 rounded bg-gradient-to-r from-gray-100 to-gray-300 px-3 text-gray-600">
            <i className="font-serif text-[20px] font-bold">{LV[idx]}</i><b className="text-[12px] italic">{idx <= cur ? "已达等级" : "未达等级"}</b>
          </span>
          <span className="flex items-center text-[13px] text-white/90">等级规则<ChevronRight size={13} /></span>
        </div>
        <div ref={ref} onScroll={onScroll} className="mt-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-[7%] [scrollbar-width:none]">
          {LV.map((l, i) => (
            <div key={l} className="w-[86%] shrink-0 snap-center rounded-lg bg-white/20 p-4 text-white">
              <div className="flex items-center text-[14px]"><b className="mr-0.5 font-serif text-[18px]">凤</b>香值<ChevronRight size={13} /></div>
              <div className="mt-2 flex items-end justify-between">
                <span className="text-[30px] font-bold leading-none">{CUR_SCORE}</span>
                <span className="text-[12.5px]">{CUR_SCORE >= THRESH[Math.max(1, i)] ? `已达成 ${l}` : <>还需 <b className="text-[15px]">{THRESH[Math.max(1, i)] - CUR_SCORE}</b> 凤香值成为 <b>{LV[Math.max(1, i)]}</b></>}</span>
              </div>
              {i === cur && <div className="relative mt-4 h-2 rounded-full bg-[#c4521f]"><span className="absolute -top-1 left-0 h-4 w-4 rounded-full bg-white" /></div>}
              <div className="mt-4 flex items-center justify-between gap-2 text-[11.5px] leading-snug text-white/90">
                <span>当前季度 {CUR_YEAR}-02-01 00:00:00 – {CUR_YEAR}-12-31 23:59:59</span>
                <button onClick={onHistory} className="flex shrink-0 items-center text-white">历史季度<ChevronRight size={13} /></button>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3 flex justify-center gap-1">{LV.map((l, i) => <span key={l} className={`h-1 rounded-full ${i === idx ? "w-4 bg-white" : "w-1 bg-white/40"}`} />)}</div>
      </div>
      <div className="relative z-10 mx-3 -mt-12 rounded-lg border border-[#d9b98a] border-b-[3px] border-b-[#b8141c] bg-gradient-to-b from-white to-[#fff6ec] px-3.5 py-3 text-[12.5px] leading-relaxed text-gray-700">
        注意，您的<span className="text-[#b8141c]">{CUR_YEAR}年</span>异地扫码率已达到<span className="text-[#b8141c]">0%</span>，凤香值减扣0，请注意管控相关秩序行为（异地扫码率仅计入凤香荟积分产品）。
      </div>
      <div className="px-3 pb-6 pt-6">
        <div className="mb-4"><RightsEntry light pending={pending} onClick={onRights} /></div>
        <div className="mb-3 text-[17px] font-semibold text-gray-900">凤香礼遇</div>
        <div className="space-y-2.5">{CONFIG[CUR_YEAR][idx].map((r) => <RewardCard key={r.title} r={r} />)}</div>
        <div className="mt-3 text-center text-[11px] text-gray-400">左右滑动卡片查看各等级奖励 · 当前查看 {LV[target - (idx ? 0 : 1)]}</div>
      </div>
    </div>
  );
}

/* ---------------- 历史等级详情（历史年度按已定级领取，支持 N选M） ---------------- */
interface Item { title: string; tag: string; img: Reward["img"] }
interface Hist { year: number; score: number; lv: number; deadline: string; total: number; pick: number; repeat: boolean; items: Item[] }
// 历史年度等级已固定，只能领取该年度该等级配置的奖品；后台可配置「N选M」及是否可重复选择
const HIST: Hist[] = [
  { year: 2025, score: 1380, lv: 2, deadline: "2026-12-31 23:59:59", total: 4, pick: 2, repeat: true, items: [
    { title: "52度红西凤（1978）1瓶", tag: "品鉴酒", img: "红盒" },
    { title: "52度金七彩3L大坛酒1个", tag: "品鉴酒", img: "老绿瓶" },
    { title: "小米手环9一个", tag: "品推节礼", img: "礼" },
    { title: "华为 MateBook Pro 电脑1部", tag: "品推节礼", img: "礼" },
  ] },
  { year: 2024, score: 260, lv: 1, deadline: "2025-12-31 23:59:59", total: 5, pick: 2, repeat: false, items: [
    { title: "45度西凤绿瓶1瓶", tag: "品鉴酒", img: "绿瓶" },
    { title: "52度金奖老绿瓶1瓶", tag: "品鉴酒", img: "老绿瓶" },
    { title: "九阳电热水壶1个", tag: "品推节礼", img: "礼" },
    { title: "美的养生壶1个", tag: "品推节礼", img: "礼" },
    { title: "消费者会员2000积分", tag: "积分", img: "礼" },
  ] },
];
type Claimed = Record<number, { title: string; n: number }[]>;

function Frame({ title, onClose, children, footer }: { title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="absolute inset-0 z-40 flex flex-col justify-end bg-black/60">
      <button onClick={onClose} className="absolute right-3 top-[25%] flex h-9 w-9 items-center justify-center rounded-full border-2 border-white text-white"><X size={18} /></button>
      <div className="relative flex h-[68%] flex-col rounded-t-2xl border-t-[3px] border-[#e7553f] bg-gradient-to-b from-[#fff4ec] to-[#fffaf6] pt-8">
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 rounded-b-[28px] rounded-t-md bg-gradient-to-b from-[#ef3b2d] to-[#c8141c] whitespace-nowrap px-9 py-1.5 text-[15px] font-bold tracking-wider text-white shadow">✦ {title} ✦</div>
        <div className="flex-1 overflow-auto px-4">{children}</div>
        {footer && <div className="px-4 pb-4 pt-2">{footer}</div>}
      </div>
    </div>
  );
}

function HistorySheet({ onClose, claimed, onOpen, initYear }: { onClose: () => void; claimed: Claimed; onOpen: (h: Hist) => void; initYear?: number }) {
  const [year, setYear] = useState(initYear ?? HIST[0].year);
  const h = HIST.find((x) => x.year === year)!;
  const out = expired(h.deadline), got = claimed[h.year];
  return (
    <div className="absolute inset-0 z-40 flex flex-col justify-end bg-black/60">
      <button onClick={onClose} className="absolute right-3 top-[33%] flex h-9 w-9 items-center justify-center rounded-full border-2 border-white text-white"><X size={18} /></button>
      <div className="relative h-[60%] rounded-t-xl border-t-2 border-[#e9c46a]/60 bg-gradient-to-b from-[#c81e25] to-[#9c1018] px-3 pb-3 pt-8">
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 rounded-full border border-[#f2d28c] bg-gradient-to-b from-[#d8262d] to-[#a8121b] whitespace-nowrap px-7 py-1.5 text-[15px] font-bold tracking-wider text-[#fff3d2] shadow">✦ 历史等级详情 ✦</div>
        <div className="flex h-full flex-col overflow-hidden rounded-lg border border-[#e4b9b0] bg-[#f6f4f2]">
          <div className="flex gap-2 border-b bg-white px-3 py-2">
            {HIST.map((x) => (
              <button key={x.year} onClick={() => setYear(x.year)} className={`rounded-full px-3.5 py-1 text-[12.5px] ${x.year === year ? "bg-[#b8141c] text-white" : "bg-gray-100 text-gray-600"}`}>{x.year}年</button>
            ))}
          </div>
          <div className="flex-1 overflow-auto p-2.5">
            <div className="rounded-lg bg-gradient-to-br from-[#fff7e6] to-[#f3dfb4] p-3 text-[#6b4a17]">
              <div className="flex items-end justify-between">
                <div><div className="text-[11px] opacity-80"><A>{`${year}年度香值`}</A></div><div className="text-[24px] font-bold leading-tight">{h.score}</div></div>
                <div className="text-right"><div className="text-[11px] opacity-80">年度达成等级</div><div className="font-serif text-[20px] font-bold italic">{LV[h.lv]}</div></div>
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-[#d9b98a]/60 pt-2 text-[11px]">
                <span className="flex items-center gap-1"><Clock size={11} />领取截止 {h.deadline.slice(0, 10)}</span>
                {out ? <span className="rounded bg-gray-200 px-1.5 py-0.5 text-gray-500">已过期</span> : got ? <span>已领取</span> : <span>可领取 <b className="text-[#b8141c]">{h.total}选{h.pick}</b></span>}
              </div>
            </div>
            <div className="mt-1.5 px-1 text-[10.5px] leading-snug text-gray-400">历史年度等级已固定，仅可领取 {LV[h.lv]} 等级配置的奖品，不计入{CUR_YEAR}年等级。</div>
            <div className="mb-1.5 mt-2.5 flex items-center gap-1.5 px-1 text-[12.5px] font-semibold text-gray-800">
              <Medal lv={h.lv} small />{LV[h.lv]} 凤香礼遇
              <span className="text-[11px] font-normal text-gray-400">（{h.total}选{h.pick}{h.repeat ? "，可重复选择" : ""}）</span>
            </div>
            <div className="space-y-1.5">
              {h.items.map((it) => {
                const g = got?.find((x) => x.title === it.title);
                return (
                  <div key={it.title} className="overflow-hidden rounded">
                    <RewardCard r={{ title: it.title, sub: it.tag, kind: "实物", img: it.img }}
                      action={got ? (g ? <span className="flex shrink-0 items-center gap-0.5 text-[11.5px] text-[#b8141c]"><Check size={12} />已领 ×{g.n}</span> : <span className="shrink-0 text-[11px] text-gray-300">未选</span>) : undefined} />
                  </div>
                );
              })}
            </div>
          </div>
          <div className="border-t bg-white px-3 py-2.5">
            {got ? <div className="h-10 rounded-full bg-gray-200 text-center text-[14px] leading-10 text-gray-500">已领取</div>
              : out ? <div className="h-10 rounded-full bg-gray-200 text-center text-[14px] leading-10 text-gray-400">已过期</div>
              : <button onClick={() => onOpen(h)} className="h-10 w-full rounded-full bg-gradient-to-r from-[#d8262d] to-[#b8141c] text-[14px] text-white"><A>立即领取</A></button>}
          </div>
        </div>
      </div>
    </div>
  );
}

function PickSheet({ h, onClose, onOk, init, initErr }: { h: Hist; onClose: () => void; onOk: (sel: { title: string; n: number }[]) => void; init?: number[]; initErr?: string }) {
  const [q, setQ] = useState<number[]>(init ?? h.items.map(() => 0));
  const [err, setErr] = useState(initErr ?? "");
  const sum = q.reduce((a, b) => a + b, 0);
  const set = (i: number, d: number) => {
    const v = q[i] + d;
    if (v < 0) return;
    if (d > 0 && sum >= h.pick) return setErr(`最多选择 ${h.pick} 项`);
    if (d > 0 && !h.repeat && v > 1) return setErr("该权益不可重复选择");
    setErr(""); setQ(q.map((x, j) => (j === i ? v : x)));
  };
  return (
    <Frame title="权益详情" onClose={onClose} footer={
      <>
        {err && <div className="mb-1.5 text-center text-[12px] text-[#b8141c]">{err}</div>}
        <button onClick={() => (sum !== h.pick ? setErr(`请选择 ${h.pick} 项权益，当前已选 ${sum} 项`) : onOk(h.items.map((it, i) => ({ title: it.title, n: q[i] })).filter((x) => x.n)))}
          className="h-11 w-full rounded-full bg-gradient-to-r from-[#c8141c] to-[#a5101a] text-[15px] text-white"><A>确认</A></button>
      </>
    }>
      <div className="font-serif text-[13px] italic text-[#d9a49a]">西凤酒</div>
      <div className="text-[14px] leading-relaxed text-gray-800">您将使用 <b className="text-[#b8141c]">{h.year}年度 {LV[h.lv]}</b> 等级权益兑换以下{h.total}项目权益（{h.total}选{h.pick}）</div>
      <div className="text-[12.5px] text-gray-500">{h.repeat ? "(可重复选择)" : "(不可重复选择)"} · 已选 {sum}/{h.pick}</div>
      <div className="divide-y divide-[#f1e2d6]">
        {h.items.map((it, i) => (
          <div key={it.title} className="flex items-center gap-3 py-3">
            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${q[i] ? "border-[#c8141c] bg-[#c8141c] text-white" : "border-gray-300"}`}>{q[i] > 0 && <Check size={12} />}</span>
            <RewardImg img={it.img} />
            <div className="min-w-0 flex-1">
              <div className="text-[13.5px] font-semibold leading-snug text-gray-900">{it.title}</div>
              <span className="mt-1 inline-block border border-[#d9b98a] px-2 text-[11px] text-[#b8892f]">{it.tag}</span>
              <div className="mt-1 flex items-center justify-end gap-2 text-[12px] text-gray-600">数量:
                <button onClick={() => set(i, -1)} className="h-6 w-6 rounded-full border border-gray-400">−</button>
                <span className="w-4 text-center">{q[i]}</span>
                <button onClick={() => set(i, 1)} className="h-6 w-6 rounded-full border border-gray-400">+</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </Frame>
  );
}

/* ---------------- 页面 ---------------- */
export function TerminalRightsView() {
  return <AnnPage.Provider value="终端小程序-凤香等级"><Page key="rights-v4" /></AnnPage.Provider>;
}
function Page() {
  const [slice, setSlice] = useState(false);
  if (slice) return <SliceBoard onExit={() => setSlice(false)} />;
  return <Live onSlice={() => setSlice(true)} />;
}
type Notice = { id: number; title: string; sub: string; body: string; read: boolean };
const NOTICES: Notice[] = [
  { id: 1, title: "红包提现", sub: "您于2026-10-15 15:32成功提现红包88.00元", body: "您于2026年10月15日 15:32 成功提现红包 88.00 元，资金将在1-3个工作日内到账至您绑定的银行卡，请注意查收。若未及时到账请及时联系终端负责人。", read: false },
  { id: 2, title: "红包提现", sub: "您于2026-10-08 09:16成功提现红包36.50元", body: "您于2026年10月08日 09:16 成功提现红包 36.50 元，资金将在1-3个工作日内到账至您绑定的银行卡，请注意查收。若未及时到账请及时联系终端负责人。", read: false },
  { id: 3, title: "异地扫码率到配置线", sub: "异地扫码率到配置线", body: "您的异地扫码率已到达配置线，请注意规范经营。", read: false },
  { id: 4, title: "凤香值档级提升", sub: "凤香值档级提升", body: "恭喜您，在凤香荟【全国全年】活动中的档级已提升至F0等级", read: true },
  { id: 5, title: "品鉴酒兑换", sub: "品鉴酒兑换", body: "您的品鉴酒兑换申请已处理完成。", read: true },
];
function NoticeList({ list, onOpen }: { list: Notice[]; onOpen: (n: Notice) => void }) {
  return (
    <div className="h-full space-y-3 overflow-y-auto bg-[#f5f5f5] px-3 py-3">
      {list.map((n) => (
        <div key={n.id} className="rounded-lg bg-white px-4 pt-4">
          <div className="text-[16px] font-semibold text-[#222]">{n.title}</div>
          <div className="mt-2 text-[13px] leading-5 text-[#666]">{n.sub}</div>
          <div className="mt-3 flex justify-end border-t border-dashed border-[#e2e2e2] py-3">
            {n.read
              ? <button onClick={() => onOpen(n)} className="h-7 w-[72px] rounded-full bg-[#ececec] text-[12px] text-[#aaa]">已查看</button>
              : <button onClick={() => onOpen(n)} className="h-7 w-[72px] rounded-full border border-[#b8141c] text-[12px] text-[#b8141c]">查看</button>}
          </div>
        </div>
      ))}
    </div>
  );
}
function NoticeDetail({ n }: { n: Notice }) {
  const Bars = ({ flip }: { flip?: boolean }) => (
    <span className={`flex flex-col gap-[3px] ${flip ? "items-start" : "items-end"}`}>
      <i className="h-[2px] w-3.5 bg-[#b8141c]" /><i className="h-[2px] w-2.5 bg-[#b8141c]" /><i className="h-[2px] w-2 bg-[#b8141c]" />
    </span>
  );
  return (
    <div className="h-full bg-gradient-to-b from-white to-[#fbf1e6] px-5 pt-5">
      <div className="flex items-center justify-center gap-4 text-[18px] text-[#b8141c]"><Bars />{n.title}<Bars flip /></div>
      <p className="mt-4 indent-8 text-[14px] leading-7 text-[#333]">{n.body}</p>
    </div>
  );
}
function Live({ onSlice }: { onSlice: () => void }) {
  const [page, setPage] = useState<"home" | "level" | "notice" | "detail">("home");
  const [notices, setNotices] = useState<Notice[]>(NOTICES);
  const [cur, setCur] = useState<Notice>();
  const unread = notices.filter((n) => !n.read).length;
  const back = () => { if (page === "detail" && cur) { setNotices((l) => l.map((x) => x.id === cur.id ? { ...x, read: true } : x)); setPage("notice"); } else setPage("home"); };
  const [start, setStart] = useState(0);
  const [sheet, setSheet] = useState(false);
  const [claimed, setClaimed] = useState<Claimed>({});
  const [pick, setPick] = useState<Hist>();
  const [msg, setMsg] = useState("");
  const pending = HIST.filter((h) => !claimed[h.year] && !expired(h.deadline)).length;
  const toast = (m: string) => { setMsg(m); setTimeout(() => setMsg(""), 1600); };
  return (
    <main className="flex flex-1 items-center justify-center overflow-auto bg-[radial-gradient(ellipse_at_top,#f5e7d6,#e6dccf)] p-8">
      <div className="flex items-start gap-10">
        <div className="relative h-[780px] w-[375px] shrink-0 overflow-hidden rounded-[46px] border-[10px] border-neutral-900 bg-white shadow-[0_30px_80px_-20px_rgba(90,20,10,0.5)]">
          <div className="absolute left-1/2 top-2 z-30 h-6 w-28 -translate-x-1/2 rounded-full bg-neutral-900" />
          <div className="flex h-full flex-col">
            <div className={page === "home" ? "bg-[#c9a45a]" : "bg-[#b8141c]"}>
              <StatusBar />
              <NavBar title={{ home: "凤香荟", level: "凤香等级", notice: "消息中心", detail: "公告详情" }[page]} onBack={page === "home" ? undefined : back} />
            </div>
            <div className="relative flex-1 overflow-hidden">
              {page === "notice" ? <NoticeList list={notices} onOpen={(n) => { setCur(n); setPage("detail"); }} /> : page === "detail" && cur ? <NoticeDetail n={cur} /> : page === "home" ? <HomeScreen unread={unread} onNotice={() => setPage("notice")} pending={pending} onRights={() => setSheet(true)} onMore={(l) => { setStart(l); setPage("level"); }} /> : <LevelScreen key={start} start={start} pending={pending} onRights={() => setSheet(true)} onHistory={() => toast("暂无历史季度数据")} />}
            </div>
          </div>
          {sheet && <HistorySheet onClose={() => setSheet(false)} claimed={claimed} onOpen={setPick} />}
          {pick && <PickSheet h={pick} onClose={() => setPick(undefined)} onOk={(sel) => { setClaimed({ ...claimed, [pick.year]: sel }); setPick(undefined); toast("领取成功"); }} />}
          {msg && <div className="absolute left-1/2 top-1/2 z-[60] -translate-x-1/2 rounded-lg bg-black/75 px-4 py-2.5 text-[13px] text-white">{msg}</div>}
        </div>
        <div className="w-72 space-y-2 text-[12px] leading-relaxed text-gray-600 xl:block">
          <div className="text-[14px] font-medium text-gray-800">终端小程序 · 凤香等级 / 历史权益</div>
          <button onClick={onSlice} className="mr-2 rounded bg-[#b8141c] px-2.5 py-1 text-[12px] text-white">元素切图</button>
          <button onClick={() => setClaimed({})} className="rounded border border-[#b8141c] px-2.5 py-1 text-[12px] text-[#b8141c]">重置演示：2025 年恢复为未领取</button>
          <div>1. 首页点击「更多权益」或任一等级徽章，进入凤香等级页；左右滑动卡片查看各等级对应的凤香礼遇。</div>
          <div>2. 香值仅限本年度使用；通过首页或凤香等级页的「历史权益」入口打开「历史等级详情」（「历史季度」仅查看季度，不承载领取），按年份展示当年最终凤香值与已固定的等级。</div>
          <div>3. 历史年度只展示<b>该年度该等级</b>配置的奖品（F2 只能领 F2 奖品，不能领 F1）。</div>
          <div>4. 领取遵循后台「N选M」配置（如 4选2、5选2），可配置是否可重复选择；数量合计须等于 M 才能确认。</div>
          <div>5. 每个历史年度仅可领取一次，领取后展示已领奖品；截止次年 12-31，过期不可领取（示例 2024 年）。</div>
        </div>
      </div>
    </main>
  );
}

/* ---------------- 切图模式：纯图形元素（不含文字），透明背景；单个/选中直接下载图片，全部导出为 ZIP ---------------- */
const BottleArt = ({ kind }: { kind: "绿瓶" | "老绿瓶" | "红盒" }) => (
  <div className="h-[64px] w-[64px] bg-gradient-to-b from-gray-200 to-gray-300">
    <svg viewBox="0 0 64 64" className="h-full w-full">
      {kind === "红盒" && <><rect x="30" y="10" width="22" height="46" fill="#c8102e" /><rect x="33" y="16" width="16" height="4" fill="#e9c46a" /></>}
      {kind !== "红盒" && <path d="M42 8h4v10c4 3 5 6 5 10v28h-14V28c0-4 1-7 5-10z" fill="#1f6b3a" />}
      <path d="M18 6h5v12c4 3 6 6 6 11v27H12V29c0-5 2-8 6-11z" fill={kind === "红盒" ? "#b3122b" : "#1e7a40"} />
      <rect x="13" y="34" width="15" height="12" fill={kind === "老绿瓶" ? "#f2e3b3" : "#d63a2f"} />
      <rect x="18" y="4" width="5" height="4" fill="#d4a63a" />
    </svg>
  </div>
);
const LockMark = () => <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#7a5a2a] text-white ring-2 ring-[#fbf3e4]"><Lock size={8} /></span>;
const Ornament = () => <svg viewBox="0 0 12 12" className="h-3 w-3"><path d="M6 0l1.6 4.4L12 6 7.6 7.6 6 12 4.4 7.6 0 6l4.4-1.6z" fill="#fff3d2" /></svg>;
// 历史等级详情 整版底图（375×520）：外框 + 标题飘带 + 空白内容区，内容由前端渲染
const HistoryBlank = () => (
  <div className="relative h-[520px] w-[375px]">
    <div className="absolute inset-x-0 bottom-0 top-4 rounded-t-xl border-t-2 border-[#e9c46a]/60 bg-gradient-to-b from-[#c81e25] to-[#9c1018] px-3 pb-3 pt-8">
      <div className="absolute -top-4 left-1/2 flex h-8 w-[200px] -translate-x-1/2 items-center justify-between rounded-full border border-[#f2d28c] bg-gradient-to-b from-[#d8262d] to-[#a8121b] px-7 shadow"><Ornament /><Ornament /></div>
      <div className="h-full rounded-lg border border-[#e4b9b0] bg-[#f6f4f2]" />
    </div>
  </div>
);
type El = { id: string; name: string; size: string; node: React.ReactNode; svg?: boolean };
const GROUPS: { title: string; items: El[] }[] = [
  { title: "整版切图（无文字）", items: [{ id: "sheet_history_full", name: "历史等级详情 整版", size: "375×520", node: <HistoryBlank /> }] },
  { title: "等级徽章", items: [
    ...LV.map((l, i) => ({ id: `medal_${l.toLowerCase()}`, name: `${l} 徽章`, size: "44×44", node: <Medal lv={i} />, svg: true })),
    { id: "medal_lock", name: "未解锁锁标（叠加用）", size: "16×16", node: <LockMark /> },
  ] },
  { title: "奖品占位图", items: [
    ...(["绿瓶", "老绿瓶", "红盒"] as const).map((k, i) => ({ id: `reward_${["green", "oldgreen", "redbox"][i]}`, name: k, size: "64×64", node: <BottleArt kind={k} />, svg: true })),
    { id: "reward_gift_bg", name: "礼品红底", size: "64×64", node: <div className="h-[64px] w-[64px] bg-[#d7001a]" /> },
  ] },
  { title: "历史权益入口", items: [
    { id: "entry_bg_home", name: "首页入口底图", size: "319×56", node: <div className="h-14 w-[319px] rounded-lg bg-gradient-to-r from-[#fff3d6] to-[#e9c98a]" /> },
    { id: "entry_bg_level", name: "等级页入口底图", size: "351×56", node: <div className="h-14 w-[351px] rounded-lg border border-[#ecd3b8] bg-gradient-to-r from-[#fff7e6] to-[#f6e3bd]" /> },
    { id: "entry_icon_bg", name: "入口图标底", size: "32×32", node: <span className="block h-8 w-8 rounded-full bg-[#b8141c]" /> },
    { id: "badge_bg", name: "待领取角标底", size: "64×20", node: <span className="block h-5 w-16 rounded-full bg-[#b8141c]" /> },
    { id: "icon_arrow", name: "箭头", size: "15×15", node: <ChevronRight size={15} className="text-[#8a6a35]" />, svg: true },
  ] },
  { title: "弹层", items: [
    { id: "ribbon_history_bg", name: "历史等级详情 标题底（含星，中间留字）", size: "200×32", node: <div className="flex h-8 w-[200px] items-center justify-between rounded-full border border-[#f2d28c] bg-gradient-to-b from-[#d8262d] to-[#a8121b] px-7"><Ornament /><Ornament /></div> },
    { id: "ribbon_detail_bg", name: "权益详情 标题底（含星，中间留字）", size: "180×32", node: <div className="flex h-8 w-[180px] items-center justify-between rounded-b-[28px] rounded-t-md bg-gradient-to-b from-[#ef3b2d] to-[#c8141c] px-8"><Ornament /><Ornament /></div> },
    { id: "ornament", name: "标题装饰星", size: "12×12", node: <Ornament />, svg: true },
    { id: "sheet_history_bg", name: "历史等级详情 弹层底", size: "375×468", node: <div className="h-[468px] w-[375px] rounded-t-xl border-t-2 border-[#e9c46a]/60 bg-gradient-to-b from-[#c81e25] to-[#9c1018]" /> },
    { id: "sheet_detail_bg", name: "权益详情 弹层底", size: "375×530", node: <div className="h-[530px] w-[375px] rounded-t-2xl border-t-[3px] border-[#e7553f] bg-gradient-to-b from-[#fff4ec] to-[#fffaf6]" /> },
    { id: "btn_close", name: "关闭按钮", size: "36×36", node: <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-black/60 text-white"><X size={18} /></span> },
  ] },
  { title: "年份 / 年度卡片", items: [
    { id: "tab_on_bg", name: "年份选中底", size: "64×26", node: <span className="block h-[26px] w-16 rounded-full bg-[#b8141c]" /> },
    { id: "tab_off_bg", name: "年份未选底", size: "64×26", node: <span className="block h-[26px] w-16 rounded-full bg-gray-100" /> },
    { id: "card_year_bg", name: "年度香值卡底", size: "331×96", node: <div className="h-24 w-[331px] rounded-lg bg-gradient-to-br from-[#fff7e6] to-[#f3dfb4]" /> },
    { id: "icon_clock", name: "时钟", size: "11×11", node: <Clock size={11} className="text-[#6b4a17]" />, svg: true },
  ] },
  { title: "按钮", items: [
    { id: "btn_primary_bg", name: "主按钮底（立即领取）", size: "327×40", node: <div className="h-10 w-[327px] rounded-full bg-gradient-to-r from-[#d8262d] to-[#b8141c]" /> },
    { id: "btn_disabled_bg", name: "禁用按钮底（已领取/已过期）", size: "327×40", node: <div className="h-10 w-[327px] rounded-full bg-gray-200" /> },
    { id: "btn_confirm_bg", name: "确认按钮底", size: "343×44", node: <div className="h-11 w-[343px] rounded-full bg-gradient-to-r from-[#c8141c] to-[#a5101a]" /> },
    { id: "btn_pill_bg", name: "小按钮底", size: "56×24", node: <div className="h-6 w-14 rounded-full bg-gradient-to-r from-[#d8262d] to-[#b8141c]" /> },
  ] },
  { title: "选择控件", items: [
    { id: "radio_on", name: "单选 选中", size: "20×20", node: <span className="flex h-5 w-5 items-center justify-center rounded-full border border-[#c8141c] bg-[#c8141c] text-white"><Check size={12} /></span> },
    { id: "radio_off", name: "单选 未选", size: "20×20", node: <span className="block h-5 w-5 rounded-full border border-gray-300 bg-white" /> },
    { id: "step_minus", name: "数量 减", size: "24×24", node: <span className="flex h-6 w-6 items-center justify-center rounded-full border border-gray-400 bg-white"><svg viewBox="0 0 10 10" className="h-2.5 w-2.5"><path d="M1 5h8" stroke="#555" strokeWidth="1.2" /></svg></span> },
    { id: "step_plus", name: "数量 加", size: "24×24", node: <span className="flex h-6 w-6 items-center justify-center rounded-full border border-gray-400 bg-white"><svg viewBox="0 0 10 10" className="h-2.5 w-2.5"><path d="M1 5h8M5 1v8" stroke="#555" strokeWidth="1.2" /></svg></span> },
    { id: "tag_bg", name: "标签边框", size: "48×18", node: <span className="block h-[18px] w-12 border border-[#d9b98a] bg-white" /> },
    { id: "toast_bg", name: "Toast 底", size: "96×38", node: <span className="block h-[38px] w-24 rounded-lg bg-black/75" /> },
  ] },
];
const ALL = GROUPS.flatMap((g) => g.items);
const groupOf = (e: El) => GROUPS.find((x) => x.items.includes(e))!.title.replace(/[\s/]+/g, "");
function SliceBoard({ onExit }: { onExit: () => void }) {
  const refs = useRef<Record<string, HTMLDivElement | null>>({});
  const [scale, setScale] = useState(2);
  const [busy, setBusy] = useState("");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const toggle = (id: string) => { const n = new Set(sel); n.has(id) ? n.delete(id) : n.add(id); setSel(n); };
  const toggleGroup = (ids: string[]) => { const n = new Set(sel); const on = ids.every((i) => n.has(i)); ids.forEach((i) => (on ? n.delete(i) : n.add(i))); setSel(n); };
  const dl = (url: string, name: string) => { const a = document.createElement("a"); a.href = url; a.download = name; a.click(); };
  const render = (id: string) => toPng(refs.current[id]!, { pixelRatio: scale, cacheBust: true });
  const svgText = (id: string) => {
    const s = refs.current[id]?.querySelector("svg");
    if (!s) return "";
    const c = s.cloneNode(true) as SVGElement; c.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    return c.outerHTML;
  };
  const png = async (id: string) => dl(await render(id), `${id}@${scale}x.png`);
  const svg = (id: string) => dl(URL.createObjectURL(new Blob([svgText(id)], { type: "image/svg+xml" })), `${id}.svg`);
  // 选中下载：逐个下载图片文件（不打包）
  const downloadSelected = async () => {
    for (const e of ALL.filter((x) => sel.has(x.id))) { setBusy(e.id); await png(e.id); await new Promise((r) => setTimeout(r, 300)); }
    setBusy("");
  };
  // 全部导出：打包 ZIP，按分组建文件夹
  const zipAll = async () => {
    const z = new JSZip();
    for (const e of ALL) {
      setBusy(e.id);
      z.file(`${groupOf(e)}/${e.id}@${scale}x.png`, (await render(e.id)).split(",")[1], { base64: true });
      if (e.svg) z.file(`${groupOf(e)}/${e.id}.svg`, svgText(e.id));
    }
    setBusy("打包中");
    dl(URL.createObjectURL(await z.generateAsync({ type: "blob" })), `终端小程序切图@${scale}x.zip`);
    setBusy("");
  };
  const checker = "bg-[conic-gradient(#eee_25%,#fff_0_50%,#eee_0_75%,#fff_0)] bg-[length:12px_12px]";
  return (
    <main className="flex-1 overflow-auto bg-[#f2f2f4]">
      <div className="sticky top-0 z-50 flex items-center gap-3 border-b bg-white px-6 py-3 text-[13px]">
        <button onClick={onExit} className="flex items-center gap-1 text-gray-600"><ChevronLeft size={15} />返回交互预览</button>
        <span className="font-medium text-gray-900">终端小程序 · 元素切图（纯图形，不含文字）</span>
        <span className="ml-auto text-gray-500">倍率</span>
        {[1, 2, 3].map((n) => <button key={n} onClick={() => setScale(n)} className={`rounded px-2.5 py-1 ${scale === n ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600"}`}>@{n}x</button>)}
        {sel.size > 0 && <button onClick={() => setSel(new Set())} className="text-gray-500">清空选择</button>}
        <button onClick={downloadSelected} disabled={!!busy || !sel.size} className="rounded border border-[#b8141c] px-3 py-1.5 text-[#b8141c] disabled:opacity-40">下载选中图片（{sel.size}）</button>
        <button onClick={zipAll} disabled={!!busy} className="rounded bg-[#b8141c] px-3 py-1.5 text-white disabled:opacity-60">{busy ? `导出中 ${busy}` : `全部导出 ZIP（${ALL.length}）`}</button>
      </div>
      <div className="space-y-8 p-8">
        {GROUPS.map((g) => (
          <section key={g.title}>
            <div className="mb-3 flex items-center gap-3 text-[14px] font-semibold text-gray-800">{g.title}
              <label className="flex items-center gap-1 text-[12px] font-normal text-gray-500"><input type="checkbox" className="accent-[#b8141c]" checked={g.items.every((e) => sel.has(e.id))} onChange={() => toggleGroup(g.items.map((e) => e.id))} />全选本组</label>
            </div>
            <div className="flex flex-wrap items-start gap-4">
              {g.items.map((e) => (
                <div key={e.id} onClick={() => toggle(e.id)} className={`relative cursor-pointer rounded-lg border bg-white p-3 ${sel.has(e.id) ? "border-[#b8141c] ring-1 ring-[#b8141c]" : ""}`}>
                  <input type="checkbox" readOnly checked={sel.has(e.id)} className="pointer-events-none absolute right-2 top-2 z-10 h-4 w-4 accent-[#b8141c]" />
                  <div className={`flex min-h-[72px] min-w-[96px] items-center justify-center rounded ${checker} p-3`}>
                    <div ref={(el) => { refs.current[e.id] = el; }} className="pointer-events-none inline-flex">{e.node}</div>
                  </div>
                  <div className="mt-2 text-[12px] text-gray-700">{e.name}</div>
                  <div className="text-[10.5px] text-gray-400">{e.id} · {e.size}</div>
                  <div className="mt-1 flex gap-3 text-[11.5px]" onClick={(ev) => ev.stopPropagation()}>
                    <button onClick={() => png(e.id)} className="text-[#b8141c]">PNG @{scale}x</button>
                    {e.svg && <button onClick={() => svg(e.id)} className="text-[#b8141c]">SVG</button>}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
