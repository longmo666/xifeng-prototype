import React, { useMemo, useState } from "react";
import { Pencil, CircleCheck, CircleSlash, History, Plus, Trash2 } from "lucide-react";
import { FilterBar, AddButton, ExportButton, exportCsv, match, A, AnnPage } from "./WebFilterBar";
import { FormDrawer, FormField, PickField, PickMultiField, MultiSelect, formCtl, MD_ORGS, MD_SUBJECTS, MD_SERIES, MD_BUDGETS, SRC_SUBJECT, SRC_SERIES, SRC_BUDGET } from "./FormKit";
import { LogReport, mkLog, nowStr, CURRENT_USER, type OpLog, type Change } from "./LogReport";
import { pad } from "./shared";

// ==================== 终端提现金额归纳配置（费用中心） ====================
// 一条配置包含多行归纳明细：奖励明细动作 + 系列 + 原主体 + 归属主体 → 归纳到哪个预算科目

type Status = "启用" | "禁用";
// 奖励明细动作、系列、原主体支持多选
type Item = { rid: string; action: string[]; budget: string; series: string[]; origSubject: string[]; subject: string };
type Rec = { id: string; code: string; name: string; items: Item[]; status: Status; creator: string; createdAt: string; updatedAt: string; logs: OpLog[] };

const ACTIONS = ["开瓶扫码奖励", "进货扫码奖励", "陈列奖励", "品鉴酒扫码奖励", "宴席扫码奖励", "动销返利"];
const ITEM_COLS: { k: keyof Omit<Item, "rid">; l: string }[] = [
  { k: "action", l: "奖励明细动作" },
  { k: "budget", l: "归纳预算科目" },
  { k: "series", l: "系列" },
  { k: "origSubject", l: "原主体" },
  { k: "subject", l: "归属主体" },
];
const MULTI: string[] = ["action", "series", "origSubject"];
// 系列非必选，不选表示全部
const OPTIONAL: string[] = ["series"];
const USERS = [{ name: "张志远", position: "渠道运营专员" }, { name: "李国强", position: "营销中心经理" }, CURRENT_USER];

let ridSeq = 0;
const newItem = (): Item => ({ rid: `I${++ridSeq}`, action: [], budget: "", series: [], origSubject: [], subject: "" });
const val = (it: Item, k: keyof Omit<Item, "rid">) => { const v = it[k]; return Array.isArray(v) ? (v.length ? v.join("、") : OPTIONAL.includes(k) ? "全部" : "") : v; };
const isEmpty = (it: Item, k: keyof Omit<Item, "rid">) => { const v = it[k]; return Array.isArray(v) ? v.length === 0 : !v; };
const itemText = (it: Item) => ITEM_COLS.map((c) => val(it, c.k) || "空").join(" / ");
const pickN = <T,>(arr: T[], start: number, n: number) => Array.from({ length: n }, (_, k) => arr[(start + k) % arr.length]);

const seed: Rec[] = Array.from({ length: 8 }, (_, i) => {
  const u = USERS[i % USERS.length];
  const created = `2025-0${(i % 6) + 1}-${pad((i % 20) + 2)} 10:${pad(12 + i)}:00`;
  const items: Item[] = Array.from({ length: 2 + (i % 3) }, (_, j) => ({
    rid: `I${++ridSeq}`,
    action: pickN(ACTIONS, i + j, 1 + ((i + j) % 2)),
    budget: MD_BUDGETS[(i + j) % MD_BUDGETS.length].name,
    series: (i + j) % 4 === 3 ? [] : pickN(MD_SERIES, i + j * 2, 1 + ((i + j) % 3)).map((x) => x.name),
    origSubject: pickN(MD_SUBJECTS, i + j + 1, 1 + ((i + j) % 2)).map((x) => x.name),
    subject: MD_SUBJECTS[(i + j) % MD_SUBJECTS.length].name,
  }));
  const disabled = i % 4 === 3;
  const logs: OpLog[] = [{ action: "新增", user: u.name, position: u.position, time: created }];
  if (disabled) logs.push({ action: "禁用", user: USERS[1].name, position: USERS[1].position, time: created.replace("10:", "16:") });
  return {
    id: `W${i + 1}`,
    code: `TXGN${pad(2025001 + i, 7)}`,
    name: `${MD_ORGS[i % MD_ORGS.length].name}终端提现归纳规则`,
    items,
    status: disabled ? "禁用" : "启用",
    creator: u.name,
    createdAt: created,
    updatedAt: disabled ? created.replace("10:", "16:") : created,
    logs,
  };
});

export function TerminalWithdrawConfigView() {
  return <AnnPage.Provider value="终端提现金额归纳配置"><Page /></AnnPage.Provider>;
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
    { h: "配置编码", v: (r) => <span className="font-mono text-[11px] text-gray-600">{r.code}</span>, s: (r) => r.code },
    { h: "配置名称", v: (r) => r.name },
    { h: "创建人", v: (r) => r.creator },
    { h: "创建时间", v: (r) => r.createdAt },
    { h: "状态", v: (r) => <span className={`inline-flex items-center gap-1 ${r.status === "启用" ? "text-green-600" : "text-gray-400"}`}><span className={`h-1.5 w-1.5 rounded-full ${r.status === "启用" ? "bg-green-500" : "bg-gray-300"}`} />{r.status}</span>, s: (r) => r.status },
  ];

  const allSel = rows.length > 0 && rows.every((r) => sel.includes(r.id));
  const toggleAll = () => setSel(allSel ? [] : rows.map((r) => r.id));
  const toggleOne = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const setStatus = (status: Status) => {
    if (!sel.length) return alert(`请先勾选需要${status}的数据`);
    const t = nowStr();
    setList((l) => l.map((x) => (sel.includes(x.id) && x.status !== status ? { ...x, status, updatedAt: t, logs: [...x.logs, mkLog(status)] } : x)));
    setSel([]);
  };
  const toolBtn = "flex h-8 items-center gap-1 rounded border border-gray-300 bg-white px-3 text-[12px] text-gray-900 hover:bg-gray-50";

  const doExport = () => {
    // 导出按归纳明细展开，一行一条明细
    const heads = ["配置编码", "配置名称", ...ITEM_COLS.map((c) => c.l), "创建人", "创建时间", "状态"];
    const data = rows.flatMap((r) => r.items.map((it) => [r.code, r.name, ...ITEM_COLS.map((c) => val(it, c.k)), r.creator, r.createdAt, r.status]));
    exportCsv("终端提现金额归纳配置", heads, data);
  };

  const save = (r: Rec) => {
    const t = nowStr();
    if (!r.id) {
      setList((l) => [{ ...r, id: `W${Date.now()}`, code: `TXGN${pad(2025001 + l.length, 7)}`, creator: CURRENT_USER.name, createdAt: t, updatedAt: t, logs: [mkLog("新增")] }, ...l]);
    } else {
      const old = list.find((x) => x.id === r.id)!;
      const changes = diff(old, r);
      if (changes.length) setList((l) => l.map((x) => (x.id === r.id ? { ...r, updatedAt: t, logs: [...x.logs, mkLog("编辑", changes)] } : x)));
    }
    setEdit(null);
  };

  return (
    <main className="flex-1 overflow-auto p-4">
      <FilterBar
        fields={[
          { key: "code", label: "配置编码" },
          { key: "name", label: "配置名称" },
          { key: "creator", label: "创建人" },
          { key: "status", label: "状态" },
        ]}
        value={draft}
        onChange={setDraft}
        onSearch={() => setQ(draft)}
        onReset={() => { setDraft({}); setQ({}); }}
      />

      <div className="rounded bg-white">
        <div className="flex items-center gap-2 px-4 py-3">
          <AddButton onClick={() => setEdit({ id: "", code: "", name: "", items: [newItem()], status: "启用", creator: "", createdAt: "", updatedAt: "", logs: [] })} />
          <button onClick={() => setStatus("启用")} className={toolBtn}><CircleCheck size={13} className="text-green-600" />启用</button>
          <button onClick={() => setStatus("禁用")} className={toolBtn}><CircleSlash size={13} className="text-gray-500" />禁用</button>
          <ExportButton onClick={doExport} />
          {sel.length > 0 && <span className="text-[12px] text-gray-500">已选 <span className="text-[#9c1f1f]">{sel.length}</span> 条</span>}
        </div>
        <div className="overflow-auto">
          <table className="w-full min-w-[1000px] border-collapse text-[12px]">
            <thead>
              <tr className="bg-[#fafafa] text-left text-gray-600">
                <th className="w-10 border-b border-r px-3 py-2 text-center"><input type="checkbox" className="accent-[#9c1f1f]" checked={allSel} onChange={toggleAll} /></th>
                <th className="w-14 whitespace-nowrap border-b border-r px-3 py-2 font-medium">序号</th>
                {cols.map((c) => <th key={c.h} className="whitespace-nowrap border-b border-r px-3 py-2 font-medium"><A>{c.h}</A></th>)}
                <th className="sticky right-0 w-[140px] whitespace-nowrap border-b border-l bg-[#fafafa] px-3 py-2 font-medium shadow-[-4px_0_6px_-4px_rgba(0,0,0,0.12)]"><A>操作</A></th>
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

      {edit && <EditDrawer init={edit} onClose={() => setEdit(null)} onSave={save} />}
      {logRec && <LogReport code={logRec.code} name={logRec.name} logs={logRec.logs} onClose={() => setLogId("")} />}
    </main>
  );
}

// 编辑日志：规则名称 + 归纳明细按行比较（新增行 / 删除行 / 行内字段变更）
function diff(a: Rec, b: Rec): Change[] {
  const out: Change[] = [];
  if (a.name !== b.name) out.push({ field: "规则名称", from: a.name, to: b.name });
  b.items.forEach((it, i) => {
    const o = a.items.find((x) => x.rid === it.rid);
    if (!o) return out.push({ field: `归纳配置第${i + 1}行（新增）`, from: "", to: itemText(it) });
    ITEM_COLS.forEach((c) => { if (val(o, c.k) !== val(it, c.k)) out.push({ field: `归纳配置第${i + 1}行-${c.l}`, from: val(o, c.k), to: val(it, c.k) }); });
  });
  a.items.forEach((o, i) => { if (!b.items.some((x) => x.rid === o.rid)) out.push({ field: `归纳配置原第${i + 1}行（删除）`, from: itemText(o), to: "" }); });
  return out;
}

function EditDrawer({ init, onClose, onSave }: { init: Rec; onClose: () => void; onSave: (r: Rec) => void }) {
  const [f, setF] = useState<Rec>(() => ({ ...init, items: init.items.map((x) => ({ ...x })) }));
  const [err, setErr] = useState("");
  const [bad, setBad] = useState<string[]>([]);
  const setItem = (rid: string, p: Partial<Item>) => setF((x) => ({ ...x, items: x.items.map((it) => (it.rid === rid ? { ...it, ...p } : it)) }));
  const addItem = () => setF((x) => ({ ...x, items: [...x.items, newItem()] }));
  const delItem = (rid: string) => setF((x) => ({ ...x, items: x.items.filter((it) => it.rid !== rid) }));

  const submit = () => {
    if (!f.name.trim()) { setBad([]); return setErr("请填写：规则名称"); }
    if (!f.items.length) { setBad([]); return setErr("请至少添加一行归纳配置"); }
    const empty = f.items.filter((it) => ITEM_COLS.some((c) => !OPTIONAL.includes(c.k) && isEmpty(it, c.k)));
    if (empty.length) { setBad(empty.map((x) => x.rid)); return setErr(`归纳配置第 ${empty.map((x) => f.items.indexOf(x) + 1).join("、")} 行有未填写的字段`); }
    // 同一 动作 × 系列 × 原主体 × 归属主体 只能归纳到一个预算科目：两行归属主体相同且三个多选字段均有交集即为冲突
    // 空数组表示全部，与任何取值都有交集
    const hit = (a: string[], b: string[]) => (!a.length ? (b.length ? b : ["全部"]) : !b.length ? a : a.filter((x) => b.includes(x)));
    for (let i = 0; i < f.items.length; i++) for (let j = i + 1; j < f.items.length; j++) {
      const a = f.items[i], b = f.items[j];
      if (a.subject !== b.subject) continue;
      const ac = hit(a.action, b.action), se = hit(a.series, b.series), os = hit(a.origSubject, b.origSubject);
      if (ac.length && se.length && os.length) {
        setBad([a.rid, b.rid]);
        return setErr(`归纳配置第 ${i + 1} 行与第 ${j + 1} 行重复：${ac[0]} / ${se[0]} / ${os[0]} → ${a.subject}`);
      }
    }
    onSave({ ...f, name: f.name.trim() });
  };

  const th = "whitespace-nowrap border-b border-r px-3 py-2 text-left font-medium";
  return (
    <FormDrawer title={init.id ? "编辑" : "新增"} onClose={onClose} onSubmit={submit} error={err}>
      {init.id && <FormField label="配置编码"><input className={formCtl} value={f.code} disabled /></FormField>}
      <FormField label="规则名称" req span={init.id ? 2 : 3}>
        <input className={`${formCtl} max-w-[420px]`} value={f.name} placeholder="规则名称" onChange={(e) => setF({ ...f, name: e.target.value })} />
      </FormField>

      <div className="col-span-3 mt-2">
        <div className="mb-3 flex items-center gap-2">
          <span className="text-[16px] font-semibold text-gray-800"><span className="mr-1 text-red-500">*</span><A>归纳配置</A></span>
          <button onClick={addItem} title="新增一行" className="flex h-6 w-6 items-center justify-center rounded-full border border-[#b5302a] text-[#b5302a] hover:bg-[#fdf0ef]"><Plus size={14} /></button>
          <span className="text-[12px] text-gray-400">共 {f.items.length} 行</span>
        </div>
        <div className="overflow-auto rounded border">
          <table className="w-full min-w-[1100px] border-collapse text-[12px]">
            <thead className="bg-[#fafafa] text-gray-600">
              <tr>
                <th className={`${th} w-14 text-center`}>序号</th>
                {ITEM_COLS.map((c) => <th key={c.k} className={`${th} ${MULTI.includes(c.k) ? "min-w-[220px]" : "min-w-[170px]"}`}>{!OPTIONAL.includes(c.k) && <span className="mr-0.5 text-red-500">*</span>}<A>{c.l}</A>{MULTI.includes(c.k) && <span className="ml-1 text-[11px] font-normal text-gray-400">多选</span>}</th>)}
                <th className="w-16 whitespace-nowrap border-b px-3 py-2 text-center font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {f.items.map((it, i) => (
                <tr key={it.rid} className={`border-b last:border-b-0 ${bad.includes(it.rid) ? "bg-red-50/60" : ""}`}>
                  <td className="border-r px-3 py-2 text-center text-gray-500">{i + 1}</td>
                  <td className="border-r px-2 py-2">
                    <MultiSelect compact options={ACTIONS} value={it.action} onChange={(v) => setItem(it.rid, { action: v })} placeholder="请选择（可多选）" />
                  </td>
                  <td className="border-r px-2 py-2"><PickField compact source={SRC_BUDGET} value={it.budget} placeholder="请选择" onPick={(r) => setItem(it.rid, { budget: r.name })} onClear={() => setItem(it.rid, { budget: "" })} /></td>
                  <td className="border-r px-2 py-2"><PickMultiField compact source={SRC_SERIES} value={it.series} placeholder="不选默认全部" onChange={(v) => setItem(it.rid, { series: v })} /></td>
                  <td className="border-r px-2 py-2"><PickMultiField compact source={{ ...SRC_SUBJECT, title: "原主体" }} value={it.origSubject} placeholder="请选择（可多选）" onChange={(v) => setItem(it.rid, { origSubject: v })} /></td>
                  <td className="border-r px-2 py-2"><PickField compact source={SRC_SUBJECT} value={it.subject} placeholder="请选择" onPick={(r) => setItem(it.rid, { subject: r.name })} onClear={() => setItem(it.rid, { subject: "" })} /></td>
                  <td className="px-3 py-2 text-center">
                    <button onClick={() => delItem(it.rid)} title="删除该行" className="text-gray-400 hover:text-red-600"><Trash2 size={14} /></button>
                  </td>
                </tr>
              ))}
              {f.items.length === 0 && (
                <tr><td colSpan={ITEM_COLS.length + 2} className="py-10 text-center text-gray-400">暂无归纳配置，点击「归纳配置」旁的 + 新增一行</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {init.id && <div className="mt-3 text-[12px] text-gray-400">提交后，规则名称及归纳配置的新增、删除、修改会记录到日志中。</div>}
      </div>
    </FormDrawer>
  );
}
