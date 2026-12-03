import React, { useMemo, useState } from "react";
import { CircleCheck, CircleSlash, Pencil } from "lucide-react";
import { A, AddButton, AnnPage, ExportButton, FilterBar, exportCsv, match } from "./WebFilterBar";
import { FormDrawer, FormField, FormSection, PickField, formCtl, type PickSource } from "./FormKit";

type Status = "启用" | "禁用";
type Quarter = { ratio: string; start: string; end: string };
type Rec = {
  id: string; groupCode: string; groupName: string; year: string;
  q1: Quarter; q2: Quarter; q3: Quarter; q4: Quarter;
  status: Status; createdAt: string; createdBy: string; updatedAt: string; updatedBy: string;
};

const GROUP_SOURCE: PickSource = {
  title: "产品组",
  rows: [
    { code: "PECP20270001", name: "红西凤1952配额产品", products: "52度红西凤酒（公元壹玖伍贰）、45度红西凤酒（1952）" },
    { code: "PECP20270002", name: "红西凤1978配额产品", products: "52度红西凤酒（1978）" },
    { code: "PECP20260003", name: "红西凤标版配额产品", products: "45度红西凤酒（标版）" },
  ],
  cols: [["code", "产品组编码"], ["name", "产品组名称"], ["products", "组内产品"]],
};
const YEARS = ["2025", "2026", "2027", "2028", "2029", "2030"];
const quarterDefaults = (year: string) => ({
  q1: { ratio: "25", start: `${year}-01-01`, end: `${year}-03-31` },
  q2: { ratio: "25", start: `${year}-04-01`, end: `${year}-06-30` },
  q3: { ratio: "25", start: `${year}-07-01`, end: `${year}-09-30` },
  q4: { ratio: "25", start: `${year}-10-01`, end: `${year}-12-31` },
});
const seed: Rec[] = [
  { id: "QP1", groupCode: "PECP20270001", groupName: "红西凤1952配额产品", year: "2027", status: "启用", createdAt: "2026-11-29 15:20", createdBy: "张康", updatedAt: "2026-11-30 10:20", updatedBy: "张康",
    q1: { ratio: "35", start: "2027-01-01", end: "2027-03-31" }, q2: { ratio: "25", start: "2027-04-01", end: "2027-06-30" }, q3: { ratio: "20", start: "2027-07-01", end: "2027-09-30" }, q4: { ratio: "20", start: "2027-10-01", end: "2027-12-31" } },
  { id: "QP2", groupCode: "PECP20270002", groupName: "红西凤1978配额产品", year: "2027", status: "禁用", createdAt: "2026-11-28 15:10", createdBy: "李倩", updatedAt: "2026-11-28 16:45", updatedBy: "李倩",
    q1: { ratio: "30", start: "2027-01-01", end: "2027-03-31" }, q2: { ratio: "30", start: "2027-04-01", end: "2027-06-30" }, q3: { ratio: "20", start: "2027-07-01", end: "2027-09-30" }, q4: { ratio: "20", start: "2027-10-01", end: "2027-12-31" } },
];
const stamp = () => {
  const d = new Date(); const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const tag = (s: Status) => <span className={`inline-flex items-center gap-1 ${s === "启用" ? "text-green-600" : "text-gray-400"}`}><span className={`h-1.5 w-1.5 rounded-full ${s === "启用" ? "bg-green-500" : "bg-gray-300"}`} />{s}</span>;
const toolBtn = "flex h-8 items-center gap-1 rounded border border-gray-300 bg-white px-3 text-[12px] text-gray-900 hover:bg-gray-50";

export function QuotaParameterConfigView() {
  return <AnnPage.Provider value="配额参数配置"><Page /></AnnPage.Provider>;
}

function Page() {
  const [list, setList] = useState<Rec[]>(seed);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [q, setQ] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<string[]>([]);
  const [edit, setEdit] = useState<Rec | null>(null);
  const rows = useMemo(() => list.filter((r) => match(q, { groupCode: r.groupCode, groupName: r.groupName, year: r.year, status: r.status })), [list, q]);
  const all = rows.length > 0 && rows.every((r) => selected.includes(r.id));
  const changeStatus = (status: Status) => {
    if (!selected.length) return alert(`请先勾选需要${status === "启用" ? "启用" : "禁用"}的数据`);
    const t = stamp();
    setList((l) => l.map((r) => selected.includes(r.id) ? { ...r, status, updatedAt: t, updatedBy: "admin" } : r));
    setSelected([]);
  };
  const save = (r: Rec) => {
    setList((l) => r.id ? l.map((x) => x.id === r.id ? r : x) : [r, ...l]);
    setEdit(null);
  };
  const heads = ["产品组编码", "产品组名称", "年度", "Q1比例", "Q2比例", "Q3比例", "Q4比例", "状态", "创建时间", "创建人", "更新时间", "更新人"];
  const vals = (r: Rec) => [r.groupCode, r.groupName, r.year, `${r.q1.ratio}%`, `${r.q2.ratio}%`, `${r.q3.ratio}%`, `${r.q4.ratio}%`];
  const exportHeads = ["产品组编码", "产品组名称", "年度", "Q1比例", "Q1时间范围", "Q2比例", "Q2时间范围", "Q3比例", "Q3时间范围", "Q4比例", "Q4时间范围", "状态", "创建时间", "创建人", "更新时间", "更新人"];
  const exportVals = (r: Rec) => [r.groupCode, r.groupName, r.year, `${r.q1.ratio}%`, `${r.q1.start} 至 ${r.q1.end}`, `${r.q2.ratio}%`, `${r.q2.start} 至 ${r.q2.end}`, `${r.q3.ratio}%`, `${r.q3.start} 至 ${r.q3.end}`, `${r.q4.ratio}%`, `${r.q4.start} 至 ${r.q4.end}`, r.status, r.createdAt, r.createdBy, r.updatedAt, r.updatedBy];
  return (
    <main className="flex-1 overflow-auto p-4">
      <FilterBar fields={[{ key: "groupCode", label: "产品组编码" }, { key: "groupName", label: "产品组名称" }, { key: "year", label: "年度" }, { key: "status", label: "状态" }]} value={draft} onChange={setDraft} onSearch={() => setQ(draft)} onReset={() => { setDraft({}); setQ({}); }} />
      <div className="rounded bg-white">
        <div className="flex items-center gap-2 px-4 py-3">
          <AddButton onClick={() => { const year = "2027"; setEdit({ id: "", groupCode: "", groupName: "", year, ...quarterDefaults(year), status: "禁用", createdAt: "", createdBy: "", updatedAt: "", updatedBy: "" }); }} />
          <button className={toolBtn} onClick={() => changeStatus("启用")}><CircleCheck size={13} className="text-green-600" />启用</button>
          <button className={toolBtn} onClick={() => changeStatus("禁用")}><CircleSlash size={13} className="text-gray-500" />禁用</button>
          <ExportButton onClick={() => exportCsv("配额参数配置", exportHeads, rows.map(exportVals))} />
          {!!selected.length && <span className="text-[12px] text-gray-500">已选 <b className="font-normal text-[#9c1f1f]">{selected.length}</b> 条</span>}
        </div>
        <div className="overflow-auto">
          <table className="w-full min-w-[1750px] border-collapse text-[12px]"><thead><tr className="bg-[#fafafa] text-left text-gray-600"><th className="w-10 border-b border-r px-3 py-2 text-center"><input type="checkbox" className="accent-[#9c1f1f]" checked={all} onChange={() => setSelected(all ? [] : rows.map((r) => r.id))} /></th><th className="border-b border-r px-3 py-2">序号</th>{heads.map((h) => <th key={h} className="whitespace-nowrap border-b border-r px-3 py-2 font-medium"><A>{h}</A></th>)}<th className="sticky right-0 border-b border-l bg-[#fafafa] px-3 py-2">操作</th></tr></thead><tbody>{rows.map((r, i) => <tr key={r.id} className="group border-b hover:bg-[#fef9f9]"><td className="border-r px-3 py-2 text-center"><input type="checkbox" className="accent-[#9c1f1f]" checked={selected.includes(r.id)} onChange={() => setSelected((s) => s.includes(r.id) ? s.filter((x) => x !== r.id) : [...s, r.id])} /></td><td className="border-r px-3 py-2 text-center">{i + 1}</td>{vals(r).map((v, j) => <td key={j} className={`whitespace-nowrap border-r px-3 py-2 ${j === 0 ? "font-mono" : ""} ${j >= 3 ? "text-right" : ""}`}>{v}</td>)}<td className="border-r px-3 py-2">{tag(r.status)}</td><td className="whitespace-nowrap border-r px-3 py-2">{r.createdAt}</td><td className="whitespace-nowrap border-r px-3 py-2">{r.createdBy}</td><td className="whitespace-nowrap border-r px-3 py-2">{r.updatedAt}</td><td className="whitespace-nowrap border-r px-3 py-2">{r.updatedBy}</td><td className="sticky right-0 border-l bg-white px-3 py-2 group-hover:bg-[#fef9f9]"><button onClick={() => setEdit(r)} className="flex items-center gap-1 text-[#9c1f1f] hover:underline"><Pencil size={12} />编辑</button></td></tr>)}{!rows.length && <tr><td colSpan={heads.length + 3} className="py-12 text-center text-gray-400">暂无数据</td></tr>}</tbody></table>
        </div>
        <div className="border-t px-4 py-2.5 text-right text-[12px] text-gray-500">共 {rows.length} 条</div>
      </div>
      {edit && <EditForm init={edit} list={list} onClose={() => setEdit(null)} onSave={save} />}
    </main>
  );
}

function EditForm({ init, list, onClose, onSave }: { init: Rec; list: Rec[]; onClose: () => void; onSave: (r: Rec) => void }) {
  const [f, setF] = useState<Rec>({ ...init, q1: { ...init.q1 }, q2: { ...init.q2 }, q3: { ...init.q3 }, q4: { ...init.q4 } });
  const [err, setErr] = useState("");
  const setQuarter = (key: "q1" | "q2" | "q3" | "q4", patch: Partial<Quarter>) => setF((x) => ({ ...x, [key]: { ...x[key], ...patch } }));
  const changeYear = (year: string) => setF({ ...f, year, ...quarterDefaults(year) });
  const submit = () => {
    if (!f.groupCode) return setErr("请选择产品组");
    if (!f.year) return setErr("请选择年度");
    const quarters = [f.q1, f.q2, f.q3, f.q4];
    if (quarters.some((x) => !x.ratio || !x.start || !x.end)) return setErr("请完整填写Q1-Q4比例和时间范围");
    if (quarters.some((x) => Number(x.ratio) <= 0 || Number(x.ratio) > 100)) return setErr("季度比例必须大于0且不超过100");
    if (quarters.reduce((a, x) => a + Number(x.ratio), 0) !== 100) return setErr("Q1-Q4比例合计必须为100%");
    if (quarters.some((x) => x.end < x.start)) return setErr("季度结束时间不能早于开始时间");
    if (quarters.some((x) => !x.start.startsWith(f.year) || !x.end.startsWith(f.year))) return setErr("季度时间范围必须在所选年度内");
    if ([f.q1, f.q2, f.q3].some((x, i) => x.end >= [f.q2, f.q3, f.q4][i].start)) return setErr("季度时间范围不能重叠");
    if (list.some((x) => x.id !== f.id && x.groupCode === f.groupCode && x.year === f.year)) return setErr("该产品组在所选年度已存在配额参数配置");
    const t = stamp();
    onSave({ ...f, id: f.id || `QP${Date.now()}`, createdAt: f.createdAt || t, createdBy: f.createdBy || "admin", updatedAt: t, updatedBy: "admin" });
  };
  return (
    <FormDrawer title={init.id ? "编辑配额参数配置" : "新增配额参数配置"} onClose={onClose} onSubmit={submit} error={err}>
      <FormField label="产品组" req><PickField source={GROUP_SOURCE} value={f.groupName} onPick={(g) => setF({ ...f, groupCode: g.code, groupName: g.name })} onClear={() => setF({ ...f, groupCode: "", groupName: "" })} /></FormField>
      <FormField label="产品组编码"><input className={formCtl} value={f.groupCode} disabled placeholder="选择产品组后带出" /></FormField>
      <FormField label="年度" req><select className={formCtl} value={f.year} onChange={(e) => changeYear(e.target.value)}>{YEARS.map((y) => <option key={y}>{y}</option>)}</select></FormField>
      <FormSection title="配额与考核参数配置" />
      {(["q1", "q2", "q3", "q4"] as const).map((key, i) => <React.Fragment key={key}>
        <FormField label={`Q${i + 1} 比例`} req><div className="relative"><input className={`${formCtl} pr-8 text-right`} value={f[key].ratio} onChange={(e) => setQuarter(key, { ratio: e.target.value.replace(/[^\d.]/g, "") })} /><span className="absolute right-3 top-1/2 -translate-y-1/2 text-[13px] text-gray-400">%</span></div></FormField>
        <FormField label={`Q${i + 1} 时间范围`} req span={2}><div className="flex items-center gap-2"><input type="date" className={formCtl} value={f[key].start} onChange={(e) => setQuarter(key, { start: e.target.value })} /><span className="shrink-0 text-[13px] text-gray-400">至</span><input type="date" className={formCtl} value={f[key].end} onChange={(e) => setQuarter(key, { end: e.target.value })} /></div></FormField>
      </React.Fragment>)}
      <FormField label="比例合计" span={3}><div className={`flex h-10 items-center rounded border px-4 text-[13px] ${[f.q1, f.q2, f.q3, f.q4].reduce((a, x) => a + Number(x.ratio || 0), 0) === 100 ? "border-green-200 bg-green-50 text-green-700" : "border-amber-200 bg-amber-50 text-amber-700"}`}>当前合计：{[f.q1, f.q2, f.q3, f.q4].reduce((a, x) => a + Number(x.ratio || 0), 0)}%，提交时必须等于100%</div></FormField>
    </FormDrawer>
  );
}
