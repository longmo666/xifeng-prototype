import React, { createContext, useContext } from "react";
import { Search, RotateCcw, Plus, Download } from "lucide-react";
import { AnnotationContext, AnnotationBadge, AddAnnotationButton } from "./shared";

// 批注：页面用 <AnnPage value="页面名"> 包裹，字段名用 <A>字段</A> 输出，批注模式下自动出现「+批注」
export const AnnPage = createContext("");
export function A({ children }: { children: string }) {
  const page = useContext(AnnPage);
  const { annotationMode, annotations, addAnnotation } = useContext(AnnotationContext);
  if (!page) return <>{children}</>;
  const notes = annotations.filter((i) => i.page === page && i.target === children && i.content.trim());
  return (
    <>
      {children}
      {notes.map((n) => <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>)}
      {annotationMode && <AddAnnotationButton onClick={() => addAnnotation(page, children)} />}
    </>
  );
}
// 只展示取值、没有字段名的位置（如卡片里的电话/地址）：批注模式或已有批注时才显示字段名
export function AnnTag({ name }: { name: string }) {
  const page = useContext(AnnPage);
  const { annotationMode, annotations } = useContext(AnnotationContext);
  if (!page || (!annotationMode && !annotations.some((i) => i.page === page && i.target === name && i.content.trim()))) return null;
  return <span className="ml-1 inline-flex items-center whitespace-nowrap text-[10px] text-amber-700">[<A>{name}</A>]</span>;
}

// 子页面（弹窗/抽屉）批注归属「主页面 / 子页面」
export function SubAnn({ name, children }: { name: string; children: React.ReactNode }) {
  const page = useContext(AnnPage);
  return <AnnPage.Provider value={page ? `${page} / ${name}` : ""}>{children}</AnnPage.Provider>;
}

// Web 端统一搜索区：每个字段独立一项，文本类为输入框，状态类为下拉框
// range: 日期区间，取值写入 `${key}_s` / `${key}_e`
export type FilterField = { key: string; label: string; options?: string[]; range?: boolean };

export function FilterBar({ fields, value, onChange, onSearch, onReset, labelClassName = "w-[84px]" }: {
  fields: FilterField[];
  value: Record<string, string>;
  onChange: (v: Record<string, string>) => void;
  onSearch: () => void;
  onReset: () => void;
  labelClassName?: string;
}) {
  const ctl = "h-8 min-w-0 w-full rounded border border-gray-300 bg-white px-2 text-[12px] outline-none focus:border-[#9c1f1f]";
  return (
    <div className="mb-3 rounded bg-white px-4 py-3">
      <div className="grid grid-cols-4 gap-x-6 gap-y-3">
        {fields.map((f) => (
          <label key={f.key} className={`flex items-center gap-2 ${f.range ? "col-span-2" : ""}`}>
            <span className={`${labelClassName} shrink-0 whitespace-nowrap text-right text-[12px] text-gray-600`}><A>{f.label}</A></span>
            {f.range ? (
              <span className="flex w-full items-center gap-1">
                <input type="date" className={ctl} value={value[f.key + "_s"] || ""} onChange={(e) => onChange({ ...value, [f.key + "_s"]: e.target.value })} />
                <span className="text-[12px] text-gray-400">至</span>
                <input type="date" className={ctl} value={value[f.key + "_e"] || ""} onChange={(e) => onChange({ ...value, [f.key + "_e"]: e.target.value })} />
              </span>
            ) : f.options ? (
              <select className={ctl} value={value[f.key] || ""} onChange={(e) => onChange({ ...value, [f.key]: e.target.value })}>
                <option value="">全部</option>
                {f.options.map((o) => <option key={o}>{o}</option>)}
              </select>
            ) : (
              <input
                className={ctl}
                value={value[f.key] || ""}
                placeholder={`请输入${f.label}`}
                onChange={(e) => onChange({ ...value, [f.key]: e.target.value })}
                onKeyDown={(e) => e.key === "Enter" && onSearch()}
              />
            )}
          </label>
        ))}
        <div className="col-span-full flex justify-end gap-2">
          <button onClick={onSearch} className="flex h-8 items-center gap-1 rounded bg-[#9c1f1f] px-4 text-[12px] text-white hover:bg-[#811919]"><Search size={12} />查询</button>
          <button onClick={onReset} className="flex h-8 items-center gap-1 rounded border border-gray-300 bg-white px-4 text-[12px] text-gray-800 hover:bg-gray-50"><RotateCcw size={12} />重置</button>
        </div>
      </div>
    </div>
  );
}

const toolBtn = "flex h-8 items-center gap-1 rounded border border-gray-300 bg-white px-3 text-[12px] text-gray-900 hover:bg-gray-50";
export const AddButton = ({ onClick }: { onClick: () => void }) => <button onClick={onClick} className={toolBtn}><Plus size={13} />新增</button>;
export const ExportButton = ({ onClick }: { onClick: () => void }) => <button onClick={onClick} className={toolBtn}><Download size={13} />导出</button>;

export function exportCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const csv = "﻿" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

// 字段包含匹配：空条件视为不过滤
export const match = (q: Record<string, string>, get: Record<string, string>) =>
  Object.entries(q).every(([k, v]) => !v || /_[se]$/.test(k) || (get[k] ?? "").includes(v));

// 日期区间匹配：v 为 "YYYY-MM-DD HH:mm"，未设置区间视为不过滤；设置了区间但值为空则不匹配
export const inRange = (q: Record<string, string>, key: string, v: string) => {
  const s = q[key + "_s"], e = q[key + "_e"];
  if (!s && !e) return true;
  const d = v.slice(0, 10);
  return !!d && (!s || d >= s) && (!e || d <= e);
};
