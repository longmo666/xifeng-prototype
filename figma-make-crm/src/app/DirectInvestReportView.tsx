import React, { useState, useContext, useEffect, useMemo } from "react";
import {
  AnnotationContext,
  AnnotationBadge,
  AddAnnotationButton,
  IconX,
  IconSearch,
  IconReset,
  IconDownload,
  samplePeople,
  sampleProducts,
  pad,
} from "./shared";

// ==================== 直投活动数据报表 ====================

const DI_BRANCHES = [
  { code: "BC001", name: "西安分公司" },
  { code: "BC002", name: "咸阳分公司" },
  { code: "BC003", name: "宝鸡分公司" },
  { code: "BC004", name: "渭南分公司" },
];

const DI_ACT_NAMES = [
  "西凤15年陈列直投活动",
  "红西凤专区陈列推广",
  "西凤1952精品陈列",
  "西凤经典终端推广",
  "光瓶系列动销活动",
  "宴会系列推广专项",
];

const DI_ACT_STATUSES = ["进行中", "已结束", "已终止"];

const DIRECT_INVEST_ACTIVITIES = Array.from({ length: 14 }, (_, i) => {
  const person = samplePeople[i % samplePeople.length];
  const branch = DI_BRANCHES[i % DI_BRANCHES.length];
  const status = DI_ACT_STATUSES[i % DI_ACT_STATUSES.length];
  const issueCount = 20 + i * 3;
  const signCount = Math.floor(issueCount * 0.82);
  const activeCount = status === "进行中" ? Math.floor(signCount * 0.55) : 0;
  const terminatedCount = Math.floor(signCount * 0.08);
  const endedCount = signCount - activeCount - terminatedCount;
  const completedTasks = 10 + i * 4;
  const pendingTasks = status === "进行中" ? 5 + i * 2 : 0;
  const expiringTasks = status === "进行中" ? Math.floor(pendingTasks * 0.3) : 0;
  const expiredTasks = Math.floor(completedTasks * 0.06);
  const manualReview = (i * 3) % 9;
  const applyAmt = 50000 + i * 22000;
  const signedAmt = Math.floor(applyAmt * 0.86);
  const issuedAmt = Math.floor(signedAmt * 0.72);
  const settledAmt = Math.floor(issuedAmt * 0.91);
  const startMon = (i % 6) + 1;
  const endMon = Math.min(startMon + 3, 12);
  return {
    id: `ACT${pad(i + 1, 3)}`,
    actCode: `ZTACT${pad(20260000 + i + 1, 8)}`,
    actName: `${DI_ACT_NAMES[i % DI_ACT_NAMES.length]}${i + 1}期`,
    actStartDate: `2026-${pad(startMon)}-01`,
    actEndDate: `2026-${pad(endMon)}-30`,
    actStatus: status,
    responsiblePersonCode: person.code,
    responsiblePersonName: person.name,
    responsibleOrgCode: person.org,
    responsibleOrgName: person.orgName,
    branchCode: branch.code,
    branchName: branch.name,
    issuedAgreements: issueCount,
    signedAgreements: signCount,
    activeAgreements: activeCount,
    endedAgreements: endedCount,
    terminatedAgreements: terminatedCount,
    completedTasks,
    pendingTasks,
    expiringTasks,
    expiredTasks,
    manualReviewRecords: manualReview,
    applyAmount: applyAmt,
    signedAmount: signedAmt,
    issuedAmount: issuedAmt,
    settledAmount: settledAmt,
  };
});

type DiActivity = (typeof DIRECT_INVEST_ACTIVITIES)[0];

function genDiTasks(act: DiActivity) {
  return Array.from({ length: Math.max(8, act.completedTasks) }, (_, i) => {
    const terminal = samplePeople[i % samplePeople.length];
    const execPerson = samplePeople[(i + 3) % samplePeople.length];
    const taskStatuses = ["已完成", "进行中", "即将过期", "已过期"];
    const qualifies = ["合格", "不合格", "待审核"];
    const startMon = parseInt(act.actStartDate.slice(5, 7));
    return {
      id: `TK${pad(i + 1, 4)}`,
      taskStatus: taskStatuses[i % taskStatuses.length],
      terminalCode: `T${pad(i * 3 + 1, 5)}`,
      terminalName: `${terminal.orgName}终端${i + 1}`,
      taskStartDate: act.actStartDate,
      taskEndDate: act.actEndDate,
      taskExecDate: `2026-${pad(startMon + (i % 2))}-${pad((i % 25) + 1)}`,
      execPersonName: execPerson.name,
      agreementCode: `AGR${pad(20260000 + i + 1, 8)}`,
      agreementName: `${act.actName}-协议${i + 1}`,
      qualifyStatus: qualifies[i % qualifies.length],
    };
  });
}

function genDiAgreements(act: DiActivity) {
  return Array.from({ length: act.signedAgreements }, (_, i) => {
    const terminal = samplePeople[i % samplePeople.length];
    const agreementStatuses = ["进行中", "已结束", "已终止"];
    const signStatuses = ["已签署", "待签署"];
    const rewardStatuses = ["已发放", "待发放", "未达标"];
    return {
      id: `AGR${pad(i + 1, 6)}`,
      agreementCode: `AGR${pad(20260000 + i + 1, 8)}`,
      agreementName: `${act.actName}-协议${i + 1}`,
      terminalCode: `T${pad(i * 3 + 1, 5)}`,
      terminalName: `${terminal.orgName}终端${i + 1}`,
      validStartDate: act.actStartDate,
      validEndDate: act.actEndDate,
      agreementStatus: agreementStatuses[i % agreementStatuses.length],
      signStatus: signStatuses[i % signStatuses.length],
      rewardStatus: rewardStatuses[i % rewardStatuses.length],
      scanQualified: i % 3 === 0 ? "是" : "否",
      qualifiedTaskCount: Math.floor(Math.random() * 10) + 1,
      manualReviewCount: i % 4,
    };
  });
}

function genDiExecutions(act: DiActivity) {
  return Array.from({ length: Math.max(6, act.completedTasks) }, (_, i) => {
    const terminal = samplePeople[i % samplePeople.length];
    const reviewer = samplePeople[(i + 5) % samplePeople.length];
    const execPerson = samplePeople[(i + 2) % samplePeople.length];
    const totalPhotos = 3 + (i % 5);
    const qualified = Math.floor(totalPhotos * 0.8);
    const reviewStatuses = ["已通过", "待审核", "已拒绝"];
    return {
      id: `EX${pad(i + 1, 5)}`,
      terminalCode: `T${pad(i * 3 + 1, 5)}`,
      terminalName: `${terminal.orgName}终端${i + 1}`,
      photoCount: totalPhotos,
      qualifiedCount: qualified,
      qualifyRate: ((qualified / totalPhotos) * 100).toFixed(0) + "%",
      execPerson: execPerson.name,
      reviewer: reviewer.name,
      reviewStatus: reviewStatuses[i % reviewStatuses.length],
    };
  });
}

function genDiRewards(act: DiActivity) {
  return Array.from({ length: act.signedAgreements }, (_, i) => {
    const terminal = samplePeople[i % samplePeople.length];
    const rewardStatuses = ["已发放", "待发放", "未达标"];
    const rewardAmt = Math.floor(act.applyAmount / Math.max(1, act.signedAgreements));
    return {
      id: `RW${pad(i + 1, 5)}`,
      terminalCode: `T${pad(i * 3 + 1, 5)}`,
      terminalName: `${terminal.orgName}终端${i + 1}`,
      agreementCode: `AGR${pad(20260000 + i + 1, 8)}`,
      agreementName: `${act.actName}-协议${i + 1}`,
      rewardAmount: i % 3 === 2 ? 0 : rewardAmt,
      rewardStatus: rewardStatuses[i % rewardStatuses.length],
      issuedDate: i % 3 === 2 ? "-" : `2026-${pad(4 + (i % 3))}-${pad((i % 25) + 1)}`,
    };
  });
}

function genDiScanCodes(agreement: ReturnType<typeof genDiAgreements>[0]) {
  const baseN = parseInt(agreement.id.replace(/\D/g, "")) % 12;
  return Array.from({ length: 8 + baseN }, (_, i) => ({
    id: `SC${pad(i + 1, 6)}`,
    scanCode: `XF${pad(i * 7 + 1000001, 7)}`,
    scanTime: `2026-04-${pad((i % 25) + 1)} ${pad(9 + (i % 12), 2)}:${pad((i * 7) % 60, 2)}:00`,
    productCode: sampleProducts[i % sampleProducts.length].code,
    productName: sampleProducts[i % sampleProducts.length].name,
    scanResult: i % 5 === 0 ? "无效" : "有效",
  }));
}

function DiExportProgressModal({ onClose }: { onClose: () => void }) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) { clearInterval(timer); return 100; }
        return Math.min(p + Math.floor(Math.random() * 15) + 5, 100);
      });
    }, 400);
    return () => clearInterval(timer);
  }, []);
  const done = progress >= 100;
  return (
    <div className="fixed inset-0 z-[80] bg-black/40 flex items-center justify-center">
      <div className="bg-white rounded-xl shadow-2xl w-[480px] p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="text-[14px] font-semibold text-gray-800">导出任务进度</div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700"><IconX size={16} /></button>
        </div>
        <div className="mb-3 text-[13px] text-gray-600">{done ? "导出完成，文件已准备就绪。" : "正在生成导出文件，请稍候..."}</div>
        <div className="h-2 bg-gray-100 rounded-full overflow-hidden mb-3">
          <div className="h-full bg-[#9c1f1f] rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
        </div>
        <div className="text-[12px] text-gray-500 mb-5">{progress}%</div>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-1.5 text-[12px] border border-gray-300 rounded bg-white hover:bg-gray-50">关闭</button>
          {done && <button onClick={onClose} className="px-4 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">下载文件</button>}
        </div>
      </div>
    </div>
  );
}

function DiTaskModal({ act, onClose }: { act: DiActivity; onClose: () => void }) {
  const tasks = useMemo(() => genDiTasks(act), [act]);
  const [showExport, setShowExport] = useState(false);
  const statusColors: Record<string, string> = { "已完成": "bg-green-100 text-green-700", "进行中": "bg-blue-100 text-blue-700", "即将过期": "bg-orange-100 text-orange-700", "已过期": "bg-red-100 text-red-700" };
  const qualifyColors: Record<string, string> = { "合格": "bg-green-100 text-green-700", "不合格": "bg-red-100 text-red-700", "待审核": "bg-yellow-100 text-yellow-700" };
  return (
    <div className="fixed inset-0 z-[60] bg-black/40 flex justify-end">
      <div className="bg-white shadow-xl w-[1100px] max-w-[96vw] h-full flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-[#f7f7f7] shrink-0">
          <div><div className="text-[14px] font-medium text-gray-800">查看任务</div><div className="text-[12px] text-gray-500 mt-0.5">{act.actName}</div></div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700"><IconX size={16} /></button>
        </div>
        <div className="px-4 py-2 border-b bg-white shrink-0 flex gap-2">
          <button onClick={() => setShowExport(true)} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50"><IconDownload size={12} /> 导出</button>
        </div>
        <div className="flex-1 overflow-auto">
          <table className="w-full text-[12px] border-collapse">
            <thead className="bg-[#fafafa] sticky top-0">
              <tr>{["任务状态","终端编码","终端名称","任务开始时间","任务结束时间","任务执行时间","执行人名称","协议编码","协议名称","合格状态"].map((h) => (
                <th key={h} className="border-b border-r px-3 py-2 text-left font-medium text-gray-600 whitespace-nowrap">{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {tasks.map((t) => (
                <tr key={t.id} className="hover:bg-[#fafafa]">
                  <td className="border-b border-r px-3 py-2"><span className={`inline-block rounded px-2 py-0.5 text-[11px] ${statusColors[t.taskStatus] || "bg-gray-100 text-gray-600"}`}>{t.taskStatus}</span></td>
                  <td className="border-b border-r px-3 py-2 text-[#9c1f1f]">{t.terminalCode}</td>
                  <td className="border-b border-r px-3 py-2">{t.terminalName}</td>
                  <td className="border-b border-r px-3 py-2 whitespace-nowrap">{t.taskStartDate}</td>
                  <td className="border-b border-r px-3 py-2 whitespace-nowrap">{t.taskEndDate}</td>
                  <td className="border-b border-r px-3 py-2 whitespace-nowrap">{t.taskExecDate}</td>
                  <td className="border-b border-r px-3 py-2">{t.execPersonName}</td>
                  <td className="border-b border-r px-3 py-2 text-[#9c1f1f]">{t.agreementCode}</td>
                  <td className="border-b border-r px-3 py-2">{t.agreementName}</td>
                  <td className="border-b px-3 py-2"><span className={`inline-block rounded px-2 py-0.5 text-[11px] ${qualifyColors[t.qualifyStatus] || "bg-gray-100 text-gray-600"}`}>{t.qualifyStatus}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t bg-[#f7f7f7] shrink-0 flex justify-end">
          <button onClick={onClose} className="px-4 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">关闭</button>
        </div>
      </div>
      {showExport && <DiExportProgressModal onClose={() => setShowExport(false)} />}
    </div>
  );
}

function DiExecutionModal({ act, onClose, title }: { act: DiActivity; onClose: () => void; title?: string }) {
  const executions = useMemo(() => genDiExecutions(act), [act]);
  const [showExport, setShowExport] = useState(false);
  const reviewColors: Record<string, string> = { "已通过": "bg-green-100 text-green-700", "待审核": "bg-yellow-100 text-yellow-700", "已拒绝": "bg-red-100 text-red-700" };
  return (
    <div className="fixed inset-0 z-[60] bg-black/40 flex justify-end">
      <div className="bg-white shadow-xl w-[960px] max-w-[96vw] h-full flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-[#f7f7f7] shrink-0">
          <div><div className="text-[14px] font-medium text-gray-800">{title || "查看执行记录"}</div><div className="text-[12px] text-gray-500 mt-0.5">{act.actName}</div></div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700"><IconX size={16} /></button>
        </div>
        <div className="px-4 py-2 border-b bg-white shrink-0 flex gap-2">
          <button onClick={() => setShowExport(true)} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50"><IconDownload size={12} /> 导出</button>
        </div>
        <div className="flex-1 overflow-auto">
          <table className="w-full text-[12px] border-collapse">
            <thead className="bg-[#fafafa] sticky top-0">
              <tr>{["终端编码","终端名称","提交照片数量","合格数量","达标率","执行人","审核人","审核状态"].map((h) => (
                <th key={h} className="border-b border-r px-3 py-2 text-left font-medium text-gray-600 whitespace-nowrap">{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {executions.map((ex) => (
                <tr key={ex.id} className="hover:bg-[#fafafa]">
                  <td className="border-b border-r px-3 py-2 text-[#9c1f1f]">{ex.terminalCode}</td>
                  <td className="border-b border-r px-3 py-2">{ex.terminalName}</td>
                  <td className="border-b border-r px-3 py-2 text-center">{ex.photoCount}</td>
                  <td className="border-b border-r px-3 py-2 text-center">{ex.qualifiedCount}</td>
                  <td className="border-b border-r px-3 py-2 text-center">{ex.qualifyRate}</td>
                  <td className="border-b border-r px-3 py-2">{ex.execPerson}</td>
                  <td className="border-b border-r px-3 py-2">{ex.reviewer}</td>
                  <td className="border-b px-3 py-2"><span className={`inline-block rounded px-2 py-0.5 text-[11px] ${reviewColors[ex.reviewStatus] || "bg-gray-100 text-gray-600"}`}>{ex.reviewStatus}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t bg-[#f7f7f7] shrink-0 flex justify-end">
          <button onClick={onClose} className="px-4 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">关闭</button>
        </div>
      </div>
      {showExport && <DiExportProgressModal onClose={() => setShowExport(false)} />}
    </div>
  );
}

function DiScanCodeModal({ agreement, onClose }: { agreement: ReturnType<typeof genDiAgreements>[0]; onClose: () => void }) {
  const codes = useMemo(() => genDiScanCodes(agreement), [agreement]);
  const [showExport, setShowExport] = useState(false);
  return (
    <div className="fixed inset-0 z-[70] bg-black/40 flex justify-end">
      <div className="bg-white shadow-xl w-[820px] max-w-[96vw] h-full flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-[#f7f7f7] shrink-0">
          <div><div className="text-[14px] font-medium text-gray-800">终端扫码记录</div><div className="text-[12px] text-gray-500 mt-0.5">{agreement.terminalName} · {agreement.agreementName}</div></div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700"><IconX size={16} /></button>
        </div>
        <div className="px-4 py-2 border-b bg-white shrink-0 flex gap-2">
          <button onClick={() => setShowExport(true)} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50"><IconDownload size={12} /> 导出</button>
        </div>
        <div className="flex-1 overflow-auto">
          <table className="w-full text-[12px] border-collapse">
            <thead className="bg-[#fafafa] sticky top-0">
              <tr>{["序号","扫码码值","扫码时间","产品编码","产品名称","扫码结果"].map((h) => (
                <th key={h} className="border-b border-r px-3 py-2 text-left font-medium text-gray-600 whitespace-nowrap">{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {codes.map((c, idx) => (
                <tr key={c.id} className="hover:bg-[#fafafa]">
                  <td className="border-b border-r px-3 py-2 text-gray-500">{idx + 1}</td>
                  <td className="border-b border-r px-3 py-2 font-mono text-[11px]">{c.scanCode}</td>
                  <td className="border-b border-r px-3 py-2 whitespace-nowrap">{c.scanTime}</td>
                  <td className="border-b border-r px-3 py-2 text-[#9c1f1f]">{c.productCode}</td>
                  <td className="border-b border-r px-3 py-2">{c.productName}</td>
                  <td className="border-b px-3 py-2"><span className={`inline-block rounded px-2 py-0.5 text-[11px] ${c.scanResult === "有效" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>{c.scanResult}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t bg-[#f7f7f7] shrink-0 flex justify-end">
          <button onClick={onClose} className="px-4 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">关闭</button>
        </div>
      </div>
      {showExport && <DiExportProgressModal onClose={() => setShowExport(false)} />}
    </div>
  );
}

function DiAgreementModal({ act, onClose }: { act: DiActivity; onClose: () => void }) {
  const agreements = useMemo(() => genDiAgreements(act), [act]);
  const [showExport, setShowExport] = useState(false);
  const [taskTarget, setTaskTarget] = useState<(typeof agreements)[0] | null>(null);
  const [execTarget, setExecTarget] = useState<(typeof agreements)[0] | null>(null);
  const [scanTarget, setScanTarget] = useState<(typeof agreements)[0] | null>(null);
  const statusColors: Record<string, string> = { "进行中": "bg-blue-100 text-blue-700", "已结束": "bg-gray-100 text-gray-600", "已终止": "bg-red-100 text-red-700" };
  const signColors: Record<string, string> = { "已签署": "bg-green-100 text-green-700", "待签署": "bg-yellow-100 text-yellow-700" };
  const rewardColors: Record<string, string> = { "已发放": "bg-green-100 text-green-700", "待发放": "bg-blue-100 text-blue-700", "未达标": "bg-gray-100 text-gray-600" };
  return (
    <div className="fixed inset-0 z-[60] bg-black/40 flex justify-end">
      <div className="bg-white shadow-xl w-[1200px] max-w-[96vw] h-full flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-[#f7f7f7] shrink-0">
          <div><div className="text-[14px] font-medium text-gray-800">查看协议</div><div className="text-[12px] text-gray-500 mt-0.5">{act.actName}</div></div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700"><IconX size={16} /></button>
        </div>
        <div className="px-4 py-2 border-b bg-white shrink-0 flex gap-2">
          <button onClick={() => setShowExport(true)} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50"><IconDownload size={12} /> 导出</button>
        </div>
        <div className="flex-1 overflow-auto">
          <table className="w-full text-[12px] border-collapse">
            <thead className="bg-[#fafafa] sticky top-0">
              <tr>{["协议编码","协议名称","终端编码","终端名称","协议开始时间","协议结束时间","协议状态","签署状态","奖励状态","扫码达标","合格任务数","人工审核数","操作"].map((h) => (
                <th key={h} className="border-b border-r px-3 py-2 text-left font-medium text-gray-600 whitespace-nowrap">{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {agreements.map((ag) => (
                <tr key={ag.id} className="hover:bg-[#fafafa]">
                  <td className="border-b border-r px-3 py-2 text-[#9c1f1f]">{ag.agreementCode}</td>
                  <td className="border-b border-r px-3 py-2 max-w-[160px] truncate">{ag.agreementName}</td>
                  <td className="border-b border-r px-3 py-2 text-[#9c1f1f]">{ag.terminalCode}</td>
                  <td className="border-b border-r px-3 py-2">{ag.terminalName}</td>
                  <td className="border-b border-r px-3 py-2 whitespace-nowrap">{ag.validStartDate}</td>
                  <td className="border-b border-r px-3 py-2 whitespace-nowrap">{ag.validEndDate}</td>
                  <td className="border-b border-r px-3 py-2"><span className={`inline-block rounded px-2 py-0.5 text-[11px] ${statusColors[ag.agreementStatus] || "bg-gray-100 text-gray-600"}`}>{ag.agreementStatus}</span></td>
                  <td className="border-b border-r px-3 py-2"><span className={`inline-block rounded px-2 py-0.5 text-[11px] ${signColors[ag.signStatus] || "bg-gray-100 text-gray-600"}`}>{ag.signStatus}</span></td>
                  <td className="border-b border-r px-3 py-2"><span className={`inline-block rounded px-2 py-0.5 text-[11px] ${rewardColors[ag.rewardStatus] || "bg-gray-100 text-gray-600"}`}>{ag.rewardStatus}</span></td>
                  <td className="border-b border-r px-3 py-2 text-center">{ag.scanQualified}</td>
                  <td className="border-b border-r px-3 py-2 text-center">{ag.qualifiedTaskCount}</td>
                  <td className="border-b border-r px-3 py-2 text-center">{ag.manualReviewCount}</td>
                  <td className="border-b px-3 py-2">
                    <div className="flex gap-1 flex-wrap min-w-[200px]">
                      <button onClick={() => setTaskTarget(ag)} className="text-[11px] text-[#9c1f1f] hover:underline whitespace-nowrap">查看任务</button>
                      <button onClick={() => setExecTarget(ag)} className="text-[11px] text-[#9c1f1f] hover:underline whitespace-nowrap">查看执行记录</button>
                      <button onClick={() => setScanTarget(ag)} className="text-[11px] text-[#9c1f1f] hover:underline whitespace-nowrap">扫码记录</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t bg-[#f7f7f7] shrink-0 flex justify-end">
          <button onClick={onClose} className="px-4 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">关闭</button>
        </div>
      </div>
      {showExport && <DiExportProgressModal onClose={() => setShowExport(false)} />}
      {taskTarget && <DiTaskModal act={act} onClose={() => setTaskTarget(null)} />}
      {execTarget && <DiExecutionModal act={act} onClose={() => setExecTarget(null)} title="查看执行记录（协议）" />}
      {scanTarget && <DiScanCodeModal agreement={scanTarget} onClose={() => setScanTarget(null)} />}
    </div>
  );
}

function DiRewardModal({ act, onClose }: { act: DiActivity; onClose: () => void }) {
  const rewards = useMemo(() => genDiRewards(act), [act]);
  const [showExport, setShowExport] = useState(false);
  const rewardColors: Record<string, string> = { "已发放": "bg-green-100 text-green-700", "待发放": "bg-blue-100 text-blue-700", "未达标": "bg-gray-100 text-gray-600" };
  return (
    <div className="fixed inset-0 z-[60] bg-black/40 flex justify-end">
      <div className="bg-white shadow-xl w-[960px] max-w-[96vw] h-full flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-[#f7f7f7] shrink-0">
          <div><div className="text-[14px] font-medium text-gray-800">查看奖励</div><div className="text-[12px] text-gray-500 mt-0.5">{act.actName}</div></div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700"><IconX size={16} /></button>
        </div>
        <div className="px-4 py-2 border-b bg-white shrink-0 flex gap-2">
          <button onClick={() => setShowExport(true)} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50"><IconDownload size={12} /> 导出</button>
        </div>
        <div className="flex-1 overflow-auto">
          <table className="w-full text-[12px] border-collapse">
            <thead className="bg-[#fafafa] sticky top-0">
              <tr>{["终端编码","终端名称","协议编码","协议名称","奖励金额(元)","奖励状态","发放日期"].map((h) => (
                <th key={h} className="border-b border-r px-3 py-2 text-left font-medium text-gray-600 whitespace-nowrap">{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {rewards.map((rw) => (
                <tr key={rw.id} className="hover:bg-[#fafafa]">
                  <td className="border-b border-r px-3 py-2 text-[#9c1f1f]">{rw.terminalCode}</td>
                  <td className="border-b border-r px-3 py-2">{rw.terminalName}</td>
                  <td className="border-b border-r px-3 py-2 text-[#9c1f1f]">{rw.agreementCode}</td>
                  <td className="border-b border-r px-3 py-2 max-w-[160px] truncate">{rw.agreementName}</td>
                  <td className="border-b border-r px-3 py-2 text-right">{rw.rewardAmount > 0 ? rw.rewardAmount.toLocaleString() : "-"}</td>
                  <td className="border-b border-r px-3 py-2"><span className={`inline-block rounded px-2 py-0.5 text-[11px] ${rewardColors[rw.rewardStatus] || "bg-gray-100 text-gray-600"}`}>{rw.rewardStatus}</span></td>
                  <td className="border-b px-3 py-2">{rw.issuedDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t bg-[#f7f7f7] shrink-0 flex justify-end">
          <button onClick={onClose} className="px-4 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">关闭</button>
        </div>
      </div>
      {showExport && <DiExportProgressModal onClose={() => setShowExport(false)} />}
    </div>
  );
}

function DiSettlementModal({ act, onClose, readonly = false }: { act: DiActivity; onClose: () => void; readonly?: boolean }) {
  const { annotationMode, annotations, addAnnotation } = useContext(AnnotationContext);
  const agreements = useMemo(() => genDiAgreements(act), [act]);
  const issuedAgreements = useMemo(() => agreements.filter((ag) => ag.rewardStatus === "已发放"), [agreements]);
  const unissuedAgreements = useMemo(() => agreements.filter((ag) => ag.rewardStatus === "待发放"), [agreements]);
  const [confirmed, setConfirmed] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [reportGenerated, setReportGenerated] = useState(false);
  const hasActiveAgreements = act.activeAgreements > 0;
  const perAmt = Math.floor(act.applyAmount / Math.max(1, act.signedAgreements));
  const unissuedAmt = unissuedAgreements.length * perAmt;

  // 活动执行细则
  const defaultExecDetail = `一、活动时间：${act.actStartDate}—${act.actEndDate}
二、活动区域：${act.responsibleOrgName}
三、活动内容：针对${act.responsibleOrgName}${act.actName}终端，进行6个面陈列，陈列周期3个月。陈列费用20元/面/月，预计陈列终端20家。
费用预算：20家*20元/面/月*6个面*3个月=7200元。`;
  const [execDetail, setExecDetail] = useState(defaultExecDetail);

  // 关联协议模板
  const INIT_TEMPLATES = [
    {
      id: "TPL001",
      code: `ZDXY${act.actCode.slice(-12)}02`,
      name: `${act.actName.slice(0, 8)}-货架陈列6面`,
      signStart: `${act.actStartDate} 00:00:00`,
      signEnd: `${act.actEndDate.slice(0, 7)}-31 23:59:59`,
    },
  ];
  const [templates, setTemplates] = useState(INIT_TEMPLATES);
  const [expandedTpl, setExpandedTpl] = useState<string | null>("TPL001");
  const [showAddTpl, setShowAddTpl] = useState(false);
  const [newTplName, setNewTplName] = useState("");

  const addTemplate = () => {
    if (!newTplName.trim()) return;
    const id = `TPL${pad(templates.length + 1, 3)}`;
    setTemplates((prev) => [
      ...prev,
      {
        id,
        code: `ZDXY${act.actCode.slice(-10)}${pad(templates.length + 2, 2)}`,
        name: newTplName.trim(),
        signStart: `${act.actStartDate} 00:00:00`,
        signEnd: `${act.actEndDate.slice(0, 7)}-31 23:59:59`,
      },
    ]);
    setNewTplName("");
    setShowAddTpl(false);
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/40 flex items-start justify-center pt-8 overflow-auto">
      <div className="bg-white rounded-xl shadow-2xl w-[1100px] max-w-[96vw] flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-5 py-4 border-b bg-[#f7f7f7] shrink-0 rounded-t-xl">
          <div><div className="text-[14px] font-semibold text-gray-800">{readonly ? "查看活动结算" : "活动结算"}</div><div className="text-[12px] text-gray-500 mt-0.5">{act.actName}</div></div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700"><IconX size={16} /></button>
        </div>
        <div className="flex-1 overflow-auto p-5 space-y-5">
          <div className="grid grid-cols-3 gap-4 text-[12px]">
            {([
              ["活动编码", <span className="text-[#9c1f1f] font-medium">{act.actCode}</span>],
              ["活动名称", act.actName],
              ["活动时间", `${act.actStartDate} ~ ${act.actEndDate}`],
              ["负责人编码", act.responsiblePersonCode],
              ["负责人名称", act.responsiblePersonName],
              ["负责人组织", act.responsibleOrgName],
              ["分公司编码", act.branchCode],
              ["分公司名称", act.branchName],
            ] as [string, React.ReactNode][]).map(([label, val], i) => (
              <div key={i} className="flex gap-2">
                <span className="text-gray-500 shrink-0">{label}：</span>
                <span className="text-gray-800">{val}</span>
              </div>
            ))}
            {/* 兑付率 */}
            <div className="flex gap-2 items-center">
              <span className="text-gray-500 shrink-0">兑付率：</span>
              <span className="text-gray-800">
                {act.issuedAgreements > 0 ? ((act.signedAgreements / act.issuedAgreements) * 100).toFixed(1) + "%" : "-"}
              </span>
              {annotations.filter((a) => a.page === "直投活动数据报表 / 活动结算" && a.target === "兑付率" && a.content.trim()).map((n) => <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>)}
              {annotationMode && <AddAnnotationButton onClick={() => addAnnotation("直投活动数据报表 / 活动结算", "兑付率")} />}
            </div>
            {/* 费用兑付比 */}
            <div className="flex gap-2 items-center">
              <span className="text-gray-500 shrink-0">费用兑付比：</span>
              <span className="text-gray-800">
                {act.applyAmount > 0 ? ((act.issuedAmount / act.applyAmount) * 100).toFixed(1) + "%" : "-"}
              </span>
              {annotations.filter((a) => a.page === "直投活动数据报表 / 活动结算" && a.target === "费用兑付比" && a.content.trim()).map((n) => <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>)}
              {annotationMode && <AddAnnotationButton onClick={() => addAnnotation("直投活动数据报表 / 活动结算", "费用兑付比")} />}
            </div>
          </div>

          {/* 活动执行细则 */}
          <div className="border border-gray-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 bg-[#fafafa] border-b border-gray-200 flex items-center gap-1.5">
              <span className="text-[13px] font-medium text-gray-700">活动执行细则</span>
              {annotations.filter((a) => a.page === "直投活动数据报表 / 活动结算" && a.target === "活动执行细则" && a.content.trim()).map((n) => <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>)}
              {annotationMode && <AddAnnotationButton onClick={() => addAnnotation("直投活动数据报表 / 活动结算", "活动执行细则")} />}
            </div>
            <div className="px-4 py-3 text-[12px] leading-6 text-gray-700 whitespace-pre-wrap bg-white">
              {execDetail}
            </div>
          </div>

          {/* 关联协议模板 */}
          <div className="border border-gray-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 bg-[#fafafa] border-b border-gray-200 flex items-center gap-1.5">
              <div className="text-[13px] font-medium text-gray-700">关联协议模板</div>
              {annotations.filter((a) => a.page === "直投活动数据报表 / 活动结算" && a.target === "关联协议模板" && a.content.trim()).map((n) => <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>)}
              {annotationMode && <AddAnnotationButton onClick={() => addAnnotation("直投活动数据报表 / 活动结算", "关联协议模板")} />}
            </div>

            <table className="w-full text-[12px] border-collapse">
              <thead className="bg-white">
                <tr>
                  <th className="border-b border-r px-4 py-2.5 text-left font-medium text-gray-600">协议模板编码</th>
                  <th className="border-b border-r px-4 py-2.5 text-left font-medium text-gray-600">协议模板名称</th>
                  <th className="border-b px-4 py-2.5 text-left font-medium text-gray-600">操作</th>
                </tr>
              </thead>
              <tbody>
                {templates.map((tpl) => (
                  <React.Fragment key={tpl.id}>
                    <tr className="hover:bg-[#fafafa]">
                      <td className="border-b border-r px-4 py-2.5 font-mono text-[11px] text-gray-600">{tpl.code}</td>
                      <td className="border-b border-r px-4 py-2.5 text-gray-800">{tpl.name}</td>
                      <td className="border-b px-4 py-2.5">
                        <button
                          onClick={() => setExpandedTpl(expandedTpl === tpl.id ? null : tpl.id)}
                          className="text-[#9c1f1f] hover:underline text-[12px]"
                        >
                          查看
                        </button>
                      </td>
                    </tr>
                    {expandedTpl === tpl.id && (
                      <tr key={`${tpl.id}-detail`}>
                        <td colSpan={3} className="border-b bg-[#fafafa] px-4 py-3">
                          <div className="flex items-center gap-2 text-[12px] text-gray-600">
                            <span className="text-gray-500">协议签署期</span>
                            <span className="inline-flex items-center gap-1.5 rounded border border-gray-200 bg-white px-3 py-1">
                              <svg className="text-gray-400" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                              </svg>
                              {tpl.signStart}
                            </span>
                            <span className="text-gray-400">至</span>
                            <span className="inline-flex items-center gap-1.5 rounded border border-gray-200 bg-white px-3 py-1">
                              <svg className="text-gray-400" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                              </svg>
                              {tpl.signEnd}
                            </span>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
                {templates.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-4 py-6 text-center text-[12px] text-gray-400">暂无协议模板</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-3 gap-3 text-[12px]">
            {/* 活动申请金额 */}
            <div className="rounded-lg border bg-[#fafafa] p-3">
              <div className="flex items-center gap-1 text-gray-500 mb-1">
                <span>活动申请金额</span>
                {annotations.filter((a) => a.page === "直投活动数据报表 / 活动结算" && a.target === "活动申请金额" && a.content.trim()).map((n) => <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>)}
                {annotationMode && <AddAnnotationButton onClick={() => addAnnotation("直投活动数据报表 / 活动结算", "活动申请金额")} />}
              </div>
              <div className="text-[16px] font-semibold text-gray-800">¥ {act.applyAmount.toLocaleString()}</div>
            </div>
            {/* 已发放金额 */}
            <div className="rounded-lg border bg-[#fafafa] p-3">
              <div className="flex items-center gap-1 text-gray-500 mb-1">
                <span>已发放金额</span>
                {annotations.filter((a) => a.page === "直投活动数据报表 / 活动结算" && a.target === "已发放金额" && a.content.trim()).map((n) => <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>)}
                {annotationMode && <AddAnnotationButton onClick={() => addAnnotation("直投活动数据报表 / 活动结算", "已发放金额")} />}
              </div>
              <div className="text-[16px] font-semibold text-green-700">¥ {act.issuedAmount.toLocaleString()}</div>
            </div>
            {/* 未发放金额 */}
            <div className="rounded-lg border bg-[#fafafa] p-3">
              <div className="flex items-center gap-1 text-gray-500 mb-1">
                <span>未发放金额（将退回）</span>
                {annotations.filter((a) => a.page === "直投活动数据报表 / 活动结算" && a.target === "未发放金额" && a.content.trim()).map((n) => <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>)}
                {annotationMode && <AddAnnotationButton onClick={() => addAnnotation("直投活动数据报表 / 活动结算", "未发放金额")} />}
              </div>
              <div className="text-[16px] font-semibold text-[#9c1f1f]">¥ {unissuedAmt.toLocaleString()}</div>
            </div>
          </div>
          {hasActiveAgreements && (
            <div className="rounded-lg border border-orange-200 bg-orange-50 px-4 py-3 text-[12px] text-orange-800">
              <span className="font-medium">注意：</span>当前活动下存在 {act.activeAgreements} 个进行中协议，提交活动结算时将无法通过校验。
            </div>
          )}
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <span className="text-[13px] font-medium text-gray-700">已发放奖励协议信息 ({issuedAgreements.length} 条)</span>
              {annotations.filter((a) => a.page === "直投活动数据报表 / 活动结算" && a.target === "已发放奖励协议信息" && a.content.trim()).map((n) => <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>)}
              {annotationMode && <AddAnnotationButton onClick={() => addAnnotation("直投活动数据报表 / 活动结算", "已发放奖励协议信息")} />}
            </div>
            <div className="border rounded overflow-hidden">
              <table className="w-full text-[12px] border-collapse">
                <thead className="bg-[#fafafa]">
                  <tr>{["协议编码","协议名称","终端编码","终端名称","发放金额(元)"].map((h) => (
                    <th key={h} className="border-b border-r px-3 py-2 text-left font-medium text-gray-600">{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {issuedAgreements.slice(0, 5).map((ag) => (
                    <tr key={ag.id} className="hover:bg-[#fafafa]">
                      <td className="border-b border-r px-3 py-2 text-[#9c1f1f]">{ag.agreementCode}</td>
                      <td className="border-b border-r px-3 py-2">{ag.agreementName}</td>
                      <td className="border-b border-r px-3 py-2 text-[#9c1f1f]">{ag.terminalCode}</td>
                      <td className="border-b border-r px-3 py-2">{ag.terminalName}</td>
                      <td className="border-b px-3 py-2 text-right">{perAmt.toLocaleString()}</td>
                    </tr>
                  ))}
                  {issuedAgreements.length > 5 && <tr><td colSpan={5} className="px-3 py-2 text-[11px] text-gray-400 text-center">...共 {issuedAgreements.length} 条，仅展示前5条</td></tr>}
                  {issuedAgreements.length === 0 && <tr><td colSpan={5} className="px-3 py-2 text-[12px] text-gray-400 text-center">暂无已发放协议</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <span className="text-[13px] font-medium text-gray-700">未发放奖励协议信息 ({unissuedAgreements.length} 条)</span>
              {annotations.filter((a) => a.page === "直投活动数据报表 / 活动结算" && a.target === "未发放奖励协议信息" && a.content.trim()).map((n) => <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>)}
              {annotationMode && <AddAnnotationButton onClick={() => addAnnotation("直投活动数据报表 / 活动结算", "未发放奖励协议信息")} />}
            </div>
            <div className="border rounded overflow-hidden">
              <table className="w-full text-[12px] border-collapse">
                <thead className="bg-[#fafafa]">
                  <tr>{["协议编码","协议名称","终端编码","终端名称","扫码是否达标","合格任务数量","退回金额(元)"].map((h) => (
                    <th key={h} className="border-b border-r px-3 py-2 text-left font-medium text-gray-600">{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {unissuedAgreements.slice(0, 5).map((ag) => (
                    <tr key={ag.id} className="hover:bg-[#fafafa]">
                      <td className="border-b border-r px-3 py-2 text-[#9c1f1f]">{ag.agreementCode}</td>
                      <td className="border-b border-r px-3 py-2">{ag.agreementName}</td>
                      <td className="border-b border-r px-3 py-2 text-[#9c1f1f]">{ag.terminalCode}</td>
                      <td className="border-b border-r px-3 py-2">{ag.terminalName}</td>
                      <td className="border-b border-r px-3 py-2 text-center">
                        <span className={`inline-block rounded px-2 py-0.5 text-[11px] ${ag.scanQualified === "是" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>{ag.scanQualified}</span>
                      </td>
                      <td className="border-b border-r px-3 py-2 text-center">{ag.qualifiedTaskCount}</td>
                      <td className="border-b px-3 py-2 text-right">{perAmt.toLocaleString()}</td>
                    </tr>
                  ))}
                  {unissuedAgreements.length > 5 && <tr><td colSpan={7} className="px-3 py-2 text-[11px] text-gray-400 text-center">...共 {unissuedAgreements.length} 条，仅展示前5条</td></tr>}
                  {unissuedAgreements.length === 0 && <tr><td colSpan={7} className="px-3 py-2 text-[12px] text-gray-400 text-center">暂无未发放协议</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
          <div className="text-[12px] text-red-600 font-medium px-1">
            注：未兑付终端，由分公司自行与终端协商处理。
          </div>
          {reportGenerated && <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-[12px] text-green-800">结算报告已生成并上传至附件，可在活动详情页中下载。</div>}
          {confirmed && <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-[12px] text-green-800">活动结算申请已提交成功，等待审批。</div>}
        </div>
        {readonly ? (
          <div className="px-5 py-4 border-t bg-[#f7f7f7] shrink-0 rounded-b-xl flex justify-end">
            <button onClick={onClose} className="px-4 py-1.5 text-[12px] border border-gray-300 rounded bg-white hover:bg-gray-50">关闭</button>
          </div>
        ) : (
          <div className="px-5 py-4 border-t bg-[#f7f7f7] shrink-0 rounded-b-xl flex justify-between items-center">
            <div className="flex items-center gap-1">
              <button onClick={() => setReportGenerated(true)} className="px-4 py-1.5 text-[12px] border border-[#9c1f1f] text-[#9c1f1f] rounded bg-white hover:bg-[#fef2f2]">生成结算报告</button>
              {annotations.filter((a) => a.page === "直投活动数据报表 / 活动结算" && a.target === "生成结算报告" && a.content.trim()).map((n) => <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>)}
              {annotationMode && <AddAnnotationButton onClick={() => addAnnotation("直投活动数据报表 / 活动结算", "生成结算报告")} />}
            </div>
            <div className="flex gap-2 items-center">
              <button onClick={onClose} className="px-4 py-1.5 text-[12px] border border-gray-300 rounded bg-white hover:bg-gray-50">取消</button>
              <div className="flex items-center gap-1">
                <button onClick={() => setShowConfirmDialog(true)} disabled={confirmed} className="px-4 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919] disabled:opacity-50 disabled:cursor-not-allowed">
                  {confirmed ? "已提交" : "确认"}
                </button>
                {annotations.filter((a) => a.page === "直投活动数据报表 / 活动结算" && a.target === "确认" && a.content.trim()).map((n) => <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>)}
                {annotationMode && <AddAnnotationButton onClick={() => addAnnotation("直投活动数据报表 / 活动结算", "确认")} />}
              </div>
            </div>
          </div>
        )}
      </div>
      {showConfirmDialog && (
        <div className="fixed inset-0 z-[80] bg-black/40 flex items-center justify-center">
          <div className="bg-white rounded-xl shadow-2xl w-[440px] p-6">
            <div className="text-[14px] font-semibold text-gray-800 mb-3">提交活动结算确认</div>
            {hasActiveAgreements
              ? <div className="text-[13px] text-red-600 mb-4">当前活动下存在 {act.activeAgreements} 个进行中协议，无法发起活动结算。请确认所有协议均已结束后再提交。</div>
              : <div className="text-[13px] text-gray-600 mb-4">确认提交活动结算？提交后未发放金额将退回至原预算，此操作不可撤销。</div>
            }
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowConfirmDialog(false)} className="px-4 py-1.5 text-[12px] border border-gray-300 rounded bg-white hover:bg-gray-50">取消</button>
              {!hasActiveAgreements && (
                <span className="inline-flex items-center gap-1">
                  <button onClick={() => { setConfirmed(true); setShowConfirmDialog(false); }} className="px-4 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">确认提交</button>
                  {annotations.filter((a) => a.page === "直投活动数据报表 / 活动结算" && a.target === "确认提交" && a.content.trim()).map((n) => <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>)}
                  {annotationMode && <AddAnnotationButton onClick={() => addAnnotation("直投活动数据报表 / 活动结算", "确认提交")} />}
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function MainTableAnnotatedTh({
  label,
  annotations,
  annotationMode,
  addAnnotation,
}: {
  label: string;
  annotations: import("./shared").PrototypeAnnotation[];
  annotationMode: boolean;
  addAnnotation: (page: string, target: string) => void;
}) {
  const notes = annotations.filter(
    (a) => a.page === "直投活动数据报表" && a.target === label && a.content.trim()
  );
  return (
    <th className="border-b border-r px-3 py-2 text-left font-medium text-gray-600 whitespace-nowrap bg-[#fafafa]">
      <div className="flex items-center gap-1">
        <span>{label}</span>
        {notes.map((n) => (
          <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>
        ))}
        {annotationMode && (
          <AddAnnotationButton onClick={() => addAnnotation("直投活动数据报表", label)} />
        )}
      </div>
    </th>
  );
}

export function DirectInvestReportView() {
  const { annotationMode, annotations, addAnnotation } = useContext(AnnotationContext);
  const [showExport, setShowExport] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [taskAct, setTaskAct] = useState<DiActivity | null>(null);
  const [agreementAct, setAgreementAct] = useState<DiActivity | null>(null);
  const [executionAct, setExecutionAct] = useState<DiActivity | null>(null);
  const [rewardAct, setRewardAct] = useState<DiActivity | null>(null);
  const [settlementAct, setSettlementAct] = useState<DiActivity | null>(null);
  const [viewSettlementAct, setViewSettlementAct] = useState<DiActivity | null>(null);

  const filtered = useMemo(() => DIRECT_INVEST_ACTIVITIES.filter((act) => {
    const matchText = !searchText || act.actCode.includes(searchText) || act.actName.includes(searchText) || act.responsiblePersonName.includes(searchText) || act.branchName.includes(searchText);
    const matchStatus = !filterStatus || act.actStatus === filterStatus;
    return matchText && matchStatus;
  }), [searchText, filterStatus]);

  const statusColors: Record<string, string> = { "进行中": "bg-blue-100 text-blue-700", "已结束": "bg-gray-100 text-gray-600", "已终止": "bg-red-100 text-red-700" };

  // 预计算行按钮批注（避免每行重复 filter）
  const btnNotes = {
    settlement: annotations.filter((a) => a.page === "直投活动数据报表" && a.target === "发起活动结算" && a.content.trim()),
    viewSettlement: annotations.filter((a) => a.page === "直投活动数据报表" && a.target === "查看活动结算" && a.content.trim()),
    task: annotations.filter((a) => a.page === "直投活动数据报表" && a.target === "查看任务" && a.content.trim()),
    agreement: annotations.filter((a) => a.page === "直投活动数据报表" && a.target === "查看协议" && a.content.trim()),
    execution: annotations.filter((a) => a.page === "直投活动数据报表" && a.target === "查看执行记录" && a.content.trim()),
    reward: annotations.filter((a) => a.page === "直投活动数据报表" && a.target === "查看奖励" && a.content.trim()),
    genReport: annotations.filter((a) => a.page === "直投活动数据报表" && a.target === "生成结算报告" && a.content.trim()),
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#f0f2f5]">
      <div className="bg-white border-b px-4 py-3 shrink-0">
        <div className="text-[14px] font-medium text-gray-800">直投活动数据报表</div>
        <div className="text-[12px] text-gray-500 mt-0.5">渠道分利 / 分利协议管理 / 直投活动数据报表</div>
      </div>
      <div className="bg-white border-b px-4 py-3 shrink-0 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 border border-gray-300 rounded bg-white px-2 py-1.5">
          <IconSearch size={13} className="text-gray-400" />
          <input value={searchText} onChange={(e) => setSearchText(e.target.value)} placeholder="活动编码/名称/负责人/分公司" className="text-[12px] outline-none w-52" />
        </div>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white">
          <option value="">全部状态</option>
          {DI_ACT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <button onClick={() => { setSearchText(""); setFilterStatus(""); }} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50">
          <IconReset size={12} /> 重置
        </button>
        <div className="ml-auto">
          <button onClick={() => setShowExport(true)} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50">
            <IconDownload size={12} /> 导出
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-auto">
        <table className="w-full text-[12px] border-collapse bg-white">
          <thead className="sticky top-0 bg-[#fafafa] z-10">
            <tr>
              <MainTableAnnotatedTh label="活动编码" annotations={annotations} annotationMode={annotationMode} addAnnotation={addAnnotation} />
              {["活动名称","活动时间"].map((h) => (
                <th key={h} className="border-b border-r px-3 py-2 text-left font-medium text-gray-600 whitespace-nowrap bg-[#fafafa]">{h}</th>
              ))}
              <MainTableAnnotatedTh label="活动状态" annotations={annotations} annotationMode={annotationMode} addAnnotation={addAnnotation} />
              {["负责人编码","负责人名称","负责人组织编码","负责人组织名称","分公司编码","分公司名称","已下发协议","已签署协议","进行中协议","已结束协议","已终止协议"].map((h) => (
                <th key={h} className="border-b border-r px-3 py-2 text-left font-medium text-gray-600 whitespace-nowrap bg-[#fafafa]">{h}</th>
              ))}
              <MainTableAnnotatedTh label="兑付率" annotations={annotations} annotationMode={annotationMode} addAnnotation={addAnnotation} />
              {["已完成任务","待完成任务","即将过期任务","已过期任务","待人工审核","申请金额(元)","已签署金额(元)"].map((h) => (
                <th key={h} className="border-b border-r px-3 py-2 text-left font-medium text-gray-600 whitespace-nowrap bg-[#fafafa]">{h}</th>
              ))}
              <MainTableAnnotatedTh label="已发放金额(元)" annotations={annotations} annotationMode={annotationMode} addAnnotation={addAnnotation} />
              <MainTableAnnotatedTh label="费用兑付比" annotations={annotations} annotationMode={annotationMode} addAnnotation={addAnnotation} />
              {["结算金额(元)","操作"].map((h) => (
                <th key={h} className="border-b border-r px-3 py-2 text-left font-medium text-gray-600 whitespace-nowrap bg-[#fafafa]">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((act) => (
              <tr key={act.id} className="hover:bg-[#fef9f9] border-b">
                <td className="border-r px-3 py-2 text-[#9c1f1f] whitespace-nowrap">{act.actCode}</td>
                <td className="border-r px-3 py-2 max-w-[180px] truncate" title={act.actName}>{act.actName}</td>
                <td className="border-r px-3 py-2 whitespace-nowrap text-[11px]">{act.actStartDate}~{act.actEndDate}</td>
                <td className="border-r px-3 py-2"><span className={`inline-block rounded px-2 py-0.5 text-[11px] ${statusColors[act.actStatus] || "bg-gray-100 text-gray-600"}`}>{act.actStatus}</span></td>
                <td className="border-r px-3 py-2 text-[#9c1f1f]">{act.responsiblePersonCode}</td>
                <td className="border-r px-3 py-2">{act.responsiblePersonName}</td>
                <td className="border-r px-3 py-2 text-[#9c1f1f]">{act.responsibleOrgCode}</td>
                <td className="border-r px-3 py-2">{act.responsibleOrgName}</td>
                <td className="border-r px-3 py-2 text-[#9c1f1f]">{act.branchCode}</td>
                <td className="border-r px-3 py-2">{act.branchName}</td>
                <td className="border-r px-3 py-2 text-center">{act.issuedAgreements}</td>
                <td className="border-r px-3 py-2 text-center">{act.signedAgreements}</td>
                <td className="border-r px-3 py-2 text-center">{act.activeAgreements}</td>
                <td className="border-r px-3 py-2 text-center">{act.endedAgreements}</td>
                <td className="border-r px-3 py-2 text-center">{act.terminatedAgreements}</td>
                <td className="border-r px-3 py-2 text-center">{act.issuedAgreements > 0 ? ((act.signedAgreements / act.issuedAgreements) * 100).toFixed(1) + "%" : "-"}</td>
                <td className="border-r px-3 py-2 text-center">{act.completedTasks}</td>
                <td className="border-r px-3 py-2 text-center">{act.pendingTasks}</td>
                <td className="border-r px-3 py-2 text-center">{act.expiringTasks > 0 ? <span className="text-orange-600 font-medium">{act.expiringTasks}</span> : act.expiringTasks}</td>
                <td className="border-r px-3 py-2 text-center">{act.expiredTasks > 0 ? <span className="text-red-600">{act.expiredTasks}</span> : act.expiredTasks}</td>
                <td className="border-r px-3 py-2 text-center">{act.manualReviewRecords > 0 ? <span className="text-[#9c1f1f] font-medium">{act.manualReviewRecords}</span> : act.manualReviewRecords}</td>
                <td className="border-r px-3 py-2 text-right">{act.applyAmount.toLocaleString()}</td>
                <td className="border-r px-3 py-2 text-right">{act.signedAmount.toLocaleString()}</td>
                <td className="border-r px-3 py-2 text-right text-green-700">{act.issuedAmount.toLocaleString()}</td>
                <td className="border-r px-3 py-2 text-center">{act.applyAmount > 0 ? ((act.issuedAmount / act.applyAmount) * 100).toFixed(1) + "%" : "-"}</td>
                <td className="border-r px-3 py-2 text-right">{act.settledAmount.toLocaleString()}</td>
                <td className="px-3 py-2">
                  <div className="flex gap-1 flex-wrap min-w-[260px]">
                    <span className="inline-flex items-center gap-0.5">
                      <button onClick={() => setSettlementAct(act)} className="text-[11px] border border-[#9c1f1f] text-[#9c1f1f] rounded px-2 py-0.5 hover:bg-[#fef2f2] whitespace-nowrap">发起活动结算</button>
                      {btnNotes.settlement.map((n) => <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>)}
                      {annotationMode && <AddAnnotationButton onClick={() => addAnnotation("直投活动数据报表", "发起活动结算")} />}
                    </span>
                    <span className="inline-flex items-center gap-0.5">
                      <button onClick={() => setViewSettlementAct(act)} className="text-[11px] border border-gray-300 rounded px-2 py-0.5 hover:bg-gray-50 whitespace-nowrap">查看活动结算</button>
                      {btnNotes.viewSettlement.map((n) => <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>)}
                      {annotationMode && <AddAnnotationButton onClick={() => addAnnotation("直投活动数据报表", "查看活动结算")} />}
                    </span>
                    <span className="inline-flex items-center gap-0.5">
                      <button onClick={() => setTaskAct(act)} className="text-[11px] border border-gray-300 rounded px-2 py-0.5 hover:bg-gray-50 whitespace-nowrap">查看任务</button>
                      {btnNotes.task.map((n) => <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>)}
                      {annotationMode && <AddAnnotationButton onClick={() => addAnnotation("直投活动数据报表", "查看任务")} />}
                    </span>
                    <span className="inline-flex items-center gap-0.5">
                      <button onClick={() => setAgreementAct(act)} className="text-[11px] border border-gray-300 rounded px-2 py-0.5 hover:bg-gray-50 whitespace-nowrap">查看协议</button>
                      {btnNotes.agreement.map((n) => <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>)}
                      {annotationMode && <AddAnnotationButton onClick={() => addAnnotation("直投活动数据报表", "查看协议")} />}
                    </span>
                    <span className="inline-flex items-center gap-0.5">
                      <button onClick={() => setExecutionAct(act)} className="text-[11px] border border-gray-300 rounded px-2 py-0.5 hover:bg-gray-50 whitespace-nowrap">查看执行记录</button>
                      {btnNotes.execution.map((n) => <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>)}
                      {annotationMode && <AddAnnotationButton onClick={() => addAnnotation("直投活动数据报表", "查看执行记录")} />}
                    </span>
                    <span className="inline-flex items-center gap-0.5">
                      <button onClick={() => setRewardAct(act)} className="text-[11px] border border-gray-300 rounded px-2 py-0.5 hover:bg-gray-50 whitespace-nowrap">查看奖励</button>
                      {btnNotes.reward.map((n) => <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>)}
                      {annotationMode && <AddAnnotationButton onClick={() => addAnnotation("直投活动数据报表", "查看奖励")} />}
                    </span>
                    <span className="inline-flex items-center gap-0.5">
                      <button onClick={() => { const a = document.createElement("a"); a.href = "#"; a.download = `${act.actName}_结算报告.pdf`; a.click(); }} className="text-[11px] border border-gray-300 rounded px-2 py-0.5 hover:bg-gray-50 whitespace-nowrap">生成结算报告</button>
                      {btnNotes.genReport.map((n) => <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>)}
                      {annotationMode && <AddAnnotationButton onClick={() => addAnnotation("直投活动数据报表", "生成结算报告")} />}
                    </span>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={27} className="px-3 py-8 text-center text-[12px] text-gray-400">暂无数据</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="bg-white border-t px-4 py-2 shrink-0 flex items-center justify-between text-[12px] text-gray-600">
        <span>共 {filtered.length} 条</span>
        <div className="flex items-center gap-1">
          <button className="px-2 py-1 border border-gray-300 rounded hover:bg-gray-50">上一页</button>
          <button className="px-3 py-1 border border-[#9c1f1f] bg-[#9c1f1f] text-white rounded">1</button>
          <button className="px-2 py-1 border border-gray-300 rounded hover:bg-gray-50">下一页</button>
        </div>
      </div>
      {showExport && <DiExportProgressModal onClose={() => setShowExport(false)} />}
      {taskAct && <DiTaskModal act={taskAct} onClose={() => setTaskAct(null)} />}
      {agreementAct && <DiAgreementModal act={agreementAct} onClose={() => setAgreementAct(null)} />}
      {executionAct && <DiExecutionModal act={executionAct} onClose={() => setExecutionAct(null)} />}
      {rewardAct && <DiRewardModal act={rewardAct} onClose={() => setRewardAct(null)} />}
      {settlementAct && <DiSettlementModal act={settlementAct} onClose={() => setSettlementAct(null)} />}
      {viewSettlementAct && <DiSettlementModal act={viewSettlementAct} onClose={() => setViewSettlementAct(null)} readonly />}
    </div>
  );
}
