import { createContext, useContext, useEffect, useState } from "react";
import type React from "react";

// -------------------- Icons --------------------
export const Icon = ({ d, size = 16, className = "" }: { d: string; size?: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d={d} />
  </svg>
);
export const IconChevDown = (p: { size?: number; className?: string }) => <Icon {...p} d="M6 9l6 6 6-6" />;
export const IconChevRight = (p: { size?: number; className?: string }) => <Icon {...p} d="M9 6l6 6-6 6" />;
export const IconX = (p: { size?: number; className?: string }) => <Icon {...p} d="M18 6L6 18M6 6l12 12" />;
export const IconPlus = (p: { size?: number; className?: string }) => <Icon {...p} d="M12 5v14M5 12h14" />;
export const IconTrash = (p: { size?: number; className?: string }) => <Icon {...p} d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6" />;
export const IconDownload = (p: { size?: number; className?: string }) => <Icon {...p} d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />;
export const IconSearch = (p: { size?: number; className?: string }) => <Icon {...p} d="M21 21l-4.35-4.35M10.5 18a7.5 7.5 0 100-15 7.5 7.5 0 000 15z" />;
export const IconReset = (p: { size?: number; className?: string }) => <Icon {...p} d="M1 4v6h6M23 20v-6h-6M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />;
export const IconCalc = (p: { size?: number; className?: string }) => <Icon {...p} d="M9 7h6m-6 4h6m-6 4h6M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z" />;
export const IconUpload = (p: { size?: number; className?: string }) => <Icon {...p} d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" />;


export const ROLES = [
  "总经理/副总经理",
  "分公司总经理/副总经理",
  "市级经理",
  "省外业务经理",
  "省外业务代表",
  "省内业务经理",
  "渠道主管",
  "渠道业务员",
];

export const STATUS_OPTIONS = ["启用", "禁用"];

export const MARKETING_ORGS = [
  { code: "ZH00002532", name: "陕西西凤酒文旅产业发展有限公司" },
  { code: "ZH00000002", name: "陕西西凤酒营销管理有限公司" },
];

export const PRICE_BANDS = [
  "100元（含）以下",
  "100-300（含）元产品",
  "300-500（含）元产品",
  "500元以上产品",
];

export const PRICE_BAND_FACTORS: Record<string, number> = {
  "100元（含）以下": 1,
  "100-300（含）元产品": 1.1,
  "300-500（含）元产品": 1.2,
  "500元以上产品": 1.5,
};

export const PRICE_BAND_KEYS: { key: string; label: string }[] = [
  { key: "pb1", label: "100元（含）以下" },
  { key: "pb2", label: "100-300（含）元产品" },
  { key: "pb3", label: "300-500（含）元产品" },
  { key: "pb4", label: "500元以上产品" },
];

export const priceBandFields: FieldDef[] = PRICE_BAND_KEYS.flatMap((b) => [
  { key: `${b.key}Qty`, label: `${b.label}销售数量`, type: "number" as FieldType },
  { key: `${b.key}Amt`, label: `${b.label}销售额`, type: "number" as FieldType },
]);

export function priceBandBreakdown(actual: number, seed: number): Record<string, number> {
  const weights = [0.25, 0.3, 0.25, 0.2];
  const avgPrices = [80, 200, 400, 800];
  const result: Record<string, number> = {};
  PRICE_BAND_KEYS.forEach((b, i) => {
    const w = weights[(i + seed) % 4];
    const amt = Math.round(actual * w);
    const qty = Math.max(1, Math.round(amt / avgPrices[i]));
    result[`${b.key}Amt`] = amt;
    result[`${b.key}Qty`] = qty;
  });
  return result;
}

export type FormKey =
  | "product-price"
  | "performance-target"
  | "person-hierarchy"
  | "person-dealer"
  | "core-terminal-target"
  | "terminal-sales"
  | "new-outlet"
  | "monthly-report"
  | "annual-report"
  | "monthly-outlet-report"
  | "annual-outlet-report"
  | "monthly-sales-report"
  | "annual-sales-report"
  | "core-outlet-report"
  | "direct-store"
  | "direct-store-report"
  | "annual-direct-store-report"
  | "custom-kpi"
  | "supply-adjust"
  | "store-fee-gen"
  | "direct-invest-report"
  | "historical-unfreeze"
  | "product-scan-ratio"
  | "quota-product"
  | "quota-parameter-config"
  | "quota-design-contract"
  | "quota-design-pool"
  | "quota-design-demand"
  | "quota-design-reward"
  | "quota-design-assessment"
  | "quota-design-warning"
  | "remote-scan-report"
  | "in-province-scan-rate"
  | "cross-province-scan-rate"
  | "tasting-scan-config"
  | "terminal-withdraw-config"
  | "class-b-free-order"
  | "class-b-product"
  | "channel-distributor"
  | "distributor-order"
  | "dist-order-approval"
  | "mini-address"
  | "mini-dealer-order"
  | "mini-terminal-rights"
  | "mini-terminal-check"
  | "address-approval"
  | "dealer-address"
  | "terminal-check-task"
  | "terminal-check-detail"
  | "terminal-check-stat";

export type FieldType = "text" | "number" | "date" | "select" | "textarea" | "multiselect";

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  options?: string[];
}

export interface FormDef {
  key: FormKey;
  title: string;
  fields: FieldDef[];
  readonly?: boolean;
}

export type Row = Record<string, string | number> & { id: string };

export const auditFields: FieldDef[] = [
  { key: "createdByCode", label: "创建人编码", type: "text" },
  { key: "createdByName", label: "创建人", type: "text" },
  { key: "createdAt", label: "创建时间", type: "text" },
  { key: "updatedByCode", label: "更新人编码", type: "text" },
  { key: "updatedByName", label: "更新人", type: "text" },
  { key: "updatedAt", label: "更新时间", type: "text" },
];

export const FORMS: Record<FormKey, FormDef> = {
  "product-price": {
    key: "product-price",
    title: "产品价格/价位带系数表",
    fields: [
      { key: "kpiCode", label: "指标编码", type: "text" },
      { key: "productCode", label: "产品编码", type: "text" },
      { key: "productName", label: "产品名称", type: "text" },
      { key: "productSeries", label: "产品系列", type: "text" },
      { key: "productSpec", label: "产品规格", type: "text" },
      { key: "unitPrice", label: "产品单价", type: "number" },
      { key: "priceBand", label: "价位带", type: "select", options: PRICE_BANDS },
      { key: "priceBandFactor", label: "价位带系数", type: "number" },
      { key: "startDate", label: "生效开始日期", type: "date" },
      { key: "endDate", label: "生效结束日期", type: "date" },
      { key: "marketingOrgCode", label: "营销组织编码", type: "select", options: MARKETING_ORGS.map((o) => o.code) },
      { key: "marketingOrgName", label: "营销组织名称", type: "text" },
      { key: "status", label: "状态", type: "select", options: STATUS_OPTIONS },
      { key: "remark", label: "备注", type: "textarea" },
      ...auditFields,
    ],
  },
  "performance-target": {
    key: "performance-target",
    title: "业绩目标",
    fields: [
      { key: "kpiCode", label: "指标编码", type: "text" },
      { key: "kpiName", label: "指标名称", type: "text" },
      { key: "year", label: "年度", type: "text" },
      { key: "personCode", label: "人员编码", type: "text" },
      { key: "personName", label: "人员姓名", type: "text" },
      { key: "personOrgCode", label: "人员组织编码", type: "text" },
      { key: "personOrgName", label: "人员组织名称", type: "text" },
      { key: "superiorCode", label: "上级编码", type: "text" },
      { key: "superiorName", label: "上级姓名", type: "text" },
      { key: "superiorOrgCode", label: "上级组织编码", type: "text" },
      { key: "superiorOrgName", label: "上级组织名称", type: "text" },
      { key: "superiorRole", label: "上级人员角色", type: "select", options: ROLES },
      { key: "role", label: "角色", type: "select", options: ROLES },
      { key: "month", label: "月份", type: "select", options: Array.from({ length: 12 }, (_, i) => String(i + 1)) },
      { key: "monthlyTarget", label: "月度目标", type: "number" },
      { key: "marketingOrgCode", label: "营销组织编码", type: "select", options: MARKETING_ORGS.map((o) => o.code) },
      { key: "marketingOrgName", label: "营销组织名称", type: "text" },
      { key: "status", label: "状态", type: "select", options: STATUS_OPTIONS },
      { key: "remark", label: "备注", type: "textarea" },
      ...auditFields,
    ],
  },
  "person-hierarchy": {
    key: "person-hierarchy",
    title: "人员上下级",
    fields: [
      { key: "kpiCode", label: "指标编码", type: "text" },
      { key: "personCode", label: "人员编码", type: "text" },
      { key: "personName", label: "人员姓名", type: "text" },
      { key: "role", label: "人员角色", type: "select", options: ROLES },
      { key: "orgCode", label: "组织编码", type: "text" },
      { key: "orgName", label: "组织名称", type: "text" },
      { key: "superiorCode", label: "上级人员编码", type: "text" },
      { key: "superiorName", label: "上级人员姓名", type: "text" },
      { key: "superiorRole", label: "上级人员角色", type: "select", options: ROLES },
      { key: "superiorOrgCode", label: "上级组织编码", type: "text" },
      { key: "superiorOrgName", label: "上级组织名称", type: "text" },
      { key: "marketingOrgCode", label: "营销组织编码", type: "select", options: MARKETING_ORGS.map((o) => o.code) },
      { key: "marketingOrgName", label: "营销组织名称", type: "text" },
      { key: "status", label: "状态", type: "select", options: STATUS_OPTIONS },
      { key: "remark", label: "备注", type: "textarea" },
      ...auditFields,
    ],
  },
  "person-dealer": {
    key: "person-dealer",
    title: "人员与经销商/终端",
    fields: [
      { key: "kpiCode", label: "指标编码", type: "text" },
      { key: "personCode", label: "人员编码", type: "text" },
      { key: "personName", label: "人员姓名", type: "text" },
      { key: "role", label: "人员角色", type: "select", options: ROLES },
      { key: "bindType", label: "绑定对象类型", type: "select", options: ["经销商", "终端"] },
      { key: "bindCode", label: "绑定对象编码", type: "text" },
      { key: "bindName", label: "绑定对象名称", type: "text" },
      { key: "productSeries", label: "产品系列", type: "multiselect", options: ["西凤经典", "高端系列", "光瓶系列", "中端系列", "宴会系列", "礼盒系列"] },
      { key: "sharePerformance", label: "是否共享业绩", type: "select", options: ["是", "否"] },
      { key: "marketingOrgCode", label: "营销组织编码", type: "select", options: MARKETING_ORGS.map((o) => o.code) },
      { key: "marketingOrgName", label: "营销组织名称", type: "text" },
      { key: "status", label: "状态", type: "select", options: STATUS_OPTIONS },
      { key: "remark", label: "备注", type: "textarea" },
      ...auditFields,
    ],
  },
  "terminal-sales": {
    key: "terminal-sales",
    title: "终端动销业绩数据导入",
    fields: [
      { key: "kpiCode", label: "指标编码", type: "text" },
      { key: "kpiName", label: "指标名称", type: "text" },
      { key: "year", label: "年度", type: "text" },
      { key: "personCode", label: "人员编码", type: "text" },
      { key: "personName", label: "人员姓名", type: "text" },
      { key: "personOrgCode", label: "人员组织编码", type: "text" },
      { key: "personOrgName", label: "人员组织名称", type: "text" },
      { key: "superiorCode", label: "上级编码", type: "text" },
      { key: "superiorName", label: "上级姓名", type: "text" },
      { key: "superiorOrgCode", label: "上级组织编码", type: "text" },
      { key: "superiorOrgName", label: "上级组织名称", type: "text" },
      { key: "superiorRole", label: "上级人员角色", type: "select", options: ROLES },
      { key: "role", label: "角色", type: "select", options: ROLES },
      { key: "month", label: "月份", type: "select", options: Array.from({ length: 12 }, (_, i) => String(i + 1)) },
      { key: "monthlyTarget", label: "月度目标", type: "number" },
      { key: "marketingOrgCode", label: "营销组织编码", type: "select", options: MARKETING_ORGS.map((o) => o.code) },
      { key: "marketingOrgName", label: "营销组织名称", type: "text" },
      { key: "status", label: "状态", type: "select", options: STATUS_OPTIONS },
      ...auditFields,
    ],
  },
  "direct-store": {
    key: "direct-store",
    title: "直营店业绩数据导入",
    fields: [
      { key: "year", label: "年度", type: "text" },
      { key: "month", label: "月份", type: "select", options: Array.from({ length: 12 }, (_, i) => String(i + 1)) },
      { key: "storeCode", label: "直营店编码", type: "text" },
      { key: "storeName", label: "直营店名称", type: "text" },
      { key: "managerAccount", label: "负责人账号", type: "text" },
      { key: "managerName", label: "负责人姓名", type: "text" },
      { key: "managerPosition", label: "负责人职位", type: "text" },
      { key: "monthlySales", label: "月度业绩金额", type: "number" },
      { key: "marketingOrgCode", label: "营销组织编码", type: "select", options: MARKETING_ORGS.map((o) => o.code) },
      { key: "marketingOrgName", label: "营销组织名称", type: "text" },
      { key: "status", label: "状态", type: "select", options: STATUS_OPTIONS },
      { key: "remark", label: "备注", type: "textarea" },
      ...auditFields,
    ],
  },
  "new-outlet": {
    key: "new-outlet",
    title: "新增网点数据导入",
    fields: [
      { key: "kpiCode", label: "指标编码", type: "text" },
      { key: "kpiName", label: "指标名称", type: "text" },
      { key: "year", label: "年度", type: "text" },
      { key: "personCode", label: "人员编码", type: "text" },
      { key: "personName", label: "人员姓名", type: "text" },
      { key: "personOrgCode", label: "人员组织编码", type: "text" },
      { key: "personOrgName", label: "人员组织名称", type: "text" },
      { key: "superiorCode", label: "上级编码", type: "text" },
      { key: "superiorName", label: "上级姓名", type: "text" },
      { key: "superiorOrgCode", label: "上级组织编码", type: "text" },
      { key: "superiorOrgName", label: "上级组织名称", type: "text" },
      { key: "superiorRole", label: "上级人员角色", type: "select", options: ROLES },
      { key: "role", label: "角色", type: "select", options: ROLES },
      { key: "month", label: "月份", type: "select", options: Array.from({ length: 12 }, (_, i) => String(i + 1)) },
      { key: "monthlyTarget", label: "月度目标", type: "number" },
      { key: "marketingOrgCode", label: "营销组织编码", type: "select", options: MARKETING_ORGS.map((o) => o.code) },
      { key: "marketingOrgName", label: "营销组织名称", type: "text" },
      { key: "status", label: "状态", type: "select", options: STATUS_OPTIONS },
      ...auditFields,
    ],
  },
  "monthly-report": {
    key: "monthly-report",
    title: "月度业绩报表",
    readonly: true,
    fields: [
      { key: "year", label: "年度", type: "text" },
      { key: "month", label: "月份", type: "text" },
      { key: "kpiCode", label: "指标编码", type: "text" },
      { key: "kpiName", label: "指标名称", type: "text" },
      { key: "personCode", label: "人员编码", type: "text" },
      { key: "personName", label: "人员姓名", type: "text" },
      { key: "personOrgCode", label: "人员组织编码", type: "text" },
      { key: "personOrgName", label: "人员组织名称", type: "text" },
      { key: "superiorCode", label: "上级编码", type: "text" },
      { key: "superiorName", label: "上级姓名", type: "text" },
      { key: "role", label: "角色", type: "select", options: ROLES },
      { key: "monthTarget", label: "月目标金额", type: "number" },
      { key: "monthActual", label: "月实际完成金额", type: "number" },
      { key: "monthRate", label: "月完成率", type: "text" },
      { key: "monthConvRate", label: "月换算达成率", type: "text" },
      { key: "monthDiff", label: "月差额", type: "number" },
      ...priceBandFields,
      { key: "isAchieved", label: "是否达标", type: "text" },
      { key: "createdAt", label: "创建时间", type: "text" },
    ],
  },
  "annual-report": {
    key: "annual-report",
    title: "年度业绩报表",
    readonly: true,
    fields: [
      { key: "year", label: "年度", type: "text" },
      { key: "kpiCode", label: "指标编码", type: "text" },
      { key: "kpiName", label: "指标名称", type: "text" },
      { key: "personCode", label: "人员编码", type: "text" },
      { key: "personName", label: "人员姓名", type: "text" },
      { key: "personOrgName", label: "人员组织名称", type: "text" },
      { key: "role", label: "角色", type: "select", options: ROLES },
      { key: "annualTarget", label: "年度目标金额", type: "number" },
      { key: "annualActual", label: "年度实际完成金额", type: "number" },
      { key: "annualRate", label: "年度完成率", type: "text" },
      { key: "annualDiff", label: "年度差额", type: "number" },
      ...Array.from({ length: 12 }, (_, i) => [
        { key: `m${i + 1}Target`, label: `${i + 1}月目标`, type: "number" as FieldType },
        { key: `m${i + 1}Actual`, label: `${i + 1}月完成`, type: "number" as FieldType },
        { key: `m${i + 1}Rate`, label: `${i + 1}月完成率`, type: "text" as FieldType },
        { key: `m${i + 1}ConvRate`, label: `${i + 1}月换算达成率`, type: "text" as FieldType },
      ]).flat(),
      { key: "isAchieved", label: "是否达标", type: "text" },
      { key: "createdAt", label: "创建时间", type: "text" },
    ],
  },
  "monthly-outlet-report": {
    key: "monthly-outlet-report",
    title: "月度新增网点业绩报表",
    readonly: true,
    fields: [
      { key: "year", label: "年度", type: "text" },
      { key: "month", label: "月份", type: "text" },
      { key: "kpiCode", label: "指标编码", type: "text" },
      { key: "kpiName", label: "指标名称", type: "text" },
      { key: "personCode", label: "人员编码", type: "text" },
      { key: "personName", label: "人员姓名", type: "text" },
      { key: "personOrgCode", label: "人员组织编码", type: "text" },
      { key: "personOrgName", label: "人员组织名称", type: "text" },
      { key: "superiorCode", label: "上级编码", type: "text" },
      { key: "superiorName", label: "上级姓名", type: "text" },
      { key: "role", label: "角色", type: "select", options: ROLES },
      { key: "monthTarget", label: "月目标网点数", type: "number" },
      { key: "monthActual", label: "月实际新增网点数", type: "number" },
      { key: "monthRate", label: "月完成率", type: "text" },
      { key: "monthDiff", label: "月差额", type: "number" },
      { key: "isAchieved", label: "是否达标", type: "text" },
      { key: "status", label: "状态", type: "text" },
      { key: "createdAt", label: "创建时间", type: "text" },
    ],
  },
  "annual-outlet-report": {
    key: "annual-outlet-report",
    title: "年度新增网点业绩报表",
    readonly: true,
    fields: [
      { key: "year", label: "年度", type: "text" },
      { key: "kpiCode", label: "指标编码", type: "text" },
      { key: "kpiName", label: "指标名称", type: "text" },
      { key: "personCode", label: "人员编码", type: "text" },
      { key: "personName", label: "人员姓名", type: "text" },
      { key: "personOrgName", label: "人员组织名称", type: "text" },
      { key: "role", label: "角色", type: "select", options: ROLES },
      { key: "annualTarget", label: "年度目标网点数", type: "number" },
      { key: "annualActual", label: "年度实际新增网点数", type: "number" },
      { key: "annualRate", label: "年度完成率", type: "text" },
      { key: "annualDiff", label: "年度差额", type: "number" },
      ...Array.from({ length: 12 }, (_, i) => [
        { key: `m${i + 1}Target`, label: `${i + 1}月目标`, type: "number" as FieldType },
        { key: `m${i + 1}Actual`, label: `${i + 1}月新增`, type: "number" as FieldType },
        { key: `m${i + 1}Rate`, label: `${i + 1}月完成率`, type: "text" as FieldType },
      ]).flat(),
      { key: "isAchieved", label: "是否达标", type: "text" },
      { key: "status", label: "状态", type: "text" },
      { key: "createdAt", label: "创建时间", type: "text" },
    ],
  },
  "monthly-sales-report": {
    key: "monthly-sales-report",
    title: "月度终端动销业绩报表",
    readonly: true,
    fields: [
      { key: "year", label: "年度", type: "text" },
      { key: "month", label: "月份", type: "text" },
      { key: "kpiCode", label: "指标编码", type: "text" },
      { key: "kpiName", label: "指标名称", type: "text" },
      { key: "personCode", label: "人员编码", type: "text" },
      { key: "personName", label: "人员姓名", type: "text" },
      { key: "personOrgCode", label: "人员组织编码", type: "text" },
      { key: "personOrgName", label: "人员组织名称", type: "text" },
      { key: "superiorCode", label: "上级编码", type: "text" },
      { key: "superiorName", label: "上级姓名", type: "text" },
      { key: "role", label: "角色", type: "select", options: ROLES },
      { key: "monthTarget", label: "月目标动销金额", type: "number" },
      { key: "monthActual", label: "月实际动销金额", type: "number" },
      { key: "monthRate", label: "月完成率", type: "text" },
      { key: "monthDiff", label: "月差额", type: "number" },
      ...priceBandFields,
      { key: "isAchieved", label: "是否达标", type: "text" },
      { key: "status", label: "状态", type: "text" },
      { key: "createdAt", label: "创建时间", type: "text" },
    ],
  },
  "annual-sales-report": {
    key: "annual-sales-report",
    title: "年度终端动销业绩报表",
    readonly: true,
    fields: [
      { key: "year", label: "年度", type: "text" },
      { key: "kpiCode", label: "指标编码", type: "text" },
      { key: "kpiName", label: "指标名称", type: "text" },
      { key: "personCode", label: "人员编码", type: "text" },
      { key: "personName", label: "人员姓名", type: "text" },
      { key: "personOrgName", label: "人员组织名称", type: "text" },
      { key: "role", label: "角色", type: "select", options: ROLES },
      { key: "annualTarget", label: "年度目标金额", type: "number" },
      { key: "annualActual", label: "年度实际动销金额", type: "number" },
      { key: "annualRate", label: "年度完成率", type: "text" },
      { key: "annualDiff", label: "年度差额", type: "number" },
      ...Array.from({ length: 12 }, (_, i) => [
        { key: `m${i + 1}Target`, label: `${i + 1}月目标`, type: "number" as FieldType },
        { key: `m${i + 1}Actual`, label: `${i + 1}月动销`, type: "number" as FieldType },
        { key: `m${i + 1}Rate`, label: `${i + 1}月完成率`, type: "text" as FieldType },
      ]).flat(),
      { key: "isAchieved", label: "是否达标", type: "text" },
      { key: "createdAt", label: "创建时间", type: "text" },
    ],
  },
  "direct-store-report": {
    key: "direct-store-report",
    title: "直营店业绩报表",
    readonly: true,
    fields: [
      { key: "kpiCode", label: "指标编码", type: "text" },
      { key: "kpiName", label: "指标名称", type: "text" },
      { key: "year", label: "年度", type: "text" },
      { key: "month", label: "月份", type: "text" },
      { key: "storeCode", label: "直营店编码", type: "text" },
      { key: "storeName", label: "直营店名称", type: "text" },
      { key: "managerAccount", label: "负责人账号", type: "text" },
      { key: "managerName", label: "负责人姓名", type: "text" },
      { key: "managerPosition", label: "负责人职位", type: "text" },
      { key: "monthlySales", label: "月度业绩金额", type: "number" },
      { key: "allocatedTotal", label: "已分配金额", type: "number" },
      { key: "unallocated", label: "未分配金额", type: "number" },
      { key: "createdAt", label: "创建时间", type: "text" },
    ],
  },
  "annual-direct-store-report": {
    key: "annual-direct-store-report",
    title: "直营店年度业绩报表",
    readonly: true,
    fields: [
      { key: "kpiCode", label: "指标编码", type: "text" },
      { key: "kpiName", label: "指标名称", type: "text" },
      { key: "year", label: "年度", type: "text" },
      { key: "storeCode", label: "直营店编码", type: "text" },
      { key: "storeName", label: "直营店名称", type: "text" },
      { key: "managerAccount", label: "负责人账号", type: "text" },
      { key: "managerName", label: "负责人姓名", type: "text" },
      { key: "annualTarget", label: "年度目标(元)", type: "number" },
      { key: "annualSales", label: "年度销售(元)", type: "number" },
      { key: "annualRate", label: "年度完成比例", type: "text" },
      { key: "annualDiff", label: "年度差额(元)", type: "number" },
      ...Array.from({ length: 12 }, (_, m) => [
        { key: `m${m + 1}Sales`, label: `${m + 1}月销售`, type: "number" as FieldType },
        { key: `m${m + 1}Target`, label: `${m + 1}月目标`, type: "number" as FieldType },
        { key: `m${m + 1}Rate`, label: `${m + 1}月比例`, type: "text" as FieldType },
      ]).flat(),
      { key: "createdAt", label: "创建时间", type: "text" },
    ],
  },
  "core-outlet-report": {
    key: "core-outlet-report",
    title: "核心网点建设汇总报表",
    readonly: true,
    fields: [
      { key: "kpiCode", label: "指标编码", type: "text" },
      { key: "kpiName", label: "指标名称", type: "text" },
      { key: "year", label: "年度", type: "text" },
      { key: "personCode", label: "人员编码", type: "text" },
      { key: "personName", label: "人员名称", type: "text" },
      { key: "role", label: "角色", type: "select", options: ROLES },
      { key: "superiorCode", label: "上级编码", type: "text" },
      { key: "superiorName", label: "上级名称", type: "text" },
      { key: "orgCode", label: "组织/区域编码", type: "text" },
      { key: "orgName", label: "组织/区域名称", type: "text" },
      { key: "coreTarget", label: "核心网点新增目标", type: "number" },
      { key: "coreActual", label: "核心网点新增家数", type: "number" },
      { key: "coreRate", label: "达成率", type: "text" },
      { key: "coreStandard", label: "核心网点判定标准", type: "text" },
      { key: "isAchieved", label: "是否达标", type: "text" },
    ],
  },
  "custom-kpi": {
    key: "custom-kpi",
    title: "个性化指标",
    readonly: true,
    fields: [
      { key: "year", label: "年", type: "text" },
      { key: "month", label: "月", type: "text" },
      { key: "personCode", label: "人员编码", type: "text" },
      { key: "personName", label: "人员名称", type: "text" },
      { key: "orgCode", label: "组织编码", type: "text" },
      { key: "orgName", label: "组织名称", type: "text" },
      { key: "banquetCount", label: "宴席场次", type: "number" },
      { key: "tastingCount", label: "品鉴场次", type: "number" },
      { key: "recruitCount", label: "招商数量", type: "number" },
      { key: "violationCount", label: "违规次数", type: "number" },
      { key: "overtimeVerifyCount", label: "超时核销数量", type: "number" },
    ],
  },
  "supply-adjust": {
    key: "supply-adjust",
    title: "供货关系批量调整",
    readonly: true,
    fields: [],
  },
  "store-fee-gen": {
    key: "store-fee-gen",
    title: "专卖店费用生成",
    readonly: true,
    fields: [],
  },
  "direct-invest-report": {
    key: "direct-invest-report",
    title: "直投活动数据报表",
    readonly: true,
    fields: [],
  },
  "historical-unfreeze": {
    key: "historical-unfreeze",
    title: "历史动销奖励解冻",
    readonly: true,
    fields: [],
  },
  "product-scan-ratio": {
    key: "product-scan-ratio",
    title: "产品扫码比例管理",
    readonly: true,
    fields: [],
  },
  "quota-product": {
    key: "quota-product",
    title: "配额产品与产品组",
    readonly: true,
    fields: [],
  },
  "quota-parameter-config": {
    key: "quota-parameter-config",
    title: "配额参数配置",
    readonly: true,
    fields: [],
  },
  "quota-design-contract": { key: "quota-design-contract", title: "合同配额", readonly: true, fields: [] },
  "quota-design-pool": { key: "quota-design-pool", title: "配额池", readonly: true, fields: [] },
  "quota-design-demand": { key: "quota-design-demand", title: "需货申请", readonly: true, fields: [] },
  "quota-design-reward": { key: "quota-design-reward", title: "季度奖励生成", readonly: true, fields: [] },
  "quota-design-assessment": { key: "quota-design-assessment", title: "季度考核与扣减", readonly: true, fields: [] },
  "quota-design-warning": { key: "quota-design-warning", title: "预警与看板", readonly: true, fields: [] },
  "remote-scan-report": {
    key: "remote-scan-report",
    title: "异地扫码明细表",
    readonly: true,
    fields: [],
  },
  "in-province-scan-rate": {
    key: "in-province-scan-rate",
    title: "省内异地扫码率",
    readonly: true,
    fields: [],
  },
  "cross-province-scan-rate": {
    key: "cross-province-scan-rate",
    title: "跨省异地扫码率",
    readonly: true,
    fields: [],
  },
  "tasting-scan-config": {
    key: "tasting-scan-config",
    title: "品鉴酒扫码配置",
    readonly: true,
    fields: [],
  },
  "terminal-withdraw-config": {
    key: "terminal-withdraw-config",
    title: "终端提现金额归纳配置",
    readonly: true,
    fields: [],
  },
  "class-b-free-order": {
    key: "class-b-free-order",
    title: "B类免费订单",
    readonly: true,
    fields: [],
  },
  "terminal-check-task": {
    key: "terminal-check-task",
    title: "终端信息检核任务",
    readonly: true,
    fields: [],
  },
  "terminal-check-detail": {
    key: "terminal-check-detail",
    title: "检核任务明细",
    readonly: true,
    fields: [],
  },
  "terminal-check-stat": {
    key: "terminal-check-stat",
    title: "检核任务统计",
    readonly: true,
    fields: [],
  },
  "dealer-address": {
    key: "dealer-address",
    title: "经销商地址管理",
    readonly: true,
    fields: [],
  },
  "address-approval": {
    key: "address-approval",
    title: "地址审批",
    readonly: true,
    fields: [],
  },
  "mini-terminal-check": {
    key: "mini-terminal-check",
    title: "移动访销-终端检核",
    readonly: true,
    fields: [],
  },
  "mini-terminal-rights": { key: "mini-terminal-rights", title: "凤香等级", readonly: true, fields: [] },
  "mini-address": {
    key: "mini-address",
    title: "小程序-服务中心",
    readonly: true,
    fields: [],
  },
  "mini-dealer-order": { key: "mini-dealer-order", title: "经销商小程序", readonly: true, fields: [] },
  "channel-distributor": { key: "channel-distributor", title: "渠道分销商列表", readonly: true, fields: [] },
  "distributor-order": { key: "distributor-order", title: "分销订单", readonly: true, fields: [] },
  "dist-order-approval": { key: "dist-order-approval", title: "分销订单审批", readonly: true, fields: [] },
  "class-b-product": {
    key: "class-b-product",
    title: "B类免费订单产品维护",
    readonly: true,
    fields: [],
  },
  "core-terminal-target": {
    key: "core-terminal-target",
    title: "核心终端目标",
    fields: [
      { key: "kpiCode", label: "指标编码", type: "text" },
      { key: "kpiName", label: "指标名称", type: "text" },
      { key: "year", label: "年度", type: "text" },
      { key: "personCode", label: "人员编码", type: "text" },
      { key: "personName", label: "人员姓名", type: "text" },
      { key: "applicableRole", label: "适用角色", type: "select", options: ROLES },
      { key: "areaCode", label: "区域编码", type: "text" },
      { key: "areaName", label: "区域名称", type: "text" },
      { key: "coreTerminalTarget", label: "核心终端目标数量", type: "number" },
      { key: "coreTerminalStandard", label: "核心终端判定标准（销售额）", type: "number" },
      { key: "marketingOrgCode", label: "营销组织编码", type: "select", options: MARKETING_ORGS.map((o) => o.code) },
      { key: "marketingOrgName", label: "营销组织名称", type: "text" },
      { key: "status", label: "状态", type: "select", options: STATUS_OPTIONS },
      { key: "remark", label: "备注", type: "textarea" },
      ...auditFields,
    ],
  },
};

export const samplePeople = [
  { code: "P001", name: "张伟", org: "ORG01", orgName: "陕西省公司" },
  { code: "P002", name: "李娜", org: "ORG02", orgName: "西安分公司" },
  { code: "P003", name: "王强", org: "ORG03", orgName: "咸阳办事处" },
  { code: "P004", name: "刘芳", org: "ORG04", orgName: "宝鸡办事处" },
  { code: "P005", name: "陈军", org: "ORG05", orgName: "渭南办事处" },
  { code: "P006", name: "杨杰", org: "ORG06", orgName: "汉中办事处" },
  { code: "P007", name: "赵敏", org: "ORG07", orgName: "榆林办事处" },
  { code: "P008", name: "黄海", org: "ORG08", orgName: "延安办事处" },
  { code: "P009", name: "周丽", org: "ORG09", orgName: "安康办事处" },
  { code: "P010", name: "吴峰", org: "ORG10", orgName: "商洛办事处" },
  { code: "P011", name: "徐磊", org: "ORG11", orgName: "铜川办事处" },
  { code: "P012", name: "孙莉", org: "ORG12", orgName: "杨凌办事处" },
  { code: "P013", name: "马涛", org: "ORG13", orgName: "西安雁塔区" },
  { code: "P014", name: "高雪", org: "ORG14", orgName: "西安碑林区" },
  { code: "P015", name: "林浩", org: "ORG15", orgName: "西安未央区" },
  { code: "P016", name: "郑勇", org: "ORG16", orgName: "西安长安区" },
  { code: "P017", name: "韩雪", org: "ORG02", orgName: "西安分公司" },
  { code: "P018", name: "朱明", org: "ORG03", orgName: "咸阳办事处" },
  { code: "P019", name: "宋佳", org: "ORG04", orgName: "宝鸡办事处" },
  { code: "P020", name: "罗斌", org: "ORG05", orgName: "渭南办事处" },
  { code: "P021", name: "唐颖", org: "ORG06", orgName: "汉中办事处" },
  { code: "P022", name: "冯刚", org: "ORG07", orgName: "榆林办事处" },
  { code: "P023", name: "邓琳", org: "ORG08", orgName: "延安办事处" },
  { code: "P024", name: "曹辉", org: "ORG09", orgName: "安康办事处" },
  { code: "P025", name: "彭欣", org: "ORG10", orgName: "商洛办事处" },
].map((p, i) => ({
  ...p,
  positionCode: `POS${String((i % ROLES.length) + 1).padStart(2, "0")}`,
  positionName: ROLES[i % ROLES.length],
}));

export const DIRECT_STORES = [
  { code: "DS001", name: "西安钟楼直营店", mgr: "zhangwei", mgrName: "张伟", pos: "店长" },
  { code: "DS002", name: "西安大唐不夜城店", mgr: "lina", mgrName: "李娜", pos: "店长" },
  { code: "DS003", name: "咸阳人民路店", mgr: "wangqiang", mgrName: "王强", pos: "店长" },
  { code: "DS004", name: "宝鸡渭滨店", mgr: "liufang", mgrName: "刘芳", pos: "店长" },
  { code: "DS005", name: "渭南临渭店", mgr: "chenjun", mgrName: "陈军", pos: "店长" },
  { code: "DS006", name: "汉中汉台店", mgr: "yangjie", mgrName: "杨杰", pos: "副店长" },
  { code: "DS007", name: "榆林榆阳店", mgr: "zhaomin", mgrName: "赵敏", pos: "店长" },
  { code: "DS008", name: "延安宝塔店", mgr: "huanghai", mgrName: "黄海", pos: "店长" },
  { code: "DS009", name: "安康汉滨店", mgr: "zhouli", mgrName: "周丽", pos: "店长" },
  { code: "DS010", name: "商洛商州店", mgr: "wufeng", mgrName: "吴峰", pos: "店长" },
  { code: "DS011", name: "铜川王益店", mgr: "xulei", mgrName: "徐磊", pos: "副店长" },
  { code: "DS012", name: "西安未央旗舰店", mgr: "sunli", mgrName: "孙莉", pos: "店长" },
  { code: "DS013", name: "西安曲江店", mgr: "matao", mgrName: "马涛", pos: "店长" },
  { code: "DS014", name: "西安高新店", mgr: "gaoxue", mgrName: "高雪", pos: "店长" },
  { code: "DS015", name: "西安雁塔旗舰店", mgr: "linhao", mgrName: "林浩", pos: "店长" },
  { code: "DS016", name: "西安长安店", mgr: "zhengyong", mgrName: "郑勇", pos: "副店长" },
  { code: "DS017", name: "咸阳秦都店", mgr: "hanxue", mgrName: "韩雪", pos: "店长" },
  { code: "DS018", name: "宝鸡金台店", mgr: "zhuming", mgrName: "朱明", pos: "店长" },
];

export const sampleProducts = [
  { code: "SP001", name: "西凤酒15年", series: "西凤经典", spec: "500ml*6" },
  { code: "SP002", name: "西凤酒6年", series: "西凤经典", spec: "500ml*6" },
  { code: "SP003", name: "红西凤", series: "高端系列", spec: "500ml*4" },
  { code: "SP004", name: "西凤老绿瓶", series: "光瓶系列", spec: "500ml*12" },
  { code: "SP005", name: "西凤375", series: "西凤经典", spec: "375ml*12" },
  { code: "SP006", name: "西凤1952", series: "高端系列", spec: "500ml*6" },
  { code: "SP007", name: "西凤酒3年", series: "西凤经典", spec: "500ml*6" },
  { code: "SP008", name: "西凤陈酿", series: "中端系列", spec: "500ml*6" },
  { code: "SP009", name: "西凤珍藏20年", series: "高端系列", spec: "500ml*4" },
  { code: "SP010", name: "西凤精品", series: "中端系列", spec: "500ml*6" },
  { code: "SP011", name: "西凤喜宴", series: "宴会系列", spec: "500ml*6" },
  { code: "SP012", name: "西凤福寿", series: "礼盒系列", spec: "500ml*4" },
];

export const pad = (n: number, w = 2) => String(n).padStart(w, "0");

export const mkMarketingOrg = (i: number) => {
  const o = MARKETING_ORGS[i % MARKETING_ORGS.length];
  return { marketingOrgCode: o.code, marketingOrgName: o.name };
};

export const mkAudit = (i: number) => ({
  createdByCode: "admin",
  createdByName: "管理员",
  createdAt: `2026-04-${pad((i % 28) + 1)} 09:15:00`,
  updatedByCode: "admin",
  updatedByName: "管理员",
  updatedAt: "2026-05-19 10:30:25",
});

export function genRows(key: FormKey): Row[] {
  const rows: Row[] = [];
  if (key === "product-price") {
    sampleProducts.forEach((p, i) => {
      rows.push({
        id: `R${i + 1}`,
        kpiCode: `PP${pad(i + 1, 3)}`,
        ...mkMarketingOrg(i),
        productCode: p.code,
        productName: p.name,
        productSeries: p.series,
        productSpec: p.spec,
        unitPrice: 200 + i * 80,
        priceBand: (() => {
          const price = 200 + i * 80;
          if (price <= 100) return PRICE_BANDS[0];
          if (price <= 300) return PRICE_BANDS[1];
          if (price <= 500) return PRICE_BANDS[2];
          return PRICE_BANDS[3];
        })(),
        priceBandFactor: (() => {
          const price = 200 + i * 80;
          const band = price <= 100 ? PRICE_BANDS[0] : price <= 300 ? PRICE_BANDS[1] : price <= 500 ? PRICE_BANDS[2] : PRICE_BANDS[3];
          return PRICE_BAND_FACTORS[band];
        })(),
        startDate: "2026-01-01",
        endDate: "2026-12-31",
        status: STATUS_OPTIONS[i % 2],
        remark: "",
        ...mkAudit(i),
      });
    });
  } else if (key === "performance-target") {
    let idx = 0;
    [3, 4, 5].forEach((mon) => {
      samplePeople.forEach((p, i) => {
        idx++;
        rows.push({
          id: `R${idx}`,
          kpiCode: `SA${pad(i + 1, 3)}`,
          kpiName: "销售额目标",
          year: "2026",
          month: String(mon),
          ...mkMarketingOrg(i),
          personCode: p.code,
          personName: p.name,
          personOrgCode: p.org,
          personOrgName: p.orgName,
          superiorCode: "P000",
          superiorName: "总经办",
          superiorOrgCode: "ORG00",
          superiorOrgName: "陕西西凤酒营销管理有限公司",
          superiorRole: ROLES[0],
          role: ROLES[(i + 2) % ROLES.length],
          monthlyTarget: 100000 * (i + 1),
          status: STATUS_OPTIONS[i % 2],
          remark: "",
          ...mkAudit(i),
        });
      });
    });
  } else if (key === "person-hierarchy") {
    samplePeople.forEach((p, i) => {
      rows.push({
        id: `R${i + 1}`,
        kpiCode: `PH${pad(i + 1, 3)}`,
        ...mkMarketingOrg(i),
        personCode: p.code,
        personName: p.name,
        role: ROLES[(i + 2) % ROLES.length],
        orgCode: p.org,
        orgName: p.orgName,
        superiorCode: "P000",
        superiorName: "总经办",
        superiorRole: ROLES[0],
        superiorOrgCode: "ORG00",
        superiorOrgName: "陕西西凤酒营销管理有限公司",
        status: STATUS_OPTIONS[i % 2],
        remark: "",
        ...mkAudit(i),
      });
    });
  } else if (key === "person-dealer") {
    samplePeople.forEach((p, i) => {
      rows.push({
        id: `R${i + 1}`,
        kpiCode: `PD${pad(i + 1, 3)}`,
        ...mkMarketingOrg(i),
        personCode: p.code,
        personName: p.name,
        role: ROLES[(i + 3) % ROLES.length],
        bindType: i % 2 === 0 ? "经销商" : "终端",
        bindCode: i % 2 === 0 ? `D${pad(i, 3)}` : `T${pad(i, 3)}`,
        bindName: i % 2 === 0 ? `经销商${i + 1}` : `终端${i + 1}`,
        productSeries: i % 3 === 0 ? "西凤经典,高端系列" : i % 3 === 1 ? "中端系列" : "西凤经典,光瓶系列,礼盒系列",
        sharePerformance: i % 2 === 0 ? "是" : "否",
        status: STATUS_OPTIONS[i % 2],
        remark: "",
        ...mkAudit(i),
      });
    });
  } else if (key === "terminal-sales" || key === "new-outlet") {
    let idx = 0;
    [3, 4, 5].forEach((mon) => {
      samplePeople.forEach((p, i) => {
        idx++;
        const target = key === "terminal-sales" ? Math.round(1000000 * (i + 1) / 12) : Math.round(50 * (i + 1) / 12);
        rows.push({
          id: `R${idx}`,
          kpiCode: key === "terminal-sales" ? `TS${pad(i + 1, 3)}` : `NO${pad(i + 1, 3)}`,
          kpiName: key === "terminal-sales" ? "终端动销目标" : "新增网点目标",
          year: "2026",
          month: String(mon),
          ...mkMarketingOrg(i),
          personCode: p.code,
          personName: p.name,
          personOrgCode: p.org,
          personOrgName: p.orgName,
          superiorCode: "P000",
          superiorName: "总经办",
          superiorOrgCode: "ORG00",
          superiorOrgName: "陕西西凤酒营销管理有限公司",
          superiorRole: ROLES[0],
          role: ROLES[(i + 2) % ROLES.length],
          monthlyTarget: target,
          status: STATUS_OPTIONS[i % 2],
          ...mkAudit(i),
        });
      });
    });
  } else if (key === "monthly-report") {
    let idx = 0;
    [3, 4, 5].forEach((mon) => {
      samplePeople.forEach((p, i) => {
        idx++;
        const target = 100000 * (i + 1);
        const actual = Math.round(target * (0.55 + ((i + mon) % 6) * 0.1));
        const rate = ((actual / target) * 100).toFixed(1) + "%";
        rows.push({
          id: `R${idx}`,
          year: "2026",
          month: String(mon),
          kpiCode: `SA${pad(i + 1, 3)}`,
          kpiName: "销售额目标",
          personCode: p.code,
          personName: p.name,
          personOrgCode: p.org,
          personOrgName: p.orgName,
          superiorCode: "P000",
          superiorName: "总经办",
          role: ROLES[(i + 2) % ROLES.length],
          monthTarget: target,
          monthActual: actual,
          monthRate: rate,
          monthConvRate: (80 + ((i + mon) % 25)).toFixed(1) + "%",
          monthDiff: actual - target,
          ...priceBandBreakdown(actual, i + mon),
          isAchieved: actual >= target ? "是" : "否",
          createdAt: `2026-${pad(mon)}-28 23:59:00`,
        });
      });
    });
  } else if (key === "annual-report") {
    samplePeople.forEach((p, i) => {
      const annualTarget = 1200000 * (i + 1);
      const monthTarget = Math.round(annualTarget / 12);
      let annualActual = 0;
      const monthData: Record<string, string | number> = {};
      for (let m = 1; m <= 12; m++) {
        const actual = Math.round(monthTarget * (0.5 + ((i + m) % 7) * 0.1));
        annualActual += actual;
        monthData[`m${m}Target`] = monthTarget;
        monthData[`m${m}Actual`] = actual;
        monthData[`m${m}Rate`] = ((actual / monthTarget) * 100).toFixed(1) + "%";
        monthData[`m${m}ConvRate`] = (80 + ((i + m) % 25)).toFixed(1) + "%";
      }
      rows.push({
        id: `R${i + 1}`,
        year: "2026",
        kpiCode: `SA${pad(i + 1, 3)}`,
        kpiName: "销售额目标",
        personCode: p.code,
        personName: p.name,
        personOrgName: p.orgName,
        role: ROLES[(i + 2) % ROLES.length],
        annualTarget,
        annualActual,
        annualRate: ((annualActual / annualTarget) * 100).toFixed(1) + "%",
        annualDiff: annualActual - annualTarget,
        ...monthData,
        isAchieved: annualActual >= annualTarget ? "是" : "否",
        createdAt: "2026-12-31 23:59:00",
      });
    });
  } else if (key === "direct-store") {
    let idx = 0;
    const stores = DIRECT_STORES;
    [1, 2, 3, 4, 5].forEach((mon) => {
      stores.forEach((s, i) => {
        idx++;
        rows.push({
          id: `R${idx}`,
          year: "2026",
          month: String(mon),
          ...mkMarketingOrg(i),
          storeCode: s.code,
          storeName: s.name,
          managerAccount: s.mgr,
          managerName: s.mgrName,
          managerPosition: s.pos,
          monthlySales: 200000 + ((i + mon) * 37) * 1000,
          status: STATUS_OPTIONS[i % 2],
          remark: "",
          ...mkAudit(i),
        });
      });
    });
  } else if (key === "direct-store-report") {
    const stores = DIRECT_STORES;
    let idx = 0;
    [1, 2, 3, 4, 5].forEach((mon) => {
      stores.forEach((s, i) => {
        idx++;
        const sales = 200000 + ((i + mon) * 37) * 1000;
        const allocations: any[] = [];
        const allocated = 0;
        rows.push({
          id: `R${idx}`,
          kpiCode: `DS${pad(i + 1, 3)}`,
          kpiName: "直营店业绩目标",
          year: "2026",
          month: String(mon),
          storeCode: s.code,
          storeName: s.name,
          managerAccount: s.mgr,
          managerName: s.mgrName,
          managerPosition: s.pos,
          monthlySales: sales,
          allocatedTotal: allocated,
          unallocated: sales - allocated,
          createdAt: `2026-${pad(mon)}-28 23:59:00`,
          _allocations: JSON.stringify(allocations),
        });
      });
    });
  } else if (key === "annual-direct-store-report") {
    const stores = DIRECT_STORES;
    const years = ["2024", "2025", "2026"];
    const clerkPool = [
      { code: "C001", name: "刘洋" }, { code: "C002", name: "张丹" }, { code: "C003", name: "王雪" },
      { code: "C004", name: "李强" }, { code: "C005", name: "陈静" }, { code: "C006", name: "周涛" },
      { code: "C007", name: "孙梅" }, { code: "C008", name: "吴磊" }, { code: "C009", name: "郑娟" },
    ];
    let idx = 0;
    years.forEach((yr, y) => {
      stores.forEach((s, i) => {
        idx++;
        const yearFactor = 1 + y * 0.12;
        const clerkCount = 2 + (i % 3);
        const members = [
          { personCode: String(s.mgr).toUpperCase(), personName: s.mgrName, personType: "店长", baseFactor: 1.5 },
          ...Array.from({ length: clerkCount }, (_, k) => {
            const c = clerkPool[(i * 2 + k) % clerkPool.length];
            return { personCode: c.code, personName: c.name, personType: "店员", baseFactor: 0.9 + (k % 3) * 0.1 };
          }),
        ].map((m, mi) => {
          const monthly = Array.from({ length: 12 }, (_, mo) => {
            const mon = mo + 1;
            const seasonal = 1 + (mon === 1 || mon === 2 || mon === 9 ? 0.25 : 0) + (mon === 6 || mon === 7 ? -0.1 : 0);
            const baseSales = 50000 + ((i + mon + mi) * 11) * 1000;
            const sales = Math.round(baseSales * m.baseFactor * yearFactor * seasonal);
            const target = Math.round(baseSales * m.baseFactor * yearFactor * 1.05);
            const rate = ((sales / target) * 100).toFixed(1) + "%";
            return { month: String(mon), sales, target, rate };
          });
          const annualSales = monthly.reduce((a, b) => a + b.sales, 0);
          const annualTarget = monthly.reduce((a, b) => a + b.target, 0);
          const annualRate = ((annualSales / annualTarget) * 100).toFixed(1) + "%";
          const annualDiff = annualSales - annualTarget;
          return { ...m, monthly, annualSales, annualTarget, annualRate, annualDiff };
        });
        const annualSales = members.reduce((a, b) => a + b.annualSales, 0);
        const annualTarget = members.reduce((a, b) => a + b.annualTarget, 0);
        const annualRate = ((annualSales / annualTarget) * 100).toFixed(1) + "%";
        const monthCols: Record<string, any> = {};
        for (let mo = 0; mo < 12; mo++) {
          const monSales = members.reduce((a, b) => a + b.monthly[mo].sales, 0);
          const monTarget = members.reduce((a, b) => a + b.monthly[mo].target, 0);
          monthCols[`m${mo + 1}Sales`] = monSales;
          monthCols[`m${mo + 1}Target`] = monTarget;
          monthCols[`m${mo + 1}Rate`] = ((monSales / monTarget) * 100).toFixed(1) + "%";
        }
        const clerks = members.filter((m) => m.personType === "店员");
        rows.push({
          id: `ADS${idx}`,
          kpiCode: `DS${pad(i + 1, 3)}`,
          kpiName: "直营店年度业绩目标",
          year: yr,
          storeCode: s.code,
          storeName: s.name,
          managerAccount: s.mgr,
          managerName: s.mgrName,
          annualTarget,
          annualSales,
          annualRate,
          annualDiff: annualSales - annualTarget,
          ...monthCols,
          createdAt: `${yr}-12-31 23:59:00`,
          _clerks: JSON.stringify(clerks),
        });
      });
    });
  } else if (key === "monthly-outlet-report" || key === "monthly-sales-report") {
    const isOutlet = key === "monthly-outlet-report";
    let idx = 0;
    [3, 4, 5].forEach((mon) => {
      samplePeople.forEach((p, i) => {
        idx++;
        const target = isOutlet ? 10 + i * 2 : 500000 * (i + 1);
        const actual = Math.round(target * (0.55 + ((i + mon) % 6) * 0.1));
        const bands = isOutlet ? {} : priceBandBreakdown(actual, i + mon);
        rows.push({
          id: `R${idx}`,
          year: "2026",
          month: String(mon),
          kpiCode: isOutlet ? `NO${pad(i + 1, 3)}` : `TS${pad(i + 1, 3)}`,
          kpiName: isOutlet ? "新增网点目标" : "终端动销目标",
          personCode: p.code,
          personName: p.name,
          personOrgCode: p.org,
          personOrgName: p.orgName,
          superiorCode: "P000",
          superiorName: "总经办",
          role: ROLES[(i + 2) % ROLES.length],
          monthTarget: target,
          monthActual: actual,
          monthRate: ((actual / target) * 100).toFixed(1) + "%",
          monthDiff: actual - target,
          ...bands,
          isAchieved: actual >= target ? "是" : "否",
          status: "已生成",
          createdAt: `2026-${pad(mon)}-${pad(28)} 23:59:00`,
        });
      });
    });
  } else if (key === "annual-outlet-report" || key === "annual-sales-report") {
    const isOutlet = key === "annual-outlet-report";
    samplePeople.forEach((p, i) => {
      const annualTarget = isOutlet ? 120 + i * 24 : 6000000 * (i + 1);
      const monthTarget = Math.round(annualTarget / 12);
      let annualActual = 0;
      const monthData: Record<string, string | number> = {};
      for (let m = 1; m <= 12; m++) {
        const actual = Math.round(monthTarget * (0.5 + ((i + m) % 7) * 0.1));
        annualActual += actual;
        monthData[`m${m}Target`] = monthTarget;
        monthData[`m${m}Actual`] = actual;
        monthData[`m${m}Rate`] = ((actual / monthTarget) * 100).toFixed(1) + "%";
      }
      rows.push({
        id: `R${i + 1}`,
        year: "2026",
        kpiCode: isOutlet ? `NO${pad(i + 1, 3)}` : `TS${pad(i + 1, 3)}`,
        kpiName: isOutlet ? "新增网点目标" : "终端动销目标",
        personCode: p.code,
        personName: p.name,
        personOrgName: p.orgName,
        role: ROLES[(i + 2) % ROLES.length],
        annualTarget,
        annualActual,
        annualRate: ((annualActual / annualTarget) * 100).toFixed(1) + "%",
        annualDiff: annualActual - annualTarget,
        ...monthData,
        isAchieved: annualActual >= annualTarget ? "是" : "否",
        status: "已生成",
        createdAt: "2026-12-31 23:59:00",
      });
    });
  } else if (key === "core-outlet-report") {
    samplePeople.forEach((p, i) => {
      const target = 20 + i * 3;
      const actual = Math.round(target * (0.6 + (i % 5) * 0.12));
      const terminals = Array.from({ length: actual }, (_, t) => {
        const prod = sampleProducts[(i + t) % sampleProducts.length];
        const qty = 50 + ((i + t) * 13) % 80;
        const price = 200 + ((i + t) * 31) % 400;
        return {
          terminalCode: `T${pad(i + 1, 3)}${pad(t + 1, 3)}`,
          terminalName: `${p.orgName}核心终端${t + 1}号`,
          productCode: prod.code,
          productName: prod.name,
          qty,
          price,
          priceBand:
            price <= 100 ? "100元（含）以下" :
            price <= 300 ? "100-300（含）元产品" :
            price <= 500 ? "300-500（含）元产品" : "500元以上产品",
          totalAmount: qty * price,
        };
      });
      rows.push({
        id: `R${i + 1}`,
        kpiCode: `CT${pad(i + 1, 3)}`,
        kpiName: "核心终端建设目标",
        year: "2026",
        personCode: p.code,
        personName: p.name,
        role: ROLES[(i + 4) % ROLES.length],
        superiorCode: "P000",
        superiorName: "总经办",
        orgCode: p.org,
        orgName: p.orgName,
        coreTarget: target,
        coreActual: actual,
        coreRate: ((actual / target) * 100).toFixed(1) + "%",
        coreStandard: "年销售额≥50000元",
        isAchieved: actual >= target ? "是" : "否",
        _terminals: JSON.stringify(terminals),
      });
    });
  } else if (key === "core-terminal-target") {
    samplePeople.forEach((p, i) => {
      rows.push({
        id: `R${i + 1}`,
        kpiCode: `CT${pad(i + 1, 3)}`,
        kpiName: "核心终端建设目标",
        year: "2026",
        ...mkMarketingOrg(i),
        personCode: p.code,
        personName: p.name,
        applicableRole: ROLES[(i + 4) % ROLES.length],
        areaCode: `AREA${pad(i + 1)}`,
        areaName: p.orgName,
        coreTerminalTarget: 20 + i * 5,
        coreTerminalStandard: 50000 + i * 10000,
        status: STATUS_OPTIONS[i % 2],
        remark: "",
        ...mkAudit(i),
      });
    });
  } else if (key === "custom-kpi") {
    let idx = 0;
    [1, 2, 3, 4, 5].forEach((mon) => {
      samplePeople.forEach((p, i) => {
        idx++;
        rows.push({
          id: `R${idx}`,
          year: "2026",
          month: String(mon),
          personCode: p.code,
          personName: p.name,
          orgCode: p.org,
          orgName: p.orgName,
          banquetCount: 3 + ((i + mon) % 6),
          tastingCount: 2 + ((i + mon) % 5),
          recruitCount: (i + mon) % 4,
          violationCount: (i + mon) % 3,
          overtimeVerifyCount: (i * 2 + mon) % 5,
        });
      });
    });
  }
  return rows;
}

export type PrototypeAnnotation = {
  id: string;
  page: string;
  target?: string;
  title: string;
  content: string;
};
// 生成全局唯一的批注 ID：仅用 Date.now() 时，同一毫秒内连续新增会产生相同 ID，
// 导致 React key 冲突、批注互相覆盖。这里追加一个自增序号确保唯一。
let annotationIdSeq = 0;
export function makeAnnotationId() {
  annotationIdSeq += 1;
  return `A${Date.now()}_${annotationIdSeq}`;
}

export const AnnotationContext = createContext<{
  annotationMode: boolean;
  annotations: PrototypeAnnotation[];
  addAnnotation: (page: string, target?: string) => void;
}>({ annotationMode: false, annotations: [], addAnnotation: () => {} });

export function AnnotatedDetailTh({ page, label, className = "border px-3 py-2 text-left" }: { page: string; label: string; className?: string }) {
  const { annotationMode, annotations, addAnnotation } = useContext(AnnotationContext);
  const fieldNotes = annotations.filter((item) => item.page === page && item.target === label && item.content.trim());
  return (
    <th className={className}>
      {label}
      {fieldNotes.map((item) => <AnnotationBadge key={item.id}>{item.content}</AnnotationBadge>)}
      {annotationMode && <AddAnnotationButton onClick={() => addAnnotation(page, label)} />}
    </th>
  );
}

export function encodeAnnotationsForUrl(items: PrototypeAnnotation[]) {
  try {
    return btoa(unescape(encodeURIComponent(JSON.stringify(items))));
  } catch {
    return "";
  }
}

export function decodeAnnotationsFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const raw = params.get("annotations") || hashParams.get("annotations");
    if (!raw) return null;
    return JSON.parse(decodeURIComponent(escape(atob(raw)))) as PrototypeAnnotation[];
  } catch {
    return null;
  }
}

// 判断批注是否属于当前页：明细/抽屉等子页面批注的 page 形如「主页 / 明细」，
// 也应归到主页下，否则在面板里点「+批注」后会因筛选不到而看起来“没反应”。
export function annotationBelongsToPage(itemPage: string, activeTitle: string) {
  return itemPage === activeTitle || itemPage.startsWith(`${activeTitle} /`);
}

export function AnnotationBadge({ children }: { children: React.ReactNode }) {
  return (
    <span className="group relative inline-flex items-center align-middle">
      <span className="ml-1 rounded-full border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[10px] leading-none text-amber-700 shadow-sm">
        注
      </span>
      <span className="pointer-events-none absolute left-0 top-5 z-[90] hidden w-80 max-w-[80vw] whitespace-pre-wrap break-words rounded-xl border border-amber-200 bg-white p-3 text-left text-[12px] leading-5 text-gray-700 shadow-xl group-hover:block">
        {children}
      </span>
    </span>
  );
}

export function AddAnnotationButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className="ml-1 rounded-full border border-dashed border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[10px] leading-none text-amber-700 hover:bg-amber-100"
      title="给这个字段添加批注"
    >
      +批注
    </button>
  );
}
export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const csv = [headers, ...rows]
    .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
export const DEALERS = [
  { code: "D001", name: "西安宏达酒类经销" },
  { code: "D002", name: "咸阳金辉商贸" },
  { code: "D003", name: "宝鸡盛源酒业" },
  { code: "D004", name: "渭南鸿运商贸" },
  { code: "D005", name: "汉中昌盛贸易" },
];
export function ModalShell({ title, onClose, children, footer, width = "max-w-3xl" }: { title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode; width?: string }) {
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4">
      <div className={`bg-white rounded-lg shadow-xl w-full ${width} max-h-[85vh] flex flex-col`}>
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <span className="text-[13px] font-semibold text-gray-800">{title}</span>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700"><IconX size={16} /></button>
        </div>
        <div className="flex-1 overflow-auto p-4">{children}</div>
        {footer && <div className="px-4 py-3 border-t flex justify-end gap-2 bg-[#f7f7f7]">{footer}</div>}
      </div>
    </div>
  );
}
