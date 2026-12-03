import React, { useMemo, useState } from "react";
import { CircleCheck, CircleSlash, FileText, History, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { A, AddButton, AnnPage, ExportButton, FilterBar, exportCsv } from "./WebFilterBar";
import { FormDrawer, FormField, FormSection, MD_PRODUCTS, PickerMultiModal, formCtl, srcProduct } from "./FormKit";
import { CURRENT_USER, LogReport, mkLog, type Change, type OpLog } from "./LogReport";

type Status = "启用" | "禁用";
type Product = { code: string; name: string; series: string; spec: string; unit: string; quotaOutPrice: string; status: Status };
type Rec = {
  id: string; code: string; name: string; year: string; products: Product[];
  remark: string; attachment: string; createdAt: string; createdBy: string; updatedAt: string; updatedBy: string; logs: OpLog[];
};

const seed: Rec[] = [
  { id: "QG1", code: "PECP20270001", name: "红西凤1952配额产品", year: "2027", remark: "适用于2027年度合同配额政策", attachment: "红西凤1952配额价格审批单.pdf", createdAt: "2026-11-26 09:18", createdBy: "张康", updatedAt: "2026-11-30 10:12", updatedBy: "张康", logs: [
    { action: "新增", user: "张康", position: "产品经理", time: "2026-11-26 09:18:32" },
    { action: "编辑", user: "张康", position: "产品经理", time: "2026-11-30 10:12:05", changes: [{ field: "配额外价（52度红西凤酒（公元壹玖伍贰））", from: "730.00", to: "735.00" }, { field: "配额外价（45度红西凤酒（1952））", from: "730.00", to: "735.00" }] },
  ], products: [
    { code: "352010410091071", name: "52度红西凤酒（公元壹玖伍贰）", series: "红西凤系列", spec: "500mL×4盒", unit: "箱", quotaOutPrice: "735.00", status: "启用" },
    { code: "352010410091072", name: "45度红西凤酒（1952）", series: "红西凤系列", spec: "500mL×4盒", unit: "箱", quotaOutPrice: "735.00", status: "启用" },
  ] },
  { id: "QG2", code: "PECP20270002", name: "红西凤1978配额产品", year: "2027", remark: "待价格审批完成后启用", attachment: "红西凤1978产品清单.xlsx", createdAt: "2026-11-28 14:05", createdBy: "李倩", updatedAt: "2026-11-28 16:40", updatedBy: "李倩", logs: [
    { action: "新增", user: "李倩", position: "渠道管理专员", time: "2026-11-28 14:05:11" },
    { action: "编辑", user: "李倩", position: "渠道管理专员", time: "2026-11-28 16:38:47", changes: [{ field: "备注", from: "", to: "待价格审批完成后启用" }] },
    { action: "禁用", user: "李倩", position: "渠道管理专员", time: "2026-11-28 16:40:02", changes: [{ field: "产品状态（52度红西凤酒（1978））", from: "启用", to: "禁用" }] },
  ], products: [
    { code: "352010410091078", name: "52度红西凤酒（1978）", series: "红西凤系列", spec: "500mL×6盒", unit: "箱", quotaOutPrice: "688.00", status: "禁用" },
  ] },
  { id: "QG3", code: "PECP20260003", name: "红西凤标版配额产品", year: "2026", remark: "", attachment: "", createdAt: "2026-11-18 11:30", createdBy: "张康", updatedAt: "2026-11-20 09:05", updatedBy: "张康", logs: [
    { action: "新增", user: "张康", position: "产品经理", time: "2026-11-18 11:30:26" },
    { action: "启用", user: "张康", position: "产品经理", time: "2026-11-20 09:05:40", changes: [{ field: "产品状态（45度红西凤酒（标版））", from: "禁用", to: "启用" }] },
  ], products: [
    { code: "352010410091080", name: "45度红西凤酒（标版）", series: "红西凤系列", spec: "500mL×6盒", unit: "箱", quotaOutPrice: "405.00", status: "启用" },
  ] },
];
const YEARS = ["2025", "2026", "2027", "2028", "2029", "2030"];
const stamp = () => {
  const d = new Date(); const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const tag = (s: Status) => <span className={`inline-flex items-center gap-1 ${s === "启用" ? "text-green-600" : "text-gray-400"}`}><span className={`h-1.5 w-1.5 rounded-full ${s === "启用" ? "bg-green-500" : "bg-gray-300"}`} />{s}</span>;
/** 编辑日志：基础字段逐项比较；产品明细按产品比较新增、移除和配额外价变更。 */
function diff(a: Rec, b: Rec): Change[] {
  const out: Change[] = [];
  const field = (name: string, from: string, to: string) => { if (from !== to) out.push({ field: name, from, to }); };
  field("名称", a.name, b.name);
  field("年度", a.year, b.year);
  field("备注", a.remark, b.remark);
  field("附件", a.attachment, b.attachment);
  b.products.forEach((p) => {
    const old = a.products.find((x) => x.code === p.code);
    if (!old) out.push({ field: "产品明细", from: "", to: `新增 ${p.name}（配额外价 ${p.quotaOutPrice}）` });
    else field(`配额外价（${p.name}）`, old.quotaOutPrice, p.quotaOutPrice);
  });
  a.products.filter((p) => !b.products.some((x) => x.code === p.code)).forEach((p) => out.push({ field: "产品明细", from: p.name, to: "已移除" }));
  return out;
}
const toolBtn = "flex h-8 items-center gap-1 rounded border border-gray-300 bg-white px-3 text-[12px] text-gray-900 hover:bg-gray-50";

export function QuotaProductView() {
  return <AnnPage.Provider value="配额产品与产品组"><Page /></AnnPage.Provider>;
}

function Page() {
  const [list, setList] = useState<Rec[]>(seed);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [q, setQ] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<string[]>([]);
  const [edit, setEdit] = useState<Rec | null>(null);
  const [logId, setLogId] = useState("");
  const logRec = list.find((r) => r.id === logId);
  const detailRows = useMemo(() => list.flatMap((r) => r.products.map((p) => ({ ...p, configId: r.id, configCode: r.code, configName: r.name, year: r.year, remark: r.remark, attachment: r.attachment, createdAt: r.createdAt, createdBy: r.createdBy, updatedAt: r.updatedAt, updatedBy: r.updatedBy, detailId: `${r.id}-${p.code}` }))).filter((r) =>
    (!q.code || r.configCode.includes(q.code)) && (!q.name || r.configName.includes(q.name)) &&
    (!q.productCode || r.code.includes(q.productCode)) && (!q.productName || r.name.includes(q.productName)) &&
    (!q.status || r.status.includes(q.status))
  ), [list, q]);
  const all = detailRows.length > 0 && detailRows.every((r) => selected.includes(r.detailId));
  const changeStatus = (status: Status) => {
    if (!selected.length) return alert(`请先勾选需要${status === "启用" ? "启用" : "禁用"}的数据`);
    const keys = new Set(selected); const t = stamp();
    setList((l) => l.map((r) => {
      // 只记录状态真正发生变化的产品
      const changes: Change[] = r.products.filter((p) => keys.has(`${r.id}-${p.code}`) && p.status !== status).map((p) => ({ field: `产品状态（${p.name}）`, from: p.status, to: status }));
      return changes.length ? { ...r, updatedAt: t, updatedBy: CURRENT_USER.name, logs: [...r.logs, mkLog(status, changes)], products: r.products.map((p) => keys.has(`${r.id}-${p.code}`) ? { ...p, status } : p) } : r;
    }));
    setSelected([]);
  };
  const save = (r: Rec) => {
    const old = list.find((x) => x.id === r.id);
    if (!old) setList((l) => [{ ...r, logs: [mkLog("新增")] }, ...l]);
    else {
      const changes = diff(old, r);
      if (changes.length) setList((l) => l.map((x) => x.id === r.id ? { ...r, logs: [...x.logs, mkLog("编辑", changes)] } : x));
    }
    setEdit(null);
  };
  const heads = ["编码", "名称", "年度", "产品编码", "产品名称", "规格", "配额外价(元)", "状态", "创建时间", "创建人", "更新时间", "更新人"];
  const exportHeads = ["编码", "名称", "年度", "产品编码", "产品名称", "规格", "配额外价(元)", "附件", "状态", "备注", "创建时间", "创建人", "更新时间", "更新人"];
  return (
    <main className="flex-1 overflow-auto p-4">
      <FilterBar fields={[{ key: "code", label: "编码" }, { key: "name", label: "名称" }, { key: "productCode", label: "产品编码" }, { key: "productName", label: "产品名称" }, { key: "status", label: "状态" }]} value={draft} onChange={setDraft} onSearch={() => setQ(draft)} onReset={() => { setDraft({}); setQ({}); }} />
      <div className="rounded bg-white">
        <div className="flex items-center gap-2 px-4 py-3">
          <AddButton onClick={() => setEdit({ id: "", code: `PECP${new Date().getFullYear()}${String(Date.now()).slice(-4)}`, name: "", year: "2027", products: [], remark: "", attachment: "", createdAt: "", createdBy: "", updatedAt: "", updatedBy: "", logs: [] })} />
          <button className={toolBtn} onClick={() => changeStatus("启用")}><CircleCheck size={13} className="text-green-600" />启用</button>
          <button className={toolBtn} onClick={() => changeStatus("禁用")}><CircleSlash size={13} className="text-gray-500" />禁用</button>
          <ExportButton onClick={() => exportCsv("配额产品与产品组", exportHeads, detailRows.map((r) => [r.configCode, r.configName, r.year, r.code, r.name, r.spec, r.quotaOutPrice, r.attachment, r.status, r.remark, r.createdAt, r.createdBy, r.updatedAt, r.updatedBy]))} />
          {!!selected.length && <span className="text-[12px] text-gray-500">已选 <b className="font-normal text-[#9c1f1f]">{selected.length}</b> 条</span>}
        </div>
        <div className="overflow-auto">
          <table className="w-full min-w-[2050px] border-collapse text-[12px]">
            <thead><tr className="bg-[#fafafa] text-left text-gray-600"><th className="w-10 border-b border-r px-3 py-2 text-center"><input type="checkbox" className="accent-[#9c1f1f]" checked={all} onChange={() => setSelected(all ? [] : detailRows.map((r) => r.detailId))} /></th><th className="border-b border-r px-3 py-2">序号</th>{heads.map((h) => <th key={h} className="whitespace-nowrap border-b border-r px-3 py-2 font-medium"><A>{h}</A></th>)}<th className="sticky right-0 border-b border-l bg-[#fafafa] px-3 py-2">操作</th></tr></thead>
            <tbody>{detailRows.map((r, i) => <tr key={r.detailId} className="group border-b hover:bg-[#fef9f9]">
              <td className="border-r px-3 py-2 text-center"><input type="checkbox" className="accent-[#9c1f1f]" checked={selected.includes(r.detailId)} onChange={() => setSelected((s) => s.includes(r.detailId) ? s.filter((x) => x !== r.detailId) : [...s, r.detailId])} /></td>
              <td className="border-r px-3 py-2 text-center">{i + 1}</td><td className="whitespace-nowrap border-r px-3 py-2 font-mono">{r.configCode}</td><td className="whitespace-nowrap border-r px-3 py-2">{r.configName}</td><td className="border-r px-3 py-2">{r.year}</td><td className="whitespace-nowrap border-r px-3 py-2 font-mono">{r.code}</td><td className="whitespace-nowrap border-r px-3 py-2">{r.name}</td><td className="whitespace-nowrap border-r px-3 py-2">{r.spec}</td><td className="border-r px-3 py-2 text-right">{r.quotaOutPrice}</td><td className="border-r px-3 py-2">{tag(r.status)}</td><td className="whitespace-nowrap border-r px-3 py-2">{r.createdAt}</td><td className="whitespace-nowrap border-r px-3 py-2">{r.createdBy}</td><td className="whitespace-nowrap border-r px-3 py-2">{r.updatedAt}</td><td className="whitespace-nowrap border-r px-3 py-2">{r.updatedBy}</td><td className="sticky right-0 border-l bg-white px-3 py-2 group-hover:bg-[#fef9f9]"><div className="flex items-center gap-3"><button onClick={() => setEdit(list.find((x) => x.id === r.configId) || null)} className="flex items-center gap-1 text-[#9c1f1f] hover:underline"><Pencil size={12} />编辑</button><button onClick={() => setLogId(r.configId)} className="flex items-center gap-1 text-gray-600 hover:underline"><History size={12} />日志</button></div></td>
            </tr>)}{!detailRows.length && <tr><td colSpan={heads.length + 3} className="py-12 text-center text-gray-400">暂无数据</td></tr>}</tbody>
          </table>
        </div>
        <div className="border-t px-4 py-2.5 text-right text-[12px] text-gray-500">共 {detailRows.length} 条</div>
      </div>
      {edit && <EditForm init={edit} onClose={() => setEdit(null)} onSave={save} />}
      {logRec && <LogReport code={logRec.code} name={logRec.name} logs={logRec.logs} onClose={() => setLogId("")} />}
    </main>
  );
}

function EditForm({ init, onClose, onSave }: { init: Rec; onClose: () => void; onSave: (r: Rec) => void }) {
  const [f, setF] = useState<Rec>({ ...init, products: init.products.map((p) => ({ ...p })) });
  const [picker, setPicker] = useState(false);
  const [err, setErr] = useState("");
  const selectProducts = (names: string[]) => setF((x) => ({ ...x, products: names.map((name) => {
    const old = x.products.find((p) => p.name === name); if (old) return old;
    const p = MD_PRODUCTS.find((m) => m.name === name)!;
    return { code: p.code, name: p.name, series: p.series, spec: p.spec, unit: p.unit, quotaOutPrice: "", status: "禁用" };
  }) }));
  const setPrice = (code: string, patch: Partial<Product>) => setF((x) => ({ ...x, products: x.products.map((p) => p.code === code ? { ...p, ...patch } : p) }));
  const submit = () => {
    if (!f.name.trim()) return setErr("请输入名称");
    if (!f.year) return setErr("请选择年度");
    if (!f.products.length) return setErr("请至少选择一个产品");
    if (f.products.some((p) => !p.quotaOutPrice || Number(p.quotaOutPrice) <= 0)) return setErr("请为每个产品配置有效的配额外价");
    const t = stamp();
    onSave({ ...f, id: f.id || `QG${Date.now()}`, name: f.name.trim(), createdAt: f.createdAt || t, createdBy: f.createdBy || CURRENT_USER.name, updatedAt: t, updatedBy: CURRENT_USER.name });
  };
  return (
    <FormDrawer title={init.id ? "编辑配额产品与产品组" : "新增配额产品与产品组"} onClose={onClose} onSubmit={submit} error={err}>
      <FormField label="编码"><input className={formCtl} value={f.code} disabled /></FormField>
      <FormField label="名称" req><input className={formCtl} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="请输入名称" /></FormField>
      <FormField label="年度" req><select className={formCtl} value={f.year} onChange={(e) => setF({ ...f, year: e.target.value })}>{YEARS.map((y) => <option key={y}>{y}</option>)}</select></FormField>
      <FormSection title="产品配置" />
      <FormField label="选择产品" req span={3}><button onClick={() => setPicker(true)} className="flex h-10 items-center gap-1.5 rounded border border-gray-300 bg-white px-4 text-[13px] text-gray-700 hover:border-[#9c1f1f]"><Plus size={14} />选择产品<span className="ml-1 text-gray-400">{f.products.length ? `已选择 ${f.products.length} 个` : "可多选"}</span></button></FormField>
      <FormField label="产品明细" req span={3}>
        <div className="overflow-auto rounded border">
          <table className="w-full min-w-[900px] border-collapse text-[12px]"><thead><tr className="bg-[#fafafa] text-left text-gray-600">{["产品编码", "产品名称", "规格", "配额外价", "操作"].map((h) => <th key={h} className="border-b border-r px-3 py-2 font-medium"><A>{h}</A></th>)}</tr></thead><tbody>{f.products.map((p) => <tr key={p.code} className="border-b last:border-0"><td className="border-r px-3 py-2 font-mono">{p.code}</td><td className="border-r px-3 py-2">{p.name}</td><td className="border-r px-3 py-2">{p.spec}</td><td className="border-r p-2"><PriceInput value={p.quotaOutPrice} onChange={(v) => setPrice(p.code, { quotaOutPrice: v })} /></td><td className="px-3 py-2"><button onClick={() => selectProducts(f.products.filter((x) => x.code !== p.code).map((x) => x.name))} className="flex items-center gap-1 text-rose-500 hover:underline"><Trash2 size={12} />移除</button></td></tr>)}{!f.products.length && <tr><td colSpan={5} className="py-8 text-center text-gray-400">请点击“选择产品”添加产品</td></tr>}</tbody></table>
        </div>
      </FormField>
      <FormField label="备注" span={3}><textarea className={`${formCtl} h-24 resize-none py-2`} value={f.remark} onChange={(e) => setF({ ...f, remark: e.target.value.slice(0, 500) })} placeholder="请输入备注" /><div className="mt-1 text-right text-[11px] text-gray-400">{f.remark.length}/500</div></FormField>
      {init.id && <div className="col-span-3 -mt-2 text-[12px] text-gray-400">提交后，名称、年度、备注、附件及产品明细（新增、移除、配额外价）的变更会记录到日志中。</div>}
      <FormField label="上传附件" span={3}><div className="flex items-center gap-3"><label className="flex h-10 cursor-pointer items-center gap-1.5 rounded border border-gray-300 bg-white px-4 text-[13px] text-gray-700 hover:bg-gray-50"><Upload size={14} />选择文件<input type="file" className="hidden" onChange={(e) => setF({ ...f, attachment: e.target.files?.[0]?.name || "" })} /></label>{f.attachment ? <span className="flex min-w-0 items-center gap-2 rounded bg-gray-50 px-3 py-2 text-[12px] text-gray-700"><FileText size={14} className="shrink-0 text-[#9c1f1f]" /><span className="max-w-[420px] truncate">{f.attachment}</span><button onClick={() => setF({ ...f, attachment: "" })} className="text-gray-400 hover:text-rose-500"><Trash2 size={13} /></button></span> : <span className="text-[12px] text-gray-400">支持上传审批单、产品清单等附件</span>}</div></FormField>
      {picker && <PickerMultiModal source={srcProduct("产品", (r) => r.kind === "正品")} value={f.products.map((p) => p.name)} onClose={() => setPicker(false)} onConfirm={(names) => { selectProducts(names); setPicker(false); }} />}
    </FormDrawer>
  );
}

function PriceInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return <div className="relative w-32"><input value={value} onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ""))} className="h-8 w-full rounded border px-2 pr-7 text-right outline-none focus:border-[#9c1f1f]" placeholder="0.00" /><span className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400">元</span></div>;
}
