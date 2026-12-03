import React, { useMemo, useState } from "react";
import { Check, ChevronLeft, ChevronRight, CircleCheck, CircleSlash, Link2, Plus, RotateCcw, Search, X } from "lucide-react";
import { A, AnnPage, FilterBar, SubAnn } from "./WebFilterBar";
import { CURRENT_USER, nowStr } from "./LogReport";

type Status = "启用" | "禁用";
export type Dealer = { code: string; name: string; branch: string; province: string; city: string; district: string; address: string; owner: string; phone: string };
type Distributor = Dealer & { status: Status; admittedBy: string; admittedAt: string };
type Order = { code: string; dealer: string; type: string; branch: string; time: string; business: string; subject: string; owner: string; distributor: boolean };

// 经销商主数据（添加时从中选择已有经销商）
export const DEALER_POOL: Dealer[] = [
  { code: "XFJ00002695", name: "渭南市临渭区鑫源酒业商行", branch: "渭南分公司", province: "陕西省", city: "渭南市", district: "临渭区", address: "临渭区朝阳大街 126 号", owner: "张康", phone: "13891310021" },
  { code: "XFJ00002694", name: "富平煜轩商贸有限公司", branch: "渭南分公司", province: "陕西省", city: "渭南市", district: "富平县", address: "富平县庄里镇工业路 8 号", owner: "赵海荣", phone: "15699919999" },
  { code: "XFJ00002691", name: "宝鸡金台区凤鸣酒类经营部", branch: "宝鸡分公司", province: "陕西省", city: "宝鸡市", district: "金台区", address: "金台区宝平路 52 号", owner: "李倩", phone: "13709174452" },
  { code: "XFJ00002690", name: "西安雁塔区盛世名酒行", branch: "西安分公司", province: "陕西省", city: "西安市", district: "雁塔区", address: "雁塔区小寨东路 168 号", owner: "王磊", phone: "18629011873" },
  { code: "XFJ00002689", name: "北京房山区华岐商贸中心", branch: "北京分公司", province: "北京市", city: "北京市", district: "房山区", address: "房山区良乡西路 21 号", owner: "刘志远", phone: "13811230987" },
  { code: "XFJ00002688", name: "北京朝阳区凤香酒业有限公司", branch: "北京分公司", province: "北京市", city: "北京市", district: "朝阳区", address: "朝阳区望京街 9 号", owner: "孙婷", phone: "13910026635" },
  { code: "XFJ00002686", name: "辽源市西安区供货商贸", branch: "吉林分公司", province: "吉林省", city: "辽源市", district: "西安区", address: "西安区仙城大路 1313 号", owner: "周明", phone: "13604370112" },
  { code: "XFJ00002683", name: "吉林市永吉县顺达酒水批发", branch: "吉林分公司", province: "吉林省", city: "吉林市", district: "永吉县", address: "永吉县口前镇中心街 3 号", owner: "周明", phone: "13604370112" },
  { code: "XFJ00007360", name: "无锡茅五剑商贸有限公司", branch: "江苏分公司", province: "江苏省", city: "无锡市", district: "梁溪区", address: "梁溪区清名东路 298 号", owner: "陈晨", phone: "13915322081" },
  { code: "XFJ00007304", name: "青岛市即墨区汇鑫合商贸店", branch: "山东分公司", province: "山东省", city: "青岛市", district: "即墨区", address: "即墨区潮海街道鹤山路 66 号", owner: "高峰", phone: "15315027746" },
  { code: "XFJ00002682", name: "辽源市东辽县兴业酒行", branch: "吉林分公司", province: "吉林省", city: "辽源市", district: "东辽县", address: "东辽县白泉镇兴业街 12 号", owner: "周明", phone: "13604370112" },
  { code: "XFJ00007061", name: "东营锦酿商贸有限公司", branch: "山东分公司", province: "山东省", city: "东营市", district: "利津县", address: "津一路与利二路交叉口往北 100 米", owner: "高峰", phone: "15315027746" },
  { code: "XFJ00006920", name: "蒲城县老张商贸", branch: "渭南分公司", province: "陕西省", city: "渭南市", district: "蒲城县", address: "蒲城县尧山路 45 号", owner: "张康", phone: "13891310021" },
  { code: "XFJ00006811", name: "咸阳秦都区酒海陈藏专营店", branch: "咸阳分公司", province: "陕西省", city: "咸阳市", district: "秦都区", address: "秦都区人民西路 77 号", owner: "马骏", phone: "13572608814" },
  { code: "XFJ00006702", name: "任丘市华岐酒类有限公司", branch: "河北分公司", province: "河北省", city: "沧州市", district: "任丘市", address: "任丘市西环路办事处肖楼村", owner: "刘志远", phone: "15699919999" },
  { code: "XFJ00006655", name: "汉中汉台区凤翔酒业", branch: "汉中分公司", province: "陕西省", city: "汉中市", district: "汉台区", address: "汉台区天汉大道 210 号", owner: "何磊", phone: "13892680413" },
  { code: "XFJ00006520", name: "延安宝塔区红西凤专卖店", branch: "延安分公司", province: "陕西省", city: "延安市", district: "宝塔区", address: "宝塔区二道街 18 号", owner: "杨帆", phone: "13909110385" },
  { code: "XFJ00006413", name: "榆林榆阳区金凤酒行", branch: "榆林分公司", province: "陕西省", city: "榆林市", district: "榆阳区", address: "榆阳区长城南路 39 号", owner: "白杨", phone: "13709121176" },
];

export const SEED: Distributor[] = [
  { ...DEALER_POOL[1], status: "启用", admittedBy: "张康", admittedAt: "2026-11-02 10:21:33" },
  { ...DEALER_POOL[12], status: "启用", admittedBy: "张康", admittedAt: "2026-10-18 15:08:12" },
  { ...DEALER_POOL[3], status: "启用", admittedBy: "王磊", admittedAt: "2026-09-26 09:40:51" },
  { ...DEALER_POOL[13], status: "禁用", admittedBy: "马骏", admittedAt: "2026-08-12 14:22:07" },
];

const BUSINESS = ["货补订单", "常规订单", "促销订单"];
const SUBJECTS = ["西安西凤酒销售有限公司", "上海西凤酒营销管理有限公司", "北京西凤酒营销管理有限公司"];
// 每个经销商生成 6 张订单，前两张默认已关联为分销商订单
const genOrders = (d: Dealer, idx: number): Order[] => Array.from({ length: 6 }, (_, i) => ({
  code: `XSSQ2026${String(11 - (i % 3)).padStart(2, "0")}${String(10 + i * 3).padStart(2, "0")}${String(idx * 100 + i + 1).padStart(8, "0")}`,
  dealer: d.code,
  type: i % 2 ? "B类合同订单" : "标准订单",
  branch: d.branch,
  time: `2026-${String(11 - (i % 3)).padStart(2, "0")}-${String(10 + i * 3).padStart(2, "0")} ${String(9 + i).padStart(2, "0")}:2${i}:0${i}`,
  business: BUSINESS[i % 3],
  subject: SUBJECTS[i % 3],
  owner: d.owner,
  distributor: i < 2,
}));
const ORDER_SEED: Order[] = DEALER_POOL.flatMap(genOrders);

const th = "whitespace-nowrap border-b border-r px-3 py-2 font-medium";
const td = "whitespace-nowrap border-r px-3 py-2";
const toolBtn = "flex h-8 items-center gap-1 rounded border border-gray-300 bg-white px-3 text-[12px] text-gray-900 hover:bg-gray-50";
const tag = (s: Status) => <span className={`inline-flex items-center gap-1 ${s === "启用" ? "text-green-600" : "text-gray-400"}`}><span className={`h-1.5 w-1.5 rounded-full ${s === "启用" ? "bg-green-500" : "bg-gray-300"}`} />{s}</span>;

export function ChannelDistributorView() {
  return <AnnPage.Provider value="渠道分销商列表"><Page /></AnnPage.Provider>;
}

function Page() {
  const [list, setList] = useState<Distributor[]>(SEED);
  const [orders, setOrders] = useState<Order[]>(ORDER_SEED);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [q, setQ] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);
  const [orderOf, setOrderOf] = useState<Distributor>();
  const [msg, setMsg] = useState("");
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(""), 1800); };

  const rows = list.filter((r) =>
    (!q.name || r.name.includes(q.name)) && (!q.code || r.code.includes(q.code)) && (!q.branch || r.branch.includes(q.branch)) &&
    (!q.province || r.province.includes(q.province)) && (!q.city || r.city.includes(q.city)) && (!q.status || r.status === q.status));
  const all = rows.length > 0 && rows.every((r) => selected.includes(r.code));

  const changeStatus = (status: Status) => {
    if (!selected.length) return flash(`请先勾选需要${status}的分销商`);
    setList((l) => l.map((r) => (selected.includes(r.code) ? { ...r, status } : r)));
    flash(`已${status} ${selected.length} 条`);
    setSelected([]);
  };
  const addDealers = (codes: string[]) => {
    const t = nowStr();
    const added = DEALER_POOL.filter((d) => codes.includes(d.code)).map((d) => ({ ...d, status: "启用" as Status, admittedBy: CURRENT_USER.name, admittedAt: t }));
    setList((l) => [...added, ...l]);
    setAdding(false);
    flash(`已添加 ${added.length} 个分销商`);
  };

  const heads = ["经销商名称", "经销商编码", "所属分公司", "省份", "城市", "区县", "详细地址", "负责人", "联系方式", "状态", "准入人", "准入时间"];
  return (
    <main className="flex-1 overflow-auto p-4">
      <FilterBar
        fields={[{ key: "name", label: "经销商名称" }, { key: "code", label: "经销商编码" }, { key: "branch", label: "所属分公司" }, { key: "province", label: "省份" }, { key: "city", label: "城市" }, { key: "status", label: "状态", options: ["启用", "禁用"] }]}
        value={draft} onChange={setDraft} onSearch={() => setQ(draft)} onReset={() => { setDraft({}); setQ({}); }}
      />
      <div className="rounded bg-white">
        <div className="flex items-center gap-2 px-4 py-3">
          <button className={toolBtn} onClick={() => setAdding(true)}><Plus size={13} />添加经销商</button>
          <button className={toolBtn} onClick={() => changeStatus("启用")}><CircleCheck size={13} className="text-green-600" />启用</button>
          <button className={toolBtn} onClick={() => changeStatus("禁用")}><CircleSlash size={13} className="text-gray-500" />禁用</button>
          {!!selected.length && <span className="text-[12px] text-gray-500">已选 <b className="font-normal text-[#9c1f1f]">{selected.length}</b> 条</span>}
          {msg && <span className="ml-2 text-[12px] text-green-600">{msg}</span>}
        </div>
        <div className="overflow-auto">
          <table className="w-full min-w-[1800px] border-collapse text-[12px]">
            <thead><tr className="bg-[#fafafa] text-left text-gray-600">
              <th className="w-10 border-b border-r px-3 py-2 text-center"><input type="checkbox" className="accent-[#9c1f1f]" checked={all} onChange={() => setSelected(all ? [] : rows.map((r) => r.code))} /></th>
              <th className={th}>序号</th>
              {heads.map((h) => <th key={h} className={th}><A>{h}</A></th>)}
              <th className="sticky right-0 border-b border-l bg-[#fafafa] px-3 py-2 font-medium">操作</th>
            </tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.code} className="group border-b hover:bg-[#fef9f9]">
                  <td className="border-r px-3 py-2 text-center"><input type="checkbox" className="accent-[#9c1f1f]" checked={selected.includes(r.code)} onChange={() => setSelected((s) => (s.includes(r.code) ? s.filter((x) => x !== r.code) : [...s, r.code]))} /></td>
                  <td className={`${td} text-center`}>{i + 1}</td>
                  <td className={td}>{r.name}</td>
                  <td className={`${td} font-mono`}>{r.code}</td>
                  <td className={td}>{r.branch}</td>
                  <td className={td}>{r.province}</td>
                  <td className={td}>{r.city}</td>
                  <td className={td}>{r.district}</td>
                  <td className={`${td} max-w-[240px] truncate`} title={r.address}>{r.address}</td>
                  <td className={td}>{r.owner}</td>
                  <td className={td}>{r.phone}</td>
                  <td className={td}>{tag(r.status)}</td>
                  <td className={td}>{r.admittedBy}</td>
                  <td className={td}>{r.admittedAt}</td>
                  <td className="sticky right-0 border-l bg-white px-3 py-2 group-hover:bg-[#fef9f9]">
                    <button onClick={() => setOrderOf(r)} className="flex items-center gap-1 whitespace-nowrap text-[#9c1f1f] hover:underline"><Link2 size={12} />关联订单</button>
                  </td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={heads.length + 3} className="py-12 text-center text-gray-400">暂无数据</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="border-t px-4 py-2.5 text-right text-[12px] text-gray-500">共 {rows.length} 条</div>
      </div>
      {adding && <AddDealerDrawer exclude={list.map((d) => d.code)} onClose={() => setAdding(false)} onSubmit={addDealers} />}
      {orderOf && <RelatedOrdersDrawer dealer={orderOf} orders={orders.filter((o) => o.dealer === orderOf.code)} onClose={() => setOrderOf(undefined)}
        onToggle={(codes, flag) => setOrders((list) => list.map((o) => (codes.includes(o.code) ? { ...o, distributor: flag } : o)))} />}
    </main>
  );
}

/* ---------- 通用：右侧宽抽屉 / 分页 ---------- */
function Drawer({ title, sub, onClose, footer, children }: { title: string; sub?: string; onClose: () => void; footer?: React.ReactNode; children: React.ReactNode }) {
  return (
    <SubAnn name={title}>
      <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={onClose}>
        <div className="flex h-full w-[1200px] max-w-[92vw] flex-col bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between border-b px-6 py-4">
            <div><div className="text-[18px] font-semibold text-gray-900">{title}</div>{sub && <div className="mt-0.5 text-[12px] text-gray-400">{sub}</div>}</div>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-700"><X size={18} /></button>
          </div>
          <div className="flex-1 overflow-auto px-6 py-5">{children}</div>
          {footer && <div className="flex items-center justify-end gap-3 border-t px-6 py-4">{footer}</div>}
        </div>
      </div>
    </SubAnn>
  );
}

function usePaged<T>(items: T[], size: number) {
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(items.length / size));
  const cur = Math.min(page, pages);
  return { page: cur, pages, setPage, slice: items.slice((cur - 1) * size, cur * size) };
}

function Pager({ total, page, pages, setPage, size }: { total: number; page: number; pages: number; setPage: (n: number) => void; size: number }) {
  return (
    <div className="flex items-center justify-end gap-3 py-3 text-[12px] text-gray-600">
      <span>共 {total} 条</span>
      <span className="rounded border px-2 py-1">{size}条/页</span>
      <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="text-gray-500 disabled:opacity-30"><ChevronLeft size={15} /></button>
      {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
        <button key={n} onClick={() => setPage(n)} className={`min-w-[22px] ${n === page ? "font-semibold text-[#9c1f1f]" : "text-gray-700"}`}>{n}</button>
      ))}
      <button disabled={page >= pages} onClick={() => setPage(page + 1)} className="text-gray-500 disabled:opacity-30"><ChevronRight size={15} /></button>
    </div>
  );
}

function DrawerFilter({ fields, value, onChange, onSearch, onReset }: { fields: { key: string; label: string; type?: "date" }[]; value: Record<string, string>; onChange: (v: Record<string, string>) => void; onSearch: () => void; onReset: () => void }) {
  const ctl = "h-8 w-full rounded border border-gray-300 bg-white px-2 text-[12px] outline-none focus:border-[#9c1f1f]";
  return (
    <div className="mb-3 grid grid-cols-4 items-center gap-x-5 gap-y-3">
      {fields.map((f) => (
        <label key={f.key} className="flex items-center gap-2">
          <span className="w-[84px] shrink-0 text-right text-[12px] text-gray-600"><A>{f.label}</A></span>
          <input type={f.type ?? "text"} className={ctl} value={value[f.key] || ""} placeholder={f.type ? undefined : `请输入${f.label}`} onChange={(e) => onChange({ ...value, [f.key]: e.target.value })} onKeyDown={(e) => e.key === "Enter" && onSearch()} />
        </label>
      ))}
      <div className="flex justify-end gap-2" style={{ gridColumn: fields.length < 4 ? "4" : "1 / -1" }}>
        <button onClick={onSearch} className="flex h-8 items-center gap-1 rounded bg-[#9c1f1f] px-4 text-[12px] text-white hover:bg-[#811919]"><Search size={12} />查询</button>
        <button onClick={onReset} className="flex h-8 items-center gap-1 rounded border border-gray-300 bg-white px-4 text-[12px] text-gray-800 hover:bg-gray-50"><RotateCcw size={12} />重置</button>
      </div>
    </div>
  );
}

/* ---------- 添加已有经销商 ---------- */
function AddDealerDrawer({ exclude, onClose, onSubmit }: { exclude: string[]; onClose: () => void; onSubmit: (codes: string[]) => void }) {
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [q, setQ] = useState<Record<string, string>>({});
  const [picked, setPicked] = useState<string[]>([]);
  const [err, setErr] = useState("");
  const pool = useMemo(() => DEALER_POOL.filter((d) => !exclude.includes(d.code)).filter((d) =>
    (!q.code || d.code.includes(q.code)) && (!q.name || d.name.includes(q.name)) &&
    (!q.address || `${d.province}${d.city}${d.district}${d.address}`.includes(q.address))), [exclude, q]);
  const pg = usePaged(pool, 10);
  const allOn = pg.slice.length > 0 && pg.slice.every((d) => picked.includes(d.code));
  return (
    <Drawer title="添加已有经销商" sub="已在渠道分销商列表中的经销商不再显示" onClose={onClose} footer={<>
      {err && <div className="mr-auto rounded bg-red-50 px-3 py-1.5 text-[12px] text-red-600">{err}</div>}
      {!!picked.length && <span className="mr-auto text-[12px] text-gray-500">已选 <b className="font-normal text-[#9c1f1f]">{picked.length}</b> 个经销商</span>}
      <button onClick={() => (picked.length ? onSubmit(picked) : setErr("请至少勾选一个经销商"))} className="flex h-10 items-center gap-1.5 rounded bg-[#b5302a] px-6 text-[14px] text-white hover:bg-[#9c1f1f]"><Check size={15} />提交</button>
      <button onClick={onClose} className="flex h-10 items-center gap-1.5 rounded bg-[#f47a72] px-6 text-[14px] text-white hover:bg-[#ee645b]"><X size={15} />关闭</button>
    </>}>
      <DrawerFilter fields={[{ key: "code", label: "经销商编码" }, { key: "name", label: "经销商名称" }, { key: "address", label: "地址" }]} value={draft} onChange={setDraft} onSearch={() => { setQ(draft); pg.setPage(1); }} onReset={() => { setDraft({}); setQ({}); }} />
      <div className="overflow-auto rounded border">
        <table className="w-full min-w-[960px] border-collapse text-[12px]">
          <thead><tr className="bg-[#fafafa] text-left text-gray-600">
            <th className="w-10 border-b border-r px-3 py-2 text-center"><input type="checkbox" className="accent-[#9c1f1f]" checked={allOn} onChange={() => setPicked((p) => (allOn ? p.filter((c) => !pg.slice.some((d) => d.code === c)) : Array.from(new Set([...p, ...pg.slice.map((d) => d.code)]))))} /></th>
            {["经销商编码", "经销商名称", "省份", "城市", "区县", "地址"].map((h) => <th key={h} className={th}><A>{h}</A></th>)}
          </tr></thead>
          <tbody>
            {pg.slice.map((d) => (
              <tr key={d.code} onClick={() => { setErr(""); setPicked((p) => (p.includes(d.code) ? p.filter((x) => x !== d.code) : [...p, d.code])); }} className={`cursor-pointer border-b hover:bg-[#fef9f9] ${picked.includes(d.code) ? "bg-[#fef5f4]" : ""}`}>
                <td className="border-r px-3 py-2 text-center"><input type="checkbox" readOnly className="accent-[#9c1f1f]" checked={picked.includes(d.code)} /></td>
                <td className={`${td} font-mono`}>{d.code}</td>
                <td className={td}>{d.name}</td>
                <td className={td}>{d.province}</td>
                <td className={td}>{d.city}</td>
                <td className={td}>{d.district}</td>
                <td className={`${td} max-w-[280px] truncate`} title={d.address}>{d.address}</td>
              </tr>
            ))}
            {!pg.slice.length && <tr><td colSpan={7} className="py-12 text-center text-gray-400">暂无数据</td></tr>}
          </tbody>
        </table>
      </div>
      <Pager total={pool.length} page={pg.page} pages={pg.pages} setPage={pg.setPage} size={10} />
    </Drawer>
  );
}

/* ---------- 关联订单（分销商订单） ---------- */
function OrderSection({ title, action, orders, onAction }: { title: string; action: string; orders: Order[]; onAction: (codes: string[]) => void }) {
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [q, setQ] = useState<Record<string, string>>({});
  const [picked, setPicked] = useState<string[]>([]);
  const [tip, setTip] = useState("");
  const rows = orders.filter((o) => (!q.code || o.code.includes(q.code)) && (!q.start || o.time.slice(0, 10) >= q.start) && (!q.end || o.time.slice(0, 10) <= q.end));
  const pg = usePaged(rows, 10);
  const allOn = pg.slice.length > 0 && pg.slice.every((o) => picked.includes(o.code));
  const run = () => {
    const codes = picked.filter((c) => rows.some((o) => o.code === c));
    if (!codes.length) { setTip("请先勾选订单"); setTimeout(() => setTip(""), 1800); return; }
    onAction(codes);
    setPicked([]);
  };
  return (
    <section className="mb-6">
      <div className="mb-3 flex items-center gap-2 text-[15px] font-semibold text-gray-900"><span className="h-4 w-1 rounded bg-[#9c1f1f]" /><A>{title}</A><span className="text-[12px] font-normal text-gray-400">（{orders.length}）</span></div>
      <DrawerFilter fields={[{ key: "code", label: "订单编码" }, { key: "start", label: "订单开始时间", type: "date" }, { key: "end", label: "订单结束时间", type: "date" }]} value={draft} onChange={setDraft} onSearch={() => { setQ(draft); pg.setPage(1); }} onReset={() => { setDraft({}); setQ({}); }} />
      <div className="mb-3 flex items-center gap-3">
        <button onClick={run} className={toolBtn}>{action}</button>
        {!!picked.length && <span className="text-[12px] text-gray-500">已选 <b className="font-normal text-[#9c1f1f]">{picked.length}</b> 条</span>}
        {tip && <span className="text-[12px] text-red-500">{tip}</span>}
      </div>
      <div className="overflow-auto rounded border">
        <table className="w-full min-w-[1080px] border-collapse text-[12px]">
          <thead><tr className="bg-[#fafafa] text-left text-gray-600">
            <th className="w-10 border-b border-r px-3 py-2 text-center"><input type="checkbox" className="accent-[#9c1f1f]" checked={allOn} onChange={() => setPicked((p) => (allOn ? p.filter((c) => !pg.slice.some((o) => o.code === c)) : Array.from(new Set([...p, ...pg.slice.map((o) => o.code)]))))} /></th>
            {["订单编码", "订单类型", "分公司", "订单时间", "业务类型", "公司主体", "负责人"].map((h) => <th key={h} className={th}><A>{h}</A></th>)}
          </tr></thead>
          <tbody>
            {pg.slice.map((o) => (
              <tr key={o.code} className="border-b hover:bg-[#fef9f9]">
                <td className="border-r px-3 py-2 text-center"><input type="checkbox" className="accent-[#9c1f1f]" checked={picked.includes(o.code)} onChange={() => setPicked((p) => (p.includes(o.code) ? p.filter((x) => x !== o.code) : [...p, o.code]))} /></td>
                <td className={`${td} font-mono`}>{o.code}</td>
                <td className={td}>{o.type}</td>
                <td className={td}>{o.branch}</td>
                <td className={td}>{o.time}</td>
                <td className={td}>{o.business}</td>
                <td className={td}>{o.subject}</td>
                <td className={td}>{o.owner}</td>
              </tr>
            ))}
            {!pg.slice.length && <tr><td colSpan={8} className="py-10 text-center text-gray-400">暂无数据</td></tr>}
          </tbody>
        </table>
      </div>
      <Pager total={rows.length} page={pg.page} pages={pg.pages} setPage={pg.setPage} size={10} />
    </section>
  );
}

function RelatedOrdersDrawer({ dealer, orders, onClose, onToggle }: { dealer: Distributor; orders: Order[]; onClose: () => void; onToggle: (codes: string[], flag: boolean) => void }) {
  return (
    <Drawer title="关联订单" sub={`${dealer.code} · ${dealer.name}`} onClose={onClose} footer={
      <button onClick={onClose} className="flex h-10 items-center gap-1.5 rounded bg-[#f47a72] px-6 text-[14px] text-white hover:bg-[#ee645b]"><X size={15} />关闭</button>
    }>
      <OrderSection title="非分销商订单" action="设置为分销商订单" orders={orders.filter((o) => !o.distributor)} onAction={(codes) => onToggle(codes, true)} />
      <OrderSection title="分销商订单" action="取消分销商订单" orders={orders.filter((o) => o.distributor)} onAction={(codes) => onToggle(codes, false)} />
    </Drawer>
  );
}
