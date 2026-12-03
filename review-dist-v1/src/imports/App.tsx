import { useEffect, useMemo, useState } from "react";

const ROLES = [
  "总经理/副总经理",
  "分公司总经理/副总经理",
  "市级经理",
  "省外业务经理",
  "省外业务代表",
  "省内业务经理",
  "渠道主管",
  "渠道业务员",
];

const STATUS_OPTIONS = ["启用", "禁用"];

const PRICE_BANDS = [
  "100元（含）以下",
  "100-300（含）元产品",
  "300-500（含）元产品",
  "500元以上产品",
];

const PRICE_BAND_FACTORS: Record<string, number> = {
  "100元（含）以下": 1,
  "100-300（含）元产品": 1.1,
  "300-500（含）元产品": 1.2,
  "500元以上产品": 1.5,
};

const PRICE_BAND_KEYS: { key: string; label: string }[] = [
  { key: "pb1", label: "100元（含）以下" },
  { key: "pb2", label: "100-300（含）元产品" },
  { key: "pb3", label: "300-500（含）元产品" },
  { key: "pb4", label: "500元以上产品" },
];

const priceBandFields: FieldDef[] = PRICE_BAND_KEYS.flatMap((b) => [
  { key: `${b.key}Qty`, label: `${b.label}销售数量`, type: "number" as FieldType },
  { key: `${b.key}Amt`, label: `${b.label}销售额`, type: "number" as FieldType },
]);

function priceBandBreakdown(actual: number, seed: number): Record<string, number> {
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

type FormKey =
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
  | "direct-store-report";

type FieldType = "text" | "number" | "date" | "select" | "textarea" | "multiselect";

interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  options?: string[];
}

interface FormDef {
  key: FormKey;
  title: string;
  fields: FieldDef[];
  readonly?: boolean;
}

type Row = Record<string, string | number> & { id: string };

const auditFields: FieldDef[] = [
  { key: "createdByCode", label: "创建人编码", type: "text" },
  { key: "createdByName", label: "创建人", type: "text" },
  { key: "createdAt", label: "创建时间", type: "text" },
  { key: "updatedByCode", label: "更新人编码", type: "text" },
  { key: "updatedByName", label: "更新人", type: "text" },
  { key: "updatedAt", label: "更新时间", type: "text" },
];

const FORMS: Record<FormKey, FormDef> = {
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
      { key: "dealerCode", label: "经销商编码", type: "text" },
      { key: "dealerName", label: "经销商名称", type: "text" },
      { key: "terminalCode", label: "终端编码", type: "text" },
      { key: "terminalName", label: "终端名称", type: "text" },
      { key: "productSeries", label: "产品系列", type: "multiselect", options: ["西凤经典", "高端系列", "光瓶系列", "中端系列", "宴会系列", "礼盒系列"] },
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
      { key: "status", label: "状态", type: "select", options: STATUS_OPTIONS },
      { key: "remark", label: "备注", type: "textarea" },
      ...auditFields,
    ],
  },
};

const samplePeople = [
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
];

const DIRECT_STORES = [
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

const sampleProducts = [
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

const pad = (n: number, w = 2) => String(n).padStart(w, "0");

const mkAudit = (i: number) => ({
  createdByCode: "admin",
  createdByName: "管理员",
  createdAt: `2026-04-${pad((i % 28) + 1)} 09:15:00`,
  updatedByCode: "admin",
  updatedByName: "管理员",
  updatedAt: "2026-05-19 10:30:25",
});

function genRows(key: FormKey): Row[] {
  const rows: Row[] = [];
  if (key === "product-price") {
    sampleProducts.forEach((p, i) => {
      rows.push({
        id: `R${i + 1}`,
        kpiCode: `PP${pad(i + 1, 3)}`,
        productCode: p.code,
        productName: p.name,
        productSeries: p.series,
        productSpec: p.spec,
        unitPrice: 200 + i * 80,
        priceBand: i % 2 === 0 ? "中高端" : "高端",
        priceBandFactor: 1 + i * 0.05,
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
        personCode: p.code,
        personName: p.name,
        role: ROLES[(i + 3) % ROLES.length],
        bindType: i % 2 === 0 ? "经销商" : "终端",
        bindCode: i % 2 === 0 ? `D${pad(i, 3)}` : `T${pad(i, 3)}`,
        bindName: i % 2 === 0 ? `经销商${i + 1}` : `终端${i + 1}`,
        dealerCode: `D${pad(i, 3)}`,
        dealerName: `经销商${i + 1}`,
        terminalCode: `T${pad(i, 3)}`,
        terminalName: `终端${i + 1}`,
        productSeries: i % 3 === 0 ? "西凤经典,高端系列" : i % 3 === 1 ? "中端系列" : "西凤经典,光瓶系列,礼盒系列",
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
        if (i % 3 !== 2) {
          allocations.push({
            personCode: samplePeople[(i + 1) % samplePeople.length].code,
            personName: samplePeople[(i + 1) % samplePeople.length].name,
            amount: Math.round(sales * 0.4),
          });
          allocations.push({
            personCode: samplePeople[(i + 2) % samplePeople.length].code,
            personName: samplePeople[(i + 2) % samplePeople.length].name,
            amount: Math.round(sales * 0.2),
          });
        }
        const allocated = allocations.reduce((a, b) => a + b.amount, 0);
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
  }
  return rows;
}

const INITIAL_DATA: Record<FormKey, Row[]> = (Object.keys(FORMS) as FormKey[]).reduce(
  (acc, k) => ({ ...acc, [k]: genRows(k) }),
  {} as Record<FormKey, Row[]>,
);

// -------------------- Icons (inline SVG, no library) --------------------
const Icon = ({ d, size = 14 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);
const IconChevDown = (p: any) => <Icon {...p} d="M6 9l6 6 6-6" />;
const IconChevRight = (p: any) => <Icon {...p} d="M9 6l6 6-6 6" />;
const IconX = (p: any) => <Icon {...p} d="M18 6L6 18M6 6l12 12" />;
const IconPlus = (p: any) => <Icon {...p} d="M12 5v14M5 12h14" />;
const IconTrash = (p: any) => <Icon {...p} d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6" />;
const IconDownload = (p: any) => <Icon {...p} d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />;
const IconSearch = (p: any) => <Icon {...p} d="M21 21l-4.35-4.35M10.5 18a7.5 7.5 0 100-15 7.5 7.5 0 000 15z" />;
const IconReset = (p: any) => <Icon {...p} d="M1 4v6h6M23 20v-6h-6M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />;
const IconCalc = (p: any) => <Icon {...p} d="M9 7h6m-6 4h6m-6 4h6M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z" />;
const IconUpload = (p: any) => <Icon {...p} d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" />;

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (inQ) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') inQ = false;
      else cur += c;
    } else {
      if (c === '"') inQ = true;
      else if (c === ',') { out.push(cur); cur = ""; }
      else cur += c;
    }
  }
  out.push(cur);
  return out;
}

// -------------------- App --------------------
export default function App() {
  const [active, setActive] = useState<FormKey>("product-price");
  const [openTabs, setOpenTabs] = useState<FormKey[]>(["product-price"]);
  const [data, setData] = useState<Record<FormKey, Row[]>>(INITIAL_DATA);

  const selectForm = (k: FormKey) => {
    setActive(k);
    if (!openTabs.includes(k)) setOpenTabs([...openTabs, k]);
  };

  const closeTab = (k: FormKey, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = openTabs.filter((t) => t !== k);
    setOpenTabs(next);
    if (active === k && next.length) setActive(next[next.length - 1]);
  };

  const def = FORMS[active] || FORMS["product-price"];
  const navGroups: { key: string; label: string; items: { key: FormKey; label: string }[] }[] = [
    {
      key: "calc",
      label: "业绩计算",
      items: [
        { key: "product-price", label: "产品价格/价位带系数表" },
        { key: "performance-target", label: "业绩目标" },
        { key: "terminal-sales", label: "终端动销业绩数据导入" },
        { key: "new-outlet", label: "新增网点数据导入" },
        { key: "direct-store", label: "直营店业绩数据导入" },
        { key: "person-hierarchy", label: "人员上下级" },
        { key: "person-dealer", label: "人员与经销商/终端" },
        { key: "core-terminal-target", label: "核心终端目标" },
      ],
    },
    {
      key: "report",
      label: "查看报表",
      items: [
        { key: "monthly-report", label: "月度业绩报表" },
        { key: "annual-report", label: "年度业绩报表" },
        { key: "monthly-outlet-report", label: "月度新增网点业绩报表" },
        { key: "annual-outlet-report", label: "年度新增网点业绩报表" },
        { key: "monthly-sales-report", label: "月度终端动销业绩报表" },
        { key: "annual-sales-report", label: "年度终端动销业绩报表" },
        { key: "core-outlet-report", label: "核心网点建设汇总报表" },
        { key: "direct-store-report", label: "直营店业绩报表" },
      ],
    },
  ];
  const [navOpenMap, setNavOpenMap] = useState<Record<string, boolean>>({ calc: true, report: true });

  return (
    <div className="size-full flex flex-col bg-[#f0f2f5] text-gray-800" style={{ fontFamily: '"PingFang SC","Microsoft YaHei",sans-serif' }}>
      {/* Top bar */}
      <div className="h-10 bg-white border-b flex items-stretch shrink-0">
        <button className="px-4 text-[13px] hover:bg-gray-50 border-r">首页</button>
        <div className="flex-1 flex items-stretch overflow-x-auto">
          {openTabs.map((t) => (
            <div
              key={t}
              onClick={() => setActive(t)}
              className={`px-3 flex items-center gap-2 text-[12px] cursor-pointer border-r whitespace-nowrap ${
                active === t ? "bg-[#fef2f2] text-[#9c1f1f] border-b-2 border-b-[#9c1f1f]" : "hover:bg-gray-50"
              }`}
            >
              {FORMS[t].title}
              <button onClick={(e) => closeTab(t, e)} className="hover:bg-gray-200 rounded-full p-0.5">
                <IconX size={12} />
              </button>
            </div>
          ))}
        </div>
        <div className="px-4 flex items-center gap-2 text-[12px] text-gray-600 border-l">
          <div className="w-6 h-6 rounded-full bg-[#9c1f1f] text-white flex items-center justify-center text-[10px]">A</div>
          admin
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <aside className="w-[210px] bg-[#9c1f1f] text-white flex flex-col h-full overflow-y-auto shrink-0">
          <div className="px-3 py-3 border-b border-white/10 flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-[10px]">LOGO</div>
            <div className="leading-tight">
              <div className="text-[12px]">陕西西凤酒</div>
              <div className="text-[10px] opacity-80">营销管理有限公司</div>
            </div>
          </div>
          <nav className="flex-1 py-2">
            {navGroups.map((g) => {
              const open = navOpenMap[g.key];
              return (
                <div key={g.key}>
                  <button
                    onClick={() => setNavOpenMap({ ...navOpenMap, [g.key]: !open })}
                    className="w-full flex items-center justify-between px-3 py-2 hover:bg-white/10 text-[13px]"
                  >
                    <span className="flex items-center gap-2">
                      <IconCalc size={14} />
                      {g.label}
                    </span>
                    {open ? <IconChevDown size={14} /> : <IconChevRight size={14} />}
                  </button>
                  {open && (
                    <div className="bg-[#7a1818]">
                      {g.items.map((c) => {
                        const isActive = active === c.key;
                        return (
                          <button
                            key={c.key}
                            onClick={() => selectForm(c.key)}
                            className={`w-full text-left pl-9 pr-3 py-2 text-[12px] ${
                              isActive ? "bg-white text-[#9c1f1f]" : "hover:bg-white/10 text-white/90"
                            }`}
                          >
                            {c.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </aside>

        <ReportView
          def={def}
          data={data[active] || []}
          setData={(rows) => setData({ ...data, [active]: rows })}
        />
      </div>
    </div>
  );
}

// -------------------- ReportView --------------------
function ReportView({ def, data, setData }: { def: FormDef; data: Row[]; setData: (rows: Row[]) => void }) {
  const [filterStatus, setFilterStatus] = useState("");
  const [filterText, setFilterText] = useState("");
  const [filterYear, setFilterYear] = useState("");
  const [filterMonth, setFilterMonth] = useState("");
  const [filterKpiCode, setFilterKpiCode] = useState("");
  const [filterKpiName, setFilterKpiName] = useState("");
  const [filterPersonCode, setFilterPersonCode] = useState("");
  const [filterPersonName, setFilterPersonName] = useState("");
  const [filterOrgCode, setFilterOrgCode] = useState("");
  const [filterOrgName, setFilterOrgName] = useState("");
  const [filterAchieved, setFilterAchieved] = useState("");
  const isReportWithFilters = ["monthly-report", "annual-report", "monthly-outlet-report", "annual-outlet-report"].includes(def.key);
  const showMonth = ["monthly-report", "monthly-outlet-report"].includes(def.key);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Row | null>(null);
  const [detailRow, setDetailRow] = useState<Row | null>(null);
  const [allocateRow, setAllocateRow] = useState<Row | null>(null);

  useEffect(() => {
    setSelected(new Set());
    setFilterStatus("");
    setFilterText("");
    setFilterYear("");
    setFilterMonth("");
    setFilterKpiCode("");
    setFilterKpiName("");
    setFilterPersonCode("");
    setFilterPersonName("");
    setFilterOrgCode("");
    setFilterOrgName("");
    setFilterAchieved("");
  }, [def.key]);

  const filtered = useMemo(() => {
    return data.filter((r) => {
      if (filterStatus && r.status !== filterStatus) return false;
      if (filterText) {
        const blob = Object.values(r).join(" ").toLowerCase();
        if (!blob.includes(filterText.toLowerCase())) return false;
      }
      if (isReportWithFilters) {
        if (filterYear && String(r.year ?? "") !== filterYear) return false;
        if (showMonth && filterMonth && String(r.month ?? "") !== filterMonth) return false;
        if (filterKpiCode && !String(r.kpiCode ?? "").toLowerCase().includes(filterKpiCode.toLowerCase())) return false;
        if (filterKpiName && !String(r.kpiName ?? "").toLowerCase().includes(filterKpiName.toLowerCase())) return false;
        if (filterPersonCode && !String(r.personCode ?? "").toLowerCase().includes(filterPersonCode.toLowerCase())) return false;
        if (filterPersonName && !String(r.personName ?? "").toLowerCase().includes(filterPersonName.toLowerCase())) return false;
        if (filterOrgCode && !String(r.orgCode ?? "").toLowerCase().includes(filterOrgCode.toLowerCase())) return false;
        if (filterOrgName && !String(r.orgName ?? "").toLowerCase().includes(filterOrgName.toLowerCase())) return false;
        if (filterAchieved && String(r.isAchieved ?? "") !== filterAchieved) return false;
      }
      return true;
    });
  }, [data, filterStatus, filterText, filterYear, filterMonth, filterKpiCode, filterKpiName, filterPersonCode, filterPersonName, filterOrgCode, filterOrgName, filterAchieved, isReportWithFilters, showMonth]);

  const visibleFields = def.fields.filter((f) => f.key !== "remark");

  const toggleAll = () => {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map((r) => r.id)));
  };

  const toggleOne = (id: string) => {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  };

  const onAdd = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const onEdit = (r: Row) => {
    setEditing(r);
    setDialogOpen(true);
  };

  const onDelete = () => {
    if (selected.size === 0) return;
    if (!confirm(`确认删除选中的 ${selected.size} 条记录？`)) return;
    setData(data.filter((r) => !selected.has(r.id)));
    setSelected(new Set());
  };

  const onImport = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".csv,.xlsx,.xls";
    input.onchange = async (e: any) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const text = await file.text();
      const lines = text.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim());
      if (lines.length < 2) {
        alert("文件内容为空");
        return;
      }
      const headers = parseCsvLine(lines[0]);
      const labelToKey: Record<string, string> = {};
      def.fields.forEach((f) => (labelToKey[f.label] = f.key));
      const newRows: Row[] = [];
      const now = new Date().toISOString().slice(0, 19).replace("T", " ");
      for (let li = 1; li < lines.length; li++) {
        const cells = parseCsvLine(lines[li]);
        const row: any = { id: `R${Date.now()}_${li}` };
        headers.forEach((h, idx) => {
          const k = labelToKey[h.trim()];
          if (k) row[k] = cells[idx] ?? "";
        });
        row.createdByCode = row.createdByCode || "admin";
        row.createdByName = row.createdByName || "管理员";
        row.createdAt = row.createdAt || now;
        row.updatedByCode = "admin";
        row.updatedByName = "管理员";
        row.updatedAt = now;
        row.status = row.status || "启用";
        newRows.push(row);
      }
      setData([...newRows, ...data]);
      alert(`成功导入 ${newRows.length} 条数据`);
    };
    input.click();
  };

  const onTemplate = () => {
    const headers = def.fields
      .filter((f) => !["createdByCode", "createdByName", "createdAt", "updatedByCode", "updatedByName", "updatedAt"].includes(f.key))
      .map((f) => f.label);
    const csv = headers.map((h) => `"${h}"`).join(",");
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${def.title}_模板.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onExport = () => {
    const headers = def.fields.map((f) => f.label);
    const keys = def.fields.map((f) => f.key);
    const rows = filtered.map((r) => keys.map((k) => String(r[k] ?? "")));
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${def.title}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onSubmit = (row: Row) => {
    if (editing) setData(data.map((r) => (r.id === editing.id ? row : r)));
    else setData([row, ...data]);
    setDialogOpen(false);
  };

  return (
    <div className="flex-1 flex flex-col bg-[#f0f2f5] overflow-hidden">
      {/* Filter bar */}
      <div className="bg-white px-4 py-3 border-b flex items-center gap-3 flex-wrap shrink-0">
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white min-w-[160px]"
        >
          <option value="">请选择状态</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <input
          placeholder="请输入编码/名称"
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          className="border border-gray-300 rounded px-2 py-1.5 text-[12px] min-w-[200px]"
        />
        {isReportWithFilters && (
          <>
            <input
              placeholder="年"
              value={filterYear}
              onChange={(e) => setFilterYear(e.target.value)}
              className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[90px]"
            />
            {showMonth && (
              <select
                value={filterMonth}
                onChange={(e) => setFilterMonth(e.target.value)}
                className="border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white w-[110px]"
              >
                <option value="">请选择月</option>
                {Array.from({ length: 12 }, (_, i) => String(i + 1)).map((m) => (
                  <option key={m} value={m}>{m}月</option>
                ))}
              </select>
            )}
            <input
              placeholder="指标编码"
              value={filterKpiCode}
              onChange={(e) => setFilterKpiCode(e.target.value)}
              className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[130px]"
            />
            <input
              placeholder="指标名称"
              value={filterKpiName}
              onChange={(e) => setFilterKpiName(e.target.value)}
              className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[130px]"
            />
            <input
              placeholder="人员编码"
              value={filterPersonCode}
              onChange={(e) => setFilterPersonCode(e.target.value)}
              className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[130px]"
            />
            <input
              placeholder="人员名称"
              value={filterPersonName}
              onChange={(e) => setFilterPersonName(e.target.value)}
              className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[130px]"
            />
            <input
              placeholder="组织编码"
              value={filterOrgCode}
              onChange={(e) => setFilterOrgCode(e.target.value)}
              className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[130px]"
            />
            <input
              placeholder="组织名称"
              value={filterOrgName}
              onChange={(e) => setFilterOrgName(e.target.value)}
              className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[130px]"
            />
            <select
              value={filterAchieved}
              onChange={(e) => setFilterAchieved(e.target.value)}
              className="border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white w-[130px]"
            >
              <option value="">是否达标</option>
              <option value="是">是</option>
              <option value="否">否</option>
            </select>
          </>
        )}
        <div className="ml-auto flex items-center gap-2">
          <button className="bg-[#9c1f1f] text-white px-4 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-[#811919]">
            <IconSearch size={12} /> 查询
          </button>
          <button
            onClick={() => {
              setFilterStatus(""); setFilterText("");
              setFilterYear(""); setFilterMonth("");
              setFilterKpiCode(""); setFilterKpiName("");
              setFilterPersonCode(""); setFilterPersonName("");
              setFilterOrgCode(""); setFilterOrgName("");
              setFilterAchieved("");
            }}
            className="border border-gray-300 bg-white px-4 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50"
          >
            <IconReset size={12} /> 重置
          </button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white px-4 py-2 border-b flex items-center gap-2 shrink-0">
        {!def.readonly && (
          <>
            <button onClick={onAdd} className="border border-gray-300 px-3 py-1 text-[12px] rounded bg-white hover:bg-gray-50 flex items-center gap-1">
              <IconPlus size={12} /> 新增
            </button>
            <button onClick={onImport} className="border border-gray-300 px-3 py-1 text-[12px] rounded bg-white hover:bg-gray-50 flex items-center gap-1">
              <IconUpload size={12} /> 导入
            </button>
            <button onClick={onTemplate} className="border border-gray-300 px-3 py-1 text-[12px] rounded bg-white hover:bg-gray-50 flex items-center gap-1">
              <IconDownload size={12} /> 下载模板
            </button>
            <button
              onClick={() => {
                if (selected.size === 0) { alert("请先选中记录"); return; }
                setData(data.map((r) => selected.has(r.id) ? { ...r, status: "启用" } : r));
                setSelected(new Set());
              }}
              className="border border-gray-300 px-3 py-1 text-[12px] rounded bg-white hover:bg-gray-50 flex items-center gap-1"
            >
              启用
            </button>
            <button
              onClick={() => {
                if (selected.size === 0) { alert("请先选中记录"); return; }
                setData(data.map((r) => selected.has(r.id) ? { ...r, status: "禁用" } : r));
                setSelected(new Set());
              }}
              className="border border-gray-300 px-3 py-1 text-[12px] rounded bg-white hover:bg-gray-50 flex items-center gap-1"
            >
              禁用
            </button>
          </>
        )}
        <button onClick={onExport} className="border border-gray-300 px-3 py-1 text-[12px] rounded bg-white hover:bg-gray-50 flex items-center gap-1">
          <IconDownload size={12} /> 导出
        </button>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto bg-white mx-4 my-3 border">
        <table className="text-[12px] border-collapse min-w-max">
          <thead className="bg-[#fafafa] sticky top-0 z-10">
            <tr>
              <th className="border-b border-r px-2 py-2 w-10">
                <input
                  type="checkbox"
                  checked={selected.size > 0 && selected.size === filtered.length}
                  onChange={toggleAll}
                />
              </th>
              {visibleFields.map((f) => (
                <th key={f.key} className="border-b border-r px-3 py-2 text-left whitespace-nowrap text-gray-700">
                  {f.label}
                </th>
              ))}
              <th className="border-b px-3 py-2 text-left w-20 sticky right-0 bg-[#fafafa]">操作</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={visibleFields.length + 2} className="text-center py-10 text-gray-400">
                  暂无数据
                </td>
              </tr>
            )}
            {filtered.map((r) => (
              <tr key={r.id} className="hover:bg-[#fafafa]">
                <td className="border-b border-r px-2 py-2 text-center">
                  <input
                    type="checkbox"
                    checked={selected.has(r.id)}
                    onChange={() => toggleOne(r.id)}
                  />
                </td>
                {visibleFields.map((f) => {
                  const v = r[f.key];
                  const isCode = f.key.toLowerCase().endsWith("code");
                  return (
                    <td key={f.key} className="border-b border-r px-3 py-2 whitespace-nowrap">
                      {f.key === "status" ? (
                        <span className={
                          v === "启用" ? "text-green-600" :
                          v === "禁用" ? "text-gray-500" : ""
                        }>{v}</span>
                      ) : isCode ? (
                        <span className="text-[#9c1f1f]">{v}</span>
                      ) : (
                        String(v ?? "")
                      )}
                    </td>
                  );
                })}
                <td className="border-b px-3 py-2 sticky right-0 bg-white whitespace-nowrap">
                  {def.readonly ? (
                    def.key === "direct-store-report" ? (
                      <>
                        <button onClick={() => setAllocateRow(r)} className="text-[#9c1f1f] hover:underline mr-2">分配</button>
                        <button onClick={() => setDetailRow(r)} className="text-[#9c1f1f] hover:underline">明细</button>
                      </>
                    ) : ["monthly-report","annual-report","monthly-outlet-report","annual-outlet-report","monthly-sales-report","annual-sales-report"].includes(def.key) ? (
                      <button onClick={() => setDetailRow(r)} className="text-[#9c1f1f] hover:underline">
                        明细
                      </button>
                    ) : r._terminals ? (
                      <button onClick={() => setDetailRow(r)} className="text-[#9c1f1f] hover:underline">
                        明细
                      </button>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )
                  ) : (
                    <button onClick={() => onEdit(r)} className="text-[#9c1f1f] hover:underline">
                      编辑
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Footer pagination */}
      <div className="bg-white px-4 py-2 border-t flex items-center justify-between text-[12px] text-gray-600 shrink-0">
        <div>共 {filtered.length} 条</div>
        <div className="flex items-center gap-2">
          <button className="px-2 py-1 border border-gray-300 rounded hover:bg-gray-50">上一页</button>
          <span className="px-3 py-1 bg-[#9c1f1f] text-white rounded">1</span>
          <button className="px-2 py-1 border border-gray-300 rounded hover:bg-gray-50">下一页</button>
        </div>
      </div>

      {detailRow && def.key === "direct-store-report" && (
        <AllocationDetailDialog row={detailRow} onClose={() => setDetailRow(null)} />
      )}
      {detailRow && (def.key === "monthly-report" || def.key === "annual-report") && (
        <DeliveryDetailDialog row={detailRow} isAnnual={def.key === "annual-report"} onClose={() => setDetailRow(null)} />
      )}
      {detailRow && (def.key === "monthly-outlet-report" || def.key === "annual-outlet-report") && (
        <OutletDetailDialog row={detailRow} isAnnual={def.key === "annual-outlet-report"} onClose={() => setDetailRow(null)} />
      )}
      {detailRow && (def.key === "monthly-sales-report" || def.key === "annual-sales-report") && (
        <SalesDetailDialog row={detailRow} isAnnual={def.key === "annual-sales-report"} onClose={() => setDetailRow(null)} />
      )}
      {detailRow && def.key === "core-outlet-report" && (
        <TerminalDetailDialog row={detailRow} onClose={() => setDetailRow(null)} />
      )}
      {allocateRow && (
        <AllocateDialog
          row={allocateRow}
          onClose={() => setAllocateRow(null)}
          onSave={(updated) => {
            setData(data.map((r) => (r.id === updated.id ? updated : r)));
            setAllocateRow(null);
          }}
        />
      )}

      {dialogOpen && (
        <FormDialog
          title={def.title}
          fields={def.fields}
          initial={editing}
          onClose={() => setDialogOpen(false)}
          onSubmit={onSubmit}
        />
      )}
    </div>
  );
}

// -------------------- FormDialog --------------------
function FormDialog({
  title, fields, initial, onClose, onSubmit,
}: {
  title: string;
  fields: FieldDef[];
  initial?: Row | null;
  onClose: () => void;
  onSubmit: (row: Row, draft: boolean) => void;
}) {
  const [values, setValues] = useState<Record<string, any>>(initial ? { ...initial } : {});

  const editableFields = fields.filter(
    (f) => !["createdByCode", "createdByName", "createdAt", "updatedByCode", "updatedByName", "updatedAt"].includes(f.key),
  );

  const set = (k: string, v: any) => setValues((s) => ({ ...s, [k]: v }));

  const setProductByCode = (code: string) => {
    const p = sampleProducts.find((x) => x.code === code);
    setValues((s) => ({
      ...s,
      productCode: code,
      productName: p?.name || "",
      productSeries: p?.series || "",
      productSpec: p?.spec || "",
    }));
  };
  const setPersonByCode = (code: string) => {
    const p = samplePeople.find((x) => x.code === code);
    setValues((s) => ({
      ...s,
      personCode: code,
      personName: p?.name || "",
      personOrgCode: p?.org || "",
      personOrgName: p?.orgName || "",
    }));
  };
  const setSuperiorByCode = (code: string) => {
    const p = samplePeople.find((x) => x.code === code);
    setValues((s) => ({
      ...s,
      superiorCode: code,
      superiorName: p?.name || "",
      superiorOrgCode: p?.org || "",
      superiorOrgName: p?.orgName || "",
    }));
  };

  const renderLinked = (f: FieldDef) => {
    if (f.key === "priceBand") {
      return (
        <select className="w-full border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white"
          value={values.priceBand || ""}
          onChange={(e) => {
            const v = e.target.value;
            setValues((s) => ({ ...s, priceBand: v, priceBandFactor: PRICE_BAND_FACTORS[v] ?? "" }));
          }}>
          <option value="">请选择</option>
          {PRICE_BANDS.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      );
    }
    if (f.key === "productCode") {
      return (
        <select className="w-full border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white"
          value={values.productCode || ""} onChange={(e) => setProductByCode(e.target.value)}>
          <option value="">请选择产品</option>
          {sampleProducts.map((p) => <option key={p.code} value={p.code}>{p.code} - {p.name}</option>)}
        </select>
      );
    }
    if (f.key === "personCode") {
      return (
        <select className="w-full border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white"
          value={values.personCode || ""} onChange={(e) => setPersonByCode(e.target.value)}>
          <option value="">请选择人员</option>
          {samplePeople.map((p) => <option key={p.code} value={p.code}>{p.code} - {p.name}</option>)}
        </select>
      );
    }
    if (f.key === "superiorCode") {
      return (
        <select className="w-full border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white"
          value={values.superiorCode || ""} onChange={(e) => setSuperiorByCode(e.target.value)}>
          <option value="">请选择上级</option>
          {samplePeople.map((p) => <option key={p.code} value={p.code}>{p.code} - {p.name}</option>)}
        </select>
      );
    }
    return null;
  };

  const autoFilledKeys = new Set([
    "productName", "productSeries", "productSpec",
    "personName", "personOrgCode", "personOrgName",
    "superiorName", "superiorOrgCode", "superiorOrgName",
    "priceBandFactor",
  ]);

  const submit = (draft: boolean) => {
    const now = new Date().toISOString().slice(0, 19).replace("T", " ");
    const row: Row = {
      id: initial?.id || `R${Date.now()}`,
      ...values,
      createdByCode: initial?.createdByCode || "admin",
      createdByName: initial?.createdByName || "管理员",
      createdAt: initial?.createdAt || now,
      updatedByCode: "admin",
      updatedByName: "管理员",
      updatedAt: now,
      status: values.status || "启用",
    };
    onSubmit(row, draft);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center">
      <div className="bg-white rounded shadow-lg w-[860px] max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-[#f7f7f7]">
          <div className="text-[14px]">{initial ? "编辑" : "新增"} - {title}</div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800">
            <IconX size={16} />
          </button>
        </div>
        <div className="p-4 overflow-y-auto grid grid-cols-2 gap-x-4 gap-y-3">
          {editableFields.map((f) => (
            <div key={f.key} className={`flex items-start gap-2 ${f.type === "textarea" ? "col-span-2" : ""}`}>
              <label className="w-[120px] text-right text-[12px] text-gray-700 pt-2 shrink-0">
                {f.label}：
              </label>
              <div className="flex-1">
                {renderLinked(f) ? renderLinked(f) : autoFilledKeys.has(f.key) ? (
                  <input
                    type="text"
                    className="w-full border border-gray-200 bg-gray-50 rounded px-2 py-1.5 text-[12px] text-gray-600"
                    value={values[f.key] ?? ""}
                    readOnly
                    placeholder="选择上一字段后自动带出"
                  />
                ) : f.type === "select" ? (
                  <select
                    className="w-full border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white"
                    value={values[f.key] || ""}
                    onChange={(e) => set(f.key, e.target.value)}
                  >
                    <option value="">请选择</option>
                    {f.options?.map((o) => (
                      <option key={o} value={o}>{o}</option>
                    ))}
                  </select>
                ) : f.type === "multiselect" ? (
                  <div className="border border-gray-300 rounded px-2 py-1.5 bg-white flex flex-wrap gap-x-3 gap-y-1">
                    {f.options?.map((o) => {
                      const arr = String(values[f.key] || "").split(",").map((s) => s.trim()).filter(Boolean);
                      const checked = arr.includes(o);
                      return (
                        <label key={o} className="flex items-center gap-1 text-[12px] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              const next = e.target.checked ? [...arr, o] : arr.filter((x) => x !== o);
                              set(f.key, next.join(","));
                            }}
                          />
                          {o}
                        </label>
                      );
                    })}
                  </div>
                ) : f.type === "textarea" ? (
                  <textarea
                    className="w-full border border-gray-300 rounded px-2 py-1.5 text-[12px]"
                    rows={3}
                    value={values[f.key] || ""}
                    onChange={(e) => set(f.key, e.target.value)}
                  />
                ) : (
                  <input
                    type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"}
                    step={f.type === "number" ? "any" : undefined}
                    className="w-full border border-gray-300 rounded px-2 py-1.5 text-[12px]"
                    value={values[f.key] ?? ""}
                    onChange={(e) => set(f.key, e.target.value)}
                  />
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="px-4 py-3 border-t flex justify-end gap-2 bg-[#f7f7f7]">
          <button onClick={onClose} className="px-4 py-1.5 text-[12px] border border-gray-300 rounded bg-white hover:bg-gray-50">
            取消
          </button>
          <button onClick={() => submit(false)} className="px-4 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">
            保存
          </button>
        </div>
      </div>
    </div>
  );
}

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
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

function TerminalDetailDialog({ row, onClose }: { row: Row; onClose: () => void }) {
  let terminals: any[] = [];
  try {
    terminals = JSON.parse(String(row._terminals || "[]"));
  } catch {}
  const onExport = () => {
    downloadCsv(
      `${row.personName}_核心终端明细.csv`,
      ["序号", "终端编码", "终端名称", "终端地址", "年销售额(元)"],
      terminals.map((t, i) => [i + 1, t.terminalCode, t.terminalName, t.address, t.sales]),
    );
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center">
      <div className="bg-white rounded shadow-lg w-[900px] max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-[#f7f7f7]">
          <div className="text-[14px]">
            核心网点明细 - {row.personName}（{row.orgName}）共 {terminals.length} 家
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800">
            <IconX size={16} />
          </button>
        </div>
        <div className="p-4 overflow-auto">
          <table className="w-full text-[12px] border-collapse border">
            <thead className="bg-[#fafafa]">
              <tr>
                <th className="border px-3 py-2 text-left">序号</th>
                <th className="border px-3 py-2 text-left">终端编码</th>
                <th className="border px-3 py-2 text-left">终端名称</th>
                <th className="border px-3 py-2 text-left">扫码进货产品编码</th>
                <th className="border px-3 py-2 text-left">产品名称</th>
                <th className="border px-3 py-2 text-left">数量</th>
                <th className="border px-3 py-2 text-left">单价(元)</th>
                <th className="border px-3 py-2 text-left">价位带</th>
                <th className="border px-3 py-2 text-left">总金额(元)</th>
              </tr>
            </thead>
            <tbody>
              {terminals.length === 0 && (
                <tr><td colSpan={9} className="text-center py-10 text-gray-400">暂无终端明细</td></tr>
              )}
              {terminals.map((t, idx) => (
                <tr key={idx} className="hover:bg-[#fafafa]">
                  <td className="border px-3 py-2">{idx + 1}</td>
                  <td className="border px-3 py-2 text-[#9c1f1f]">{t.terminalCode}</td>
                  <td className="border px-3 py-2">{t.terminalName}</td>
                  <td className="border px-3 py-2 text-[#9c1f1f]">{t.productCode}</td>
                  <td className="border px-3 py-2">{t.productName}</td>
                  <td className="border px-3 py-2">{t.qty}</td>
                  <td className="border px-3 py-2">{Number(t.price).toLocaleString()}</td>
                  <td className="border px-3 py-2">{t.priceBand}</td>
                  <td className="border px-3 py-2">{Number(t.totalAmount).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t flex justify-end gap-2 bg-[#f7f7f7]">
          <button onClick={onExport} className="px-4 py-1.5 text-[12px] border border-gray-300 rounded bg-white hover:bg-gray-50 flex items-center gap-1">
            <IconDownload size={12} /> 导出
          </button>
          <button onClick={onClose} className="px-4 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">
            关闭
          </button>
        </div>
      </div>
    </div>
  );
}

function AllocationDetailDialog({ row, onClose }: { row: Row; onClose: () => void }) {
  let allocations: any[] = [];
  try { allocations = JSON.parse(String(row._allocations || "[]")); } catch {}
  const total = allocations.reduce((a, b) => a + Number(b.amount || 0), 0);
  const onExport = () => {
    downloadCsv(
      `${row.storeName}_${row.year}_${row.month}_分配明细.csv`,
      ["序号", "人员编码", "人员姓名", "直营店", "分配销售额(元)"],
      allocations.map((a, i) => [i + 1, a.personCode, a.personName, String(row.storeName), a.amount]),
    );
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center">
      <div className="bg-white rounded shadow-lg w-[760px] max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-[#f7f7f7]">
          <div className="text-[14px]">
            分配明细 - {row.storeName}（{row.year}年{row.month}月） 月度业绩 {Number(row.monthlySales).toLocaleString()} 元，已分配 {total.toLocaleString()} 元
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800"><IconX size={16} /></button>
        </div>
        <div className="p-4 overflow-auto">
          <table className="w-full text-[12px] border-collapse border">
            <thead className="bg-[#fafafa]">
              <tr>
                <th className="border px-3 py-2 text-left">序号</th>
                <th className="border px-3 py-2 text-left">人员编码</th>
                <th className="border px-3 py-2 text-left">人员姓名</th>
                <th className="border px-3 py-2 text-left">直营店</th>
                <th className="border px-3 py-2 text-left">分配销售额(元)</th>
              </tr>
            </thead>
            <tbody>
              {allocations.length === 0 && (
                <tr><td colSpan={5} className="text-center py-10 text-gray-400">暂无分配数据，请先点击"分配"</td></tr>
              )}
              {allocations.map((a, idx) => (
                <tr key={idx} className="hover:bg-[#fafafa]">
                  <td className="border px-3 py-2">{idx + 1}</td>
                  <td className="border px-3 py-2 text-[#9c1f1f]">{a.personCode}</td>
                  <td className="border px-3 py-2">{a.personName}</td>
                  <td className="border px-3 py-2">{row.storeName}</td>
                  <td className="border px-3 py-2">{Number(a.amount).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t flex justify-end gap-2 bg-[#f7f7f7]">
          <button onClick={onExport} className="px-4 py-1.5 text-[12px] border border-gray-300 rounded bg-white hover:bg-gray-50 flex items-center gap-1">
            <IconDownload size={12} /> 导出
          </button>
          <button onClick={onClose} className="px-4 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">关闭</button>
        </div>
      </div>
    </div>
  );
}

function AllocateDialog({ row, onClose, onSave }: { row: Row; onClose: () => void; onSave: (r: Row) => void }) {
  const existing = (() => {
    try { return JSON.parse(String(row._allocations || "[]")); } catch { return []; }
  })();
  const [list, setList] = useState<any[]>(existing);
  const [personCode, setPersonCode] = useState("");
  const [amount, setAmount] = useState("");

  const totalAllocated = list.reduce((a, b) => a + Number(b.amount || 0), 0);
  const remaining = Number(row.monthlySales) - totalAllocated;

  const add = () => {
    if (!personCode || !amount) { alert("请选择人员并填写金额"); return; }
    const amt = Number(amount);
    if (isNaN(amt) || amt <= 0) { alert("金额必须为正数"); return; }
    if (amt > remaining) { alert(`剩余可分配金额仅 ${remaining.toLocaleString()} 元`); return; }
    const p = samplePeople.find((x) => x.code === personCode);
    setList([...list, { personCode, personName: p?.name || "", account: personCode.toLowerCase(), amount: amt }]);
    setPersonCode("");
    setAmount("");
  };

  const remove = (idx: number) => setList(list.filter((_, i) => i !== idx));

  const save = () => {
    const total = list.reduce((a, b) => a + Number(b.amount || 0), 0);
    onSave({
      ...row,
      allocatedTotal: total,
      unallocated: Number(row.monthlySales) - total,
      _allocations: JSON.stringify(list),
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center">
      <div className="bg-white rounded shadow-lg w-[760px] max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-[#f7f7f7]">
          <div className="text-[14px]">
            分配业绩 - {row.storeName}（{row.year}年{row.month}月） 月度业绩 {Number(row.monthlySales).toLocaleString()} 元
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800"><IconX size={16} /></button>
        </div>
        <div className="p-4 overflow-auto">
          <div className="flex items-end gap-2 mb-3 p-3 bg-[#fafafa] rounded border">
            <div className="flex-1">
              <div className="text-[12px] text-gray-600 mb-1">选择人员</div>
              <select className="w-full border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white"
                value={personCode} onChange={(e) => setPersonCode(e.target.value)}>
                <option value="">请选择下级人员</option>
                {samplePeople.map((p) => <option key={p.code} value={p.code}>{p.code} - {p.name}</option>)}
              </select>
            </div>
            <div className="w-32">
              <div className="text-[12px] text-gray-600 mb-1">账号</div>
              <input type="text" readOnly value={personCode ? personCode.toLowerCase() : ""}
                className="w-full border border-gray-200 bg-gray-50 rounded px-2 py-1.5 text-[12px] text-gray-600" />
            </div>
            <div className="w-40">
              <div className="text-[12px] text-gray-600 mb-1">分配金额(元)</div>
              <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)}
                className="w-full border border-gray-300 rounded px-2 py-1.5 text-[12px]" placeholder="≤ 剩余金额" />
            </div>
            <button onClick={add} className="px-3 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">
              添加
            </button>
          </div>
          <div className="text-[12px] text-gray-600 mb-2">
            已分配 <span className="text-[#9c1f1f]">{totalAllocated.toLocaleString()}</span> 元， 剩余可分配 <span className="text-green-600">{remaining.toLocaleString()}</span> 元
          </div>
          <table className="w-full text-[12px] border-collapse border">
            <thead className="bg-[#fafafa]">
              <tr>
                <th className="border px-3 py-2 text-left">人员编码</th>
                <th className="border px-3 py-2 text-left">人员姓名</th>
                <th className="border px-3 py-2 text-left">账号</th>
                <th className="border px-3 py-2 text-left">分配金额(元)</th>
                <th className="border px-3 py-2 text-left w-16">操作</th>
              </tr>
            </thead>
            <tbody>
              {list.length === 0 && (
                <tr><td colSpan={5} className="text-center py-6 text-gray-400">暂未分配</td></tr>
              )}
              {list.map((a, idx) => (
                <tr key={idx} className="hover:bg-[#fafafa]">
                  <td className="border px-3 py-2 text-[#9c1f1f]">{a.personCode}</td>
                  <td className="border px-3 py-2">{a.personName}</td>
                  <td className="border px-3 py-2">{a.account}</td>
                  <td className="border px-3 py-2">{Number(a.amount).toLocaleString()}</td>
                  <td className="border px-3 py-2">
                    <button onClick={() => remove(idx)} className="text-[#9c1f1f] hover:underline">删除</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t flex justify-end gap-2 bg-[#f7f7f7]">
          <button onClick={onClose} className="px-4 py-1.5 text-[12px] border border-gray-300 rounded bg-white hover:bg-gray-50">取消</button>
          <button onClick={save} className="px-4 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">保存分配</button>
        </div>
      </div>
    </div>
  );
}

function DeliveryDetailDialog({ row, isAnnual, onClose }: { row: Row; isAnnual: boolean; onClose: () => void }) {
  const lines: any[] = [];
  const months = isAnnual ? [1,2,3,4,5,6,7,8,9,10,11,12] : [Number(row.month) || 5];
  const productPool = sampleProducts;
  const orgCode = String(row.personOrgCode || "ORG01");
  const orgName = String(row.personOrgName || "陕西省公司");
  const custPool = [
    { code: "C001", name: "西安华润万家钟楼店" },
    { code: "C002", name: "西安永辉超市曲江店" },
    { code: "C003", name: "咸阳人人乐超市" },
    { code: "C004", name: "宝鸡商超有限公司" },
    { code: "C005", name: "渭南家美佳超市" },
    { code: "C006", name: "汉中天汉百货" },
  ];
  let lineNo = 1;
  months.forEach((m) => {
    const n = 3 + (m % 3);
    for (let k = 0; k < n; k++) {
      const p = productPool[(lineNo + k) % productPool.length];
      const cust = custPool[(lineNo + k) % custPool.length];
      const price = 200 + ((lineNo * 31) % 7) * 80;
      const box = 10 + ((lineNo * 7) % 20);
      const amount = price * box;
      const discPrice = +(price * 0.92).toFixed(2);
      const discAmount = +(discPrice * box).toFixed(2);
      lines.push({
        erpId: `ERP${pad(lineNo, 6)}`,
        month: String(m),
        deliverDate: `2026-${pad(m)}-${pad(((lineNo * 3) % 27) + 1)} 09:30:00`,
        productCode: p.code,
        productName: p.name,
        spec: p.spec,
        productPrice: price,
        deliverBox: box,
        deliverAmount: amount,
        discountPrice: discPrice,
        discountAmount: discAmount,
        custCode: cust.code,
        custName: cust.name,
        orgCode,
        orgName,
        responseCode: "BR01",
        responseName: "陕西分公司",
        orderCode: `PO${pad(lineNo, 8)}`,
        orderLineCode: k + 1,
        deliveryCompanyCode: "DC001",
        deliveryCompanyName: "陕西西凤酒营销管理有限公司",
      });
      lineNo++;
    }
  });

  const cols = [
    { k: "erpId", l: "erp_id" },
    { k: "month", l: "月份" },
    { k: "deliverDate", l: "发货日期" },
    { k: "productCode", l: "产品编码" },
    { k: "productName", l: "产品名称" },
    { k: "spec", l: "规格" },
    { k: "productPrice", l: "产品单价" },
    { k: "deliverBox", l: "发货盒数" },
    { k: "deliverAmount", l: "发货金额" },
    { k: "discountPrice", l: "折扣后价格" },
    { k: "discountAmount", l: "折扣后发货金额" },
    { k: "custCode", l: "客户编码" },
    { k: "custName", l: "客户名称" },
    { k: "orgCode", l: "组织编码" },
    { k: "orgName", l: "组织名称" },
    { k: "responseCode", l: "分公司编码" },
    { k: "responseName", l: "分公司名称" },
    { k: "orderCode", l: "订单编码" },
    { k: "orderLineCode", l: "订单行号" },
    { k: "deliveryCompanyCode", l: "主体编码" },
    { k: "deliveryCompanyName", l: "主体名称" },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center">
      <div className="bg-white rounded shadow-lg w-[90vw] max-h-[88vh] flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-[#f7f7f7]">
          <div className="text-[14px]">
            发货明细 - {row.personName}（{row.kpiName}） {isAnnual ? row.year + "年" : `${row.year}年${row.month}月`} 共 {lines.length} 条
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800"><IconX size={16} /></button>
        </div>
        <div className="p-4 overflow-auto">
          <table className="text-[12px] border-collapse border min-w-max">
            <thead className="bg-[#fafafa] sticky top-0">
              <tr>
                <th className="border px-3 py-2 text-left">序号</th>
                {cols.map((c) => (
                  <th key={c.k} className="border px-3 py-2 text-left whitespace-nowrap">{c.l}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {lines.map((l, idx) => (
                <tr key={idx} className="hover:bg-[#fafafa]">
                  <td className="border px-3 py-2">{idx + 1}</td>
                  {cols.map((c) => {
                    const v = l[c.k];
                    const isCode = c.k.toLowerCase().endsWith("code") || c.k === "erpId";
                    return (
                      <td key={c.k} className={`border px-3 py-2 whitespace-nowrap ${isCode ? "text-[#9c1f1f]" : ""}`}>
                        {typeof v === "number" && c.k.toLowerCase().includes("amount") ? Number(v).toLocaleString() : String(v)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t flex justify-end bg-[#f7f7f7]">
          <button onClick={onClose} className="px-4 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">关闭</button>
        </div>
      </div>
    </div>
  );
}

const DEALERS = [
  { code: "D001", name: "西安宏达酒类经销" },
  { code: "D002", name: "咸阳金辉商贸" },
  { code: "D003", name: "宝鸡盛源酒业" },
  { code: "D004", name: "渭南鸿运商贸" },
  { code: "D005", name: "汉中昌盛贸易" },
];

function OutletDetailDialog({ row, isAnnual, onClose }: { row: Row; isAnnual: boolean; onClose: () => void }) {
  const monthCount = isAnnual ? 12 : 1;
  const total = Number(row.annualActual || row.monthActual || 0) || 8;
  const cnt = Math.max(3, Math.min(30, Math.round(total)));
  const orgCode = String(row.personOrgCode || "ORG01");
  const orgName = String(row.personOrgName || "陕西省公司");
  const lines = Array.from({ length: cnt }, (_, k) => {
    const d = DEALERS[k % DEALERS.length];
    const p = sampleProducts[k % sampleProducts.length];
    const m = ((k % monthCount) + 1);
    return {
      terminalCode: `T${pad(k + 1, 5)}`,
      terminalName: `${orgName}新增网点${k + 1}号`,
      dealerCode: d.code,
      dealerName: d.name,
      productCode: p.code,
      productName: p.name,
      salesAccount: String(row.personCode).toLowerCase(),
      salesName: row.personName,
      createdAt: `2026-${pad(m)}-${pad(((k * 5) % 27) + 1)} 10:00:00`,
      firstScanAt: `2026-${pad(m)}-${pad(((k * 5) % 27) + 2)} 14:30:00`,
    };
  });
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center">
      <div className="bg-white rounded shadow-lg w-[92vw] max-h-[88vh] flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-[#f7f7f7]">
          <div className="text-[14px]">新增网点明细 - {row.personName} {isAnnual ? row.year + "年" : `${row.year}年${row.month}月`} 共 {lines.length} 条</div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800"><IconX size={16} /></button>
        </div>
        <div className="p-4 overflow-auto">
          <table className="text-[12px] border-collapse border min-w-max">
            <thead className="bg-[#fafafa] sticky top-0">
              <tr>
                <th className="border px-3 py-2 text-left">序号</th>
                <th className="border px-3 py-2 text-left">终端编码</th>
                <th className="border px-3 py-2 text-left">终端名称</th>
                <th className="border px-3 py-2 text-left">供货经销商编码</th>
                <th className="border px-3 py-2 text-left">供货经销商名称</th>
                <th className="border px-3 py-2 text-left">产品编码</th>
                <th className="border px-3 py-2 text-left">产品名称</th>
                <th className="border px-3 py-2 text-left">业务员账号</th>
                <th className="border px-3 py-2 text-left">业务员姓名</th>
                <th className="border px-3 py-2 text-left">创建时间</th>
                <th className="border px-3 py-2 text-left">首次扫码时间</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l, idx) => (
                <tr key={idx} className="hover:bg-[#fafafa]">
                  <td className="border px-3 py-2">{idx + 1}</td>
                  <td className="border px-3 py-2 text-[#9c1f1f]">{l.terminalCode}</td>
                  <td className="border px-3 py-2">{l.terminalName}</td>
                  <td className="border px-3 py-2 text-[#9c1f1f]">{l.dealerCode}</td>
                  <td className="border px-3 py-2">{l.dealerName}</td>
                  <td className="border px-3 py-2 text-[#9c1f1f]">{l.productCode}</td>
                  <td className="border px-3 py-2">{l.productName}</td>
                  <td className="border px-3 py-2">{l.salesAccount}</td>
                  <td className="border px-3 py-2">{l.salesName}</td>
                  <td className="border px-3 py-2">{l.createdAt}</td>
                  <td className="border px-3 py-2">{l.firstScanAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t flex justify-end bg-[#f7f7f7]">
          <button onClick={onClose} className="px-4 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">关闭</button>
        </div>
      </div>
    </div>
  );
}

function SalesDetailDialog({ row, isAnnual, onClose }: { row: Row; isAnnual: boolean; onClose: () => void }) {
  const [scanRow, setScanRow] = useState<any | null>(null);
  const monthCount = isAnnual ? 12 : 1;
  const cnt = 12;
  const lines = Array.from({ length: cnt }, (_, k) => {
    const p = sampleProducts[k % sampleProducts.length];
    const price = 200 + ((k * 31) % 400);
    return {
      terminalCode: `T${pad(k + 1, 5)}`,
      terminalName: `${row.personOrgName || "陕西省公司"}终端${k + 1}号`,
      productCode: p.code,
      productName: p.name,
      price,
      priceBand:
        price <= 100 ? "100元（含）以下" :
        price <= 300 ? "100-300（含）元产品" :
        price <= 500 ? "300-500（含）元产品" : "500元以上产品",
      salesAccount: String(row.personCode).toLowerCase(),
      salesName: row.personName,
      scanQty: 20 + (k * 7) % 80,
      _month: ((k % monthCount) + 1),
    };
  });
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center">
      <div className="bg-white rounded shadow-lg w-[92vw] max-h-[88vh] flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-[#f7f7f7]">
          <div className="text-[14px]">终端动销明细 - {row.personName} {isAnnual ? row.year + "年" : `${row.year}年${row.month}月`} 共 {lines.length} 条</div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800"><IconX size={16} /></button>
        </div>
        <div className="p-4 overflow-auto">
          <table className="text-[12px] border-collapse border min-w-max">
            <thead className="bg-[#fafafa] sticky top-0">
              <tr>
                <th className="border px-3 py-2 text-left">序号</th>
                <th className="border px-3 py-2 text-left">终端编码</th>
                <th className="border px-3 py-2 text-left">终端名称</th>
                <th className="border px-3 py-2 text-left">产品编码</th>
                <th className="border px-3 py-2 text-left">产品名称</th>
                <th className="border px-3 py-2 text-left">产品价格</th>
                <th className="border px-3 py-2 text-left">价位带</th>
                <th className="border px-3 py-2 text-left">业务员账号</th>
                <th className="border px-3 py-2 text-left">业务员姓名</th>
                <th className="border px-3 py-2 text-left">扫码数量</th>
                <th className="border px-3 py-2 text-left">操作</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l, idx) => (
                <tr key={idx} className="hover:bg-[#fafafa]">
                  <td className="border px-3 py-2">{idx + 1}</td>
                  <td className="border px-3 py-2 text-[#9c1f1f]">{l.terminalCode}</td>
                  <td className="border px-3 py-2">{l.terminalName}</td>
                  <td className="border px-3 py-2 text-[#9c1f1f]">{l.productCode}</td>
                  <td className="border px-3 py-2">{l.productName}</td>
                  <td className="border px-3 py-2">{Number(l.price).toLocaleString()}</td>
                  <td className="border px-3 py-2">{l.priceBand}</td>
                  <td className="border px-3 py-2">{l.salesAccount}</td>
                  <td className="border px-3 py-2">{l.salesName}</td>
                  <td className="border px-3 py-2">{l.scanQty}</td>
                  <td className="border px-3 py-2">
                    <button onClick={() => setScanRow(l)} className="text-[#9c1f1f] hover:underline">扫码明细</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t flex justify-end bg-[#f7f7f7]">
          <button onClick={onClose} className="px-4 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">关闭</button>
        </div>
      </div>
      {scanRow && <ScanCodeDetailDialog parent={scanRow} year={String(row.year)} onClose={() => setScanRow(null)} />}
    </div>
  );
}

function ScanCodeDetailDialog({ parent, year, onClose }: { parent: any; year: string; onClose: () => void }) {
  const codes = Array.from({ length: parent.scanQty }, (_, i) => ({
    codeValue: `${parent.productCode}-${pad(i + 1, 6)}-${pad(Math.floor(Math.random() * 9999), 4)}`,
    scanAt: `${year}-${pad(parent._month)}-${pad(((i * 3) % 27) + 1)} ${pad(8 + (i % 12), 2)}:${pad((i * 7) % 60, 2)}:00`,
  }));
  return (
    <div className="fixed inset-0 z-[60] bg-black/40 flex items-center justify-center">
      <div className="bg-white rounded shadow-lg w-[760px] max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-[#f7f7f7]">
          <div className="text-[14px]">扫码明细 - {parent.terminalName} / {parent.productName} 共 {codes.length} 条</div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800"><IconX size={16} /></button>
        </div>
        <div className="p-4 overflow-auto">
          <table className="w-full text-[12px] border-collapse border">
            <thead className="bg-[#fafafa] sticky top-0">
              <tr>
                <th className="border px-3 py-2 text-left">序号</th>
                <th className="border px-3 py-2 text-left">终端编码</th>
                <th className="border px-3 py-2 text-left">终端名称</th>
                <th className="border px-3 py-2 text-left">产品编码</th>
                <th className="border px-3 py-2 text-left">产品名称</th>
                <th className="border px-3 py-2 text-left">码值</th>
                <th className="border px-3 py-2 text-left">扫码时间</th>
              </tr>
            </thead>
            <tbody>
              {codes.map((c, idx) => (
                <tr key={idx} className="hover:bg-[#fafafa]">
                  <td className="border px-3 py-2">{idx + 1}</td>
                  <td className="border px-3 py-2 text-[#9c1f1f]">{parent.terminalCode}</td>
                  <td className="border px-3 py-2">{parent.terminalName}</td>
                  <td className="border px-3 py-2 text-[#9c1f1f]">{parent.productCode}</td>
                  <td className="border px-3 py-2">{parent.productName}</td>
                  <td className="border px-3 py-2 font-mono">{c.codeValue}</td>
                  <td className="border px-3 py-2">{c.scanAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t flex justify-end bg-[#f7f7f7]">
          <button onClick={onClose} className="px-4 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">关闭</button>
        </div>
      </div>
    </div>
  );
}
