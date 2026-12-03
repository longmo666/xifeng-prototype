import React, { useEffect, useRef, useState } from "react";
import { X, Check, Search, ChevronDown } from "lucide-react";
import { A, SubAnn } from "./WebFilterBar";
import { DEALERS } from "./shared";

// ==================== Web 端统一新增/编辑表单 ====================
// 规范：新增/编辑一律使用右侧宽抽屉 + 三列表单，底部「提交 / 关闭」；
// 组织、主体、产品、经销商等主数据字段一律使用 <PickField> 弹窗选择，不使用下拉框。

export const formCtl =
  "h-10 w-full rounded border border-gray-300 bg-white px-3 text-[13px] text-gray-800 outline-none placeholder:text-gray-400 focus:border-[#9c1f1f] disabled:bg-[#f5f6f8] disabled:text-gray-400";

export function FormDrawer({ title, onClose, onSubmit, error, children }: {
  title: string; onClose: () => void; onSubmit: () => void; error?: string; children: React.ReactNode;
}) {
  return (
    <SubAnn name={title}>
      <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={onClose}>
        <div className="flex h-full w-[1200px] max-w-[92vw] flex-col bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between border-b px-6 py-4">
            <div className="text-[18px] font-semibold text-gray-900">{title}</div>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-700"><X size={18} /></button>
          </div>
          <div className="flex-1 overflow-auto px-6 py-7">
            <div className="grid grid-cols-3 gap-x-8 gap-y-6">{children}</div>
          </div>
          <div className="flex items-center justify-end gap-3 border-t px-6 py-4">
            {error && <div className="mr-auto rounded bg-red-50 px-3 py-1.5 text-[12px] text-red-600">{error}</div>}
            <button onClick={onSubmit} className="flex h-10 items-center gap-1.5 rounded bg-[#b5302a] px-6 text-[14px] text-white hover:bg-[#9c1f1f]"><Check size={15} />提交</button>
            <button onClick={onClose} className="flex h-10 items-center gap-1.5 rounded bg-[#f47a72] px-6 text-[14px] text-white hover:bg-[#ee645b]"><X size={15} />关闭</button>
          </div>
        </div>
      </div>
    </SubAnn>
  );
}

export function FormField({ label, req, span = 1, children }: { label: string; req?: boolean; span?: 1 | 2 | 3; children: React.ReactNode }) {
  const cls = span === 3 ? "col-span-3" : span === 2 ? "col-span-2" : "";
  return (
    <div className={`flex items-start gap-3 ${cls}`}>
      <span className="w-[110px] shrink-0 pt-2.5 text-right text-[13px] text-gray-700">{req && <span className="mr-1 text-red-500">*</span>}<A>{label}</A></span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function FormSection({ title }: { title: string }) {
  return <div className="col-span-3 -mb-1 mt-2 text-[16px] font-semibold text-gray-800"><A>{title}</A></div>;
}

export function Radios<T extends string>({ value, options, onChange }: { value: T; options: readonly T[]; onChange: (v: T) => void }) {
  return (
    <div className="flex h-10 items-center gap-8">
      {options.map((o) => (
        <label key={o} className={`flex cursor-pointer items-center gap-2 text-[14px] ${value === o ? "text-[#b5302a]" : "text-gray-700"}`}>
          <input type="radio" className="h-4 w-4 accent-[#b5302a]" checked={value === o} onChange={() => onChange(o)} />{o}
        </label>
      ))}
    </div>
  );
}

// ---------- 主数据（弹窗选择数据源） ----------
export type PickRow = { code: string; name: string } & Record<string, string>;
export type PickSource = { title: string; rows: PickRow[]; cols: [string, string][] };

export const MD_ORGS: PickRow[] = [
  { code: "ORG1001", name: "西安营销中心", parent: "陕西西凤酒营销管理有限公司" },
  { code: "ORG1002", name: "关中大区", parent: "西安营销中心" },
  { code: "ORG1003", name: "陕北大区", parent: "西安营销中心" },
  { code: "ORG1004", name: "陕南大区", parent: "西安营销中心" },
  { code: "ORG2001", name: "省外事业部", parent: "陕西西凤酒营销管理有限公司" },
  { code: "ORG2002", name: "华北大区", parent: "省外事业部" },
  { code: "ORG2003", name: "华东大区", parent: "省外事业部" },
];
export const MD_SUBJECTS: PickRow[] = [
  { code: "CO001", name: "陕西西凤酒股份有限公司", credit: "91610300221700125X" },
  { code: "CO002", name: "西凤酒营销管理有限公司", credit: "91610100MA6U3K8L2Q" },
  { code: "CO003", name: "陕西凤翔酒业有限公司", credit: "91610322MA6XA2D07R" },
];
export const MD_DEALERS: PickRow[] = [
  ...DEALERS.map((d, i) => ({ code: d.code, name: d.name, parent: MD_ORGS[1 + (i % 3)].name })),
  { code: "D006", name: "西安盛达商贸有限公司", parent: "关中大区" },
  { code: "D007", name: "榆林丰收商贸有限公司", parent: "陕北大区" },
  { code: "D008", name: "北京凤鸣酒业有限公司", parent: "华北大区" },
];
export const MD_PRODUCTS: PickRow[] = [
  { code: "352010410091071", name: "52度红西凤酒（公元壹玖伍贰）", series: "红西凤系列", spec: "500mL×4盒", unit: "箱", kind: "正品" },
  { code: "352010410091072", name: "45度红西凤酒（1952）", series: "红西凤系列", spec: "500mL×4盒", unit: "箱", kind: "正品" },
  { code: "352010410091078", name: "52度红西凤酒（1978）", series: "红西凤系列", spec: "500mL×6盒", unit: "箱", kind: "正品" },
  { code: "352010410091080", name: "45度红西凤酒（标版）", series: "红西凤系列", spec: "500mL×6盒", unit: "箱", kind: "正品" },
  { code: "XF1964-500", name: "西凤酒 1964 珍藏版", series: "1964系列", spec: "500ml×6", unit: "瓶", kind: "正品" },
  { code: "XFQC-52", name: "西凤酒 七彩凤 52度", series: "七彩凤系列", spec: "500ml×6", unit: "瓶", kind: "正品" },
  { code: "XFHX-45", name: "西凤酒 红西凤 45度", series: "红西凤系列", spec: "500ml×6", unit: "瓶", kind: "正品" },
  { code: "XFHS-20", name: "西凤酒 华山论剑 20年", series: "华山论剑系列", spec: "500ml×4", unit: "箱", kind: "正品" },
  { code: "XFGH-52", name: "西凤酒 国花瓷 52度", series: "国花瓷系列", spec: "500ml×6", unit: "瓶", kind: "正品" },
  { code: "XF375-6", name: "西凤酒 375 6年", series: "375系列", spec: "375ml×6", unit: "箱", kind: "正品" },
  { code: "PJ-XFHX-125", name: "西凤酒 红西凤 品鉴装 125ml", series: "红西凤系列", spec: "125ml×24", unit: "瓶", kind: "品鉴酒" },
  { code: "PJ-XF1964-100", name: "西凤酒 1964 品鉴装 100ml", series: "1964系列", spec: "100ml×24", unit: "瓶", kind: "品鉴酒" },
  { code: "PJ-XFQC-125", name: "西凤酒 七彩凤 品鉴装 125ml", series: "七彩凤系列", spec: "125ml×24", unit: "瓶", kind: "品鉴酒" },
  { code: "PJ-XFHS-100", name: "西凤酒 华山论剑 品鉴装 100ml", series: "华山论剑系列", spec: "100ml×24", unit: "瓶", kind: "品鉴酒" },
  { code: "PJ-XFGH-125", name: "西凤酒 国花瓷 品鉴装 125ml", series: "国花瓷系列", spec: "125ml×24", unit: "瓶", kind: "品鉴酒" },
];

export const SRC_ORG: PickSource = { title: "组织", rows: MD_ORGS, cols: [["code", "组织编码"], ["name", "组织名称"], ["parent", "上级组织"]] };
export const SRC_SUBJECT: PickSource = { title: "主体", rows: MD_SUBJECTS, cols: [["code", "主体编码"], ["name", "主体名称"], ["credit", "统一社会信用代码"]] };
export const SRC_DEALER: PickSource = { title: "经销商", rows: MD_DEALERS, cols: [["code", "经销商编码"], ["name", "经销商名称"], ["parent", "所属组织"]] };
export const srcProduct = (title = "产品", filter?: (r: PickRow) => boolean): PickSource => ({
  title,
  rows: filter ? MD_PRODUCTS.filter(filter) : MD_PRODUCTS,
  cols: [["code", "产品编码"], ["name", "产品名称"], ["series", "产品系列"], ["spec", "规格"], ["unit", "单位"]],
});

export const MD_SERIES: PickRow[] = Array.from(new Set(MD_PRODUCTS.map((p) => p.series))).map((name, i) => ({
  code: `SR${String(i + 1).padStart(3, "0")}`, name, brand: "西凤酒", count: String(MD_PRODUCTS.filter((p) => p.series === name).length),
}));
export const MD_BUDGETS: PickRow[] = [
  { code: "YS6601", name: "终端开瓶奖励费用", parent: "渠道费用", year: "2025" },
  { code: "YS6602", name: "终端进货奖励费用", parent: "渠道费用", year: "2025" },
  { code: "YS6603", name: "终端陈列费用", parent: "终端建设费用", year: "2025" },
  { code: "YS6604", name: "品鉴推广费用", parent: "市场推广费用", year: "2025" },
  { code: "YS6605", name: "宴席推广费用", parent: "市场推广费用", year: "2025" },
  { code: "YS6606", name: "消费者扫码红包费用", parent: "数字化营销费用", year: "2025" },
];
export const SRC_SERIES: PickSource = { title: "系列", rows: MD_SERIES, cols: [["code", "系列编码"], ["name", "系列名称"], ["brand", "品牌"], ["count", "产品数"]] };
export const SRC_BUDGET: PickSource = { title: "预算科目", rows: MD_BUDGETS, cols: [["code", "科目编码"], ["name", "科目名称"], ["parent", "上级科目"], ["year", "预算年度"]] };

// ---------- 弹窗选择字段 ----------
export function PickField({ source, value, onPick, onClear, placeholder, compact }: {
  source: PickSource; value: string; onPick: (r: PickRow) => void; onClear?: () => void; placeholder?: string; compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const cur = source.rows.find((r) => r.name === value || r.code === value);
  return (
    <>
      <div className="relative">
        <input readOnly title={value} className={`${formCtl} cursor-pointer pr-8 ${compact ? "!h-8 !px-2 !pr-7 !text-[12px]" : ""}`} value={value} placeholder={placeholder || `请选择${source.title}`} onClick={() => setOpen(true)} />
        {value && onClear
          ? <button onClick={onClear} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"><X size={14} /></button>
          : <Search size={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400" />}
      </div>
      {open && <PickerModal source={source} value={cur?.code || ""} onClose={() => setOpen(false)} onPick={(r) => { onPick(r); setOpen(false); }} />}
    </>
  );
}

export function PickerModal({ source, value, onClose, onPick }: { source: PickSource; value: string; onClose: () => void; onPick: (r: PickRow) => void }) {
  const [kw, setKw] = useState("");
  const [cur, setCur] = useState(value);
  const list = source.rows.filter((r) => !kw || source.cols.some(([k]) => (r[k] || "").includes(kw)));
  const picked = source.rows.find((r) => r.code === cur);
  const th = "whitespace-nowrap border-b px-3 py-2 text-left font-medium";
  return (
    <SubAnn name={`选择${source.title}`}>
      <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-6" onClick={onClose}>
        <div className="flex max-h-[80vh] w-[760px] max-w-full flex-col rounded bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between border-b px-5 py-3.5">
            <div className="text-[15px] font-semibold text-gray-900">选择{source.title}</div>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-700"><X size={18} /></button>
          </div>
          <div className="px-5 pt-4">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input autoFocus className="h-9 w-full rounded border border-gray-300 pl-8 pr-3 text-[13px] outline-none focus:border-[#9c1f1f]" placeholder={`搜索${source.cols.map((c) => c[1]).join(" / ")}`} value={kw} onChange={(e) => setKw(e.target.value)} />
            </div>
          </div>
          <div className="mx-5 mt-3 flex-1 overflow-auto rounded border">
            <table className="w-full border-collapse text-[12px]">
              <thead className="sticky top-0 bg-[#fafafa] text-gray-600">
                <tr>
                  <th className="w-10 border-b px-3 py-2" />
                  {source.cols.map(([k, l]) => <th key={k} className={th}><A>{l}</A></th>)}
                </tr>
              </thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.code} onClick={() => setCur(r.code)} onDoubleClick={() => onPick(r)} className={`cursor-pointer border-b last:border-b-0 ${cur === r.code ? "bg-[#fdf5f5]" : "hover:bg-gray-50"}`}>
                    <td className="px-3 py-2 text-center"><input type="radio" className="accent-[#9c1f1f]" checked={cur === r.code} onChange={() => setCur(r.code)} /></td>
                    {source.cols.map(([k]) => <td key={k} className={`whitespace-nowrap px-3 py-2 ${k === "code" ? "font-mono text-[11px] text-gray-500" : k === "name" ? "text-gray-800" : "text-gray-500"}`}>{r[k]}</td>)}
                  </tr>
                ))}
                {list.length === 0 && <tr><td colSpan={source.cols.length + 1} className="py-10 text-center text-gray-400">未找到匹配的{source.title}</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between px-5 py-3">
            <span className="text-[12px] text-gray-500">{picked ? <>已选：<span className="text-gray-800">{picked.name}</span></> : `请选择一个${source.title}，双击可直接确定`}</span>
            <div className="flex gap-2">
              <button onClick={onClose} className="h-8 rounded border border-gray-300 bg-white px-4 text-[13px] hover:bg-gray-50">取消</button>
              <button disabled={!picked} onClick={() => picked && onPick(picked)} className="h-8 rounded bg-[#9c1f1f] px-4 text-[13px] text-white hover:bg-[#811919] disabled:opacity-40">确定</button>
            </div>
          </div>
        </div>
      </div>
    </SubAnn>
  );
}

// ---------- 多选：已选值以标签展示 ----------
function Tags({ values, onRemove, placeholder, compact, onClick, icon }: {
  values: string[]; onRemove: (v: string) => void; placeholder: string; compact?: boolean; onClick: () => void; icon: React.ReactNode;
}) {
  return (
    <div onClick={onClick} title={values.join("、")} className={`relative flex w-full cursor-pointer flex-wrap items-center gap-1 rounded border border-gray-300 bg-white pr-7 hover:border-gray-400 ${compact ? "min-h-8 px-1.5 py-1 text-[12px]" : "min-h-10 px-2 py-1.5 text-[13px]"}`}>
      {values.length === 0 && <span className="px-0.5 text-gray-400">{placeholder}</span>}
      {values.map((v) => (
        <span key={v} className="inline-flex max-w-full items-center gap-0.5 rounded bg-[#fdf0ef] px-1.5 py-0.5 text-[11px] leading-4 text-[#b5302a]">
          <span className="truncate">{v}</span>
          <button onClick={(e) => { e.stopPropagation(); onRemove(v); }} className="shrink-0 text-[#b5302a]/60 hover:text-[#b5302a]"><X size={11} /></button>
        </span>
      ))}
      <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-gray-400">{icon}</span>
    </div>
  );
}

// 枚举多选下拉（复选框）
export function MultiSelect({ options, value, onChange, placeholder = "请选择", compact }: {
  options: string[]; value: string[]; onChange: (v: string[]) => void; placeholder?: string; compact?: boolean;
}) {
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const open = !!pos;
  const ref = useRef<HTMLDivElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  // 浮层使用 fixed 定位，避免在可滚动表格内被裁切；外部点击或滚动时关闭
  const openAt = () => { const r = ref.current!.getBoundingClientRect(); setPos({ top: r.bottom + 4, left: r.left, width: r.width }); };
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { const t = e.target as Node; if (!ref.current?.contains(t) && !pop.current?.contains(t)) setPos(null); };
    const sc = (e: Event) => { if (!pop.current?.contains(e.target as Node)) setPos(null); };
    document.addEventListener("mousedown", h);
    window.addEventListener("scroll", sc, true);
    return () => { document.removeEventListener("mousedown", h); window.removeEventListener("scroll", sc, true); };
  }, [open]);
  const toggle = (o: string) => onChange(value.includes(o) ? value.filter((x) => x !== o) : options.filter((x) => x === o || value.includes(x)));
  const all = options.length > 0 && options.every((o) => value.includes(o));
  return (
    <div ref={ref} className="relative">
      <Tags values={value} compact={compact} placeholder={placeholder} onClick={() => (open ? setPos(null) : openAt())} onRemove={(v) => onChange(value.filter((x) => x !== v))} icon={<ChevronDown size={14} />} />
      {pos && (
        <div ref={pop} style={{ top: pos.top, left: pos.left, width: Math.max(pos.width, 180) }} className="fixed z-[80] max-h-[280px] overflow-auto rounded border bg-white py-1 text-[12px] shadow-lg">
          <label className="flex cursor-pointer items-center gap-2 border-b px-3 py-1.5 text-gray-500 hover:bg-gray-50">
            <input type="checkbox" className="accent-[#9c1f1f]" checked={all} onChange={() => onChange(all ? [] : [...options])} />全选
          </label>
          {options.map((o) => (
            <label key={o} className={`flex cursor-pointer items-center gap-2 px-3 py-1.5 hover:bg-gray-50 ${value.includes(o) ? "text-[#9c1f1f]" : "text-gray-700"}`}>
              <input type="checkbox" className="accent-[#9c1f1f]" checked={value.includes(o)} onChange={() => toggle(o)} />{o}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

// 主数据弹窗多选
export function PickMultiField({ source, value, onChange, placeholder, compact }: {
  source: PickSource; value: string[]; onChange: (names: string[]) => void; placeholder?: string; compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Tags values={value} compact={compact} placeholder={placeholder || `请选择${source.title}`} onClick={() => setOpen(true)} onRemove={(v) => onChange(value.filter((x) => x !== v))} icon={<Search size={13} />} />
      {open && <PickerMultiModal source={source} value={value} onClose={() => setOpen(false)} onConfirm={(v) => { onChange(v); setOpen(false); }} />}
    </>
  );
}

export function PickerMultiModal({ source, value, onClose, onConfirm }: { source: PickSource; value: string[]; onClose: () => void; onConfirm: (names: string[]) => void }) {
  const [kw, setKw] = useState("");
  const [cur, setCur] = useState<string[]>(value);
  const list = source.rows.filter((r) => !kw || source.cols.some(([k]) => (r[k] || "").includes(kw)));
  const allIn = list.length > 0 && list.every((r) => cur.includes(r.name));
  const toggle = (n: string) => setCur((c) => (c.includes(n) ? c.filter((x) => x !== n) : [...c, n]));
  const toggleAll = () => setCur((c) => (allIn ? c.filter((n) => !list.some((r) => r.name === n)) : [...c, ...list.map((r) => r.name).filter((n) => !c.includes(n))]));
  const th = "whitespace-nowrap border-b px-3 py-2 text-left font-medium";
  return (
    <SubAnn name={`选择${source.title}`}>
      <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-6" onClick={onClose}>
        <div className="flex max-h-[80vh] w-[760px] max-w-full flex-col rounded bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between border-b px-5 py-3.5">
            <div className="text-[15px] font-semibold text-gray-900">选择{source.title}<span className="ml-2 text-[12px] font-normal text-gray-400">可多选</span></div>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-700"><X size={18} /></button>
          </div>
          <div className="px-5 pt-4">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input autoFocus className="h-9 w-full rounded border border-gray-300 pl-8 pr-3 text-[13px] outline-none focus:border-[#9c1f1f]" placeholder={`搜索${source.cols.map((c) => c[1]).join(" / ")}`} value={kw} onChange={(e) => setKw(e.target.value)} />
            </div>
          </div>
          <div className="mx-5 mt-3 flex-1 overflow-auto rounded border">
            <table className="w-full border-collapse text-[12px]">
              <thead className="sticky top-0 bg-[#fafafa] text-gray-600">
                <tr>
                  <th className="w-10 border-b px-3 py-2 text-center"><input type="checkbox" className="accent-[#9c1f1f]" checked={allIn} onChange={toggleAll} /></th>
                  {source.cols.map(([k, l]) => <th key={k} className={th}><A>{l}</A></th>)}
                </tr>
              </thead>
              <tbody>
                {list.map((r) => {
                  const on = cur.includes(r.name);
                  return (
                    <tr key={r.code} onClick={() => toggle(r.name)} className={`cursor-pointer border-b last:border-b-0 ${on ? "bg-[#fdf5f5]" : "hover:bg-gray-50"}`}>
                      <td className="px-3 py-2 text-center"><input type="checkbox" className="accent-[#9c1f1f]" checked={on} onChange={() => toggle(r.name)} onClick={(e) => e.stopPropagation()} /></td>
                      {source.cols.map(([k]) => <td key={k} className={`whitespace-nowrap px-3 py-2 ${k === "code" ? "font-mono text-[11px] text-gray-500" : k === "name" ? "text-gray-800" : "text-gray-500"}`}>{r[k]}</td>)}
                    </tr>
                  );
                })}
                {list.length === 0 && <tr><td colSpan={source.cols.length + 1} className="py-10 text-center text-gray-400">未找到匹配的{source.title}</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between px-5 py-3">
            <span className="text-[12px] text-gray-500">已选 <span className="text-[#9c1f1f]">{cur.length}</span> 个{cur.length > 0 && <button onClick={() => setCur([])} className="ml-2 text-gray-400 hover:text-gray-600 hover:underline">清空</button>}</span>
            <div className="flex gap-2">
              <button onClick={onClose} className="h-8 rounded border border-gray-300 bg-white px-4 text-[13px] hover:bg-gray-50">取消</button>
              <button onClick={() => onConfirm(source.rows.map((r) => r.name).filter((n) => cur.includes(n)))} className="h-8 rounded bg-[#9c1f1f] px-4 text-[13px] text-white hover:bg-[#811919]">确定</button>
            </div>
          </div>
        </div>
      </div>
    </SubAnn>
  );
}
