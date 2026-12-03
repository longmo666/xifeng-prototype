import React, { useMemo, useState } from "react";
import { Pencil, CircleCheck, CircleSlash } from "lucide-react";
import { FilterBar, AddButton, ExportButton, exportCsv, match, A, AnnPage } from "./WebFilterBar";
import { FormDrawer, FormField, Radios, PickField, formCtl, MD_ORGS, MD_DEALERS, MD_SUBJECTS, SRC_ORG, SRC_DEALER, SRC_SUBJECT, srcProduct } from "./FormKit";

// ==================== 产品扫码比例管理（渠道分利） ====================
// 是否需要扫码：是 → 扫码比例达到入库标准(%)后生成费用；否 → 不校验扫码，直接生成费用

type Rec = {
  id: string;
  targetType: "组织" | "经销商";
  targetCode: string;
  target: string;
  channel: string;
  subject: string;
  series: string;
  product: string;
  productCode: string;
  unit: string;
  base: string;
  invoiceStart: string;
  invoiceEnd: string;
  needScan: "是" | "否";
  ratio: string;
  start: string;
  end: string;
  status: "正常" | "禁用";
  remark: string;
};

const PRODUCTS = srcProduct("产品", (r) => r.kind === "正品").rows;
const SERIES = Array.from(new Set(PRODUCTS.map((p) => p.series)));
const SUBJECTS = MD_SUBJECTS.map((x) => x.name);
const ORGS = MD_ORGS;
const DEALER_LIST = MD_DEALERS;
const CHANNELS = ["流通渠道", "餐饮渠道", "团购渠道", "KA商超渠道", "电商渠道"];
const BASES = ["开票时间"];

const seed: Rec[] = Array.from({ length: 12 }, (_, i) => {
  const p = PRODUCTS[i % PRODUCTS.length];
  const byDealer = i % 3 !== 1;
  const scan = i % 4 !== 3;
  const t = byDealer ? DEALER_LIST[i % DEALER_LIST.length] : ORGS[i % ORGS.length];
  return {
    id: `R${i + 1}`,
    targetType: byDealer ? "经销商" : "组织",
    targetCode: t.code,
    target: t.name,
    channel: CHANNELS[i % CHANNELS.length],
    subject: SUBJECTS[i % SUBJECTS.length],
    series: p.series,
    product: p.name,
    productCode: p.code,
    unit: p.unit,
    base: "开票时间",
    invoiceStart: "2025-01-01",
    invoiceEnd: "2025-12-31",
    needScan: scan ? "是" : "否",
    ratio: scan ? String([80, 85, 90, 70, 95, 100][i % 6]) : "",
    start: "2025-01-01",
    end: "9999-07-31",
    status: i % 7 === 6 ? "禁用" : "正常",
    remark: scan ? "" : "免扫码，直接生成费用",
  };
});

const blank = (): Rec => ({
  id: "", targetType: "经销商", targetCode: "", target: "", channel: "", subject: "", series: "", product: "", productCode: "", unit: "",
  base: "开票时间", invoiceStart: "", invoiceEnd: "", needScan: "是", ratio: "",
  start: "2025-01-01", end: "9999-07-31", status: "正常", remark: "",
});

export function ProductScanRatioView() {
  return <AnnPage.Provider value="产品扫码比例管理"><Page /></AnnPage.Provider>;
}

function Page() {
  const [list, setList] = useState<Rec[]>(seed);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [q, setQ] = useState<Record<string, string>>({});
  const [edit, setEdit] = useState<Rec | null>(null);
  const [sel, setSel] = useState<string[]>([]);

  const rows = useMemo(() => list.filter((r) => match(q, r as any)), [list, q]);

  const cols: { h: string; v: (r: Rec) => React.ReactNode; s?: (r: Rec) => string }[] = [
    { h: "配置对象", v: (r) => r.targetType },
    { h: "经销商/组织编码", v: (r) => r.targetCode },
    { h: "经销商/组织名称", v: (r) => r.target },
    { h: "渠道", v: (r) => r.channel },
    { h: "主体", v: (r) => r.subject },
    { h: "产品系列", v: (r) => r.series },
    { h: "产品", v: (r) => r.product },
    { h: "产品编码", v: (r) => r.productCode },
    { h: "计算单位", v: (r) => r.unit },
    { h: "计算基准", v: (r) => r.base },
    { h: "开票时间", v: (r) => `${r.invoiceStart} 至 ${r.invoiceEnd}` },
    { h: "是否需要扫码", v: (r) => <span className={`rounded px-1.5 py-0.5 text-[11px] ${r.needScan === "是" ? "bg-sky-50 text-sky-700" : "bg-amber-50 text-amber-700"}`}>{r.needScan}</span>, s: (r) => r.needScan },
    { h: "入库标准(%)", v: (r) => (r.needScan === "否" ? <span className="text-gray-400">—</span> : r.ratio), s: (r) => (r.needScan === "否" ? "-" : r.ratio) },
    { h: "开始时间", v: (r) => r.start },
    { h: "结束时间", v: (r) => r.end },
    { h: "启禁用状态", v: (r) => <span className={`inline-flex items-center gap-1 ${r.status === "正常" ? "text-green-600" : "text-gray-400"}`}><span className={`h-1.5 w-1.5 rounded-full ${r.status === "正常" ? "bg-green-500" : "bg-gray-300"}`} />{r.status}</span>, s: (r) => r.status },
    { h: "备注", v: (r) => <span className="block max-w-[200px] truncate" title={r.remark}>{r.remark || "—"}</span>, s: (r) => r.remark },
  ];

  const allSel = rows.length > 0 && rows.every((r) => sel.includes(r.id));
  const toggleAll = () => setSel(allSel ? [] : rows.map((r) => r.id));
  const toggleOne = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const setStatus = (status: Rec["status"]) => {
    if (!sel.length) return alert(`请先勾选需要${status === "正常" ? "启用" : "禁用"}的数据`);
    setList((l) => l.map((x) => (sel.includes(x.id) ? { ...x, status } : x)));
    setSel([]);
  };
  const toolBtn = "flex h-8 items-center gap-1 rounded border border-gray-300 bg-white px-3 text-[12px] text-gray-900 hover:bg-gray-50";

  const save = (r: Rec) => {
    setList((l) => (r.id ? l.map((x) => (x.id === r.id ? r : x)) : [{ ...r, id: `R${Date.now()}` }, ...l]));
    setEdit(null);
  };

  return (
    <main className="flex-1 overflow-auto p-4">
      <FilterBar
        fields={[
          { key: "targetType", label: "配置对象" },
          { key: "target", label: "经销商/组织" },
          { key: "channel", label: "渠道" },
          { key: "subject", label: "主体" },
          { key: "series", label: "产品系列" },
          { key: "product", label: "产品" },
          { key: "productCode", label: "产品编码" },
          { key: "needScan", label: "是否需要扫码" },
          { key: "status", label: "启禁用状态" },
        ]}
        value={draft}
        onChange={setDraft}
        onSearch={() => setQ(draft)}
        onReset={() => { setDraft({}); setQ({}); }}
      />

      <div className="rounded bg-white">
        <div className="flex items-center gap-2 px-4 py-3">
          <AddButton onClick={() => setEdit(blank())} />
          <button onClick={() => setStatus("正常")} className={toolBtn}><CircleCheck size={13} className="text-green-600" />启用</button>
          <button onClick={() => setStatus("禁用")} className={toolBtn}><CircleSlash size={13} className="text-gray-500" />禁用</button>
          <ExportButton onClick={() => exportCsv("产品扫码比例管理", cols.map((c) => c.h), rows.map((r) => cols.map((c) => (c.s ? c.s(r) : String(c.v(r))))))} />
          {sel.length > 0 && <span className="text-[12px] text-gray-500">已选 <span className="text-[#9c1f1f]">{sel.length}</span> 条</span>}
        </div>
        <div className="overflow-auto">
          <table className="w-full min-w-[2100px] border-collapse text-[12px]">
            <thead>
              <tr className="bg-[#fafafa] text-left text-gray-600">
                <th className="w-10 border-b border-r px-3 py-2 text-center"><input type="checkbox" className="accent-[#9c1f1f]" checked={allSel} onChange={toggleAll} /></th>
                <th className="whitespace-nowrap border-b border-r px-3 py-2 font-medium">序号</th>
                {cols.map((c) => <th key={c.h} className="whitespace-nowrap border-b border-r px-3 py-2 font-medium"><A>{c.h}</A></th>)}
                <th className="sticky right-0 whitespace-nowrap border-b border-l bg-[#fafafa] px-3 py-2 font-medium shadow-[-4px_0_6px_-4px_rgba(0,0,0,0.12)]">操作</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.id} className={`group border-b hover:bg-[#fef9f9] ${sel.includes(r.id) ? "bg-[#fef9f9]" : ""}`}>
                  <td className="border-r px-3 py-2 text-center"><input type="checkbox" className="accent-[#9c1f1f]" checked={sel.includes(r.id)} onChange={() => toggleOne(r.id)} /></td>
                  <td className="border-r px-3 py-2 text-center">{i + 1}</td>
                  {cols.map((c) => <td key={c.h} className="whitespace-nowrap border-r px-3 py-2">{c.v(r)}</td>)}
                  <td className="sticky right-0 whitespace-nowrap border-l bg-white px-3 py-2 shadow-[-4px_0_6px_-4px_rgba(0,0,0,0.12)] group-hover:bg-[#fef9f9]">
                    <button onClick={() => setEdit(r)} className="flex items-center gap-1 text-[#9c1f1f] hover:underline"><Pencil size={12} />编辑</button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={cols.length + 3} className="py-12 text-center text-gray-400">暂无数据</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-2.5 text-right text-[12px] text-gray-500">共 {rows.length} 条</div>
      </div>

      {edit && <EditModal init={edit} onClose={() => setEdit(null)} onSave={save} />}
    </main>
  );
}

function EditModal({ init, onClose, onSave }: { init: Rec; onClose: () => void; onSave: (r: Rec) => void }) {
  const [f, setF] = useState<Rec>(init);
  const [err, setErr] = useState("");
  const set = (p: Partial<Rec>) => setF((x) => ({ ...x, ...p }));
  const scan = f.needScan === "是";
  const ctl = formCtl;

  const submit = () => {
    const miss = [
      !f.target && f.targetType,
      !f.channel && "渠道",
      !f.subject && "主体",
      !f.product && "产品",
      !f.base && "计算基准",
      (!f.invoiceStart || !f.invoiceEnd) && "开票时间",
      scan && !f.ratio && "入库标准",
      !f.start && "开始时间",
      !f.end && "结束时间",
    ].filter(Boolean);
    if (miss.length) return setErr(`请填写：${miss.join("、")}`);
    const n = Number(f.ratio);
    if (scan && (isNaN(n) || n <= 0 || n > 100)) return setErr("入库标准需为 0-100 之间的数值");
    if (f.invoiceEnd < f.invoiceStart) return setErr("开票结束时间不能早于开始时间");
    if (f.end < f.start) return setErr("结束时间不能早于开始时间");
    onSave({ ...f, ratio: scan ? f.ratio : "" });
  };

  return (
    <FormDrawer title={init.id ? "编辑" : "新增"} onClose={onClose} onSubmit={submit} error={err}>
      <FormField label="配置对象" req>
        <Radios value={f.targetType} options={["经销商", "组织"] as const} onChange={(v) => set({ targetType: v, target: "", targetCode: "" })} />
      </FormField>
      <FormField label={f.targetType} req>
        <PickField source={f.targetType === "组织" ? SRC_ORG : SRC_DEALER} value={f.target} onPick={(r) => set({ target: r.name, targetCode: r.code })} onClear={() => set({ target: "", targetCode: "" })} />
      </FormField>
      <FormField label="渠道" req>
        <select className={ctl} value={f.channel} onChange={(e) => set({ channel: e.target.value })}>
          <option value="">请选择渠道</option>
          {CHANNELS.map((o) => <option key={o}>{o}</option>)}
        </select>
      </FormField>

      <FormField label="主体" req>
        <PickField source={SRC_SUBJECT} value={f.subject} onPick={(r) => set({ subject: r.name })} onClear={() => set({ subject: "" })} />
      </FormField>
      <FormField label="产品系列">
        <select className={ctl} value={f.series} onChange={(e) => set({ series: e.target.value, product: "", productCode: "", unit: "" })}>
          <option value="">全部系列</option>
          {SERIES.map((o) => <option key={o}>{o}</option>)}
        </select>
      </FormField>
      <FormField label="产品" req>
        <PickField source={srcProduct("产品", (r) => r.kind === "正品" && (!f.series || r.series === f.series))} value={f.product} onPick={(r) => set({ product: r.name, productCode: r.code, unit: r.unit, series: r.series })} onClear={() => set({ product: "", productCode: "", unit: "" })} />
      </FormField>

      <FormField label="产品编码"><input className={ctl} value={f.productCode} disabled placeholder="产品编码" /></FormField>
      <FormField label="计算单位"><input className={ctl} value={f.unit} disabled placeholder="计算单位" /></FormField>
      <FormField label="计算基准" req>
        <select className={ctl} value={f.base} onChange={(e) => set({ base: e.target.value })}>
          {BASES.map((o) => <option key={o}>{o}</option>)}
        </select>
      </FormField>

      <FormField label="开票时间" req span={2}>
        <div className="flex items-center gap-2">
          <input type="date" className={ctl} value={f.invoiceStart} onChange={(e) => set({ invoiceStart: e.target.value })} />
          <span className="text-[13px] text-gray-400">至</span>
          <input type="date" className={ctl} value={f.invoiceEnd} onChange={(e) => set({ invoiceEnd: e.target.value })} />
        </div>
      </FormField>
      <FormField label="是否需要扫码" req>
        <Radios value={f.needScan} options={["是", "否"] as const} onChange={(v) => set({ needScan: v, ratio: v === "否" ? "" : f.ratio })} />
      </FormField>

      {scan ? (
        <FormField label="入库标准" req>
          <div className="relative">
            <input className={`${ctl} pr-8`} value={f.ratio} placeholder="入库标准(%)" onChange={(e) => set({ ratio: e.target.value.replace(/[^\d.]/g, "") })} />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[13px] text-gray-400">%</span>
          </div>
        </FormField>
      ) : (
        <FormField label="入库标准"><input className={ctl} disabled placeholder="无需扫码，开票后直接生成费用" /></FormField>
      )}
      <FormField label="开始时间" req><input type="date" className={ctl} value={f.start} onChange={(e) => set({ start: e.target.value })} /></FormField>
      <FormField label="结束时间" req><input type="date" className={ctl} value={f.end} onChange={(e) => set({ end: e.target.value })} /></FormField>

      <FormField label="启禁用状态" req>
        <Radios value={f.status} options={["正常", "禁用"] as const} onChange={(v) => set({ status: v })} />
      </FormField>
      <FormField label="备注" span={3}>
        <textarea className={`${ctl} h-20 py-2`} value={f.remark} placeholder="备注" onChange={(e) => set({ remark: e.target.value })} />
      </FormField>
    </FormDrawer>
  );
}
