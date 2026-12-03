import React, { useMemo, useState } from "react";
import { Pencil, X, CircleCheck, CircleSlash, History } from "lucide-react";
import { FilterBar, AddButton, ExportButton, exportCsv, match, A, AnnPage, SubAnn } from "./WebFilterBar";
import { FormDrawer, FormField, PickField, formCtl, MD_ORGS, MD_SUBJECTS, MD_PRODUCTS, SRC_ORG, SRC_SUBJECT, srcProduct } from "./FormKit";
import { pad } from "./shared";
import { LogReport, type OpLog, type Change } from "./LogReport";

// ==================== 品鉴酒扫码配置（活动中心） ====================
// 日志记录每次 新增 / 编辑（含字段变更前后值）/ 启用 / 禁用 的操作人与时间

type Status = "启用" | "禁用";
type Log = OpLog;
type Rec = {
  id: string;
  code: string;
  name: string;
  org: string;
  subject: string;
  tasting: string;
  genuine: string;
  effStart: string;
  effEnd: string;
  status: Status;
  creator: string;
  createdAt: string;
  updatedAt: string;
  logs: Log[];
};

const ORGS = MD_ORGS.map((o) => o.name);
const SUBJECTS = MD_SUBJECTS.map((o) => o.name);
const TASTING = MD_PRODUCTS.filter((p) => p.kind === "品鉴酒").map((p) => p.name);
// 品鉴酒与正品按产品系列一一对应
const GENUINE = MD_PRODUCTS.filter((p) => p.kind === "品鉴酒").map((t) => MD_PRODUCTS.find((p) => p.kind === "正品" && p.series === t.series)!.name);
const USERS = [
  { name: "张志远", position: "渠道运营专员" },
  { name: "李国强", position: "营销中心经理" },
  { name: "王晓梅", position: "活动策划主管" },
];
const ME = { name: "王晓梅", position: "活动策划主管" };

const now = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

const seed: Rec[] = Array.from({ length: 10 }, (_, i) => {
  const u = USERS[i % USERS.length];
  const u2 = USERS[(i + 1) % USERS.length];
  const created = `2025-0${(i % 6) + 1}-${pad((i % 20) + 3)} 09:${pad(10 + i)}:00`;
  const updated = `2025-0${(i % 6) + 1}-${pad((i % 20) + 6)} 15:${pad(20 + i)}:00`;
  const disabled = i % 4 === 3;
  const logs: Log[] = [
    { action: "新增", user: u.name, position: u.position, time: created },
    { action: "编辑", user: u2.name, position: u2.position, time: updated.replace("15:", "11:"), changes: [{ field: "生效时间", from: "2025-01-01 至 2025-06-30", to: "2025-01-01 至 2025-12-31" }] },
  ];
  if (disabled) logs.push({ action: "禁用", user: u2.name, position: u2.position, time: updated });
  const t = i % TASTING.length;
  return {
    id: `T${i + 1}`,
    code: `PJSM${pad(2025001 + i, 7)}`,
    name: `${ORGS[i % ORGS.length]}${TASTING[t].split(" ")[1]}品鉴扫码`,
    org: ORGS[i % ORGS.length],
    subject: SUBJECTS[i % SUBJECTS.length],
    tasting: TASTING[t],
    genuine: GENUINE[t],
    effStart: "2025-01-01",
    effEnd: "2025-12-31",
    status: disabled ? "禁用" : "启用",
    creator: u.name,
    createdAt: created,
    updatedAt: disabled ? updated : updated.replace("15:", "11:"),
    logs,
  };
});

// 编辑时比较的字段
const FIELDS: { key: keyof Rec; label: string; get?: (r: Rec) => string }[] = [
  { key: "name", label: "名称" },
  { key: "org", label: "组织" },
  { key: "subject", label: "主体" },
  { key: "tasting", label: "品鉴酒" },
  { key: "genuine", label: "正品" },
  { key: "effStart", label: "生效时间", get: (r) => `${r.effStart} 至 ${r.effEnd}` },
];

export function TastingScanConfigView() {
  return <AnnPage.Provider value="品鉴酒扫码配置"><Page /></AnnPage.Provider>;
}

function Page() {
  const [list, setList] = useState<Rec[]>(seed);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [q, setQ] = useState<Record<string, string>>({});
  const [edit, setEdit] = useState<Rec | null>(null);
  const [logId, setLogId] = useState("");
  const [sel, setSel] = useState<string[]>([]);

  const rows = useMemo(() => list.filter((r) => match(q, r as any)), [list, q]);
  const logRec = list.find((r) => r.id === logId);

  const cols: { h: string; v: (r: Rec) => React.ReactNode; s?: (r: Rec) => string }[] = [
    { h: "编码", v: (r) => <span className="font-mono text-[11px] text-gray-600">{r.code}</span>, s: (r) => r.code },
    { h: "名称", v: (r) => r.name },
    { h: "组织", v: (r) => r.org },
    { h: "主体", v: (r) => r.subject },
    { h: "品鉴酒", v: (r) => r.tasting },
    { h: "正品", v: (r) => r.genuine },
    { h: "生效时间", v: (r) => `${r.effStart} 至 ${r.effEnd}` },
    { h: "状态", v: (r) => <span className={`inline-flex items-center gap-1 ${r.status === "启用" ? "text-green-600" : "text-gray-400"}`}><span className={`h-1.5 w-1.5 rounded-full ${r.status === "启用" ? "bg-green-500" : "bg-gray-300"}`} />{r.status}</span>, s: (r) => r.status },
    { h: "创建人", v: (r) => r.creator },
    { h: "创建时间", v: (r) => r.createdAt },
    { h: "更新时间", v: (r) => r.updatedAt },
  ];

  const allSel = rows.length > 0 && rows.every((r) => sel.includes(r.id));
  const toggleAll = () => setSel(allSel ? [] : rows.map((r) => r.id));
  const toggleOne = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const setStatus = (status: Status) => {
    if (!sel.length) return alert(`请先勾选需要${status}的数据`);
    const t = now();
    // 只对状态实际发生变化的记录写日志
    setList((l) => l.map((x) => (sel.includes(x.id) && x.status !== status
      ? { ...x, status, updatedAt: t, logs: [...x.logs, { action: status, user: ME.name, position: ME.position, time: t }] }
      : x)));
    setSel([]);
  };
  const toolBtn = "flex h-8 items-center gap-1 rounded border border-gray-300 bg-white px-3 text-[12px] text-gray-900 hover:bg-gray-50";

  const save = (r: Rec) => {
    const t = now();
    if (!r.id) {
      const code = `PJSM${pad(2025001 + list.length, 7)}`;
      setList((l) => [{ ...r, id: `T${Date.now()}`, code, creator: ME.name, createdAt: t, updatedAt: t, logs: [{ action: "新增", user: ME.name, position: ME.position, time: t }] }, ...l]);
    } else {
      const old = list.find((x) => x.id === r.id)!;
      const changes = FIELDS.map((f) => {
        const a = f.get ? f.get(old) : String(old[f.key]);
        const b = f.get ? f.get(r) : String(r[f.key]);
        return a !== b ? { field: f.label, from: a, to: b } : null;
      }).filter(Boolean) as Change[];
      if (changes.length) {
        setList((l) => l.map((x) => (x.id === r.id ? { ...r, updatedAt: t, logs: [...x.logs, { action: "编辑", user: ME.name, position: ME.position, time: t, changes }] } : x)));
      }
    }
    setEdit(null);
  };

  return (
    <main className="flex-1 overflow-auto p-4">
      <FilterBar
        fields={[
          { key: "code", label: "编码" },
          { key: "name", label: "名称" },
          { key: "org", label: "组织" },
          { key: "subject", label: "主体" },
          { key: "tasting", label: "品鉴酒" },
          { key: "genuine", label: "正品" },
          { key: "status", label: "状态" },
        ]}
        value={draft}
        onChange={setDraft}
        onSearch={() => setQ(draft)}
        onReset={() => { setDraft({}); setQ({}); }}
      />

      <div className="rounded bg-white">
        <div className="flex items-center gap-2 px-4 py-3">
          <AddButton onClick={() => setEdit({ id: "", code: "", name: "", org: "", subject: "", tasting: "", genuine: "", effStart: "", effEnd: "", status: "启用", creator: "", createdAt: "", updatedAt: "", logs: [] })} />
          <button onClick={() => setStatus("启用")} className={toolBtn}><CircleCheck size={13} className="text-green-600" />启用</button>
          <button onClick={() => setStatus("禁用")} className={toolBtn}><CircleSlash size={13} className="text-gray-500" />禁用</button>
          <ExportButton onClick={() => exportCsv("品鉴酒扫码配置", cols.map((c) => c.h), rows.map((r) => cols.map((c) => (c.s ? c.s(r) : String(c.v(r))))))} />
          {sel.length > 0 && <span className="text-[12px] text-gray-500">已选 <span className="text-[#9c1f1f]">{sel.length}</span> 条</span>}
        </div>
        <div className="overflow-auto">
          <table className="w-full min-w-[1900px] border-collapse text-[12px]">
            <thead>
              <tr className="bg-[#fafafa] text-left text-gray-600">
                <th className="w-10 border-b border-r px-3 py-2 text-center"><input type="checkbox" className="accent-[#9c1f1f]" checked={allSel} onChange={toggleAll} /></th>
                <th className="whitespace-nowrap border-b border-r px-3 py-2 font-medium">序号</th>
                {cols.map((c) => <th key={c.h} className="whitespace-nowrap border-b border-r px-3 py-2 font-medium"><A>{c.h}</A></th>)}
                <th className="sticky right-0 whitespace-nowrap border-b border-l bg-[#fafafa] px-3 py-2 font-medium shadow-[-4px_0_6px_-4px_rgba(0,0,0,0.12)]"><A>操作</A></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.id} className={`group border-b hover:bg-[#fef9f9] ${sel.includes(r.id) ? "bg-[#fef9f9]" : ""}`}>
                  <td className="border-r px-3 py-2 text-center"><input type="checkbox" className="accent-[#9c1f1f]" checked={sel.includes(r.id)} onChange={() => toggleOne(r.id)} /></td>
                  <td className="border-r px-3 py-2 text-center">{i + 1}</td>
                  {cols.map((c) => <td key={c.h} className="whitespace-nowrap border-r px-3 py-2">{c.v(r)}</td>)}
                  <td className="sticky right-0 whitespace-nowrap border-l bg-white px-3 py-2 shadow-[-4px_0_6px_-4px_rgba(0,0,0,0.12)] group-hover:bg-[#fef9f9]">
                    <div className="flex gap-3">
                      <button onClick={() => setEdit(r)} className="flex items-center gap-1 text-[#9c1f1f] hover:underline"><Pencil size={12} />编辑</button>
                      <button onClick={() => setLogId(r.id)} className="flex items-center gap-1 text-gray-600 hover:underline"><History size={12} />日志</button>
                    </div>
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
      {logRec && <LogReport code={logRec.code} name={logRec.name} logs={logRec.logs} onClose={() => setLogId("")} />}
    </main>
  );
}

function EditModal({ init, onClose, onSave }: { init: Rec; onClose: () => void; onSave: (r: Rec) => void }) {
  const [f, setF] = useState<Rec>(init);
  const [err, setErr] = useState("");
  const set = (p: Partial<Rec>) => setF((x) => ({ ...x, ...p }));
  const ctl = formCtl;

  const submit = () => {
    const miss = [!f.name.trim() && "名称", !f.org && "组织", !f.subject && "主体", !f.tasting && "品鉴酒", !f.genuine && "正品", (!f.effStart || !f.effEnd) && "生效时间"].filter(Boolean);
    if (miss.length) return setErr(`请填写：${miss.join("、")}`);
    if (f.effEnd < f.effStart) return setErr("生效结束时间不能早于开始时间");
    onSave({ ...f, name: f.name.trim() });
  };

  return (
    <FormDrawer title={init.id ? "编辑" : "新增"} onClose={onClose} onSubmit={submit} error={err}>
      {init.id && <FormField label="编码"><input className={ctl} value={f.code} disabled /></FormField>}
      <FormField label="名称" req><input className={ctl} value={f.name} placeholder="名称" onChange={(e) => set({ name: e.target.value })} /></FormField>
      <FormField label="组织" req>
        <PickField source={SRC_ORG} value={f.org} onPick={(r) => set({ org: r.name })} onClear={() => set({ org: "" })} />
      </FormField>
      <FormField label="主体" req>
        <PickField source={SRC_SUBJECT} value={f.subject} onPick={(r) => set({ subject: r.name })} onClear={() => set({ subject: "" })} />
      </FormField>
      <FormField label="品鉴酒" req>
        <PickField source={srcProduct("品鉴酒", (r) => r.kind === "品鉴酒")} value={f.tasting} onPick={(r) => set({ tasting: r.name })} onClear={() => set({ tasting: "" })} />
      </FormField>
      <FormField label="正品" req>
        <PickField source={srcProduct("正品", (r) => r.kind === "正品")} value={f.genuine} onPick={(r) => set({ genuine: r.name })} onClear={() => set({ genuine: "" })} />
      </FormField>
      <FormField label="生效时间" req span={init.id ? 1 : 2}>
        <div className="flex items-center gap-2">
          <input type="date" className={ctl} value={f.effStart} onChange={(e) => set({ effStart: e.target.value })} />
          <span className="text-[13px] text-gray-400">至</span>
          <input type="date" className={ctl} value={f.effEnd} onChange={(e) => set({ effEnd: e.target.value })} />
        </div>
      </FormField>
      {init.id && <div className="col-span-3 pl-[122px] text-[12px] text-gray-400">提交后，本次修改的字段及前后值会记录到日志中。</div>}
    </FormDrawer>
  );
}
