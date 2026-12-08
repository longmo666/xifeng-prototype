import React, { useMemo, useState } from "react";
import { ChevronRight, X } from "lucide-react";
import { A, AnnPage, ExportButton, FilterBar, SubAnn, exportCsv, inRange } from "./WebFilterBar";

type ReportTab = "明细" | "省内汇总" | "跨省汇总";
type RemoteCategory = "跨省异地扫码" | "地级市内跨区异地扫码";
type ScanRow = {
  id: string; year: string; month: string; productCode: string; productName: string; series: string;
  sourceBranch: string; factoryDealer: string; dealer: string; dealerInTime: string;
  orderCode: string; channel: string; saleArea: string; saleProvince: string; saleCity: string; saleDistrict: string;
  boxCode: string; bottleCode: string; terminal: string; terminalAddress: string; terminalInTime: string;
  scanProvince: string; scanCity: string; scanDistrict: string; scanAddress: string; scanTime: string;
  scanBranch: string; category: RemoteCategory | ""; hasContract: string; contractCode: string;
  remoteReported: "是" | "否"; reportStatus: "未报备" | "已报备"; reportCode: string;
  reportProvince: string; reportCity: string; reportDistrict: string;
};

const products = [
  ["242010410091613", "42度西凤酒酒海陈藏（喜）", "酒海陈藏"],
  ["155010610816906", "55度老绿瓶西凤酒（盒）（省外）", "老绿瓶"],
  ["245011220259071", "45度老绿瓶西凤酒（瓶）", "老绿瓶"],
  ["155010920400189", "55度老绿瓶西凤酒（瓶）（省外）", "老绿瓶"],
  ["152010610091507", "52度西凤酒酒海陈藏（20）", "酒海陈藏"],
  ["242010610087555", "42度西凤酒（金七彩）（20）（升级版）", "七彩"],
] as const;
const routes = [
  ["内蒙古分公司", "内蒙古闻香酒韵商贸有限责任公司", "内蒙古自治区", "乌兰察布市", "察哈尔右翼中旗", "内蒙古自治区", "乌兰察布市", "集宁区", "地级市内跨区异地扫码"],
  ["东北分公司", "辽宁鑫源英民名酒连锁经营有限公司", "辽宁省", "沈阳市", "沈河区", "山东省", "济南市", "槐荫区", "跨省异地扫码"],
  ["甘肃分公司", "嘉峪关君儒副食商行", "甘肃省", "酒泉市", "肃州区", "甘肃省", "酒泉市", "瓜州县", "地级市内跨区异地扫码"],
  ["冀北分公司", "任丘市华岐酒类有限公司", "河北省", "沧州市", "任丘市", "河北省", "沧州市", "黄骅市", "地级市内跨区异地扫码"],
  ["东北分公司", "辽宁紫霖实业有限公司", "辽宁省", "沈阳市", "和平区", "甘肃省", "定西市", "安定区", "跨省异地扫码"],
  ["陕西分公司", "西安曲江酒业有限公司", "陕西省", "西安市", "雁塔区", "陕西省", "西安市", "碑林区", "地级市内跨区异地扫码"],
] as const;

const scanRows: ScanRow[] = Array.from({ length: 72 }, (_, i) => {
  // 产品与经销商错位组合，保证每个经销商下有多个产品、每个产品有多条扫码
  const p = products[Math.floor(i / 3) % products.length];
  const r = routes[i % routes.length];
  const d = String(3 + (i % 23)).padStart(2, "0");
  const reported = Math.floor(i / 6) % 2 === 0;
  return {
    id: `YD${String(i + 1).padStart(4, "0")}`, year: "2026", month: i % 4 === 3 ? "09" : "10",
    productCode: p[0], productName: p[1], series: p[2], sourceBranch: r[0],
    factoryDealer: `${r[1].replace("有限公司", "")}供应链有限公司`, dealer: r[1],
    dealerInTime: `2026-0${7 + (i % 3)}-${d} ${String(9 + i % 9).padStart(2, "0")}:35:46`,
    orderCode: `XSSQ2026${String(10000 + i * 37)}`, channel: i % 4 === 3 ? "餐饮" : "流通",
    saleArea: `中国/${r[2]}/${r[3]}/${r[4]}`, saleProvince: r[2], saleCity: r[3], saleDistrict: r[4],
    boxCode: `83${String(3548848104 + i * 917).padStart(10, "0")}`, bottleCode: `82${String(2978513442 + i * 613).padStart(10, "0")}`,
    terminal: i % 3 === 0 ? `${r[4]}西凤酒终端店` : "", terminalAddress: i % 3 === 0 ? `${r[2]}${r[3]}${r[4]}文化路${18 + i}号` : "",
    terminalInTime: i % 3 === 0 ? `2026-09-${d} 11:56:50` : "", scanProvince: r[5], scanCity: r[6], scanDistrict: r[7],
    scanAddress: `${r[5]}${r[6]}${r[7]}${["泉山街道", "青年路街道", "永定路街道"][i % 3]}示范店附近`,
    scanTime: `2026-10-${String(24 + i % 4).padStart(2, "0")} ${String(10 + i % 14).padStart(2, "0")}:${String(9 + i * 7).slice(-2)}:42`,
    scanBranch: r[5] === r[2] ? r[0] : `${r[5].replace(/省|自治区/g, "")}分公司`, category: r[8],
    hasContract: i % 5 === 4 ? "否" : "是", contractCode: i % 5 === 4 ? "" : `HT2026${String(i + 1).padStart(5, "0")}`,
    remoteReported: reported ? "是" : "否", reportStatus: reported ? "已报备" : "未报备",
    reportCode: reported ? `YDBB2026${String(i + 1).padStart(5, "0")}` : "",
    reportProvince: reported ? r[5] : "", reportCity: reported ? r[6] : "", reportDistrict: reported ? r[7] : "",
  };
});

const DETAIL_COLS: { key: keyof ScanRow; label: string }[] = [
  { key: "year", label: "年" }, { key: "month", label: "月" }, { key: "productCode", label: "产品编码" }, { key: "productName", label: "产品名称" },
  { key: "sourceBranch", label: "分公司名称" }, { key: "factoryDealer", label: "厂家出库经销商名称" },
  { key: "dealer", label: "入库经销商名称" }, { key: "dealerInTime", label: "经销商入库时间" }, { key: "orderCode", label: "订单编码" },
  { key: "channel", label: "销售渠道" }, { key: "saleArea", label: "销售区域" }, { key: "saleProvince", label: "销售区域所属省" },
  { key: "saleCity", label: "销售区域所属市" }, { key: "saleDistrict", label: "销售区域所属区县" }, { key: "boxCode", label: "窜货箱码" },
  { key: "bottleCode", label: "窜货底码" }, { key: "terminal", label: "入库终端名称" }, { key: "terminalAddress", label: "终端入库地址" },
  { key: "terminalInTime", label: "终端入库时间" }, { key: "scanProvince", label: "扫码开瓶所在省" }, { key: "scanCity", label: "扫码开瓶所在市" },
  { key: "scanDistrict", label: "扫码开瓶所在区县" }, { key: "scanAddress", label: "扫码开瓶详细地址" }, { key: "scanTime", label: "扫码开瓶时间" },
  { key: "scanBranch", label: "扫码地所属分公司" }, { key: "category", label: "异地扫码归类" },
  { key: "contractCode", label: "合同编码" },
  { key: "remoteReported", label: "是否异地报备" }, { key: "reportStatus", label: "报备状态" },
  { key: "reportCode", label: "报备编码" },
  { key: "reportProvince", label: "报备省" }, { key: "reportCity", label: "报备市" }, { key: "reportDistrict", label: "报备区县" },
];
const DETAIL_FILTERS: { key: keyof ScanRow; label: string; options?: string[]; range?: boolean }[] = [
  { key: "year", label: "年" }, { key: "month", label: "月" }, { key: "productCode", label: "产品编码" }, { key: "productName", label: "产品名称" },
  { key: "sourceBranch", label: "分公司名称" }, { key: "factoryDealer", label: "厂家出库经销商名称" }, { key: "dealer", label: "入库经销商名称" },
  { key: "boxCode", label: "窜货箱码" }, { key: "bottleCode", label: "窜货底码" }, { key: "terminal", label: "入库终端名称" },
  { key: "scanBranch", label: "扫码地所属分公司" }, { key: "category", label: "异地扫码归类" },
  { key: "contractCode", label: "合同编码" },
  { key: "remoteReported", label: "是否异地报备", options: ["是", "否"] }, { key: "reportStatus", label: "报备状态", options: ["未报备", "已报备"] },
  { key: "reportCode", label: "报备编码" }, { key: "scanTime", label: "扫码开瓶时间", range: true },
];
const RATE_FILTERS: { key: keyof ScanRow; label: string }[] = [
  { key: "year", label: "年" }, { key: "month", label: "月" }, { key: "sourceBranch", label: "分公司" }, { key: "dealer", label: "入库经销商名称" },
  { key: "productCode", label: "产品编码" }, { key: "productName", label: "产品名称" }, { key: "series", label: "系列" },
];

type Metric = "remote" | "consumer";
type Summary = { key: string; year: string; month: string; branch: string; dealer: string; productCode: string; productName: string; series: string; remote: number; consumer: number; rate: number; details: Record<Metric, ScanRow[]> };
const groupKey = (r: ScanRow) => [r.year, r.month, r.sourceBranch, r.dealer, r.productCode].join("|");

// 月度开瓶分母包含异地和本地开瓶；按原型原有的月度数量补齐本地示例明细。
const openings = new Map<string, ScanRow[]>();
scanRows.forEach((r) => {
  const key = groupKey(r);
  if (!openings.has(key)) {
    const hash = [...key].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7);
    openings.set(key, Array.from({ length: 6 + hash % 40 }, (_, i) => ({
      ...r, id: `${r.id}-KB${i + 1}`, bottleCode: `86${r.id.slice(2)}${String(i + 1).padStart(6, "0")}`,
      boxCode: `85${r.id.slice(2)}${String(Math.floor(i / 6) + 1).padStart(6, "0")}`,
      category: "", scanProvince: r.saleProvince, scanCity: r.saleCity, scanDistrict: r.saleDistrict,
      remoteReported: "否", reportStatus: "未报备", reportCode: "",
      reportProvince: "", reportCity: "", reportDistrict: "",
      scanBranch: r.sourceBranch, scanAddress: `${r.saleProvince}${r.saleCity}${r.saleDistrict}文化路${18 + i}号`,
      scanTime: `${r.year}-${r.month}-${String(24 + i % 5)} 18:${String(i).padStart(2, "0")}:42`,
    })));
  }
  openings.get(key)!.push(r);
});
const pct = (n: number) => `${(n * 100).toFixed(2)}%`;
const summarize = (rows: ScanRow[], tab: ReportTab): Summary[] => {
  const source = rows.filter((r) => r.category === (tab === "跨省汇总" ? "跨省异地扫码" : "地级市内跨区异地扫码"));
  const groups = new Map<string, ScanRow[]>();
  source.forEach((r) => {
    const key = groupKey(r);
    groups.set(key, [...(groups.get(key) ?? []), r]);
  });
  return Array.from(groups.entries()).map(([key, list]) => {
    const r = list[0]; const details = { remote: list, consumer: openings.get(key)! };
    const remote = details.remote.length, consumer = details.consumer.length;
    return { key, year: r.year, month: r.month, branch: r.sourceBranch, dealer: r.dealer, productCode: r.productCode, productName: r.productName, series: r.series, remote, consumer, rate: remote / consumer, details };
  }).sort((a, b) => b.month.localeCompare(a.month) || a.branch.localeCompare(b.branch) || b.rate - a.rate);
};
const SUM_HEAD = ["年", "月", "分公司", "入库经销商名称", "产品编码", "产品名称", "系列", "异地扫码（瓶/盒）", "消费者开瓶（瓶/盒）", "单品月度异地扫码率"];
const sumLine = (r: Summary) => [r.year, r.month, r.branch, r.dealer, r.productCode, r.productName, r.series, r.remote, r.consumer, pct(r.rate)];

export function RemoteScanDetailReportView() {
  return <AnnPage.Provider value="异地扫码明细表"><RemoteScanReportPage tab="明细" /></AnnPage.Provider>;
}
export function InProvinceScanRateReportView() {
  return <AnnPage.Provider value="省内异地扫码率"><RemoteScanReportPage tab="省内汇总" /></AnnPage.Provider>;
}
export function CrossProvinceScanRateReportView() {
  return <AnnPage.Provider value="跨省异地扫码率"><RemoteScanReportPage tab="跨省汇总" /></AnnPage.Provider>;
}

function RemoteScanReportPage({ tab }: { tab: ReportTab }) {
  const [draft, setDraft] = useState<Record<string, string>>({ year: "2026", month: "10" });
  const [q, setQ] = useState<Record<string, string>>({ year: "2026", month: "10" });
  const [drill, setDrill] = useState<{ s: Summary; metric: Metric }>();
  const fields = tab === "明细" ? DETAIL_FILTERS : RATE_FILTERS;
  const filtered = useMemo(() => scanRows.filter((r) => matchFields(r, fields, q)), [q, fields]);
  const summaries = useMemo(() => tab === "明细" ? [] : summarize(filtered, tab), [filtered, tab]);
  const exportCurrent = () => {
    if (tab === "明细") exportCsv("异地扫码明细表", DETAIL_COLS.map((c) => c.label), filtered.map((r) => DETAIL_COLS.map((c) => r[c.key])));
    else exportCsv(tab === "省内汇总" ? "省内异地扫码率" : "跨省异地扫码率", SUM_HEAD, summaries.map(sumLine));
  };
  return (
    <main className="flex-1 overflow-auto p-4">
      <FilterBar fields={fields} labelClassName="w-[120px]" value={draft} onChange={setDraft} onSearch={() => setQ(draft)} onReset={() => { setDraft({}); setQ({}); }} />
      <div className="rounded bg-white">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div className="text-[13px] font-medium text-gray-800">{tab === "明细" ? "异地扫码明细表" : tab === "省内汇总" ? "省内异地扫码率" : "跨省异地扫码率"}</div>
          <ExportButton onClick={exportCurrent} />
        </div>
        {tab !== "明细" && (
          <div className="border-b bg-[#fffaf5] px-4 py-2 text-[12px] text-gray-500">
            统计口径：{tab === "省内汇总" ? "扫码开瓶省份与销售区域省份相同（含地级市内跨区异地扫码）" : "扫码开瓶省份与销售区域省份不同"}；单品月度异地扫码率 = 异地扫码（瓶/盒）÷ 消费者开瓶（瓶/盒），按 年 + 月 + 分公司 + 入库经销商 + 产品 汇总。
          </div>
        )}
        {tab === "明细" ? <DetailTable rows={filtered} /> : <SummaryTable rows={summaries} onDrill={(s, metric) => setDrill({ s, metric })} />}
        <div className="border-t px-4 py-2.5 text-right text-[12px] text-gray-500">共 {tab === "明细" ? filtered.length : summaries.length} 条</div>
      </div>
      {drill && <DrillModal summary={drill.s} tab={tab} metric={drill.metric} onClose={() => setDrill(undefined)} />}
    </main>
  );
}

function DetailTable({ rows }: { rows: ScanRow[] }) {
  return <div className="overflow-auto"><table className="w-full min-w-[4200px] border-collapse text-[12px]"><thead><tr className="bg-[#fafafa] text-left text-gray-600"><th className="border-b border-r px-3 py-2 font-medium">序号</th>{DETAIL_COLS.map((c) => <th key={c.key} className="whitespace-nowrap border-b border-r px-3 py-2 font-medium"><A>{c.label}</A></th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={r.id} className="border-b hover:bg-[#fef9f9]"><td className="border-r px-3 py-2 text-center">{i + 1}</td>{DETAIL_COLS.map((c) => <td key={c.key} className="max-w-[260px] whitespace-nowrap border-r px-3 py-2"><span className="block truncate" title={String(r[c.key] || "")}>{r[c.key] || "—"}</span></td>)}</tr>)}{!rows.length && <tr><td colSpan={DETAIL_COLS.length + 1} className="py-12 text-center text-gray-400">暂无数据</td></tr>}</tbody></table></div>;
}

function SummaryTable({ rows, onDrill }: { rows: Summary[]; onDrill: (r: Summary, metric: Metric) => void }) {
  const remote = rows.reduce((a, r) => a + r.remote, 0);
  const consumer = rows.reduce((a, r) => a + r.consumer, 0);
  const td = "whitespace-nowrap border-r px-3 py-2";
  return (
    <div className="overflow-auto">
      <table className="w-full min-w-[1650px] border-collapse text-[12px]">
        <thead><tr className="bg-[#fafafa] text-left text-gray-600"><th className="border-b border-r px-3 py-2 font-medium">序号</th>{SUM_HEAD.map((h) => <th key={h} className={`whitespace-nowrap border-b border-r px-3 py-2 font-medium ${SUM_HEAD.indexOf(h) >= 7 ? "text-right" : ""}`}><A>{h}</A></th>)}<th className="sticky right-0 border-b border-l bg-[#fafafa] px-3 py-2 font-medium">操作</th></tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.key} className="group border-b hover:bg-[#fef9f9]">
              <td className="border-r px-3 py-2 text-center">{i + 1}</td>
              {sumLine(r).slice(0, 7).map((v, j) => <td key={j} className={td}>{v}</td>)}
              <td className={`${td} text-right`}><button onClick={() => onDrill(r, "remote")} className="text-[#9c1f1f] underline-offset-2 hover:underline" title="点击查看异地扫码明细">{r.remote}</button></td>
              <td className={`${td} text-right`}><button onClick={() => onDrill(r, "consumer")} className="text-[#9c1f1f] underline-offset-2 hover:underline" title="点击查看消费者开瓶明细">{r.consumer}</button></td>
              <td className={`${td} text-right ${r.rate >= 0.3 ? "font-medium text-rose-600" : r.rate >= 0.1 ? "text-amber-600" : "text-gray-700"}`}>{pct(r.rate)}</td>
              <td className="sticky right-0 border-l bg-white px-3 py-2 group-hover:bg-[#fef9f9]"><button onClick={() => onDrill(r, "consumer")} className="flex items-center gap-1 whitespace-nowrap text-[#9c1f1f] hover:underline">查看明细<ChevronRight size={12} /></button></td>
            </tr>
          ))}
          {rows.length > 0 && (
            <tr className="border-b bg-[#fafafa] font-medium text-gray-800">
              <td className="border-r px-3 py-2 text-center" colSpan={8}>合计</td>
              <td className={`${td} text-right`}>{remote}</td>
              <td className={`${td} text-right`}>{consumer}</td>
              <td className={`${td} text-right`}>{pct(consumer ? remote / consumer : 0)}</td>
              <td className="sticky right-0 border-l bg-[#fafafa] px-3 py-2" />
            </tr>
          )}
          {!rows.length && <tr><td colSpan={SUM_HEAD.length + 2} className="py-12 text-center text-gray-400">暂无数据</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

type FieldDef = { key: string; label: string; options?: string[]; range?: boolean };
function matchFields(row: object, fields: FieldDef[], q: Record<string, string>) {
  const value = (key: string) => String((row as Record<string, string | undefined>)[key] ?? "");
  return fields.every((f) => {
    if (f.range) return inRange(q, f.key, value(f.key));
    if (f.options) return !q[f.key] || value(f.key) === q[f.key];
    return !q[f.key] || value(f.key).includes(q[f.key]);
  });
}

type ConsumerRow = {
  id: string; branch: string; area: string; owner: string; consumerId: string; consumerName: string;
  scanTime: string; scanAddress: string; productCode: string; productName: string; coverCode: string; sideCode: string; boxCode: string;
  factoryCode: string; factoryDealer: string; inboundCode: string; dealer: string; dealerCode: string; dealerJudge: string; dealerInTime: string;
  terminal: string; terminalCode: string; terminalJudge: string; terminalInTime: string; consumerScanTime: string;
};
const OWNERS = ["王敏", "李强", "赵磊", "陈静"];
const CONSUMERS = ["张伟", "李娜", "王强", "赵敏", "刘洋", "陈磊"];
const toConsumer = (r: ScanRow): ConsumerRow => {
  const n = [...r.id].reduce((a, c) => a + c.charCodeAt(0), 0);
  return {
    id: r.id, branch: r.sourceBranch, area: r.saleCity, owner: OWNERS[n % OWNERS.length],
    consumerId: `XF${String(80000000 + (n % 10000000)).padStart(8, "0")}`, consumerName: CONSUMERS[n % CONSUMERS.length],
    scanTime: r.scanTime, scanAddress: r.scanAddress, productCode: r.productCode, productName: r.productName,
    coverCode: r.bottleCode, sideCode: r.bottleCode ? `F${r.bottleCode.slice(1)}` : "", boxCode: r.boxCode,
    factoryCode: `CJ${String(10000 + n % 90000)}`, factoryDealer: r.factoryDealer,
    inboundCode: `RK${String(20000 + n % 80000)}`, dealer: r.dealer, dealerCode: `JX${String(30000 + n % 70000)}`,
    dealerJudge: n % 4 === 0 ? "异常" : "正常", dealerInTime: r.dealerInTime,
    terminal: r.terminal, terminalCode: r.terminal ? `ZD${String(40000 + n % 60000)}` : "",
    terminalJudge: r.terminal ? (n % 5 === 0 ? "未入库" : "正常") : "", terminalInTime: r.terminalInTime,
    consumerScanTime: r.scanTime,
  };
};
const CONSUMER_COLS: { key: keyof ConsumerRow; label: string }[] = [
  { key: "branch", label: "分公司" }, { key: "area", label: "区域" }, { key: "owner", label: "负责人" },
  { key: "consumerId", label: "消费者ID" }, { key: "consumerName", label: "消费者名称" },
  { key: "scanTime", label: "扫码时间" }, { key: "scanAddress", label: "扫码地点" },
  { key: "productCode", label: "产品编码" }, { key: "productName", label: "产品名称" },
  { key: "coverCode", label: "底码" }, { key: "sideCode", label: "副码" }, { key: "boxCode", label: "箱码" },
  { key: "factoryCode", label: "厂家出库经销商编码" }, { key: "factoryDealer", label: "厂家出库经销商名称" },
  { key: "inboundCode", label: "入库经销商编码" }, { key: "dealer", label: "入库经销商名称" },
  { key: "dealerCode", label: "经销商编码" }, { key: "dealerJudge", label: "经销商扫码判定" }, { key: "dealerInTime", label: "经销商入库时间" },
  { key: "terminal", label: "终端名称" }, { key: "terminalCode", label: "终端编码" }, { key: "terminalJudge", label: "终端扫码判定" },
  { key: "terminalInTime", label: "终端入库时间" },
];
const CONSUMER_FILTERS: FieldDef[] = [
  { key: "branch", label: "分公司" }, { key: "area", label: "区域" }, { key: "owner", label: "负责人" },
  { key: "consumerId", label: "消费者ID" }, { key: "consumerName", label: "消费者名称" }, { key: "scanTime", label: "扫码时间", range: true },
  { key: "scanAddress", label: "扫码地点" }, { key: "productCode", label: "产品编码" }, { key: "productName", label: "产品名称" },
  { key: "coverCode", label: "底码" }, { key: "sideCode", label: "副码" }, { key: "boxCode", label: "箱码" },
  { key: "factoryCode", label: "厂家出库经销商编码" }, { key: "factoryDealer", label: "厂家出库经销商名称" },
  { key: "inboundCode", label: "入库经销商编码" }, { key: "dealer", label: "入库经销商名称" }, { key: "dealerInTime", label: "经销商入库时间", range: true },
  { key: "terminal", label: "终端名称" }, { key: "terminalCode", label: "终端编码" }, { key: "terminalInTime", label: "终端入库时间", range: true },
  { key: "consumerScanTime", label: "消费者扫码时间", range: true },
];

function DrillModal({ summary: s, tab, metric, onClose }: { summary: Summary; tab: ReportTab; metric: Metric; onClose: () => void }) {
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [q, setQ] = useState<Record<string, string>>({});
  const remote = metric === "remote";
  const remoteRows = s.details.remote.filter((r) => matchFields(r, DETAIL_FILTERS, q));
  const consumerRows = s.details.consumer.map(toConsumer).filter((r) => matchFields(r, CONSUMER_FILTERS, q));
  const title = `${tab === "省内汇总" ? "省内" : "跨省"}${remote ? "异地扫码明细" : "消费者开瓶明细"}`;
  const exportRows = remote
    ? remoteRows.map((r) => DETAIL_COLS.map((c) => r[c.key]))
    : consumerRows.map((r) => CONSUMER_COLS.map((c) => r[c.key]));
  return (
    <SubAnn name={remote ? "异地扫码明细" : "消费者开瓶明细"}>
      <div className="fixed inset-0 z-50 flex justify-end bg-black/35" onClick={onClose}>
        <div className="flex h-full w-[calc(100vw-250px)] min-w-[900px] max-w-[1500px] flex-col overflow-hidden bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between border-b px-5 py-3">
            <div>
              <div className="text-[15px] font-medium text-gray-800">{title}</div>
              <div className="mt-0.5 text-[12px] text-gray-500">{s.year}-{s.month} {s.branch} {s.dealer} {s.productName}</div>
            </div>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-700"><X size={18} /></button>
          </div>
          <div className="max-h-[46%] overflow-auto border-b">
            <FilterBar fields={remote ? DETAIL_FILTERS : CONSUMER_FILTERS} labelClassName="w-[120px]" value={draft} onChange={setDraft} onSearch={() => setQ(draft)} onReset={() => { setDraft({}); setQ({}); }} />
          </div>
          <div className="flex items-center px-5 py-2.5">
            <ExportButton onClick={() => exportCsv(`${title}_${s.dealer}_${s.productCode}`, (remote ? DETAIL_COLS : CONSUMER_COLS).map((c) => c.label), exportRows)} />
          </div>
          <div className="flex-1 overflow-auto border-t">{remote ? <DetailTable rows={remoteRows} /> : <ConsumerTable rows={consumerRows} />}</div>
          <div className="flex items-center justify-between border-t px-5 py-3 text-[12px] text-gray-500">
            <span>共 {remote ? remoteRows.length : consumerRows.length} 条{remote ? "扫码" : "开瓶"}明细</span>
            <button onClick={onClose} className="rounded border border-gray-300 px-4 py-1.5 text-gray-700 hover:bg-gray-50">关闭</button>
          </div>
        </div>
      </div>
    </SubAnn>
  );
}

function ConsumerTable({ rows }: { rows: ConsumerRow[] }) {
  return <div className="overflow-auto"><table className="w-full min-w-[3400px] border-collapse text-[12px]"><thead><tr className="bg-[#fafafa] text-left text-gray-600"><th className="border-b border-r px-3 py-2 font-medium">序号</th>{CONSUMER_COLS.map((c) => <th key={c.key} className="whitespace-nowrap border-b border-r px-3 py-2 font-medium"><A>{c.label}</A></th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={r.id} className="border-b hover:bg-[#fef9f9]"><td className="border-r px-3 py-2 text-center">{i + 1}</td>{CONSUMER_COLS.map((c) => <td key={c.key} className="max-w-[260px] whitespace-nowrap border-r px-3 py-2"><span className="block truncate" title={r[c.key] || ""}>{r[c.key] || "—"}</span></td>)}</tr>)}{!rows.length && <tr><td colSpan={CONSUMER_COLS.length + 1} className="py-12 text-center text-gray-400">暂无数据</td></tr>}</tbody></table></div>;
}
