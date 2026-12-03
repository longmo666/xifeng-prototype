import React, { useState, useContext, useMemo, useRef } from "react";
import {
  AnnotationContext,
  AnnotationBadge,
  AddAnnotationButton,
  IconX,
  IconSearch,
  IconReset,
  IconDownload,
  IconUpload,
  pad,
  samplePeople,
} from "./shared";

// ==================== 历史动销奖励解冻 ====================

const HU_FISCAL_YEARS = ["2024", "2023", "2022", "2021"];

const HU_COMPANIES = [
  { code: "CO001", name: "陕西西凤酒股份有限公司" },
  { code: "CO002", name: "西凤酒营销管理有限公司" },
  { code: "CO003", name: "陕西凤翔酒业有限公司" },
];

const HU_DEALERS = [
  { code: "DL001", name: "西安盛达商贸有限公司" },
  { code: "DL002", name: "咸阳鑫源酒业有限公司" },
  { code: "DL003", name: "宝鸡华西商贸有限公司" },
  { code: "DL004", name: "渭南天成酒业有限公司" },
  { code: "DL005", name: "汉中龙腾商贸有限公司" },
  { code: "DL006", name: "安康兴旺酒业有限公司" },
  { code: "DL007", name: "榆林丰收商贸有限公司" },
];

const HU_UNFREEZE_STATUSES = ["待解冻", "申请中", "审批通过", "审批驳回"];
const HU_ENABLE_STATUSES = ["启用", "禁用"];

const HU_RECORDS = Array.from({ length: 18 }, (_, i) => {
  const dealer = HU_DEALERS[i % HU_DEALERS.length];
  const company = HU_COMPANIES[i % HU_COMPANIES.length];
  const person = samplePeople[i % samplePeople.length];
  const year = HU_FISCAL_YEARS[i % HU_FISCAL_YEARS.length];
  const unfreezeStatus = HU_UNFREEZE_STATUSES[i % HU_UNFREEZE_STATUSES.length];
  const enableStatus = HU_ENABLE_STATUSES[i % 3 === 2 ? 1 : 0];
  const importAmt = 50000 + i * 18000;
  const sysAmt = Math.floor(importAmt * 0.95);
  const applyingAmt = unfreezeStatus === "申请中" ? Math.floor(sysAmt * 0.4) : 0;
  const frozenAmt =
    unfreezeStatus === "审批通过"
      ? Math.floor(sysAmt * 0.6)
      : unfreezeStatus === "审批驳回"
      ? Math.floor(sysAmt * 0.3)
      : 0;

  const month = (i % 12) + 1;
  const day = (i % 28) + 1;

  return {
    id: `HU${pad(i + 1, 4)}`,
    bizCode: `BIZ${pad(20240000 + i + 1, 8)}`,
    fiscalYear: year,
    dealerCode: dealer.code,
    dealerName: dealer.name,
    unfreezeStatus,
    companyCode: company.code,
    companyName: company.name,
    importUnfreezeAmt: importAmt,
    sysUnfreezeAmt: sysAmt,
    applyingUnfreezeAmt: applyingAmt,
    frozenAmt,
    enableStatus,
    creatorName: person.name,
    creatorPosition: person.orgName,
    createdAt: `2024-${pad(month)}-${pad(day)}`,
  };
});

type HuRecord = (typeof HU_RECORDS)[0];

// ---- 流程日志弹窗 ----
function ProcessLogModal({ record, onClose }: { record: HuRecord; onClose: () => void }) {
  const logs = useMemo(() => {
    const base = [
      { step: "发起申请", operator: record.creatorName, time: record.createdAt + " 09:12:30", remark: "发起历史动销奖励解冻申请" },
    ];
    if (record.unfreezeStatus === "审批通过" || record.unfreezeStatus === "审批驳回") {
      base.push({ step: "一级审批", operator: "张志远", time: record.createdAt + " 14:05:18", remark: "已审核" });
      base.push({ step: "二级审批", operator: "李国强", time: record.createdAt + " 16:30:44",
        remark: record.unfreezeStatus === "审批通过" ? "审批通过，同意解冻" : "审批驳回，解冻金额与合同不符" });
    } else if (record.unfreezeStatus === "申请中") {
      base.push({ step: "一级审批", operator: "张志远", time: "待审批", remark: "—" });
      base.push({ step: "二级审批", operator: "李国强", time: "待审批", remark: "—" });
    }
    return base;
  }, [record]);

  const statusColors: Record<string, string> = {
    审批通过: "text-green-700 bg-green-100",
    审批驳回: "text-red-700 bg-red-100",
    申请中: "text-blue-700 bg-blue-100",
  };

  return (
    <div className="fixed inset-0 z-[70] bg-black/40 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-xl w-[560px] max-h-[80vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b bg-[#fafafa]">
          <div>
            <div className="text-[13px] font-medium text-gray-800">流程日志</div>
            <div className="text-[11px] text-gray-400 mt-0.5">业务编码：{record.bizCode}</div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <IconX size={16} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {/* 基本信息 */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-[12px] bg-[#f8f9fa] rounded-lg px-4 py-3 mb-5">
            <div><span className="text-gray-500">经销商：</span><span className="text-gray-800">{record.dealerName}</span></div>
            <div><span className="text-gray-500">财年：</span><span className="text-gray-800">{record.fiscalYear}</span></div>
            <div><span className="text-gray-500">公司主体：</span><span className="text-gray-800">{record.companyName}</span></div>
            <div>
              <span className="text-gray-500">解冻状态：</span>
              <span className={`inline-block rounded px-2 py-0.5 text-[11px] font-medium ${statusColors[record.unfreezeStatus] || "text-gray-600 bg-gray-100"}`}>
                {record.unfreezeStatus}
              </span>
            </div>
          </div>
          {/* 流程步骤 */}
          <div className="relative">
            <div className="absolute left-[19px] top-0 bottom-0 w-px bg-gray-200" />
            {logs.map((log, idx) => {
              const isDone = log.time !== "待审批";
              const isLast = idx === logs.length - 1;
              return (
                <div key={idx} className="relative flex gap-4 mb-5">
                  <div className={`relative z-10 w-[38px] h-[38px] rounded-full flex items-center justify-center shrink-0 text-[11px] font-medium ${isDone ? "bg-[#9c1f1f] text-white" : "bg-gray-100 text-gray-400 border border-gray-200"}`}>
                    {idx + 1}
                  </div>
                  <div className="flex-1 pt-1.5">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[12px] font-medium text-gray-700">{log.step}</span>
                      {isLast && !isDone && (
                        <span className="text-[10px] bg-blue-50 text-blue-600 border border-blue-200 rounded px-1.5 py-0.5">待处理</span>
                      )}
                    </div>
                    <div className="text-[11px] text-gray-500 mb-0.5">操作人：{log.operator}</div>
                    <div className="text-[11px] text-gray-500 mb-0.5">时间：{log.time}</div>
                    <div className="text-[11px] text-gray-600 bg-gray-50 rounded px-2 py-1 mt-1">{log.remark}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="px-5 py-3 border-t flex justify-end">
          <button onClick={onClose} className="px-4 py-1.5 text-[12px] border border-gray-300 rounded hover:bg-gray-50">关闭</button>
        </div>
      </div>
    </div>
  );
}

// ---- 导入弹窗 ----
const IMPORT_TEMPLATE_FIELDS = ["经销商编码", "经销商名称", "公司主体编码", "公司主体名称", "财年", "可解冻金额"];

function ImportModal({ onClose }: { onClose: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [phase, setPhase] = useState<"idle" | "uploading" | "done" | "error">("idle");
  const [progress, setProgress] = useState(0);

  const handleFile = (f: File) => {
    if (!f.name.match(/\.(xls|xlsx)$/i)) {
      alert("请上传 Excel 文件（.xls 或 .xlsx）");
      return;
    }
    setFile(f);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  const handleUpload = () => {
    if (!file) return;
    setPhase("uploading");
    setProgress(0);
    const timer = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          clearInterval(timer);
          setPhase("done");
          return 100;
        }
        return p + 20;
      });
    }, 300);
  };

  const downloadTemplate = () => {
    alert(`Excel模板字段：${IMPORT_TEMPLATE_FIELDS.join("、")}\n（原型中模拟下载，实际应返回真实文件）`);
  };

  return (
    <div className="fixed inset-0 z-[70] bg-black/40 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-xl w-[520px] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b bg-[#fafafa]">
          <span className="text-[13px] font-medium text-gray-800">导入解冻信息</span>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><IconX size={16} /></button>
        </div>
        <div className="px-5 py-4 space-y-4">
          {/* 模板下载 */}
          <div className="flex items-center justify-between rounded-lg border border-dashed border-gray-300 bg-[#fafafa] px-4 py-3">
            <div>
              <div className="text-[12px] font-medium text-gray-700 mb-1">Excel 导入模板</div>
              <div className="text-[11px] text-gray-400">包含字段：{IMPORT_TEMPLATE_FIELDS.join("、")}</div>
            </div>
            <button onClick={downloadTemplate} className="flex items-center gap-1.5 text-[12px] border border-[#9c1f1f] text-[#9c1f1f] rounded px-3 py-1.5 hover:bg-[#fef2f2] shrink-0">
              <IconDownload size={12} /> 下载模板
            </button>
          </div>

          {/* 上传区域 */}
          <div
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            onClick={() => fileRef.current?.click()}
            className="border-2 border-dashed border-gray-200 rounded-lg py-8 flex flex-col items-center gap-2 cursor-pointer hover:border-[#9c1f1f]/40 hover:bg-[#fef9f9] transition-colors"
          >
            <IconUpload size={28} className="text-gray-300" />
            <div className="text-[12px] text-gray-500">
              {file ? (
                <span className="text-[#9c1f1f] font-medium">{file.name}</span>
              ) : (
                <>点击选择文件或将文件拖拽至此处</>
              )}
            </div>
            <div className="text-[11px] text-gray-400">支持 .xls、.xlsx 格式</div>
            <input ref={fileRef} type="file" accept=".xls,.xlsx" className="hidden" onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} />
          </div>

          {/* 进度 */}
          {phase === "uploading" && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px] text-gray-500">
                <span>正在上传...</span><span>{progress}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
                <div className="h-full bg-[#9c1f1f] rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}
          {phase === "done" && (
            <div className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-[12px] text-green-700">
              文件上传成功，数据已导入，请刷新列表查看。
            </div>
          )}
        </div>
        <div className="px-5 py-3 border-t flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-1.5 text-[12px] border border-gray-300 rounded hover:bg-gray-50">取消</button>
          <button
            onClick={phase === "done" ? onClose : handleUpload}
            disabled={!file || phase === "uploading"}
            className="px-4 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919] disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {phase === "done" ? "完成" : "开始导入"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ---- 导出进度弹窗 ----
function ExportModal({ onClose }: { onClose: () => void }) {
  const [progress, setProgress] = useState(0);
  React.useEffect(() => {
    const t = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) { clearInterval(t); return 100; }
        return p + 25;
      });
    }, 400);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="fixed inset-0 z-[70] bg-black/40 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-xl w-[360px] px-6 py-5">
        <div className="text-[13px] font-medium text-gray-800 mb-3">正在导出</div>
        <div className="h-2 rounded-full bg-gray-100 overflow-hidden mb-2">
          <div className="h-full bg-[#9c1f1f] rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
        </div>
        <div className="text-[11px] text-gray-400 mb-4">{progress < 100 ? `${progress}%` : "导出完成，文件已下载"}</div>
        {progress === 100 && (
          <div className="flex justify-end">
            <button onClick={onClose} className="px-4 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">关闭</button>
          </div>
        )}
      </div>
    </div>
  );
}

// ---- 主视图 ----
export function HistoricalUnfreezeView() {
  const { annotationMode, annotations, addAnnotation } = useContext(AnnotationContext);
  const [searchText, setSearchText] = useState("");
  const [filterYear, setFilterYear] = useState("");
  const [filterUnfreezeStatus, setFilterUnfreezeStatus] = useState("");
  const [filterEnableStatus, setFilterEnableStatus] = useState("");
  const [showImport, setShowImport] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [logRecord, setLogRecord] = useState<HuRecord | null>(null);

  const filtered = useMemo(
    () =>
      HU_RECORDS.filter((r) => {
        const matchText =
          !searchText ||
          r.bizCode.includes(searchText) ||
          r.dealerCode.includes(searchText) ||
          r.dealerName.includes(searchText) ||
          r.companyName.includes(searchText);
        const matchYear = !filterYear || r.fiscalYear === filterYear;
        const matchUnfreeze = !filterUnfreezeStatus || r.unfreezeStatus === filterUnfreezeStatus;
        const matchEnable = !filterEnableStatus || r.enableStatus === filterEnableStatus;
        return matchText && matchYear && matchUnfreeze && matchEnable;
      }),
    [searchText, filterYear, filterUnfreezeStatus, filterEnableStatus]
  );

  const unfreezeStatusColors: Record<string, string> = {
    待解冻: "bg-gray-100 text-gray-600",
    申请中: "bg-blue-100 text-blue-700",
    审批通过: "bg-green-100 text-green-700",
    审批驳回: "bg-red-100 text-red-700",
  };

  const enableStatusColors: Record<string, string> = {
    启用: "bg-green-100 text-green-700",
    禁用: "bg-gray-100 text-gray-500",
  };

  const statusAnnotations = annotations.filter(
    (a) => a.page === "历史动销奖励解冻" && a.target === "状态" && a.content.trim()
  );

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#f0f2f5]">
      {/* 页头 */}
      <div className="bg-white border-b px-4 py-3 shrink-0">
        <div className="text-[14px] font-medium text-gray-800">历史动销奖励解冻</div>
        <div className="text-[12px] text-gray-500 mt-0.5">经销商管理 / 渠道费用 / 历史动销奖励解冻</div>
      </div>

      {/* 筛选栏 */}
      <div className="bg-white border-b px-4 py-3 shrink-0 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 border border-gray-300 rounded bg-white px-2 py-1.5">
          <IconSearch size={13} className="text-gray-400" />
          <input
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="业务编码/经销商编码/名称/公司主体"
            className="text-[12px] outline-none w-52"
          />
        </div>
        <select value={filterYear} onChange={(e) => setFilterYear(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white">
          <option value="">全部财年</option>
          {HU_FISCAL_YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        <select value={filterUnfreezeStatus} onChange={(e) => setFilterUnfreezeStatus(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white">
          <option value="">全部解冻状态</option>
          {HU_UNFREEZE_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={filterEnableStatus} onChange={(e) => setFilterEnableStatus(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white">
          <option value="">全部启用状态</option>
          {HU_ENABLE_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <button
          onClick={() => { setSearchText(""); setFilterYear(""); setFilterUnfreezeStatus(""); setFilterEnableStatus(""); }}
          className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50"
        >
          <IconReset size={12} /> 重置
        </button>

        {/* 操作按钮 */}
        <div className="ml-auto flex gap-2">
          <button onClick={() => setShowImport(true)} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50">
            <IconUpload size={12} /> 导入
          </button>
          <button onClick={() => setShowExport(true)} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50">
            <IconDownload size={12} /> 导出
          </button>
        </div>
      </div>

      {/* 表格 */}
      <div className="flex-1 overflow-auto">
        <table className="w-full text-[12px] border-collapse bg-white">
          <thead className="sticky top-0 z-10">
            <tr>
              {["业务编码", "财年", "经销商编码", "经销商名称", "解冻状态", "公司主体编码", "公司主体名称",
                "导入可解冻金额(元)", "系统可解冻金额(元)", "申请中解冻金额(元)", "已解冻金额(元)"].map((h) => (
                <th key={h} className="border-b border-r px-3 py-2 text-left font-medium text-gray-600 whitespace-nowrap bg-[#fafafa]">{h}</th>
              ))}
              {/* 状态列带批注 */}
              <th className="border-b border-r px-3 py-2 text-left font-medium text-gray-600 whitespace-nowrap bg-[#fafafa]">
                <div className="flex items-center gap-1">
                  <span>状态</span>
                  {statusAnnotations.map((n) => (
                    <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>
                  ))}
                  {annotationMode && (
                    <AddAnnotationButton onClick={() => addAnnotation("历史动销奖励解冻", "状态")} />
                  )}
                </div>
              </th>
              {["创建人", "创建人职位", "创建时间", "操作"].map((h) => (
                <th key={h} className="border-b border-r px-3 py-2 text-left font-medium text-gray-600 whitespace-nowrap bg-[#fafafa]">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id} className="hover:bg-[#fef9f9] border-b">
                <td className="border-r px-3 py-2 text-[#9c1f1f] whitespace-nowrap">{r.bizCode}</td>
                <td className="border-r px-3 py-2 text-center">{r.fiscalYear}</td>
                <td className="border-r px-3 py-2 text-[#9c1f1f] whitespace-nowrap">{r.dealerCode}</td>
                <td className="border-r px-3 py-2 whitespace-nowrap">{r.dealerName}</td>
                <td className="border-r px-3 py-2">
                  <span className={`inline-block rounded px-2 py-0.5 text-[11px] ${unfreezeStatusColors[r.unfreezeStatus] || "bg-gray-100 text-gray-600"}`}>
                    {r.unfreezeStatus}
                  </span>
                </td>
                <td className="border-r px-3 py-2 text-[#9c1f1f]">{r.companyCode}</td>
                <td className="border-r px-3 py-2 max-w-[160px] truncate" title={r.companyName}>{r.companyName}</td>
                <td className="border-r px-3 py-2 text-right">{r.importUnfreezeAmt.toLocaleString()}</td>
                <td className="border-r px-3 py-2 text-right">{r.sysUnfreezeAmt.toLocaleString()}</td>
                <td className="border-r px-3 py-2 text-right text-blue-700">
                  {r.applyingUnfreezeAmt > 0 ? r.applyingUnfreezeAmt.toLocaleString() : "-"}
                </td>
                <td className="border-r px-3 py-2 text-right text-green-700">
                  {r.frozenAmt > 0 ? r.frozenAmt.toLocaleString() : "-"}
                </td>
                <td className="border-r px-3 py-2">
                  <span className={`inline-block rounded px-2 py-0.5 text-[11px] ${enableStatusColors[r.enableStatus] || "bg-gray-100 text-gray-600"}`}>
                    {r.enableStatus}
                  </span>
                </td>
                <td className="border-r px-3 py-2">{r.creatorName}</td>
                <td className="border-r px-3 py-2 text-gray-500 max-w-[140px] truncate" title={r.creatorPosition}>{r.creatorPosition}</td>
                <td className="border-r px-3 py-2 whitespace-nowrap text-gray-500">{r.createdAt}</td>
                <td className="px-3 py-2 whitespace-nowrap">
                  {r.unfreezeStatus === "待解冻" ? (
                    <span className="text-[11px] text-gray-300">—</span>
                  ) : (
                    <button
                      onClick={() => setLogRecord(r)}
                      className="text-[11px] border border-gray-300 rounded px-2 py-0.5 hover:bg-gray-50 whitespace-nowrap"
                    >
                      流程日志
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={16} className="px-3 py-8 text-center text-[12px] text-gray-400">暂无数据</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* 分页 */}
      <div className="bg-white border-t px-4 py-2 shrink-0 flex items-center justify-between text-[12px] text-gray-600">
        <span>共 {filtered.length} 条</span>
        <div className="flex items-center gap-1">
          <button className="px-2 py-1 border border-gray-300 rounded hover:bg-gray-50">上一页</button>
          <button className="px-3 py-1 border border-[#9c1f1f] bg-[#9c1f1f] text-white rounded">1</button>
          <button className="px-2 py-1 border border-gray-300 rounded hover:bg-gray-50">下一页</button>
        </div>
      </div>

      {/* 弹窗 */}
      {showImport && <ImportModal onClose={() => setShowImport(false)} />}
      {showExport && <ExportModal onClose={() => setShowExport(false)} />}
      {logRecord && <ProcessLogModal record={logRecord} onClose={() => setLogRecord(null)} />}
    </div>
  );
}
