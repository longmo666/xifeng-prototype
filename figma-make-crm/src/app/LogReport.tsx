import React, { useMemo, useState } from "react";
import { X } from "lucide-react";
import { FilterBar, ExportButton, exportCsv, match, A, SubAnn } from "./WebFilterBar";
import { pad } from "./shared";

// ==================== 通用操作日志（报表样式） ====================
// 一行一条操作；编辑按变更字段拆成多行，用「操作类型」字段区分 新增 / 编辑 / 启用 / 禁用

export type LogAction = "新增" | "编辑" | "启用" | "禁用";
export type Change = { field: string; from: string; to: string };
export type OpLog = { action: LogAction; user: string; position: string; time: string; changes?: Change[] };

// 原型中的当前登录人
export const CURRENT_USER = { name: "王晓梅", position: "活动策划主管" };

export const nowStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

export const mkLog = (action: LogAction, changes?: Change[]): OpLog => ({ action, user: CURRENT_USER.name, position: CURRENT_USER.position, time: nowStr(), changes });

export const ACTION_STYLE: Record<LogAction, string> = {
  新增: "bg-sky-50 text-sky-700 border-sky-200",
  编辑: "bg-amber-50 text-amber-700 border-amber-200",
  启用: "bg-green-50 text-green-700 border-green-200",
  禁用: "bg-gray-100 text-gray-600 border-gray-200",
};

export function LogReport({ code, name, logs: src, onClose }: { code: string; name: string; logs: OpLog[]; onClose: () => void }) {
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [q, setQ] = useState<Record<string, string>>({});
  const all = useMemo(() => [...src].reverse().flatMap((l) =>
    l.changes && l.changes.length
      ? l.changes.map((c) => ({ action: l.action, field: c.field, from: c.from, to: c.to, user: l.user, position: l.position, time: l.time }))
      : [{ action: l.action, field: l.action === "新增" ? "—" : "状态", from: l.action === "新增" ? "" : l.action === "启用" ? "禁用" : l.action === "禁用" ? "启用" : "", to: l.action === "新增" ? "" : l.action, user: l.user, position: l.position, time: l.time }],
  ), [src]);
  const rows = all.filter((r) => match(q, r as any));
  const heads = ["序号", "操作类型", "变更字段", "变更前", "变更后", "操作人", "操作人职位", "操作时间"];
  const td = "whitespace-nowrap border-r px-3 py-2";
  return (
    <SubAnn name="日志">
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-6" onClick={onClose}>
      <div className="flex max-h-[85vh] w-[1100px] max-w-full flex-col rounded bg-[#f3f4f6] shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between rounded-t border-b bg-white px-5 py-3.5">
          <div>
            <div className="text-[15px] font-semibold text-gray-900">操作日志</div>
            <div className="mt-0.5 text-[11px] text-gray-400">{code} · {name}</div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700"><X size={18} /></button>
        </div>
        <div className="flex-1 overflow-auto p-4">
          <FilterBar
            fields={[
              { key: "action", label: "操作类型" },
              { key: "field", label: "变更字段" },
              { key: "user", label: "操作人" },
            ]}
            value={draft}
            onChange={setDraft}
            onSearch={() => setQ(draft)}
            onReset={() => { setDraft({}); setQ({}); }}
          />
          <div className="rounded bg-white">
            <div className="flex items-center gap-2 px-4 py-3">
              <ExportButton onClick={() => exportCsv(`操作日志-${code}`, heads, rows.map((r, i) => [i + 1, r.action, r.field, r.from || "-", r.to || "-", r.user, r.position, r.time]))} />
            </div>
            <div className="overflow-auto">
              <table className="w-full min-w-[960px] border-collapse text-[12px]">
                <thead>
                  <tr className="bg-[#fafafa] text-left text-gray-600">
                    {heads.map((h) => <th key={h} className="whitespace-nowrap border-b border-r px-3 py-2 font-medium"><A>{h}</A></th>)}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i} className="border-b hover:bg-[#fef9f9]">
                      <td className={`${td} text-center`}>{i + 1}</td>
                      <td className={td}><span className={`rounded border px-1.5 py-0.5 text-[11px] ${ACTION_STYLE[r.action]}`}>{r.action}</span></td>
                      <td className={td}>{r.field}</td>
                      <td className={`${td} text-gray-500`}>{r.from || "—"}</td>
                      <td className={`${td} text-gray-800`}>{r.to || "—"}</td>
                      <td className={td}>{r.user}</td>
                      <td className={`${td} text-gray-500`}>{r.position}</td>
                      <td className={td}>{r.time}</td>
                    </tr>
                  ))}
                  {rows.length === 0 && <tr><td colSpan={heads.length} className="py-12 text-center text-gray-400">暂无日志</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="px-4 py-2.5 text-right text-[12px] text-gray-500">共 {rows.length} 条</div>
          </div>
        </div>
      </div>
    </div>
    </SubAnn>
  );
}
