import { useState, useContext } from "react";
import {
  AnnotationContext,
  AnnotationBadge,
  AddAnnotationButton,
  ModalShell,
  IconX,
  IconPlus,
  IconReset,
  IconDownload,
  DEALERS,
  sampleProducts,
  pad,
} from "./shared";

/* ============================ 专卖店费用生成 ============================ */

interface BudgetDetailItem {
  budgetCode: string;
  fiscalYear: string;
  subjectCode: string;
  subjectName: string;
  amount: number;
  genTime: string;
  bizCalcTime: string;
}

interface FeeRow {
  id: string;
  receivableNo: string;      // 应收单号
  invoiceId: string;         // 发票id号
  invoiceLineNo: string;     // 开票行号
  companyCode: string;       // 公司主体编码
  companyName: string;       // 公司主体
  customerCode: string;      // 客户编码
  customerName: string;      // 客户名称
  productCode: string;       // 产品编码
  productName: string;       // 产品名称
  amount: number;            // 金额
  qty: number;               // 数量
  invoiceDate: string;       // 开票日期
  invoiceType: string;       // 开票类型
  invoiceStatus: string;     // 发票状态
  relatedOrderNo: string;    // 关联订单号
  relatedOrderLineNo: string;// 关联订单行号
  deliveryNo: string;        // 发货单号
  deliveryLineNo: string;    // 发货单行号
  invoiceAddress: string;    // 发票地址
  budgetGenerated: boolean;  // 是否生成投入预算
  channelFeeGenerated: boolean; // 是否生成渠道费用
  budgetDetail?: BudgetDetailItem[];
}

const INVOICE_TYPES = ["专票", "普票"];
const INVOICE_STATUS = ["已开票", "已认证", "已作废"];
const BUDGET_SUBJECTS = [
  { code: "BS01", name: "专卖店陈列费" },
  { code: "BS02", name: "专卖店促销费" },
  { code: "BS03", name: "专卖店运营补贴" },
];

function genStoreFeeRows(): FeeRow[] {
  const companies = [
    { code: "C001", name: "陕西西凤酒营销管理有限公司" },
    { code: "C002", name: "西凤酒股份有限公司" },
  ];
  return Array.from({ length: 28 }, (_, i) => {
    const c = companies[i % companies.length];
    const d = DEALERS[i % DEALERS.length];
    const p = sampleProducts[i % sampleProducts.length];
    const qty = ((i % 5) + 1) * 10;
    const amount = qty * (600 + (i % 4) * 120);
    const generated = i % 3 === 0; // 部分已生成预算
    const invoiceDate = `2026-${pad((i % 6) + 1)}-${pad((i % 27) + 1)}`;
    return {
      id: `FEE${pad(i + 1, 4)}`,
      receivableNo: `AR${pad(100000 + i * 7, 6)}`,
      invoiceId: `INV${pad(200000 + i * 13, 6)}`,
      invoiceLineNo: String((i % 3) + 1),
      companyCode: c.code,
      companyName: c.name,
      customerCode: d.code,
      customerName: d.name,
      productCode: p.code,
      productName: p.name,
      amount,
      qty,
      invoiceDate,
      invoiceType: INVOICE_TYPES[i % INVOICE_TYPES.length],
      invoiceStatus: INVOICE_STATUS[i % INVOICE_STATUS.length],
      relatedOrderNo: `SO${pad(300000 + i * 9, 6)}`,
      relatedOrderLineNo: String((i % 4) + 1),
      deliveryNo: `DN${pad(400000 + i * 11, 6)}`,
      deliveryLineNo: String((i % 2) + 1),
      invoiceAddress: `${d.name.slice(0, 2)}市配送中心${i + 1}号库`,
      budgetGenerated: generated,
      channelFeeGenerated: generated,
      budgetDetail: generated
        ? [{
            budgetCode: `BG${pad(500000 + i, 6)}`,
            fiscalYear: "FY2026",
            subjectCode: BUDGET_SUBJECTS[i % BUDGET_SUBJECTS.length].code,
            subjectName: BUDGET_SUBJECTS[i % BUDGET_SUBJECTS.length].name,
            amount: Math.round(amount * 0.05),
            genTime: `${invoiceDate} 08:15:00`,
            bizCalcTime: `${invoiceDate} 02:00:00`,
          }]
        : undefined,
    };
  });
}

function genCandidateInvoices(): FeeRow[] {
  const companies = [
    { code: "C001", name: "陕西西凤酒营销管理有限公司" },
    { code: "C002", name: "西凤酒股份有限公司" },
  ];
  return Array.from({ length: 16 }, (_, i) => {
    const c = companies[i % companies.length];
    const d = DEALERS[(i + 3) % DEALERS.length];
    const p = sampleProducts[(i + 5) % sampleProducts.length];
    const qty = ((i % 6) + 1) * 10;
    const amount = qty * (640 + (i % 5) * 110);
    const invoiceDate = `2026-${pad((i % 6) + 1)}-${pad((i % 25) + 3)}`;
    return {
      id: `NEWFEE${pad(i + 1, 4)}`,
      receivableNo: `AR${pad(700000 + i * 7, 6)}`,
      invoiceId: `INV${pad(800000 + i * 13, 6)}`,
      invoiceLineNo: String((i % 3) + 1),
      companyCode: c.code,
      companyName: c.name,
      customerCode: d.code,
      customerName: d.name,
      productCode: p.code,
      productName: p.name,
      amount,
      qty,
      invoiceDate,
      invoiceType: INVOICE_TYPES[i % INVOICE_TYPES.length],
      invoiceStatus: INVOICE_STATUS[i % INVOICE_STATUS.length],
      relatedOrderNo: `SO${pad(900000 + i * 9, 6)}`,
      relatedOrderLineNo: String((i % 4) + 1),
      deliveryNo: `DN${pad(950000 + i * 11, 6)}`,
      deliveryLineNo: String((i % 2) + 1),
      invoiceAddress: `${d.name.slice(0, 2)}市配送中心${i + 1}号库`,
      budgetGenerated: false,
      channelFeeGenerated: false,
    };
  });
}

export function StoreFeeGenView() {
  const [rows, setRows] = useState<FeeRow[]>(() => genStoreFeeRows());
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [detailRow, setDetailRow] = useState<FeeRow | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  // 搜索项
  const [fReceivable, setFReceivable] = useState("");
  const [fInvoice, setFInvoice] = useState("");
  const [fCustomer, setFCustomer] = useState("");
  const [fProduct, setFProduct] = useState("");
  const [fCompany, setFCompany] = useState("");
  const [fType, setFType] = useState("");
  const [fBudget, setFBudget] = useState("");
  const [fChannel, setFChannel] = useState("");
  const [fDateFrom, setFDateFrom] = useState("");
  const [fDateTo, setFDateTo] = useState("");

  const { annotationMode, annotations, addAnnotation } = useContext(AnnotationContext);
  const annPage = "专卖店费用生成";
  const Ann = ({ label }: { label: string }) => {
    const notes = annotations.filter((i) => i.page === annPage && i.target === label && i.content.trim());
    return (
      <>
        {label}
        {notes.map((n) => <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>)}
        {annotationMode && <AddAnnotationButton onClick={() => addAnnotation(annPage, label)} />}
      </>
    );
  };

  const has = (kw: string, ...vals: string[]) => !kw || vals.some((v) => v.toLowerCase().includes(kw.toLowerCase()));
  const filtered = rows.filter((r) => {
    if (!has(fReceivable, r.receivableNo)) return false;
    if (!has(fInvoice, r.invoiceId)) return false;
    if (!has(fCustomer, r.customerCode, r.customerName)) return false;
    if (!has(fProduct, r.productCode, r.productName)) return false;
    if (!has(fCompany, r.companyCode, r.companyName)) return false;
    if (fType && r.invoiceType !== fType) return false;
    if (fBudget && (r.budgetGenerated ? "是" : "否") !== fBudget) return false;
    if (fChannel && (r.channelFeeGenerated ? "是" : "否") !== fChannel) return false;
    if (fDateFrom && r.invoiceDate < fDateFrom) return false;
    if (fDateTo && r.invoiceDate > fDateTo) return false;
    return true;
  });

  const resetFilters = () => {
    setFReceivable(""); setFInvoice(""); setFCustomer(""); setFProduct(""); setFCompany("");
    setFType(""); setFBudget(""); setFChannel(""); setFDateFrom(""); setFDateTo("");
  };

  const toggle = (id: string) => setSelected((prev) => {
    const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next;
  });
  const selectableFiltered = filtered.filter((r) => !r.budgetGenerated);
  const allSelected = selectableFiltered.length > 0 && selectableFiltered.every((r) => selected.has(r.id));
  const toggleAll = () => setSelected((prev) => {
    const next = new Set(prev);
    if (allSelected) selectableFiltered.forEach((r) => next.delete(r.id));
    else selectableFiltered.forEach((r) => next.add(r.id));
    return next;
  });

  const now = () => new Date().toISOString().slice(0, 19).replace("T", " ");
  const doGenerate = () => {
    const ids = Array.from(selected);
    setRows((prev) => prev.map((r) => {
      if (!ids.includes(r.id) || r.budgetGenerated) return r;
      const subj = BUDGET_SUBJECTS[Math.abs(r.id.charCodeAt(3)) % BUDGET_SUBJECTS.length];
      return {
        ...r,
        budgetGenerated: true,
        channelFeeGenerated: true,
        budgetDetail: [{
          budgetCode: `BG${r.id.replace(/\D/g, "").padStart(6, "0")}`,
          fiscalYear: "FY2026",
          subjectCode: subj.code,
          subjectName: subj.name,
          amount: Math.round(r.amount * 0.05),
          genTime: now(),
          bizCalcTime: now(),
        }],
      };
    }));
    setSelected(new Set());
    setConfirmOpen(false);
    alert(`已为 ${ids.length} 条应收数据自动匹配并生成投入预算与渠道费用。`);
  };

  const cols: { k: keyof FeeRow; l: string; num?: boolean; bool?: boolean }[] = [
    { k: "receivableNo", l: "应收单号" },
    { k: "invoiceId", l: "发票id号" },
    { k: "invoiceLineNo", l: "开票行号" },
    { k: "companyCode", l: "公司主体编码" },
    { k: "companyName", l: "公司主体" },
    { k: "customerCode", l: "客户编码" },
    { k: "customerName", l: "客户名称" },
    { k: "productCode", l: "产品编码" },
    { k: "productName", l: "产品名称" },
    { k: "amount", l: "金额", num: true },
    { k: "qty", l: "数量", num: true },
    { k: "invoiceDate", l: "开票日期" },
    { k: "invoiceType", l: "开票类型" },
    { k: "relatedOrderNo", l: "关联订单号" },
    { k: "relatedOrderLineNo", l: "关联订单行号" },
    { k: "deliveryNo", l: "发货单号" },
    { k: "deliveryLineNo", l: "发货单行号" },
    { k: "invoiceAddress", l: "发票地址" },
    { k: "budgetGenerated", l: "是否生成投入预算", bool: true },
    { k: "channelFeeGenerated", l: "是否生成渠道费用", bool: true },
  ];

  const exportCsv = () => {
    const data = filtered;
    if (data.length === 0) { alert("暂无数据可导出"); return; }
    const headers = cols.map((c) => c.l);
    const rowsCsv = data.map((r) => cols.map((c) => {
      const v = r[c.k];
      if (c.bool) return v ? "是" : "否";
      if (c.num) return Number(v);
      return String(v ?? "");
    }));
    const csv = [headers, ...rowsCsv].map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "专卖店费用生成.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 flex flex-col bg-[#f0f2f5] overflow-hidden">
      {/* 搜索区 */}
      <div className="bg-white px-4 py-3 border-b flex items-center gap-2 flex-wrap shrink-0">
        <input placeholder="应收单号" value={fReceivable} onChange={(e) => setFReceivable(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[140px]" />
        <input placeholder="发票id号" value={fInvoice} onChange={(e) => setFInvoice(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[140px]" />
        <input placeholder="客户编码/名称" value={fCustomer} onChange={(e) => setFCustomer(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[150px]" />
        <input placeholder="产品编码/名称" value={fProduct} onChange={(e) => setFProduct(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[150px]" />
        <input placeholder="公司主体" value={fCompany} onChange={(e) => setFCompany(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[140px]" />
        <select value={fType} onChange={(e) => setFType(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white w-[120px]">
          <option value="">全部开票类型</option>
          {INVOICE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={fBudget} onChange={(e) => setFBudget(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white w-[150px]">
          <option value="">是否生成投入预算</option>
          <option value="是">是</option>
          <option value="否">否</option>
        </select>
        <select value={fChannel} onChange={(e) => setFChannel(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white w-[150px]">
          <option value="">是否生成渠道费用</option>
          <option value="是">是</option>
          <option value="否">否</option>
        </select>
        <div className="flex items-center gap-1">
          <input type="date" value={fDateFrom} onChange={(e) => setFDateFrom(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px]" />
          <span className="text-[12px] text-gray-400">至</span>
          <input type="date" value={fDateTo} onChange={(e) => setFDateTo(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px]" />
        </div>
        <button onClick={resetFilters} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50"><IconReset size={12} /> 重置</button>
      </div>

      {/* 操作区 */}
      <div className="bg-white px-4 py-2 border-b flex items-center gap-2 shrink-0">
        <button
          onClick={() => { if (selected.size === 0) { alert("请先勾选要生成费用的数据"); return; } setConfirmOpen(true); }}
          className="bg-[#9c1f1f] text-white px-3 py-1 text-[12px] rounded flex items-center gap-1 hover:bg-[#811919]"
        >
          <IconPlus size={12} /> 生成
        </button>
        <button
          onClick={() => setAddOpen(true)}
          className="border border-[#9c1f1f] text-[#9c1f1f] px-3 py-1 text-[12px] rounded flex items-center gap-1 hover:bg-[#fbeaea]"
        >
          <IconPlus size={12} /> 添加发票
        </button>
        <button onClick={exportCsv} className="border border-gray-300 px-3 py-1 text-[12px] rounded bg-white hover:bg-gray-50 flex items-center gap-1">
          <IconDownload size={12} /> 导出
        </button>
      </div>

      {/* 表格 */}
      <div className="flex-1 overflow-auto bg-white mx-4 my-3 border">
        <table className="text-[12px] border-collapse min-w-max">
          <thead className="bg-[#fafafa] sticky top-0 z-10">
            <tr>
              <th className="border-b border-r px-2 py-2 w-9 sticky left-0 bg-[#fafafa]"><input type="checkbox" checked={allSelected} onChange={toggleAll} /></th>
              {cols.map((c) => (
                <th key={c.k} className={`border-b border-r px-3 py-2 whitespace-nowrap text-gray-700 ${c.num ? "text-right" : "text-left"}`}><Ann label={c.l} /></th>
              ))}
              <th className="border-b px-3 py-2 text-left whitespace-nowrap text-gray-700 sticky right-0 bg-[#fafafa]"><Ann label="操作" /></th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr><td colSpan={cols.length + 2} className="text-center py-10 text-gray-400">暂无数据</td></tr>
            )}
            {filtered.map((r) => (
              <tr key={r.id} className="hover:bg-[#fafafa]">
                <td className="border-b border-r px-2 py-1.5 text-center sticky left-0 bg-white">
                  <input type="checkbox" disabled={r.budgetGenerated} checked={selected.has(r.id)} onChange={() => toggle(r.id)} title={r.budgetGenerated ? "已生成预算，不可重复生成" : undefined} />
                </td>
                {cols.map((c) => {
                  const v = r[c.k];
                  if (c.bool) {
                    return (
                      <td key={c.k} className="border-b border-r px-3 py-1.5 whitespace-nowrap">
                        <span className={`inline-block rounded px-2 py-0.5 text-[11px] ${v ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>{v ? "是" : "否"}</span>
                      </td>
                    );
                  }
                  const isCode = String(c.k).toLowerCase().includes("code") || String(c.k).toLowerCase().includes("no") || c.k === "invoiceId";
                  return (
                    <td key={c.k} className={`border-b border-r px-3 py-1.5 whitespace-nowrap ${c.num ? "text-right" : ""} ${isCode ? "text-[#9c1f1f]" : ""}`}>
                      {c.num ? Number(v).toLocaleString() : String(v)}
                    </td>
                  );
                })}
                <td className="border-b px-3 py-1.5 whitespace-nowrap sticky right-0 bg-white">
                  {r.budgetGenerated
                    ? <button onClick={() => setDetailRow(r)} className="text-[#9c1f1f] hover:underline">查看明细</button>
                    : <span className="text-gray-300">—</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {confirmOpen && (
        <ModalShell
          title="生成费用确认"
          onClose={() => setConfirmOpen(false)}
          width="max-w-md"
          footer={
            <>
              <button onClick={() => setConfirmOpen(false)} className="border border-gray-300 px-4 py-1.5 text-[12px] rounded bg-white hover:bg-gray-50">取消</button>
              <button onClick={doGenerate} className="bg-[#9c1f1f] text-white px-4 py-1.5 text-[12px] rounded hover:bg-[#811919]">确认生成</button>
            </>
          }
        >
          <div className="text-[13px] text-gray-700 leading-6">
            已选择 <span className="font-semibold text-[#9c1f1f]">{selected.size}</span> 条应收数据。
            <br />确认后系统将按照匹配逻辑自动生成<strong>投入预算</strong>与<strong>渠道费用</strong>，生成后数据不可重复生成。是否继续？
          </div>
        </ModalShell>
      )}

      {detailRow && <StoreFeeDetailDialog row={detailRow} onClose={() => setDetailRow(null)} />}

      {addOpen && (
        <AddInvoiceDialog
          addCols={cols.filter((c) => !c.bool)}
          existingIds={new Set(rows.map((r) => r.invoiceId + "-" + r.invoiceLineNo))}
          onClose={() => setAddOpen(false)}
          onConfirm={(picked) => {
            setRows((prev) => [...picked, ...prev]);
            setAddOpen(false);
          }}
        />
      )}
    </div>
  );
}

function AddInvoiceDialog({
  addCols,
  existingIds,
  onClose,
  onConfirm,
}: {
  addCols: { k: keyof FeeRow; l: string; num?: boolean }[];
  existingIds: Set<string>;
  onClose: () => void;
  onConfirm: (picked: FeeRow[]) => void;
}) {
  const [candidates] = useState<FeeRow[]>(() =>
    genCandidateInvoices().filter((c) => !existingIds.has(c.invoiceId + "-" + c.invoiceLineNo)),
  );
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [confirmOpen, setConfirmOpen] = useState(false);

  // 搜索项
  const [sReceivable, setSReceivable] = useState("");
  const [sInvoice, setSInvoice] = useState("");
  const [sCompanyCode, setSCompanyCode] = useState("");
  const [sCompanyName, setSCompanyName] = useState("");
  const [sCustomerCode, setSCustomerCode] = useState("");
  const [sCustomerName, setSCustomerName] = useState("");
  const [sProductCode, setSProductCode] = useState("");
  const [sProductName, setSProductName] = useState("");
  const [sOrder, setSOrder] = useState("");
  const [sDelivery, setSDelivery] = useState("");

  const { annotationMode, annotations, addAnnotation } = useContext(AnnotationContext);
  const annPage = "专卖店费用生成 / 添加发票";
  const Ann = ({ label }: { label: string }) => {
    const notes = annotations.filter((i) => i.page === annPage && i.target === label && i.content.trim());
    return (
      <>
        {label}
        {notes.map((n) => <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>)}
        {annotationMode && <AddAnnotationButton onClick={() => addAnnotation(annPage, label)} />}
      </>
    );
  };

  const has = (kw: string, ...vals: string[]) => !kw || vals.some((v) => v.toLowerCase().includes(kw.toLowerCase()));
  const filtered = candidates.filter((r) => {
    if (!has(sReceivable, r.receivableNo)) return false;
    if (!has(sInvoice, r.invoiceId)) return false;
    if (!has(sCompanyCode, r.companyCode)) return false;
    if (!has(sCompanyName, r.companyName)) return false;
    if (!has(sCustomerCode, r.customerCode)) return false;
    if (!has(sCustomerName, r.customerName)) return false;
    if (!has(sProductCode, r.productCode)) return false;
    if (!has(sProductName, r.productName)) return false;
    if (!has(sOrder, r.relatedOrderNo)) return false;
    if (!has(sDelivery, r.deliveryNo)) return false;
    return true;
  });
  const resetSearch = () => {
    setSReceivable(""); setSInvoice(""); setSCompanyCode(""); setSCompanyName(""); setSCustomerCode("");
    setSCustomerName(""); setSProductCode(""); setSProductName(""); setSOrder(""); setSDelivery("");
  };

  const toggle = (id: string) => setPicked((prev) => {
    const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next;
  });
  const allSelected = filtered.length > 0 && filtered.every((c) => picked.has(c.id));
  const toggleAll = () => setPicked((prev) => {
    const next = new Set(prev);
    if (allSelected) filtered.forEach((c) => next.delete(c.id));
    else filtered.forEach((c) => next.add(c.id));
    return next;
  });

  const submit = () => {
    if (picked.size === 0) { alert("请先勾选要添加的发票"); return; }
    setConfirmOpen(true);
  };
  const confirm = () => {
    onConfirm(candidates.filter((c) => picked.has(c.id)));
  };

  return (
    <>
      <ModalShell
        title="添加发票"
        onClose={onClose}
        width="max-w-6xl"
        footer={
          <>
            <button onClick={onClose} className="border border-gray-300 px-4 py-1.5 text-[12px] rounded bg-white hover:bg-gray-50">取消</button>
            <button onClick={submit} className="bg-[#9c1f1f] text-white px-4 py-1.5 text-[12px] rounded hover:bg-[#811919]">提交</button>
          </>
        }
      >
        {/* 搜索区 */}
        <div className="flex items-center gap-2 flex-wrap mb-3">
          <input placeholder="应收单号" value={sReceivable} onChange={(e) => setSReceivable(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[130px]" />
          <input placeholder="发票id号" value={sInvoice} onChange={(e) => setSInvoice(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[130px]" />
          <input placeholder="主体编码" value={sCompanyCode} onChange={(e) => setSCompanyCode(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[130px]" />
          <input placeholder="主体名称" value={sCompanyName} onChange={(e) => setSCompanyName(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[130px]" />
          <input placeholder="客户编码" value={sCustomerCode} onChange={(e) => setSCustomerCode(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[130px]" />
          <input placeholder="客户名称" value={sCustomerName} onChange={(e) => setSCustomerName(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[130px]" />
          <input placeholder="产品编码" value={sProductCode} onChange={(e) => setSProductCode(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[130px]" />
          <input placeholder="产品名称" value={sProductName} onChange={(e) => setSProductName(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[130px]" />
          <input placeholder="订单号" value={sOrder} onChange={(e) => setSOrder(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[130px]" />
          <input placeholder="发货单号" value={sDelivery} onChange={(e) => setSDelivery(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[130px]" />
          <button onClick={resetSearch} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50"><IconReset size={12} /> 重置</button>
        </div>

        <div className="text-[12px] text-gray-500 mb-2">
          请勾选需要添加至费用生成列表的发票，已选 <span className="font-semibold text-[#9c1f1f]">{picked.size}</span> 条。
        </div>

        <div className="border overflow-auto max-h-[45vh]">
          <table className="text-[12px] border-collapse min-w-max">
            <thead className="bg-[#fafafa] sticky top-0 z-10">
              <tr>
                <th className="border-b border-r px-2 py-2 w-9 sticky left-0 bg-[#fafafa]"><input type="checkbox" checked={allSelected} onChange={toggleAll} /></th>
                {addCols.map((c) => (
                  <th key={c.k} className={`border-b border-r px-3 py-2 whitespace-nowrap text-gray-700 ${c.num ? "text-right" : "text-left"}`}><Ann label={c.l} /></th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={addCols.length + 1} className="text-center py-10 text-gray-400 border-b">暂无可添加的发票</td></tr>
              )}
              {filtered.map((r) => (
                <tr key={r.id} className={`hover:bg-[#fafafa] ${picked.has(r.id) ? "bg-[#fbeaea]" : ""}`}>
                  <td className="border-b border-r px-2 py-1.5 text-center sticky left-0 bg-inherit">
                    <input type="checkbox" checked={picked.has(r.id)} onChange={() => toggle(r.id)} />
                  </td>
                  {addCols.map((c) => {
                    const v = r[c.k];
                    const isCode = String(c.k).toLowerCase().includes("code") || String(c.k).toLowerCase().includes("no") || c.k === "invoiceId";
                    return (
                      <td key={c.k} className={`border-b border-r px-3 py-1.5 whitespace-nowrap ${c.num ? "text-right" : ""} ${isCode ? "text-[#9c1f1f]" : ""}`}>
                        {c.num ? Number(v).toLocaleString() : String(v)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ModalShell>

      {confirmOpen && (
        <ModalShell
          title="添加发票确认"
          onClose={() => setConfirmOpen(false)}
          width="max-w-md"
          footer={
            <>
              <button onClick={() => setConfirmOpen(false)} className="border border-gray-300 px-4 py-1.5 text-[12px] rounded bg-white hover:bg-gray-50">取消</button>
              <button onClick={confirm} className="bg-[#9c1f1f] text-white px-4 py-1.5 text-[12px] rounded hover:bg-[#811919]">确认添加</button>
            </>
          }
        >
          <div className="text-[13px] text-gray-700 leading-6">
            已选择 <span className="font-semibold text-[#9c1f1f]">{picked.size}</span> 条发票。
            <br />确认后这些发票将添加至费用生成列表，是否继续？
          </div>
        </ModalShell>
      )}
    </>
  );
}

function StoreFeeDetailDialog({ row, onClose }: { row: FeeRow; onClose: () => void }) {
  const items = row.budgetDetail || [];
  const [bKw, setBKw] = useState("");
  const [sKw, setSKw] = useState("");
  const { annotationMode, annotations, addAnnotation } = useContext(AnnotationContext);
  const annPage = "专卖店费用生成 / 预算生成明细";
  const Ann = ({ label }: { label: string }) => {
    const notes = annotations.filter((i) => i.page === annPage && i.target === label && i.content.trim());
    return (
      <>
        {label}
        {notes.map((n) => <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>)}
        {annotationMode && <AddAnnotationButton onClick={() => addAnnotation(annPage, label)} />}
      </>
    );
  };
  const filtered = items.filter((it) => {
    if (bKw && !it.budgetCode.toLowerCase().includes(bKw.toLowerCase())) return false;
    if (sKw && !`${it.subjectCode} ${it.subjectName}`.toLowerCase().includes(sKw.toLowerCase())) return false;
    return true;
  });
  const onExport = () => {
    if (filtered.length === 0) { alert("暂无明细可导出"); return; }
    const headers = ["预算编码", "财年", "预算科目编码", "预算科目名称", "生成金额", "生成时间", "业务计算时间"];
    const rowsCsv = filtered.map((it) => [it.budgetCode, it.fiscalYear, it.subjectCode, it.subjectName, it.amount, it.genTime, it.bizCalcTime]);
    const csv = [headers, ...rowsCsv].map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${row.receivableNo}_预算生成明细.csv`; a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="fixed inset-0 z-[80] bg-black/40 flex justify-end">
      <div className="bg-white shadow-lg w-[1000px] max-w-[95vw] h-full flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-[#f7f7f7]">
          <div className="text-[14px]"><Ann label="预算生成明细" /></div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800"><IconX size={16} /></button>
        </div>

        {/* 搜索 + 导出 */}
        <div className="px-4 py-3 border-b flex items-center gap-2 bg-white flex-wrap">
          <input placeholder="预算编码" value={bKw} onChange={(e) => setBKw(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[160px]" />
          <input placeholder="预算科目编码/名称" value={sKw} onChange={(e) => setSKw(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[180px]" />
          <button onClick={() => { setBKw(""); setSKw(""); }} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50"><IconReset size={12} /> 重置</button>
          <button onClick={onExport} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50 ml-auto"><IconDownload size={12} /> 导出</button>
        </div>

        <div className="p-4 overflow-auto flex-1">
          <table className="text-[12px] border-collapse border min-w-max w-full">
            <thead className="bg-[#fafafa] sticky top-0"><tr>
              <th className="border px-3 py-2 text-left text-gray-700 whitespace-nowrap"><Ann label="预算编码" /></th>
              <th className="border px-3 py-2 text-left text-gray-700 whitespace-nowrap"><Ann label="财年" /></th>
              <th className="border px-3 py-2 text-left text-gray-700 whitespace-nowrap"><Ann label="预算科目编码" /></th>
              <th className="border px-3 py-2 text-left text-gray-700 whitespace-nowrap"><Ann label="预算科目名称" /></th>
              <th className="border px-3 py-2 text-right text-gray-700 whitespace-nowrap"><Ann label="生成金额" /></th>
              <th className="border px-3 py-2 text-left text-gray-700 whitespace-nowrap"><Ann label="生成时间" /></th>
              <th className="border px-3 py-2 text-left text-gray-700 whitespace-nowrap"><Ann label="业务计算时间" /></th>
            </tr></thead>
            <tbody>
              {filtered.length === 0 && <tr><td colSpan={7} className="text-center py-10 text-gray-400 border">暂无明细</td></tr>}
              {filtered.map((it, i) => (
                <tr key={i} className="hover:bg-[#fafafa]">
                  <td className="border px-3 py-1.5 whitespace-nowrap text-[#9c1f1f]">{it.budgetCode}</td>
                  <td className="border px-3 py-1.5 whitespace-nowrap">{it.fiscalYear}</td>
                  <td className="border px-3 py-1.5 whitespace-nowrap">{it.subjectCode}</td>
                  <td className="border px-3 py-1.5 whitespace-nowrap">{it.subjectName}</td>
                  <td className="border px-3 py-1.5 whitespace-nowrap text-right">{it.amount.toLocaleString()}</td>
                  <td className="border px-3 py-1.5 whitespace-nowrap">{it.genTime}</td>
                  <td className="border px-3 py-1.5 whitespace-nowrap">{it.bizCalcTime}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

