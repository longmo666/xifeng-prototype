import { useState, useContext, useMemo, useRef, useEffect } from "react";
import {
  AnnotationContext,
  AnnotationBadge,
  AddAnnotationButton,
  ModalShell,
  IconX,
  IconSearch,
  IconReset,
  IconDownload,
  IconPlus,
  IconTrash,
  IconChevDown,
  IconChevRight,
  samplePeople,
  sampleProducts,
  pad,
  DEALERS,
  type PrototypeAnnotation,
} from "./shared";

/* ============================ 供货关系批量调整 ============================ */

interface SupplyRelation {
  id: string;
  terminalCode: string;
  terminalName: string;
  dealerCode: string;
  dealerName: string;
  productCode: string;
  productName: string;
  salesCode: string;
  salesName: string;
  positionCode: string;
  positionName: string;
  orgCode: string;
  orgName: string;
  areaCode: string;
  areaName: string;
  lockedBy?: string; // 锁定该供货关系的申请单 id（审批中）
}

interface DealerRef { code: string; name: string }
interface ProductRef { code: string; name: string }
interface SalesRef { code: string; name: string; positionCode: string; positionName: string }
interface OrgRef { code: string; name: string }
interface AreaRef { code: string; name: string }
interface TerminalRef { code: string; name: string; province: string; city: string; district: string }

interface AdjustBefore { dealer?: DealerRef; sales?: SalesRef; product?: ProductRef; org?: OrgRef; area?: AreaRef; series?: string }
interface AdjustAfter { dealer?: DealerRef; sales?: SalesRef; product?: ProductRef }
// 新增类型：新增前条件筛选
interface CreateFilter { org?: OrgRef; area?: AreaRef; dealer?: DealerRef; sales?: SalesRef; product?: ProductRef; series?: string }
// 新增类型：新增供货关系信息
interface CreateInfo { dealer?: DealerRef; sales?: SalesRef; product?: ProductRef }

// 区域划分：将组织归入大区
const AREAS: AreaRef[] = [
  { code: "A01", name: "关中大区" },
  { code: "A02", name: "陕南大区" },
  { code: "A03", name: "陕北大区" },
];
function areaOfOrg(orgName: string): AreaRef {
  if (/汉中|安康|商洛/.test(orgName)) return AREAS[1];
  if (/榆林|延安/.test(orgName)) return AREAS[2];
  return AREAS[0];
}
const ORGS: OrgRef[] = Array.from(
  new Map(samplePeople.map((p) => [p.org, { code: p.org, name: p.orgName }])).values()
);
const PRODUCT_SERIES: string[] = Array.from(new Set(sampleProducts.map((p) => p.series)));

const CITY_DISTRICTS: { city: string; districts: string[] }[] = [
  { city: "西安市", districts: ["雁塔区", "碑林区", "未央区", "长安区"] },
  { city: "咸阳市", districts: ["秦都区", "渭城区"] },
  { city: "宝鸡市", districts: ["渭滨区", "金台区"] },
  { city: "渭南市", districts: ["临渭区", "华州区"] },
  { city: "汉中市", districts: ["汉台区", "南郑区"] },
  { city: "榆林市", districts: ["榆阳区", "横山区"] },
];
const sampleTerminals: TerminalRef[] = Array.from({ length: 30 }, (_, i) => {
  const cd = CITY_DISTRICTS[i % CITY_DISTRICTS.length];
  const district = cd.districts[i % cd.districts.length];
  return {
    code: `T${pad(i + 1, 5)}`,
    name: `${cd.city.slice(0, 2)}${district.slice(0, 2)}名酒专营店${i + 1}号`,
    province: "陕西省",
    city: cd.city,
    district,
  };
});

interface AdjustResultItem {
  relationId: string;
  before: SupplyRelation;
  after: SupplyRelation;
  ok: boolean;
  reason?: string;
}

interface AdjustApplication {
  id: string;
  name: string;
  type: "新增" | "变更";
  applyTime: string;
  status: "暂存" | "审批中" | "审批通过" | "审批驳回";
  approver: string;
  before: AdjustBefore;
  after: AdjustAfter;
  selectedIds: string[];
  // 新增类型字段
  createFilter?: CreateFilter;
  terminals?: TerminalRef[];
  createInfo?: CreateInfo;
  remark?: string;
  attachments?: { name: string; size: number }[];
  result?: AdjustResultItem[];
  log?: { time: string; action: string; operator: string }[];
}

const SUPPLY_STATUS_STYLE: Record<AdjustApplication["status"], string> = {
  "暂存": "bg-gray-100 text-gray-600",
  "审批中": "bg-amber-100 text-amber-700",
  "审批通过": "bg-green-100 text-green-700",
  "审批驳回": "bg-red-100 text-red-600",
};

function genSupplyRelations(): SupplyRelation[] {
  const rels: SupplyRelation[] = [];
  for (let i = 0; i < 40; i++) {
    const p = samplePeople[i % samplePeople.length];
    const d = DEALERS[i % DEALERS.length];
    const prod = sampleProducts[i % sampleProducts.length];
    rels.push({
      id: `SR${pad(i + 1, 4)}`,
      terminalCode: `T${pad(i + 1, 5)}`,
      terminalName: `${d.name.slice(0, 2)}${prod.series}终端${i + 1}号店`,
      dealerCode: d.code,
      dealerName: d.name,
      productCode: prod.code,
      productName: prod.name,
      salesCode: p.code,
      salesName: p.name,
      positionCode: p.positionCode,
      positionName: p.positionName,
      orgCode: p.org,
      orgName: p.orgName,
      areaCode: areaOfOrg(p.orgName).code,
      areaName: areaOfOrg(p.orgName).name,
    });
  }
  // 预置两条“审批中”锁定，演示互斥
  rels[3].lockedBy = "APP_SEED";
  rels[7].lockedBy = "APP_SEED";
  return rels;
}

function applyAfterToRelation(rel: SupplyRelation, after: AdjustAfter): SupplyRelation {
  return {
    ...rel,
    dealerCode: after.dealer ? after.dealer.code : rel.dealerCode,
    dealerName: after.dealer ? after.dealer.name : rel.dealerName,
    productCode: after.product ? after.product.code : rel.productCode,
    productName: after.product ? after.product.name : rel.productName,
    salesCode: after.sales ? after.sales.code : rel.salesCode,
    salesName: after.sales ? after.sales.name : rel.salesName,
    positionCode: after.sales ? after.sales.positionCode : rel.positionCode,
    positionName: after.sales ? after.sales.positionName : rel.positionName,
  };
}

const relKey = (r: { terminalCode: string; dealerCode: string; productCode: string; salesCode: string }) =>
  `${r.terminalCode}|${r.dealerCode}|${r.productCode}|${r.salesCode}`;

function genSampleApps(relations: SupplyRelation[]): AdjustApplication[] {
  const salesRef = (p: typeof samplePeople[number]): SalesRef => ({ code: p.code, name: p.name, positionCode: p.positionCode, positionName: p.positionName });
  const mk = (a: AdjustApplication): AdjustApplication => {
    if (a.status === "审批中" || a.status === "审批通过" || a.status === "审批驳回") {
      a.result = buildResult(a, relations);
    }
    a.log = [{ time: a.applyTime, action: "创建暂存", operator: "当前用户" }];
    if (a.status !== "暂存") {
      const ok = (a.result || []).filter((r) => r.ok).length;
      const skip = (a.result || []).filter((r) => !r.ok).length;
      a.log.push({ time: a.applyTime, action: `提交审批（成功 ${ok} 条，跳过 ${skip} 条）`, operator: "当前用户" });
    }
    if (a.status === "审批通过") a.log.push({ time: a.applyTime, action: "审批通过", operator: "王审批" });
    if (a.status === "审批驳回") a.log.push({ time: a.applyTime, action: "审批驳回", operator: "王审批" });
    return a;
  };
  return [
    mk({
      id: "APP_SAMPLE_1", name: "西安片区经销商调整", type: "变更", applyTime: "2026-07-01 09:20:00",
      status: "审批中", approver: "",
      before: { dealer: { code: DEALERS[0].code, name: DEALERS[0].name } },
      after: { dealer: { code: DEALERS[1].code, name: DEALERS[1].name } },
      selectedIds: relations.filter((r) => r.dealerCode === DEALERS[0].code).slice(0, 3).map((r) => r.id),
      remark: "片区经销商整合，统一由咸阳金辉承接。",
    }),
    mk({
      id: "APP_SAMPLE_2", name: "高端系列业务员变更", type: "变更", applyTime: "2026-06-28 14:05:00",
      status: "审批通过", approver: "王审批",
      before: { sales: salesRef(samplePeople[0]) },
      after: { sales: salesRef(samplePeople[4]) },
      selectedIds: relations.slice(5, 8).map((r) => r.id),
    }),
    mk({
      id: "APP_SAMPLE_3", name: "宝鸡新终端铺货新增", type: "新增", applyTime: "2026-07-05 10:30:00",
      status: "审批中", approver: "",
      before: {}, after: {}, selectedIds: [],
      createFilter: { area: AREAS[0], series: sampleProducts[2].series },
      terminals: sampleTerminals.slice(4, 8),
      createInfo: { dealer: { code: DEALERS[2].code, name: DEALERS[2].name }, sales: salesRef(samplePeople[3]), product: { code: sampleProducts[2].code, name: sampleProducts[2].name } },
      remark: "宝鸡新开4家名酒店，新增红西凤供货。",
    }),
    mk({
      id: "APP_SAMPLE_4", name: "渭南产品调整（草稿）", type: "变更", applyTime: "2026-07-10 16:40:00",
      status: "暂存", approver: "",
      before: { dealer: { code: DEALERS[3].code, name: DEALERS[3].name } },
      after: { product: { code: sampleProducts[5].code, name: sampleProducts[5].name } },
      selectedIds: relations.filter((r) => r.dealerCode === DEALERS[3].code).slice(0, 2).map((r) => r.id),
    }),
    mk({
      id: "APP_SAMPLE_5", name: "汉中终端新增（已驳回）", type: "新增", applyTime: "2026-06-20 11:15:00",
      status: "审批驳回", approver: "王审批",
      before: {}, after: {}, selectedIds: [],
      createFilter: { area: AREAS[1] },
      terminals: sampleTerminals.slice(10, 12),
      createInfo: { dealer: { code: DEALERS[4].code, name: DEALERS[4].name }, sales: salesRef(samplePeople[5]), product: { code: sampleProducts[7].code, name: sampleProducts[7].name } },
      remark: "资质不全，需补充终端证照后重新提交。",
    }),
  ];
}

export function SupplyAdjustView() {
  const [relations, setRelations] = useState<SupplyRelation[]>(() => genSupplyRelations());
  const [apps, setApps] = useState<AdjustApplication[]>(() => genSampleApps(genSupplyRelations()));
  const [mode, setMode] = useState<"list" | "edit">("list");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [detailApp, setDetailApp] = useState<AdjustApplication | null>(null);
  const [formApp, setFormApp] = useState<AdjustApplication | null>(null);
  const [logApp, setLogApp] = useState<AdjustApplication | null>(null);
  const [filterName, setFilterName] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  const { annotationMode, annotations, addAnnotation } = useContext(AnnotationContext);
  const annPage = "供货关系批量调整";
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

  const editingApp = apps.find((a) => a.id === editingId) || null;

  const onNew = () => {
    setEditingId(null);
    setMode("edit");
  };

  const onEdit = (app: AdjustApplication) => {
    setEditingId(app.id);
    setMode("edit");
  };

  const now = () => new Date().toISOString().slice(0, 19).replace("T", " ");
  const appendLog = (draft: AdjustApplication, action: string): AdjustApplication => ({
    ...draft,
    log: [...(draft.log || []), { time: now(), action, operator: "当前用户" }],
  });

  const onSaveDraft = (draft0: AdjustApplication) => {
    const isNew = !apps.some((a) => a.id === draft0.id);
    const draft = appendLog(draft0, isNew ? "创建暂存" : "编辑暂存");
    setApps((prev) => {
      const exists = prev.some((a) => a.id === draft.id);
      return exists ? prev.map((a) => (a.id === draft.id ? draft : a)) : [draft, ...prev];
    });
    setMode("list");
    setEditingId(null);
  };

  // 提交审批：计算结果、锁定成功涉及的供货关系
  const onSubmitApproval = (draft0: AdjustApplication) => {
    const result = buildResult(draft0, relations);
    const successIds = result.filter((r) => r.ok).map((r) => r.relationId);
    const submitted: AdjustApplication = appendLog({ ...draft0, status: "审批中", result }, `提交审批（成功 ${result.filter((r) => r.ok).length} 条，跳过 ${result.filter((r) => !r.ok).length} 条）`);
    setApps((prev) => {
      const exists = prev.some((a) => a.id === draft0.id);
      return exists ? prev.map((a) => (a.id === draft0.id ? submitted : a)) : [submitted, ...prev];
    });
    setRelations((prev) => prev.map((r) => (successIds.includes(r.id) ? { ...r, lockedBy: draft0.id } : r)));
    setMode("list");
    setEditingId(null);
    alert(`已提交审批：成功 ${result.filter((r) => r.ok).length} 条，跳过 ${result.filter((r) => !r.ok).length} 条`);
  };

  const onDelete = (app: AdjustApplication) => {
    if (!confirm(`确认删除申请单「${app.name}」？`)) return;
    setApps((prev) => prev.filter((a) => a.id !== app.id));
  };

  // 审批通过：应用变更、解除锁定
  const onApprove = (app: AdjustApplication) => {
    const successItems = (app.result || []).filter((r) => r.ok);
    if (app.type === "新增") {
      setRelations((prev) => [...successItems.map((it) => ({ ...it.after })), ...prev]);
      setApps((prev) => prev.map((a) => (a.id === app.id ? { ...a, status: "审批通过", approver: "王审批" } : a)));
      alert(`审批通过，已新增 ${successItems.length} 条供货关系。`);
      return;
    }
    setRelations((prev) => {
      const map = new Map(prev.map((r) => [r.id, r]));
      successItems.forEach((it) => {
        const cur = map.get(it.relationId);
        if (cur) map.set(it.relationId, { ...applyAfterToRelation(cur, app.after), lockedBy: undefined });
      });
      // 其余被本单锁定但未成功的解锁
      return Array.from(map.values()).map((r) => (r.lockedBy === app.id ? { ...r, lockedBy: undefined } : r));
    });
    setApps((prev) => prev.map((a) => (a.id === app.id ? { ...a, status: "审批通过", approver: "王审批" } : a)));
    alert(`审批通过，已生效变更 ${successItems.length} 条供货关系。`);
  };

  const onReject = (app: AdjustApplication) => {
    setRelations((prev) => prev.map((r) => (r.lockedBy === app.id ? { ...r, lockedBy: undefined } : r)));
    setApps((prev) => prev.map((a) => (a.id === app.id ? { ...a, status: "审批驳回", approver: "王审批" } : a)));
  };

  const filtered = apps.filter((a) => {
    if (filterName && !a.name.toLowerCase().includes(filterName.toLowerCase())) return false;
    if (filterStatus && a.status !== filterStatus) return false;
    return true;
  });

  const exportCsv = (filename: string, headers: string[], rows: (string | number)[][]) => {
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onExportMain = () => {
    if (filtered.length === 0) { alert("暂无数据可导出"); return; }
    exportCsv(
      "供货关系批量调整.csv",
      ["名称", "类型", "申请时间", "涉及条数", "状态"],
      filtered.map((a) => [a.name, a.type, a.applyTime, a.type === "新增" ? (a.terminals?.length || 0) : a.selectedIds.length, a.status])
    );
  };

  const onExportDetail = () => {
    const headers = ["名称", "申请时间", "审批状态", "终端", "变更前经销商", "变更后经销商", "变更前业务员", "变更后业务员", "变更前产品", "变更后产品", "是否成功"];
    const rows: (string | number)[][] = [];
    filtered.forEach((a) => {
      const items = a.result && a.result.length
        ? a.result
        : (a.selectedIds.map((id) => relations.find((r) => r.id === id)).filter(Boolean) as SupplyRelation[]).map((rel) => ({
            before: rel,
            after: applyAfterToRelation(rel, a.after),
            ok: undefined as boolean | undefined,
            reason: undefined as string | undefined,
          }));
      items.forEach((it) => {
        rows.push([
          a.name,
          a.applyTime,
          a.status,
          `${it.before.terminalCode} ${it.before.terminalName}`,
          `${it.before.dealerCode} ${it.before.dealerName}`,
          `${it.after.dealerCode} ${it.after.dealerName}`,
          `${it.before.salesCode} ${it.before.salesName}`,
          `${it.after.salesCode} ${it.after.salesName}`,
          `${it.before.productCode} ${it.before.productName}`,
          `${it.after.productCode} ${it.after.productName}`,
          it.ok === undefined ? "未提交" : it.ok ? "成功" : `失败（${it.reason || ""}）`,
        ]);
      });
    });
    if (rows.length === 0) { alert("暂无明细数据可导出"); return; }
    exportCsv("供货关系批量调整_明细.csv", headers, rows);
  };

  if (mode === "edit") {
    return (
      <SupplyAdjustEdit
        app={editingApp}
        relations={relations}
        onCancel={() => { setMode("list"); setEditingId(null); }}
        onSaveDraft={onSaveDraft}
        onSubmit={onSubmitApproval}
      />
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-[#f0f2f5] overflow-hidden">
      <div className="bg-white px-4 py-3 border-b flex items-center gap-3 flex-wrap shrink-0">
        <input
          placeholder="申请单名称"
          value={filterName}
          onChange={(e) => setFilterName(e.target.value)}
          className="border border-gray-300 rounded px-2 py-1.5 text-[12px] min-w-[200px]"
        />
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white min-w-[140px]"
        >
          <option value="">全部状态</option>
          {["暂存", "审批中", "审批通过", "审批驳回"].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <div className="ml-auto">
          <button onClick={() => { setFilterName(""); setFilterStatus(""); }} className="border border-gray-300 bg-white px-4 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50">
            <IconReset size={12} /> 重置
          </button>
        </div>
      </div>

      <div className="bg-white px-4 py-2 border-b flex items-center gap-2 shrink-0">
        <button onClick={onNew} className="bg-[#9c1f1f] text-white px-3 py-1 text-[12px] rounded flex items-center gap-1 hover:bg-[#811919]">
          <IconPlus size={12} /> 新建调整申请
        </button>
        <button onClick={onExportMain} className="border border-gray-300 px-3 py-1 text-[12px] rounded bg-white hover:bg-gray-50 flex items-center gap-1">
          <IconDownload size={12} /> 导出
        </button>
        <button onClick={onExportDetail} className="border border-gray-300 px-3 py-1 text-[12px] rounded bg-white hover:bg-gray-50 flex items-center gap-1">
          <IconDownload size={12} /> 明细导出
        </button>
        <span className="text-[12px] text-gray-500">仅支持修改已存在的供货关系，不新增供货关系</span>
      </div>

      <div className="flex-1 overflow-auto bg-white mx-4 my-3 border">
        <table className="text-[12px] border-collapse w-full">
          <thead className="bg-[#fafafa] sticky top-0 z-10">
            <tr>
              <th className="border-b border-r px-3 py-2 text-left whitespace-nowrap text-gray-700"><Ann label="编码" /></th>
              <th className="border-b border-r px-3 py-2 text-left whitespace-nowrap text-gray-700"><Ann label="名称" /></th>
              <th className="border-b border-r px-3 py-2 text-left whitespace-nowrap text-gray-700"><Ann label="类型" /></th>
              <th className="border-b border-r px-3 py-2 text-left whitespace-nowrap text-gray-700"><Ann label="申请时间" /></th>
              <th className="border-b border-r px-3 py-2 text-left whitespace-nowrap text-gray-700"><Ann label="涉及条数" /></th>
              <th className="border-b border-r px-3 py-2 text-left whitespace-nowrap text-gray-700"><Ann label="状态" /></th>
              <th className="border-b px-3 py-2 text-left whitespace-nowrap text-gray-700 sticky right-0 bg-[#fafafa]"><Ann label="操作" /></th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr><td colSpan={7} className="text-center py-10 text-gray-400">暂无数据，点击「新建调整申请」开始</td></tr>
            )}
            {filtered.map((a) => (
              <tr key={a.id} className="hover:bg-[#fafafa]">
                <td className="border-b border-r px-3 py-2 whitespace-nowrap">
                  <button onClick={() => setFormApp(a)} className="text-[#9c1f1f] hover:underline">{a.id}</button>
                </td>
                <td className="border-b border-r px-3 py-2 whitespace-nowrap">{a.name}</td>
                <td className="border-b border-r px-3 py-2 whitespace-nowrap">
                  <span className={`inline-block rounded px-2 py-0.5 text-[11px] ${a.type === "新增" ? "bg-blue-100 text-blue-700" : "bg-purple-100 text-purple-700"}`}>{a.type}</span>
                </td>
                <td className="border-b border-r px-3 py-2 whitespace-nowrap">{a.applyTime}</td>
                <td className="border-b border-r px-3 py-2 whitespace-nowrap">{a.type === "新增" ? (a.terminals?.length || 0) : a.selectedIds.length}</td>
                <td className="border-b border-r px-3 py-2 whitespace-nowrap">
                  <span className={`inline-block rounded px-2 py-0.5 text-[11px] ${SUPPLY_STATUS_STYLE[a.status]}`}>{a.status}</span>
                </td>
                <td className="border-b px-3 py-2 whitespace-nowrap sticky right-0 bg-white">
                  {(a.status === "暂存" || a.status === "审批驳回") && (
                    <>
                      <button onClick={() => onEdit(a)} className="text-[#9c1f1f] hover:underline mr-2">编辑</button>
                    </>
                  )}
                  {a.result && (
                    <button onClick={() => setDetailApp(a)} className="text-[#9c1f1f] hover:underline mr-2">变更记录</button>
                  )}
                  <button onClick={() => setLogApp(a)} className="text-[#9c1f1f] hover:underline">查看流程日志</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {detailApp && <SupplyAdjustDetailDialog app={detailApp} onClose={() => setDetailApp(null)} />}
      {formApp && <SupplyAdjustFormDialog app={formApp} relations={relations} onClose={() => setFormApp(null)} />}
      {logApp && <SupplyAdjustLogDialog app={logApp} onClose={() => setLogApp(null)} />}
    </div>
  );
}

function SupplyAdjustLogDialog({ app, onClose }: { app: AdjustApplication; onClose: () => void }) {
  const logs = app.log && app.log.length ? app.log : [{ time: app.applyTime, action: "创建", operator: "当前用户" }];
  return (
    <ModalShell title={`流程日志 - ${app.name}`} onClose={onClose} width="max-w-lg" footer={<button onClick={onClose} className="bg-[#9c1f1f] text-white px-4 py-1.5 text-[12px] rounded hover:bg-[#811919]">关闭</button>}>
      <ol className="relative border-l-2 border-amber-200 ml-2 space-y-4">
        {logs.map((l, i) => (
          <li key={i} className="ml-4">
            <span className="absolute -left-[7px] mt-1 h-3 w-3 rounded-full bg-[#9c1f1f]" />
            <div className="text-[12px] font-medium text-gray-800">{l.action}</div>
            <div className="text-[11px] text-gray-500">{l.time} · {l.operator}</div>
          </li>
        ))}
      </ol>
    </ModalShell>
  );
}

function SupplyAdjustFormDialog({ app, relations, onClose }: { app: AdjustApplication; relations: SupplyRelation[]; onClose: () => void }) {
  const Row = ({ label, value }: { label: string; value?: React.ReactNode }) => (
    <div className="flex text-[12px]">
      <span className="w-[110px] text-right text-gray-500 shrink-0 pr-3">{label}</span>
      <span className="flex-1 text-gray-800">{value ?? <span className="text-gray-400">—</span>}</span>
    </div>
  );
  const dv = (r?: { code: string; name: string }) => (r ? `${r.code} ${r.name}` : undefined);
  const sv = (s?: SalesRef) => (s ? `${s.code} ${s.name}（${s.positionName}）` : undefined);
  const selectedRels = app.selectedIds.map((id) => relations.find((r) => r.id === id)).filter(Boolean) as SupplyRelation[];
  const cf = app.createFilter || {};
  const ci = app.createInfo || {};

  return (
    <ModalShell title={`表单详情 - ${app.name}`} onClose={onClose} width="max-w-3xl" footer={<button onClick={onClose} className="bg-[#9c1f1f] text-white px-4 py-1.5 text-[12px] rounded hover:bg-[#811919]">关闭</button>}>
      <div className="space-y-4">
        <div className="bg-[#fafafa] border rounded p-3 space-y-2">
          <div className="text-[13px] font-semibold text-gray-800 border-l-2 border-[#9c1f1f] pl-2 mb-1">基本信息</div>
          <Row label="编码" value={app.id} />
          <Row label="名称" value={app.name} />
          <Row label="类型" value={app.type} />
          <Row label="状态" value={<span className={`inline-block rounded px-2 py-0.5 text-[11px] ${SUPPLY_STATUS_STYLE[app.status]}`}>{app.status}</span>} />
          <Row label="申请时间" value={app.applyTime} />
        </div>

        {app.type === "变更" ? (
          <>
            <div className="border rounded p-3 space-y-2">
              <div className="text-[13px] font-semibold text-gray-800 border-l-2 border-[#9c1f1f] pl-2 mb-1">变更前条件筛选</div>
              <Row label="组织" value={dv(app.before.org)} />
              <Row label="区域" value={dv(app.before.area)} />
              <Row label="变更前经销商" value={dv(app.before.dealer)} />
              <Row label="变更前业务员" value={sv(app.before.sales)} />
              <Row label="系列" value={app.before.series} />
              <Row label="变更前产品" value={dv(app.before.product)} />
            </div>
            <div className="border rounded p-3 space-y-2">
              <div className="text-[13px] font-semibold text-gray-800 border-l-2 border-[#9c1f1f] pl-2 mb-1">选择供货关系（{selectedRels.length} 条）</div>
              <div className="border rounded overflow-auto max-h-[200px]">
                <table className="text-[12px] border-collapse w-full">
                  <thead className="bg-[#fafafa] sticky top-0"><tr>
                    <th className="border-b border-r px-2 py-1.5 text-left text-gray-700 whitespace-nowrap">终端</th>
                    <th className="border-b border-r px-2 py-1.5 text-left text-gray-700 whitespace-nowrap">经销商</th>
                    <th className="border-b border-r px-2 py-1.5 text-left text-gray-700 whitespace-nowrap">产品</th>
                    <th className="border-b px-2 py-1.5 text-left text-gray-700 whitespace-nowrap">业务员</th>
                  </tr></thead>
                  <tbody>
                    {selectedRels.length === 0 && <tr><td colSpan={4} className="text-center py-4 text-gray-400">无</td></tr>}
                    {selectedRels.map((r) => (
                      <tr key={r.id}>
                        <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{r.terminalCode} {r.terminalName}</td>
                        <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{r.dealerCode} {r.dealerName}</td>
                        <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{r.productCode} {r.productName}</td>
                        <td className="border-b px-2 py-1.5 whitespace-nowrap">{r.salesCode} {r.salesName}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="border rounded p-3 space-y-2">
              <div className="text-[13px] font-semibold text-gray-800 border-l-2 border-[#9c1f1f] pl-2 mb-1">变更后目标值</div>
              <Row label="变更后经销商" value={dv(app.after.dealer)} />
              <Row label="变更后业务员" value={sv(app.after.sales)} />
              <Row label="变更后产品" value={dv(app.after.product)} />
            </div>
          </>
        ) : (
          <>
            <div className="border rounded p-3 space-y-2">
              <div className="text-[13px] font-semibold text-gray-800 border-l-2 border-[#9c1f1f] pl-2 mb-1">新增前条件筛选</div>
              <Row label="组织" value={dv(cf.org)} />
              <Row label="区域" value={dv(cf.area)} />
              <Row label="经销商" value={dv(cf.dealer)} />
              <Row label="负责人" value={sv(cf.sales)} />
              <Row label="产品" value={dv(cf.product)} />
              <Row label="系列" value={cf.series} />
            </div>
            <div className="border rounded p-3 space-y-2">
              <div className="text-[13px] font-semibold text-gray-800 border-l-2 border-[#9c1f1f] pl-2 mb-1">选择终端（{app.terminals?.length || 0} 个）</div>
              <div className="border rounded overflow-auto max-h-[200px]">
                <table className="text-[12px] border-collapse w-full">
                  <thead className="bg-[#fafafa] sticky top-0"><tr>
                    <th className="border-b border-r px-2 py-1.5 text-left text-gray-700 whitespace-nowrap">终端编码</th>
                    <th className="border-b border-r px-2 py-1.5 text-left text-gray-700 whitespace-nowrap">终端名称</th>
                    <th className="border-b border-r px-2 py-1.5 text-left text-gray-700 whitespace-nowrap">省</th>
                    <th className="border-b border-r px-2 py-1.5 text-left text-gray-700 whitespace-nowrap">市</th>
                    <th className="border-b px-2 py-1.5 text-left text-gray-700 whitespace-nowrap">区</th>
                  </tr></thead>
                  <tbody>
                    {(app.terminals || []).length === 0 && <tr><td colSpan={5} className="text-center py-4 text-gray-400">无</td></tr>}
                    {(app.terminals || []).map((t) => (
                      <tr key={t.code}>
                        <td className="border-b border-r px-2 py-1.5 whitespace-nowrap text-[#9c1f1f]">{t.code}</td>
                        <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{t.name}</td>
                        <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{t.province}</td>
                        <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{t.city}</td>
                        <td className="border-b px-2 py-1.5 whitespace-nowrap">{t.district}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="border rounded p-3 space-y-2">
              <div className="text-[13px] font-semibold text-gray-800 border-l-2 border-[#9c1f1f] pl-2 mb-1">新增供货关系信息</div>
              <Row label="经销商" value={dv(ci.dealer)} />
              <Row label="业务员" value={sv(ci.sales)} />
              <Row label="产品" value={dv(ci.product)} />
            </div>
          </>
        )}

        <div className="border rounded p-3 space-y-2">
          <div className="text-[13px] font-semibold text-gray-800 border-l-2 border-[#9c1f1f] pl-2 mb-1">备注与附件</div>
          <Row label="备注" value={app.remark} />
          <Row label="附件" value={app.attachments && app.attachments.length
            ? <ul className="space-y-1">{app.attachments.map((f, i) => <li key={i} className="text-gray-700">{f.name}（{(f.size / 1024).toFixed(1)} KB）</li>)}</ul>
            : undefined} />
        </div>
      </div>
    </ModalShell>
  );
}

// 计算提交结果：重复检测 + 审批中锁定检测
function buildResult(app: AdjustApplication, relations: SupplyRelation[]): AdjustResultItem[] {
  // 新增类型：为每个终端生成新的供货关系并做重复检测
  if (app.type === "新增") {
    const existingKeys = new Set(relations.map(relKey));
    const producedKeys = new Set<string>();
    const ci = app.createInfo || {};
    return (app.terminals || []).map((t) => {
      const newRel: SupplyRelation = {
        id: `SRN_${app.id}_${t.code}`,
        terminalCode: t.code,
        terminalName: t.name,
        dealerCode: ci.dealer?.code || "",
        dealerName: ci.dealer?.name || "",
        productCode: ci.product?.code || "",
        productName: ci.product?.name || "",
        salesCode: ci.sales?.code || "",
        salesName: ci.sales?.name || "",
        positionCode: ci.sales?.positionCode || "",
        positionName: ci.sales?.positionName || "",
        orgCode: "",
        orgName: "",
        areaCode: "",
        areaName: "",
      };
      const key = relKey(newRel);
      if (existingKeys.has(key) || producedKeys.has(key)) {
        return { relationId: newRel.id, before: newRel, after: newRel, ok: false, reason: "供货关系已存在" };
      }
      producedKeys.add(key);
      return { relationId: newRel.id, before: newRel, after: newRel, ok: true };
    });
  }
  const byId = new Map(relations.map((r) => [r.id, r]));
  const selected = app.selectedIds.map((id) => byId.get(id)).filter(Boolean) as SupplyRelation[];
  // 现有供货关系键集合（用于重复检测）
  const existingKeys = new Set(relations.map(relKey));
  const results: AdjustResultItem[] = [];
  const producedKeys = new Set<string>();
  selected.forEach((rel) => {
    const after = applyAfterToRelation(rel, app.after);
    const key = relKey(after);
    if (rel.lockedBy && rel.lockedBy !== app.id) {
      results.push({ relationId: rel.id, before: rel, after, ok: false, reason: "存在审批中数据" });
      return;
    }
    // 变更后与其它已存在供货关系重复（排除自身原键）
    const dupWithExisting = existingKeys.has(key) && key !== relKey(rel);
    const dupWithinBatch = producedKeys.has(key);
    if (dupWithExisting || dupWithinBatch) {
      results.push({ relationId: rel.id, before: rel, after, ok: false, reason: "变更后供货关系已存在" });
      return;
    }
    producedKeys.add(key);
    results.push({ relationId: rel.id, before: rel, after, ok: true });
  });
  return results;
}

function SupplyAdjustEdit({
  app,
  relations,
  onCancel,
  onSaveDraft,
  onSubmit,
}: {
  app: AdjustApplication | null;
  relations: SupplyRelation[];
  onCancel: () => void;
  onSaveDraft: (a: AdjustApplication) => void;
  onSubmit: (a: AdjustApplication) => void;
}) {
  const [name, setName] = useState(app?.name || "");
  const [type, setType] = useState<AdjustApplication["type"]>(app?.type || "变更");
  const [before, setBefore] = useState<AdjustBefore>(app?.before || {});
  const [after, setAfter] = useState<AdjustAfter>(app?.after || {});
  const [selectedIds, setSelectedIds] = useState<string[]>(app?.selectedIds || []);
  // 新增类型 state
  const [createFilter, setCreateFilter] = useState<CreateFilter>(app?.createFilter || {});
  const [terminals, setTerminals] = useState<TerminalRef[]>(app?.terminals || []);
  const [createInfo, setCreateInfo] = useState<CreateInfo>(app?.createInfo || {});
  const [remark, setRemark] = useState(app?.remark || "");
  const [attachments, setAttachments] = useState<{ name: string; size: number }[]>(app?.attachments || []);
  const [picker, setPicker] = useState<
    | null | "beforeDealer" | "beforeSales" | "beforeProduct" | "beforeOrg" | "beforeArea" | "afterDealer" | "afterSales" | "afterProduct"
    | "cfOrg" | "cfArea" | "cfDealer" | "cfSales" | "cfProduct" | "ciDealer" | "ciSales" | "ciProduct"
  >(null);
  const [relPickerOpen, setRelPickerOpen] = useState(false);
  const [terminalPickerOpen, setTerminalPickerOpen] = useState(false);

  const { annotationMode, annotations, addAnnotation } = useContext(AnnotationContext);
  const annPage = "供货关系批量调整 / 新增编辑";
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

  const selectedRels = selectedIds.map((id) => relations.find((r) => r.id === id)).filter(Boolean) as SupplyRelation[];

  const hasBefore = !!(before.dealer || before.sales || before.product);
  const hasAfter = !!(after.dealer || after.sales || after.product);

  const buildDraft = (status: AdjustApplication["status"]): AdjustApplication => ({
    id: app?.id || `APP${Date.now()}`,
    name: name.trim() || "未命名调整申请",
    type,
    applyTime: app?.applyTime || new Date().toISOString().slice(0, 19).replace("T", " "),
    status,
    approver: app?.approver || "",
    before: type === "变更" ? before : {},
    after: type === "变更" ? after : {},
    selectedIds: type === "变更" ? selectedIds : [],
    createFilter: type === "新增" ? createFilter : undefined,
    terminals: type === "新增" ? terminals : undefined,
    createInfo: type === "新增" ? createInfo : undefined,
    remark: remark.trim() || undefined,
    attachments,
    result: app?.result,
  });

  const handleSaveDraft = () => onSaveDraft(buildDraft("暂存"));

  const handleSubmit = () => {
    if (!name.trim()) { alert("请填写申请单名称"); return; }
    if (type === "变更") {
      if (selectedIds.length === 0) { alert("请至少选择一条供货关系"); return; }
      if (!hasAfter) { alert("请至少设置一项变更后目标值"); return; }
    } else {
      if (terminals.length === 0) { alert("请至少选择一个终端"); return; }
      if (!createInfo.dealer || !createInfo.sales || !createInfo.product) { alert("请完整填写新增供货关系信息（经销商、业务员、产品）"); return; }
    }
    onSubmit(buildDraft("暂存"));
  };

  const clear = <T,>(setter: React.Dispatch<React.SetStateAction<T>>, key: string) =>
    setter((prev: any) => ({ ...prev, [key]: undefined }));

  const PickRow = ({ label, value, onPick, onClear }: { label: string; value?: string; onPick: () => void; onClear: () => void }) => (
    <div className="flex items-center gap-2">
      <span className="w-[100px] text-right text-[12px] text-gray-600 shrink-0"><Ann label={label} /></span>
      <div
        onClick={onPick}
        className="flex-1 min-w-[200px] cursor-pointer border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white min-h-[32px] flex items-center gap-2 hover:border-[#9c1f1f]"
      >
        <span className="flex-1">{value ? <span className="text-gray-800">{value}</span> : <span className="text-gray-400">点击选择</span>}</span>
        {value && (
          <button onClick={(e) => { e.stopPropagation(); onClear(); }} className="text-gray-400 hover:text-gray-600"><IconX size={14} /></button>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex-1 flex flex-col bg-[#f0f2f5] overflow-hidden">
      <div className="bg-white px-4 py-3 border-b flex items-center gap-3 shrink-0">
        <button onClick={onCancel} className="border border-gray-300 px-3 py-1 text-[12px] rounded bg-white hover:bg-gray-50 flex items-center gap-1">
          <IconChevRight size={12} /> 返回列表
        </button>
        <span className="text-[13px] font-semibold text-gray-800">{app ? "编辑供货关系调整申请" : "新建供货关系调整申请"}</span>
      </div>

      <div className="flex-1 overflow-auto p-4 space-y-4">
        {/* 基本信息 */}
        <div className="bg-white border rounded p-4 space-y-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="w-[110px] text-right text-[12px] text-gray-600 shrink-0"><Ann label="申请单名称" /><span className="text-red-500">*</span></span>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="请输入申请单名称" className="max-w-[400px] flex-1 border border-gray-300 rounded px-2 py-1.5 text-[12px]" />
            <span className="text-right text-[12px] text-gray-600 shrink-0 ml-4"><Ann label="类型" /><span className="text-red-500">*</span></span>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as AdjustApplication["type"])}
              className="border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white min-w-[120px]"
            >
              <option value="变更">变更</option>
              <option value="新增">新增</option>
            </select>
          </div>
        </div>

        {type === "变更" && (
        <>
        {/* 3.1 变更前条件筛选（一行） */}
        <div className="bg-white border rounded p-4 space-y-3">
          <div className="text-[13px] font-semibold text-gray-800 border-l-2 border-[#9c1f1f] pl-2">变更前条件筛选（至少填写一项，用于筛选待选供货关系）</div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <PickRow label="组织" value={before.org ? `${before.org.code} ${before.org.name}` : ""} onPick={() => setPicker("beforeOrg")} onClear={() => clear(setBefore, "org")} />
            <PickRow label="区域" value={before.area ? `${before.area.code} ${before.area.name}` : ""} onPick={() => setPicker("beforeArea")} onClear={() => clear(setBefore, "area")} />
            <PickRow label="变更前经销商" value={before.dealer ? `${before.dealer.code} ${before.dealer.name}` : ""} onPick={() => setPicker("beforeDealer")} onClear={() => clear(setBefore, "dealer")} />
            <PickRow label="变更前业务员" value={before.sales ? `${before.sales.code} ${before.sales.name}（${before.sales.positionName}）` : ""} onPick={() => setPicker("beforeSales")} onClear={() => clear(setBefore, "sales")} />
            <div className="flex items-center gap-2">
              <span className="w-[100px] text-right text-[12px] text-gray-600 shrink-0"><Ann label="系列" /></span>
              <select
                value={before.series || ""}
                onChange={(e) => setBefore((p) => ({ ...p, series: e.target.value || undefined }))}
                className="flex-1 min-w-[200px] border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white"
              >
                <option value="">全部系列</option>
                {PRODUCT_SERIES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <PickRow label="变更前产品" value={before.product ? `${before.product.code} ${before.product.name}` : ""} onPick={() => setPicker("beforeProduct")} onClear={() => clear(setBefore, "product")} />
          </div>
        </div>

        {/* 3.2 选择供货关系 */}
        <div className="bg-white border rounded p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-[13px] font-semibold text-gray-800 border-l-2 border-[#9c1f1f] pl-2">选择供货关系（已选 {selectedRels.length} 条）</div>
            <div className="flex items-center gap-2">
              {selectedIds.length > 0 && (
                <button onClick={() => { if (confirm("确认清空所有已选供货关系？")) setSelectedIds([]); }} className="border border-gray-300 px-3 py-1 text-[12px] rounded bg-white hover:bg-gray-50 flex items-center gap-1">
                  <IconTrash size={12} /> 清空
                </button>
              )}
              <button onClick={() => setRelPickerOpen(true)} className="bg-[#9c1f1f] text-white px-3 py-1 text-[12px] rounded flex items-center gap-1 hover:bg-[#811919]">
                <IconPlus size={12} /> 选择供货关系
              </button>
            </div>
          </div>
          <div className="border rounded overflow-auto">
            <table className="text-[12px] border-collapse w-full">
              <thead className="bg-[#fafafa]">
                <tr>
                  <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap"><Ann label="终端编码" /></th>
                  <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap"><Ann label="终端名称" /></th>
                  <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap"><Ann label="经销商" /></th>
                  <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap"><Ann label="产品" /></th>
                  <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap"><Ann label="业务员" /></th>
                  <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap"><Ann label="职位" /></th>
                  <th className="border-b px-2 py-2 text-left text-gray-700 whitespace-nowrap w-12">操作</th>
                </tr>
              </thead>
              <tbody>
                {selectedRels.length === 0 && (
                  <tr><td colSpan={7} className="text-center py-6 text-gray-400">尚未选择供货关系</td></tr>
                )}
                {selectedRels.map((r) => (
                  <tr key={r.id} className="hover:bg-[#fafafa]">
                    <td className="border-b border-r px-2 py-1.5 whitespace-nowrap text-[#9c1f1f]">{r.terminalCode}</td>
                    <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{r.terminalName}</td>
                    <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{r.dealerCode} {r.dealerName}</td>
                    <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{r.productCode} {r.productName}</td>
                    <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{r.salesCode} {r.salesName}</td>
                    <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{r.positionCode} {r.positionName}</td>
                    <td className="border-b px-2 py-1.5 whitespace-nowrap">
                      <button onClick={() => setSelectedIds((prev) => prev.filter((id) => id !== r.id))} className="text-gray-500 hover:text-red-600"><IconTrash size={14} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 3.3 变更后目标值设置（一行） */}
        <div className="bg-white border rounded p-4 space-y-3">
          <div className="text-[13px] font-semibold text-gray-800 border-l-2 border-[#9c1f1f] pl-2">变更后目标值设置（未填写的项保持原值不变）</div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <PickRow label="变更后经销商" value={after.dealer ? `${after.dealer.code} ${after.dealer.name}` : ""} onPick={() => setPicker("afterDealer")} onClear={() => clear(setAfter, "dealer")} />
            <PickRow label="变更后业务员" value={after.sales ? `${after.sales.code} ${after.sales.name}（${after.sales.positionName}）` : ""} onPick={() => setPicker("afterSales")} onClear={() => clear(setAfter, "sales")} />
            <PickRow label="变更后产品" value={after.product ? `${after.product.code} ${after.product.name}` : ""} onPick={() => setPicker("afterProduct")} onClear={() => clear(setAfter, "product")} />
          </div>
        </div>
        </>
        )}

        {type === "新增" && (
        <>
        {/* 4.1 新增前条件筛选 */}
        <div className="bg-white border rounded p-4 space-y-3">
          <div className="text-[13px] font-semibold text-gray-800 border-l-2 border-[#9c1f1f] pl-2">新增前条件筛选（用于圈定新增范围）</div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <PickRow label="组织" value={createFilter.org ? `${createFilter.org.code} ${createFilter.org.name}` : ""} onPick={() => setPicker("cfOrg")} onClear={() => clear(setCreateFilter, "org")} />
            <PickRow label="区域" value={createFilter.area ? `${createFilter.area.code} ${createFilter.area.name}` : ""} onPick={() => setPicker("cfArea")} onClear={() => clear(setCreateFilter, "area")} />
            <PickRow label="经销商" value={createFilter.dealer ? `${createFilter.dealer.code} ${createFilter.dealer.name}` : ""} onPick={() => setPicker("cfDealer")} onClear={() => clear(setCreateFilter, "dealer")} />
            <PickRow label="负责人" value={createFilter.sales ? `${createFilter.sales.code} ${createFilter.sales.name}（${createFilter.sales.positionName}）` : ""} onPick={() => setPicker("cfSales")} onClear={() => clear(setCreateFilter, "sales")} />
            <PickRow label="产品" value={createFilter.product ? `${createFilter.product.code} ${createFilter.product.name}` : ""} onPick={() => setPicker("cfProduct")} onClear={() => clear(setCreateFilter, "product")} />
            <div className="flex items-center gap-2">
              <span className="w-[100px] text-right text-[12px] text-gray-600 shrink-0"><Ann label="系列" /></span>
              <select
                value={createFilter.series || ""}
                onChange={(e) => setCreateFilter((p) => ({ ...p, series: e.target.value || undefined }))}
                className="flex-1 min-w-[200px] border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white"
              >
                <option value="">全部系列</option>
                {PRODUCT_SERIES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* 4.2 选择终端 */}
        <div className="bg-white border rounded p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-[13px] font-semibold text-gray-800 border-l-2 border-[#9c1f1f] pl-2">选择终端（已选 {terminals.length} 个）</div>
            <div className="flex items-center gap-2">
              {terminals.length > 0 && (
                <button onClick={() => { if (confirm("确认清空所有已选终端？")) setTerminals([]); }} className="border border-gray-300 px-3 py-1 text-[12px] rounded bg-white hover:bg-gray-50 flex items-center gap-1">
                  <IconTrash size={12} /> 清空
                </button>
              )}
              <button onClick={() => setTerminalPickerOpen(true)} className="bg-[#9c1f1f] text-white px-3 py-1 text-[12px] rounded flex items-center gap-1 hover:bg-[#811919]">
                <IconPlus size={12} /> 选择终端
              </button>
            </div>
          </div>
          <div className="border rounded overflow-auto">
            <table className="text-[12px] border-collapse w-full">
              <thead className="bg-[#fafafa]">
                <tr>
                  <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap"><Ann label="终端编码" /></th>
                  <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap"><Ann label="终端名称" /></th>
                  <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap"><Ann label="省" /></th>
                  <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap"><Ann label="市" /></th>
                  <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap"><Ann label="区" /></th>
                  <th className="border-b px-2 py-2 text-left text-gray-700 whitespace-nowrap w-12">操作</th>
                </tr>
              </thead>
              <tbody>
                {terminals.length === 0 && (
                  <tr><td colSpan={6} className="text-center py-6 text-gray-400">尚未选择终端</td></tr>
                )}
                {terminals.map((t) => (
                  <tr key={t.code} className="hover:bg-[#fafafa]">
                    <td className="border-b border-r px-2 py-1.5 whitespace-nowrap text-[#9c1f1f]">{t.code}</td>
                    <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{t.name}</td>
                    <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{t.province}</td>
                    <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{t.city}</td>
                    <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{t.district}</td>
                    <td className="border-b px-2 py-1.5 whitespace-nowrap">
                      <button onClick={() => setTerminals((prev) => prev.filter((x) => x.code !== t.code))} className="text-gray-500 hover:text-red-600"><IconTrash size={14} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 4.3 新增供货关系信息 */}
        <div className="bg-white border rounded p-4 space-y-3">
          <div className="text-[13px] font-semibold text-gray-800 border-l-2 border-[#9c1f1f] pl-2">新增供货关系信息（将为所选终端新增供货关系）</div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <PickRow label="经销商" value={createInfo.dealer ? `${createInfo.dealer.code} ${createInfo.dealer.name}` : ""} onPick={() => setPicker("ciDealer")} onClear={() => clear(setCreateInfo, "dealer")} />
            <PickRow label="业务员" value={createInfo.sales ? `${createInfo.sales.code} ${createInfo.sales.name}（${createInfo.sales.positionName}）` : ""} onPick={() => setPicker("ciSales")} onClear={() => clear(setCreateInfo, "sales")} />
            <PickRow label="产品" value={createInfo.product ? `${createInfo.product.code} ${createInfo.product.name}` : ""} onPick={() => setPicker("ciProduct")} onClear={() => clear(setCreateInfo, "product")} />
          </div>
        </div>
        </>
        )}

        {/* 3.4 备注与附件 */}
        <div className="bg-white border rounded p-4 space-y-3">
          <div className="text-[13px] font-semibold text-gray-800 border-l-2 border-[#9c1f1f] pl-2">备注与附件</div>
          <div className="flex items-start gap-2">
            <span className="w-[100px] text-right text-[12px] text-gray-600 shrink-0 pt-1.5"><Ann label="备注" /></span>
            <textarea value={remark} onChange={(e) => setRemark(e.target.value)} placeholder="请输入备注（选填）" rows={3} className="flex-1 max-w-[600px] border border-gray-300 rounded px-2 py-1.5 text-[12px] resize-y" />
          </div>
          <div className="flex items-start gap-2">
            <span className="w-[100px] text-right text-[12px] text-gray-600 shrink-0 pt-1.5"><Ann label="上传附件" /></span>
            <div className="flex-1 max-w-[600px] space-y-2">
              <label className="inline-flex items-center gap-1 border border-gray-300 rounded px-3 py-1.5 text-[12px] bg-white hover:bg-gray-50 cursor-pointer w-fit">
                <IconPlus size={12} /> 选择文件
                <input
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []).map((f) => ({ name: f.name, size: f.size }));
                    if (files.length) setAttachments((prev) => [...prev, ...files]);
                    e.target.value = "";
                  }}
                />
              </label>
              {attachments.length > 0 && (
                <ul className="space-y-1">
                  {attachments.map((a, i) => (
                    <li key={`${a.name}-${i}`} className="flex items-center gap-2 text-[12px] text-gray-700 border border-gray-200 rounded px-2 py-1 bg-[#fafafa]">
                      <span className="flex-1 truncate">{a.name}</span>
                      <span className="text-gray-400 shrink-0">{(a.size / 1024).toFixed(1)} KB</span>
                      <button onClick={() => setAttachments((prev) => prev.filter((_, k) => k !== i))} className="text-gray-400 hover:text-red-600 shrink-0"><IconX size={14} /></button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="text-[11px] text-gray-400">支持上传多个附件，如变更依据、审批说明等。</div>
            </div>
          </div>
        </div>

      </div>

      {/* 底部操作栏（右下角） */}
      <div className="bg-white border-t px-4 py-3 flex items-center justify-end gap-2 shrink-0">
        <button onClick={onCancel} className="border border-gray-300 px-4 py-1.5 text-[12px] rounded bg-white hover:bg-gray-50">取消</button>
        <button onClick={handleSaveDraft} className="border border-gray-300 px-4 py-1.5 text-[12px] rounded bg-white hover:bg-gray-50">暂存</button>
        <button onClick={handleSubmit} className="bg-[#9c1f1f] text-white px-4 py-1.5 text-[12px] rounded hover:bg-[#811919]">提交审批</button>
      </div>

      {/* Pickers */}
      {picker === "beforeDealer" && <DealerPickerDialog onClose={() => setPicker(null)} onPick={(d) => { setBefore((p) => ({ ...p, dealer: d })); setPicker(null); }} />}
      {picker === "afterDealer" && <DealerPickerDialog onClose={() => setPicker(null)} onPick={(d) => { setAfter((p) => ({ ...p, dealer: d })); setPicker(null); }} />}
      {picker === "beforeProduct" && <ProductPickerDialog onClose={() => setPicker(null)} onPick={(d) => { setBefore((p) => ({ ...p, product: d })); setPicker(null); }} />}
      {picker === "afterProduct" && <ProductPickerDialog onClose={() => setPicker(null)} onPick={(d) => { setAfter((p) => ({ ...p, product: d })); setPicker(null); }} />}
      {picker === "beforeSales" && <SalesPickerDialog onClose={() => setPicker(null)} onPick={(d) => { setBefore((p) => ({ ...p, sales: d })); setPicker(null); }} />}
      {picker === "afterSales" && <SalesPickerDialog onClose={() => setPicker(null)} onPick={(d) => { setAfter((p) => ({ ...p, sales: d })); setPicker(null); }} />}
      {picker === "beforeOrg" && <OrgPickerDialog onClose={() => setPicker(null)} onPick={(d) => { setBefore((p) => ({ ...p, org: d })); setPicker(null); }} />}
      {picker === "beforeArea" && <AreaPickerDialog onClose={() => setPicker(null)} onPick={(d) => { setBefore((p) => ({ ...p, area: d })); setPicker(null); }} />}

      {/* 新增前条件筛选 pickers */}
      {picker === "cfOrg" && <OrgPickerDialog onClose={() => setPicker(null)} onPick={(d) => { setCreateFilter((p) => ({ ...p, org: d })); setPicker(null); }} />}
      {picker === "cfArea" && <AreaPickerDialog onClose={() => setPicker(null)} onPick={(d) => { setCreateFilter((p) => ({ ...p, area: d })); setPicker(null); }} />}
      {picker === "cfDealer" && <DealerPickerDialog onClose={() => setPicker(null)} onPick={(d) => { setCreateFilter((p) => ({ ...p, dealer: d })); setPicker(null); }} />}
      {picker === "cfSales" && <SalesPickerDialog onClose={() => setPicker(null)} onPick={(d) => { setCreateFilter((p) => ({ ...p, sales: d })); setPicker(null); }} />}
      {picker === "cfProduct" && <ProductPickerDialog onClose={() => setPicker(null)} onPick={(d) => { setCreateFilter((p) => ({ ...p, product: d })); setPicker(null); }} />}

      {/* 新增供货关系信息 pickers（与变更一致） */}
      {picker === "ciDealer" && <DealerPickerDialog onClose={() => setPicker(null)} onPick={(d) => { setCreateInfo((p) => ({ ...p, dealer: d })); setPicker(null); }} />}
      {picker === "ciSales" && <SalesPickerDialog onClose={() => setPicker(null)} onPick={(d) => { setCreateInfo((p) => ({ ...p, sales: d })); setPicker(null); }} />}
      {picker === "ciProduct" && <ProductPickerDialog onClose={() => setPicker(null)} onPick={(d) => { setCreateInfo((p) => ({ ...p, product: d })); setPicker(null); }} />}

      {relPickerOpen && (
        <RelationPickerDialog
          relations={relations}
          before={before}
          selectedIds={selectedIds}
          currentAppId={app?.id}
          onClose={() => setRelPickerOpen(false)}
          onConfirm={(ids) => { setSelectedIds(ids); setRelPickerOpen(false); }}
        />
      )}

      {terminalPickerOpen && (
        <TerminalPickerDialog
          selected={terminals}
          onClose={() => setTerminalPickerOpen(false)}
          onConfirm={(list) => { setTerminals(list); setTerminalPickerOpen(false); }}
        />
      )}
    </div>
  );
}

// 通用单选实体选择弹窗：第一列复选框（单选）、编码/名称拆分筛选、无操作列
function EntityPickerDialog({
  title,
  width = "max-w-2xl",
  rows,
  columns,
  codeField,
  nameField,
  onClose,
  onPick,
}: {
  title: string;
  width?: string;
  rows: any[];
  columns: { key: string; label: string }[];
  codeField: string;
  nameField: string;
  onClose: () => void;
  onPick: (row: any) => void;
}) {
  const [qc, setQc] = useState("");
  const [qn, setQn] = useState("");
  const [sel, setSel] = useState<any | null>(null);
  const list = rows.filter(
    (r) =>
      (!qc || String(r[codeField] ?? "").toLowerCase().includes(qc.toLowerCase())) &&
      (!qn || String(r[nameField] ?? "").toLowerCase().includes(qn.toLowerCase()))
  );
  return (
    <ModalShell
      title={title}
      onClose={onClose}
      width={width}
      footer={
        <>
          <button onClick={onClose} className="border border-gray-300 px-4 py-1.5 text-[12px] rounded bg-white hover:bg-gray-50">取消</button>
          <button
            onClick={() => { if (sel) onPick(sel); }}
            disabled={!sel}
            className={`px-4 py-1.5 text-[12px] rounded text-white ${sel ? "bg-[#9c1f1f] hover:bg-[#811919]" : "bg-gray-300 cursor-not-allowed"}`}
          >确定</button>
        </>
      }
    >
      <div className="mb-3 flex items-center gap-2">
        <input value={qc} onChange={(e) => setQc(e.target.value)} placeholder="按编码筛选" className="flex-1 border border-gray-300 rounded px-2 py-1.5 text-[12px]" />
        <input value={qn} onChange={(e) => setQn(e.target.value)} placeholder="按名称筛选" className="flex-1 border border-gray-300 rounded px-2 py-1.5 text-[12px]" />
      </div>
      <div className="border rounded overflow-auto max-h-[50vh]">
        <table className="text-[12px] border-collapse w-full">
          <thead className="bg-[#fafafa] sticky top-0"><tr>
            <th className="border-b border-r px-2 py-2 w-9"></th>
            {columns.map((c) => (
              <th key={c.key} className="border-b border-r px-3 py-2 text-left text-gray-700 whitespace-nowrap last:border-r-0">{c.label}</th>
            ))}
          </tr></thead>
          <tbody>
            {list.length === 0 && <tr><td colSpan={columns.length + 1} className="text-center py-6 text-gray-400">无匹配数据</td></tr>}
            {list.map((r) => {
              const active = sel && sel[codeField] === r[codeField];
              return (
                <tr key={r[codeField]} onClick={() => setSel(r)} className={`cursor-pointer ${active ? "bg-amber-50" : "hover:bg-[#fafafa]"}`}>
                  <td className="border-b border-r px-2 py-2 text-center">
                    <input type="checkbox" checked={!!active} onChange={() => setSel(r)} onClick={(e) => e.stopPropagation()} />
                  </td>
                  {columns.map((c, i) => (
                    <td key={c.key} className={`border-b border-r px-3 py-2 whitespace-nowrap last:border-r-0 ${i === 0 ? "text-[#9c1f1f]" : ""}`}>{r[c.key]}</td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </ModalShell>
  );
}

function DealerPickerDialog({ onClose, onPick }: { onClose: () => void; onPick: (d: DealerRef) => void }) {
  return (
    <EntityPickerDialog
      title="选择经销商"
      width="max-w-xl"
      rows={DEALERS}
      columns={[{ key: "code", label: "经销商编码" }, { key: "name", label: "经销商名称" }]}
      codeField="code"
      nameField="name"
      onClose={onClose}
      onPick={(d) => onPick({ code: d.code, name: d.name })}
    />
  );
}

function ProductPickerDialog({ onClose, onPick }: { onClose: () => void; onPick: (d: ProductRef) => void }) {
  return (
    <EntityPickerDialog
      title="选择产品"
      width="max-w-xl"
      rows={sampleProducts}
      columns={[{ key: "code", label: "产品编码" }, { key: "name", label: "产品名称" }, { key: "series", label: "系列" }]}
      codeField="code"
      nameField="name"
      onClose={onClose}
      onPick={(d) => onPick({ code: d.code, name: d.name })}
    />
  );
}

function SalesPickerDialog({ onClose, onPick }: { onClose: () => void; onPick: (d: SalesRef) => void }) {
  return (
    <EntityPickerDialog
      title="选择业务员"
      rows={samplePeople}
      columns={[
        { key: "code", label: "业务员编码" },
        { key: "name", label: "业务员名称" },
        { key: "positionCode", label: "职位编码" },
        { key: "positionName", label: "职位名称" },
      ]}
      codeField="code"
      nameField="name"
      onClose={onClose}
      onPick={(p) => onPick({ code: p.code, name: p.name, positionCode: p.positionCode, positionName: p.positionName })}
    />
  );
}

function OrgPickerDialog({ onClose, onPick }: { onClose: () => void; onPick: (d: OrgRef) => void }) {
  return (
    <EntityPickerDialog
      title="选择组织"
      width="max-w-xl"
      rows={ORGS}
      columns={[{ key: "code", label: "组织编码" }, { key: "name", label: "组织名称" }]}
      codeField="code"
      nameField="name"
      onClose={onClose}
      onPick={(d) => onPick({ code: d.code, name: d.name })}
    />
  );
}

function AreaPickerDialog({ onClose, onPick }: { onClose: () => void; onPick: (d: AreaRef) => void }) {
  return (
    <EntityPickerDialog
      title="选择区域"
      width="max-w-xl"
      rows={AREAS}
      columns={[{ key: "code", label: "区域编码" }, { key: "name", label: "区域名称" }]}
      codeField="code"
      nameField="name"
      onClose={onClose}
      onPick={(d) => onPick({ code: d.code, name: d.name })}
    />
  );
}

function TerminalPickerDialog({
  selected,
  onClose,
  onConfirm,
}: {
  selected: TerminalRef[];
  onClose: () => void;
  onConfirm: (list: TerminalRef[]) => void;
}) {
  const [f, setF] = useState<Record<string, string>>({});
  const [sel, setSel] = useState<Set<string>>(new Set(selected.map((t) => t.code)));

  const filterDefs: { key: keyof TerminalRef; label: string }[] = [
    { key: "code", label: "终端编码" },
    { key: "name", label: "终端名称" },
    { key: "province", label: "省" },
    { key: "city", label: "市" },
    { key: "district", label: "区" },
  ];

  const filtered = sampleTerminals.filter((t) =>
    filterDefs.every((fd) => {
      const v = f[fd.key as string];
      return !v || String(t[fd.key] ?? "").toLowerCase().includes(v.toLowerCase());
    })
  );

  const toggle = (code: string) =>
    setSel((prev) => {
      const next = new Set(prev);
      next.has(code) ? next.delete(code) : next.add(code);
      return next;
    });

  const allSelected = filtered.length > 0 && filtered.every((t) => sel.has(t.code));
  const toggleAll = () =>
    setSel((prev) => {
      const next = new Set(prev);
      if (allSelected) filtered.forEach((t) => next.delete(t.code));
      else filtered.forEach((t) => next.add(t.code));
      return next;
    });

  return (
    <ModalShell
      title="选择终端"
      onClose={onClose}
      width="max-w-4xl"
      footer={
        <>
          <span className="mr-auto text-[12px] text-gray-500 self-center">已选 {sel.size} 个</span>
          <button onClick={onClose} className="border border-gray-300 px-4 py-1.5 text-[12px] rounded bg-white hover:bg-gray-50">取消</button>
          <button onClick={() => onConfirm(sampleTerminals.filter((t) => sel.has(t.code)))} className="bg-[#9c1f1f] text-white px-4 py-1.5 text-[12px] rounded hover:bg-[#811919]">确定</button>
        </>
      }
    >
      <div className="mb-3 grid grid-cols-2 md:grid-cols-5 gap-2">
        {filterDefs.map((fd) => (
          <input
            key={fd.key as string}
            value={f[fd.key as string] || ""}
            onChange={(e) => setF((prev) => ({ ...prev, [fd.key as string]: e.target.value }))}
            placeholder={fd.label}
            className="border border-gray-300 rounded px-2 py-1.5 text-[12px]"
          />
        ))}
      </div>
      <div className="border rounded overflow-auto max-h-[50vh]">
        <table className="text-[12px] border-collapse w-full">
          <thead className="bg-[#fafafa] sticky top-0"><tr>
            <th className="border-b border-r px-2 py-2 w-9"><input type="checkbox" checked={allSelected} onChange={toggleAll} /></th>
            <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap">终端编码</th>
            <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap">终端名称</th>
            <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap">省</th>
            <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap">市</th>
            <th className="border-b px-2 py-2 text-left text-gray-700 whitespace-nowrap">区</th>
          </tr></thead>
          <tbody>
            {filtered.length === 0 && (
              <tr><td colSpan={6} className="text-center py-6 text-gray-400">无匹配的终端</td></tr>
            )}
            {filtered.map((t) => (
              <tr key={t.code} onClick={() => toggle(t.code)} className="hover:bg-[#fafafa] cursor-pointer">
                <td className="border-b border-r px-2 py-1.5 text-center"><input type="checkbox" checked={sel.has(t.code)} onChange={() => toggle(t.code)} onClick={(e) => e.stopPropagation()} /></td>
                <td className="border-b border-r px-2 py-1.5 whitespace-nowrap text-[#9c1f1f]">{t.code}</td>
                <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{t.name}</td>
                <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{t.province}</td>
                <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{t.city}</td>
                <td className="border-b px-2 py-1.5 whitespace-nowrap">{t.district}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ModalShell>
  );
}

function RelationPickerDialog({
  relations,
  before,
  selectedIds,
  currentAppId,
  onClose,
  onConfirm,
}: {
  relations: SupplyRelation[];
  before: AdjustBefore;
  selectedIds: string[];
  currentAppId?: string;
  onClose: () => void;
  onConfirm: (ids: string[]) => void;
}) {
  const [f, setF] = useState<Record<string, string>>({});
  const [sel, setSel] = useState<Set<string>>(new Set(selectedIds));

  const filterDefs: { key: keyof SupplyRelation; label: string }[] = [
    { key: "terminalCode", label: "终端编码" },
    { key: "terminalName", label: "终端名称" },
    { key: "dealerCode", label: "经销商编码" },
    { key: "dealerName", label: "经销商名称" },
    { key: "productCode", label: "产品编码" },
    { key: "productName", label: "产品名称" },
    { key: "salesCode", label: "业务员编码" },
    { key: "salesName", label: "业务员名称" },
    { key: "positionCode", label: "职位编码" },
    { key: "positionName", label: "职位名称" },
    { key: "orgName", label: "组织" },
    { key: "areaName", label: "区域" },
  ];

  const filtered = relations.filter((r) => {
    if (before.dealer && r.dealerCode !== before.dealer.code) return false;
    if (before.product && r.productCode !== before.product.code) return false;
    if (before.sales && r.salesCode !== before.sales.code) return false;
    if (before.org && r.orgCode !== before.org.code) return false;
    if (before.area && r.areaCode !== before.area.code) return false;
    if (before.series && sampleProducts.find((p) => p.code === r.productCode)?.series !== before.series) return false;
    for (const fd of filterDefs) {
      const v = f[fd.key as string];
      if (v && !String(r[fd.key] ?? "").toLowerCase().includes(v.toLowerCase())) return false;
    }
    return true;
  });

  const isLocked = (r: SupplyRelation) => !!r.lockedBy && r.lockedBy !== currentAppId;

  const toggle = (r: SupplyRelation) => {
    if (isLocked(r)) return;
    setSel((prev) => {
      const next = new Set(prev);
      next.has(r.id) ? next.delete(r.id) : next.add(r.id);
      return next;
    });
  };

  const selectableFiltered = filtered.filter((r) => !isLocked(r));
  const allSelected = selectableFiltered.length > 0 && selectableFiltered.every((r) => sel.has(r.id));
  const toggleAll = () => {
    setSel((prev) => {
      const next = new Set(prev);
      if (allSelected) selectableFiltered.forEach((r) => next.delete(r.id));
      else selectableFiltered.forEach((r) => next.add(r.id));
      return next;
    });
  };

  return (
    <ModalShell
      title="选择供货关系（仅可选择已存在且无审批中占用的供货关系）"
      onClose={onClose}
      width="max-w-5xl"
      footer={
        <>
          <span className="mr-auto text-[12px] text-gray-500 self-center">已选 {sel.size} 条</span>
          <button onClick={onClose} className="border border-gray-300 px-4 py-1.5 text-[12px] rounded bg-white hover:bg-gray-50">取消</button>
          <button onClick={() => onConfirm(Array.from(sel))} className="bg-[#9c1f1f] text-white px-4 py-1.5 text-[12px] rounded hover:bg-[#811919]">确定</button>
        </>
      }
    >
      <div className="mb-3 grid grid-cols-2 md:grid-cols-5 gap-2">
        {filterDefs.map((fd) => (
          <input
            key={fd.key as string}
            value={f[fd.key as string] || ""}
            onChange={(e) => setF((prev) => ({ ...prev, [fd.key as string]: e.target.value }))}
            placeholder={fd.label}
            className="border border-gray-300 rounded px-2 py-1.5 text-[12px]"
          />
        ))}
      </div>
      <div className="border rounded overflow-auto max-h-[50vh]">
        <table className="text-[12px] border-collapse w-full">
          <thead className="bg-[#fafafa] sticky top-0"><tr>
            <th className="border-b border-r px-2 py-2 w-9"><input type="checkbox" checked={allSelected} onChange={toggleAll} /></th>
            <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap">终端编码</th>
            <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap">终端名称</th>
            <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap">经销商编码</th>
            <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap">经销商名称</th>
            <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap">产品编码</th>
            <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap">产品名称</th>
            <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap">业务员编码</th>
            <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap">业务员名称</th>
            <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap">职位编码</th>
            <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap">职位名称</th>
            <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap">组织</th>
            <th className="border-b px-2 py-2 text-left text-gray-700 whitespace-nowrap">区域</th>
          </tr></thead>
          <tbody>
            {filtered.length === 0 && (
              <tr><td colSpan={13} className="text-center py-6 text-gray-400">无匹配的供货关系</td></tr>
            )}
            {filtered.map((r) => {
              const locked = isLocked(r);
              return (
                <tr
                  key={r.id}
                  title={locked ? "该供货关系存在审批中数据" : undefined}
                  onClick={() => toggle(r)}
                  className={locked ? "bg-gray-50 text-gray-400 cursor-not-allowed" : "hover:bg-[#fafafa] cursor-pointer"}
                >
                  <td className="border-b border-r px-2 py-1.5 text-center"><input type="checkbox" disabled={locked} checked={sel.has(r.id)} onChange={() => toggle(r)} onClick={(e) => e.stopPropagation()} /></td>
                  <td className={`border-b border-r px-2 py-1.5 whitespace-nowrap ${locked ? "" : "text-[#9c1f1f]"}`}>{r.terminalCode}</td>
                  <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{r.terminalName}</td>
                  <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{r.dealerCode}</td>
                  <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{r.dealerName}</td>
                  <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{r.productCode}</td>
                  <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{r.productName}</td>
                  <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{r.salesCode}</td>
                  <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{r.salesName}</td>
                  <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{r.positionCode}</td>
                  <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{r.positionName}</td>
                  <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{r.orgName}</td>
                  <td className="border-b px-2 py-1.5 whitespace-nowrap">{r.areaName}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </ModalShell>
  );
}

function SupplyAdjustDetailDialog({ app, onClose }: { app: AdjustApplication; onClose: () => void }) {
  const result = app.result || [];
  const [okFilter, setOkFilter] = useState<"" | "success" | "fail">("");
  const [tKw, setTKw] = useState("");
  const [dKw, setDKw] = useState("");
  const [pKw, setPKw] = useState("");
  const [sKw, setSKw] = useState("");

  const fmt = (it: AdjustResultItem) => ({
    terminal: `${it.before.terminalCode} ${it.before.terminalName}`,
    bd: `${it.before.dealerCode} ${it.before.dealerName}`, ad: `${it.after.dealerCode} ${it.after.dealerName}`,
    bs: `${it.before.salesCode} ${it.before.salesName}`, as: `${it.after.salesCode} ${it.after.salesName}`,
    bp: `${it.before.productCode} ${it.before.productName}`, ap: `${it.after.productCode} ${it.after.productName}`,
  });
  const has = (kw: string, ...vals: string[]) => !kw || vals.some((v) => v.toLowerCase().includes(kw.toLowerCase()));

  const filtered = result.filter((it) => {
    if (okFilter === "success" && !it.ok) return false;
    if (okFilter === "fail" && it.ok) return false;
    const f = fmt(it);
    if (!has(tKw, f.terminal)) return false;
    if (!has(dKw, f.bd, f.ad)) return false;
    if (!has(pKw, f.bp, f.ap)) return false;
    if (!has(sKw, f.bs, f.as)) return false;
    return true;
  });
  const successCount = result.filter((r) => r.ok).length;
  const failCount = result.filter((r) => !r.ok).length;
  const cell = (b: string, a: string, isAfter: boolean) => (
    <span className={isAfter && b !== a ? "text-[#9c1f1f] font-medium" : ""}>{isAfter ? a : b}</span>
  );

  return (
    <ModalShell title={`变更记录 - ${app.name}（${app.status}）`} onClose={onClose} width="max-w-6xl" footer={<button onClick={onClose} className="bg-[#9c1f1f] text-white px-4 py-1.5 text-[12px] rounded hover:bg-[#811919]">关闭</button>}>
      <div className="space-y-3">
        <div className="flex items-center gap-3 text-[12px]">
          <span className="text-green-700">变更成功 {successCount} 条</span>
          <span className="text-red-600">变更失败 {failCount} 条</span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <select value={okFilter} onChange={(e) => setOkFilter(e.target.value as "" | "success" | "fail")} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white min-w-[120px]">
            <option value="">全部结果</option>
            <option value="success">变更成功</option>
            <option value="fail">变更失败</option>
          </select>
          <input placeholder="终端编码/名称" value={tKw} onChange={(e) => setTKw(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[160px]" />
          <input placeholder="经销商（变更前后）" value={dKw} onChange={(e) => setDKw(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[160px]" />
          <input placeholder="产品（变更前后）" value={pKw} onChange={(e) => setPKw(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[160px]" />
          <input placeholder="业务员（变更前后）" value={sKw} onChange={(e) => setSKw(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[160px]" />
          <button onClick={() => { setOkFilter(""); setTKw(""); setDKw(""); setPKw(""); setSKw(""); }} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50"><IconReset size={12} /> 重置</button>
        </div>
        <div className="border rounded overflow-auto max-h-[55vh]">
          <table className="text-[12px] border-collapse w-full">
            <thead className="bg-[#fafafa] sticky top-0"><tr>
              <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap">结果</th>
              <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap">终端</th>
              <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap">变更前经销商</th>
              <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap">变更后经销商</th>
              <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap">变更前业务员</th>
              <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap">变更后业务员</th>
              <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap">变更前产品</th>
              <th className="border-b border-r px-2 py-2 text-left text-gray-700 whitespace-nowrap">变更后产品</th>
              <th className="border-b px-2 py-2 text-left text-gray-700 whitespace-nowrap">失败原因</th>
            </tr></thead>
            <tbody>
              {filtered.length === 0 && <tr><td colSpan={9} className="text-center py-6 text-gray-400">无匹配数据</td></tr>}
              {filtered.map((it) => {
                const f = fmt(it);
                return (
                  <tr key={it.relationId} className="hover:bg-[#fafafa]">
                    <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">
                      <span className={`inline-block rounded px-2 py-0.5 text-[11px] ${it.ok ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"}`}>{it.ok ? "变更成功" : "变更失败"}</span>
                    </td>
                    <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{f.terminal}</td>
                    <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{cell(f.bd, f.ad, false)}</td>
                    <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{cell(f.bd, f.ad, true)}</td>
                    <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{cell(f.bs, f.as, false)}</td>
                    <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{cell(f.bs, f.as, true)}</td>
                    <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{cell(f.bp, f.ap, false)}</td>
                    <td className="border-b border-r px-2 py-1.5 whitespace-nowrap">{cell(f.bp, f.ap, true)}</td>
                    <td className="border-b px-2 py-1.5 whitespace-nowrap text-red-600">{it.ok ? "" : it.reason}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </ModalShell>
  );
}
