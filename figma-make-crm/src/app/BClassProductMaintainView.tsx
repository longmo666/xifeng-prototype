import React, { useState, useContext, useMemo } from "react";
import {
  AnnotationContext,
  AnnotationBadge,
  AddAnnotationButton,
  IconX,
  IconSearch,
  IconReset,
  IconDownload,
} from "./shared";

// ==================== B类免费订单产品维护 ====================

const PAGE = "B类免费订单产品维护";

interface ProductItem {
  code: string;
  name: string;
  spec: string;
}

// 可选产品池（新增弹窗中展示）
const PRODUCT_POOL: ProductItem[] = [
  { code: "352010410073091", name: "52度红西凤酒", spec: "500mL×4盒" },
  { code: "352010410073092", name: "55度西凤酒经典", spec: "500mL×6瓶" },
  { code: "352010410073093", name: "45度西凤酒绿瓶", spec: "500mL×12瓶" },
  { code: "352010410073094", name: "52度西凤1952标准版", spec: "500mL×6瓶" },
  { code: "352010410073095", name: "50度西凤华山论剑", spec: "500mL×4瓶" },
  { code: "352010410073096", name: "52度西凤375", spec: "375mL×6瓶" },
  { code: "352010410073097", name: "45度西凤陈酿", spec: "500mL×6瓶" },
  { code: "352010410073098", name: "52度西凤国典凤香", spec: "500mL×2瓶" },
  { code: "352010410073099", name: "46度西凤6年", spec: "500mL×6瓶" },
  { code: "352010410073100", name: "52度西凤15年", spec: "500mL×6瓶" },
  { code: "352010410073101", name: "52度西凤铁盒", spec: "500mL×6瓶" },
  { code: "352010410073102", name: "55度西凤高脖", spec: "500mL×12瓶" },
];

interface MaintainRecord extends ProductItem {
  id: string;
  creator: string;
  creatorPosition: string;
  createdAt: string;
  status: "启用" | "禁用";
}

const CREATORS = [
  { name: "李铭华", position: "业务经理" },
  { name: "付康康", position: "业务专员" },
  { name: "师杏伟", position: "区域主管" },
];

const INITIAL_RECORDS: MaintainRecord[] = PRODUCT_POOL.slice(0, 5).map((p, i) => {
  const c = CREATORS[i % CREATORS.length];
  return {
    ...p,
    id: p.code,
    creator: c.name,
    creatorPosition: c.position,
    createdAt: `2026-0${(i % 9) + 1}-${String((i % 27) + 1).padStart(2, "0")} 1${i % 9}:2${i % 6}`,
    status: i % 4 === 3 ? "禁用" : "启用",
  };
});

// ---------- 选择产品弹窗 ----------
function ProductPickModal({
  existingCodes,
  onConfirm,
  onClose,
}: {
  existingCodes: Set<string>;
  onConfirm: (items: ProductItem[]) => void;
  onClose: () => void;
}) {
  const [searchCode, setSearchCode] = useState("");
  const [searchName, setSearchName] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());

  const candidates = useMemo(
    () =>
      PRODUCT_POOL.filter((p) => {
        if (existingCodes.has(p.code)) return false;
        if (searchCode && !p.code.includes(searchCode)) return false;
        if (searchName && !p.name.includes(searchName)) return false;
        return true;
      }),
    [existingCodes, searchCode, searchName]
  );

  const allChecked = candidates.length > 0 && candidates.every((p) => picked.has(p.code));
  const toggleAll = () => {
    if (allChecked) setPicked(new Set());
    else setPicked(new Set(candidates.map((p) => p.code)));
  };
  const toggleOne = (code: string) => {
    setPicked((prev) => {
      const next = new Set(prev);
      next.has(code) ? next.delete(code) : next.add(code);
      return next;
    });
  };

  const confirm = () => {
    onConfirm(PRODUCT_POOL.filter((p) => picked.has(p.code)));
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/30 flex items-start justify-center overflow-auto py-10">
      <div className="bg-white rounded-lg shadow-xl w-[640px] max-w-[95vw] flex flex-col max-h-[80vh]">
        <div className="flex items-center justify-between px-5 py-3 border-b shrink-0">
          <div className="text-[15px] font-medium text-gray-800">选择产品</div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><IconX size={18} /></button>
        </div>

        {/* 搜索 */}
        <div className="px-5 py-3 border-b shrink-0 flex items-center gap-2">
          <div className="flex items-center gap-1.5 border border-gray-300 rounded bg-white px-2 py-1.5">
            <IconSearch size={13} className="text-gray-400" />
            <input value={searchCode} onChange={(e) => setSearchCode(e.target.value)} placeholder="产品编码" className="text-[12px] outline-none w-32" />
          </div>
          <div className="flex items-center gap-1.5 border border-gray-300 rounded bg-white px-2 py-1.5">
            <IconSearch size={13} className="text-gray-400" />
            <input value={searchName} onChange={(e) => setSearchName(e.target.value)} placeholder="产品名称" className="text-[12px] outline-none w-40" />
          </div>
          <button onClick={() => { setSearchCode(""); setSearchName(""); }} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50">
            <IconReset size={12} /> 重置
          </button>
        </div>

        {/* 列表 */}
        <div className="flex-1 overflow-auto">
          <table className="w-full text-[12px] border-collapse">
            <thead className="sticky top-0 z-10">
              <tr>
                <th className="border-b border-r px-3 py-2 bg-[#fafafa] w-10 text-center">
                  <input type="checkbox" checked={allChecked} onChange={toggleAll} />
                </th>
                <th className="border-b border-r px-3 py-2 text-left font-medium text-gray-600 bg-[#fafafa]">产品编码</th>
                <th className="border-b px-3 py-2 text-left font-medium text-gray-600 bg-[#fafafa]">产品名称</th>
              </tr>
            </thead>
            <tbody>
              {candidates.map((p) => (
                <tr key={p.code} className="border-b hover:bg-[#fef9f9] cursor-pointer" onClick={() => toggleOne(p.code)}>
                  <td className="border-r px-3 py-2 text-center">
                    <input type="checkbox" checked={picked.has(p.code)} onChange={() => toggleOne(p.code)} onClick={(e) => e.stopPropagation()} />
                  </td>
                  <td className="border-r px-3 py-2 text-[#9c1f1f]">{p.code}</td>
                  <td className="px-3 py-2">{p.name}</td>
                </tr>
              ))}
              {candidates.length === 0 && (
                <tr><td colSpan={3} className="px-3 py-10 text-center text-gray-400">暂无可选产品</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-end gap-3 px-5 py-3 border-t shrink-0">
          <span className="mr-auto text-[12px] text-gray-500">已选 {picked.size} 项</span>
          <button onClick={onClose} className="px-5 py-1.5 text-[12px] border border-gray-300 rounded hover:bg-gray-50">取消</button>
          <button onClick={confirm} disabled={picked.size === 0} className="px-5 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919] disabled:opacity-40 disabled:cursor-not-allowed">确定</button>
        </div>
      </div>
    </div>
  );
}

function ExportModal({ onClose }: { onClose: () => void }) {
  const [progress, setProgress] = useState(0);
  React.useEffect(() => {
    const t = setInterval(() => setProgress((p) => (p >= 100 ? 100 : p + 20)), 240);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-xl w-[380px] p-5">
        <div className="text-[14px] font-medium text-gray-800 mb-4">导出 B类免费订单产品维护</div>
        <div className="h-2 bg-gray-100 rounded overflow-hidden">
          <div className="h-full bg-[#9c1f1f] transition-all" style={{ width: `${progress}%` }} />
        </div>
        <div className="text-[12px] text-gray-500 mt-2">{progress >= 100 ? "导出完成" : `导出中… ${progress}%`}</div>
        <div className="flex justify-end mt-4">
          <button onClick={onClose} className="px-4 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">关闭</button>
        </div>
      </div>
    </div>
  );
}

export function BClassProductMaintainView() {
  const { annotationMode, annotations, addAnnotation } = useContext(AnnotationContext);
  const [records, setRecords] = useState<MaintainRecord[]>(INITIAL_RECORDS);
  const [searchCode, setSearchCode] = useState("");
  const [searchName, setSearchName] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [showPick, setShowPick] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [toast, setToast] = useState("");

  const flash = (msg: string) => { setToast(msg); setTimeout(() => setToast(""), 1800); };

  const filtered = useMemo(
    () =>
      records.filter((r) => {
        if (searchCode && !r.code.includes(searchCode)) return false;
        if (searchName && !r.name.includes(searchName)) return false;
        return true;
      }),
    [records, searchCode, searchName]
  );

  const allChecked = filtered.length > 0 && filtered.every((r) => selected.has(r.id));
  const toggleAll = () => {
    if (allChecked) setSelected(new Set());
    else setSelected(new Set(filtered.map((r) => r.id)));
  };
  const toggleOne = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const setStatus = (status: "启用" | "禁用") => {
    if (selected.size === 0) { flash("请先勾选要操作的产品"); return; }
    setRecords((rows) => rows.map((r) => (selected.has(r.id) ? { ...r, status } : r)));
    flash(`已${status} ${selected.size} 项`);
    setSelected(new Set());
  };

  const addProducts = (items: ProductItem[]) => {
    const now = new Date();
    const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const rows: MaintainRecord[] = items.map((p) => ({
      ...p,
      id: p.code,
      creator: "admin",
      creatorPosition: "系统管理员",
      createdAt: stamp,
      status: "启用",
    }));
    setRecords((prev) => [...rows, ...prev]);
    flash(`已新增 ${rows.length} 个产品`);
  };

  const statusNotes = annotations.filter((a) => a.page === PAGE && a.target === "状态" && a.content.trim());

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#f0f2f5]">
      {/* 页头 */}
      <div className="bg-white border-b px-4 py-3 shrink-0">
        <div className="text-[14px] font-medium text-gray-800">B类免费订单产品维护</div>
        <div className="text-[12px] text-gray-500 mt-0.5">订单管理 / B类免费订单产品维护</div>
      </div>

      {/* 筛选栏 */}
      <div className="bg-white border-b px-4 py-3 shrink-0 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 border border-gray-300 rounded bg-white px-2 py-1.5">
          <IconSearch size={13} className="text-gray-400" />
          <input value={searchCode} onChange={(e) => setSearchCode(e.target.value)} placeholder="请输入产品编码" className="text-[12px] outline-none w-40" />
        </div>
        <div className="flex items-center gap-1.5 border border-gray-300 rounded bg-white px-2 py-1.5">
          <IconSearch size={13} className="text-gray-400" />
          <input value={searchName} onChange={(e) => setSearchName(e.target.value)} placeholder="请输入产品名称" className="text-[12px] outline-none w-44" />
        </div>
        <button className="bg-[#9c1f1f] text-white px-4 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-[#811919]">
          <IconSearch size={12} /> 查询
        </button>
        <button onClick={() => { setSearchCode(""); setSearchName(""); }} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50">
          <IconReset size={12} /> 重置
        </button>
      </div>

      {/* 操作按钮 */}
      <div className="bg-white border-b px-4 py-2.5 shrink-0 flex items-center gap-2">
        <button onClick={() => setShowPick(true)} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded hover:bg-gray-50">新增</button>
        <button onClick={() => setShowExport(true)} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50">
          <IconDownload size={12} /> 导出
        </button>
        <button onClick={() => setStatus("启用")} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded hover:bg-gray-50">启用</button>
        <button onClick={() => setStatus("禁用")} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded hover:bg-gray-50">禁用</button>
        {toast && <span className="text-[12px] text-green-600 ml-2">{toast}</span>}
        {selected.size > 0 && <span className="text-[12px] text-gray-500 ml-auto">已选 {selected.size} 项</span>}
      </div>

      {/* 表格 */}
      <div className="flex-1 overflow-auto">
        <table className="w-full text-[12px] border-collapse bg-white">
          <thead className="sticky top-0 z-10">
            <tr>
              <th className="border-b border-r px-3 py-2 bg-[#fafafa] w-10 text-center">
                <input type="checkbox" checked={allChecked} onChange={toggleAll} />
              </th>
              {["产品编码", "产品名称", "规格", "创建人", "创建人职位", "创建时间"].map((h) => (
                <th key={h} className="border-b border-r px-3 py-2 text-left font-medium text-gray-600 whitespace-nowrap bg-[#fafafa]">{h}</th>
              ))}
              <th className="border-b px-3 py-2 text-left font-medium text-gray-600 whitespace-nowrap bg-[#fafafa]">
                <div className="flex items-center gap-1">
                  <span>状态</span>
                  {statusNotes.map((n) => <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>)}
                  {annotationMode && <AddAnnotationButton onClick={() => addAnnotation(PAGE, "状态")} />}
                </div>
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id} className={`hover:bg-[#fef9f9] border-b ${selected.has(r.id) ? "bg-[#fef9f9]" : ""}`}>
                <td className="border-r px-3 py-2 text-center">
                  <input type="checkbox" checked={selected.has(r.id)} onChange={() => toggleOne(r.id)} />
                </td>
                <td className="border-r px-3 py-2 text-[#9c1f1f] whitespace-nowrap">{r.code}</td>
                <td className="border-r px-3 py-2 whitespace-nowrap">{r.name}</td>
                <td className="border-r px-3 py-2 whitespace-nowrap">{r.spec}</td>
                <td className="border-r px-3 py-2 whitespace-nowrap">{r.creator}</td>
                <td className="border-r px-3 py-2 whitespace-nowrap text-gray-500">{r.creatorPosition}</td>
                <td className="border-r px-3 py-2 whitespace-nowrap text-gray-500">{r.createdAt}</td>
                <td className="px-3 py-2">
                  <span className={`inline-block rounded px-2 py-0.5 text-[11px] ${r.status === "启用" ? "bg-green-100 text-green-700" : "bg-gray-200 text-gray-500"}`}>{r.status}</span>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={8} className="px-3 py-10 text-center text-gray-400 text-[13px]">暂无数据</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* 分页 */}
      <div className="bg-white border-t px-4 py-2.5 shrink-0 flex items-center justify-end gap-4 text-[12px] text-gray-500">
        <span>共 {filtered.length} 条</span>
        <span className="border border-gray-300 rounded px-2 py-1">15条/页</span>
        <div className="flex items-center gap-1">
          <button className="w-6 h-6 border border-gray-300 rounded">{"<"}</button>
          <button className="w-6 h-6 border border-[#9c1f1f] text-[#9c1f1f] rounded">1</button>
          <button className="w-6 h-6 border border-gray-300 rounded">{">"}</button>
        </div>
      </div>

      {showPick && (
        <ProductPickModal
          existingCodes={new Set(records.map((r) => r.code))}
          onConfirm={addProducts}
          onClose={() => setShowPick(false)}
        />
      )}
      {showExport && <ExportModal onClose={() => setShowExport(false)} />}
    </div>
  );
}
