import React, { useMemo, useState } from "react";
import { ChevronRight, RotateCcw, Search, X } from "lucide-react";
import { A, AnnPage, ExportButton, FilterBar, SubAnn, exportCsv, inRange } from "./WebFilterBar";

type ReportTab = "明细" | "省内汇总" | "跨省汇总";
type ScanRow = {
  id: string; year: string; month: string; productCode: string; productName: string; series: string;
  sourceBranch: string; factoryDealer: string; dealer: string; dealerInTime: string;
  orderCode: string; channel: string; saleArea: string; saleProvince: string; saleCity: string; saleDistrict: string;
  boxCode: string; bottleCode: string; terminal: string; terminalAddress: string; terminalInTime: string;
  scanProvince: string; scanCity: string; scanDistrict: string; scanAddress: string; scanTime: string;
  scanBranch: string; category: string; hasContract: string; contractCode: string;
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
  const hasContract = r[8] === "未查询到合同判定异地" ? "否" : "是";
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
    hasContract, contractCode: hasContract === "是" ? `HT2026${String(i + 1).padStart(5, "0")}` : "",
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
  { key: "scanBranch", label: "扫码地所属分公司" }, { key: "category", label: "异地扫码归类" }, { key: "hasContract", label: "是否查询到合同" },
  { key: "contractCode", label: "合同编码" },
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
      category: "非异地扫码", scanProvince: r.saleProvince, scanCity: r.saleCity, scanDistrict: r.saleDistrict,
      scanBranch: r.sourceBranch, scanAddress: `${r.saleProvince}${r.saleCity}${r.saleDistrict}文化路${18 + i}号`,
      scanTime: `${r.year}-${r.month}-${String(24 + i % 5)} 18:${String(i).padStart(2, "0")}:42`,
    })));
  }
  openings.get(key)!.push(r);
});
const pct = (n: number) => `${(n * 100).toFixed(2)}%`;
const summarize = (rows: ScanRow[], tab: ReportTab): Summary[] => {
  const source = rows.filter((r) => tab === "跨省汇总" ? r.category === "跨省异地扫码" : r.category !== "跨省异地扫码");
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
  const filtered = useMemo(() => scanRows.filter((r) => {
    const textMatch = ["year", "month", "sourceBranch", "dealer", "productCode", "productName", "series", "category", "scanProvince", "hasContract"]
      .every((k) => !q[k] || String(r[k as keyof ScanRow]).includes(q[k]));
    return textMatch && inRange(q, "scanTime", r.scanTime);
  }), [q]);
  const summaries = useMemo(() => tab === "明细" ? [] : summarize(filtered, tab), [filtered, tab]);
  const exportCurrent = () => {
    if (tab === "明细") exportCsv("异地扫码明细表", DETAIL_COLS.map((c) => c.label), filtered.map((r) => DETAIL_COLS.map((c) => r[c.key])));
    else exportCsv(tab === "省内汇总" ? "省内异地扫码率" : "跨省异地扫码率", SUM_HEAD, summaries.map(sumLine));
  };
  return (
    <main className="flex-1 overflow-auto p-4">
      <FilterBar fields={[
        { key: "year", label: "年" }, { key: "month", label: "月" }, { key: "sourceBranch", label: "分公司" }, { key: "dealer", label: "入库经销商" },
        { key: "productCode", label: "产品编码" }, { key: "productName", label: "产品名称" }, { key: "series", label: "系列" }, { key: "category", label: "异地扫码归类" },
        { key: "scanProvince", label: "扫码所在省" }, { key: "hasContract", label: "是否查询到合同" }, { key: "scanTime", label: "扫码开瓶时间", range: true },
      ]} value={draft} onChange={setDraft} onSearch={() => setQ(draft)} onReset={() => { setDraft({}); setQ({}); }} />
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
  return <div className="overflow-auto"><table className="w-full min-w-[3800px] border-collapse text-[12px]"><thead><tr className="bg-[#fafafa] text-left text-gray-600"><th className="border-b border-r px-3 py-2 font-medium">序号</th>{DETAIL_COLS.map((c) => <th key={c.key} className="whitespace-nowrap border-b border-r px-3 py-2 font-medium"><A>{c.label}</A></th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={r.id} className="border-b hover:bg-[#fef9f9]"><td className="border-r px-3 py-2 text-center">{i + 1}</td>{DETAIL_COLS.map((c) => <td key={c.key} className="max-w-[260px] whitespace-nowrap border-r px-3 py-2"><span className="block truncate" title={String(r[c.key] || "")}>{r[c.key] || "—"}</span></td>)}</tr>)}{!rows.length && <tr><td colSpan={DETAIL_COLS.length + 1} className="py-12 text-center text-gray-400">暂无数据</td></tr>}</tbody></table></div>;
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

function DrillModal({ summary: s, tab, metric, onClose }: { summary: Summary; tab: ReportTab; metric: Metric; onClose: () => void }) {
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [q, setQ] = useState<Record<string, string>>({});
  const rows = s.details[metric].filter((r) => [
    ["boxCode", r.boxCode], ["bottleCode", r.bottleCode], ["orderCode", r.orderCode],
    ["scanAddress", r.scanAddress], ["terminal", r.terminal], ["contractCode", r.contractCode],
  ].every(([key, value]) => !q[key] || value.includes(q[key])));
  const title = `${tab === "省内汇总" ? "省内" : "跨省"}${metric === "remote" ? "异地扫码明细" : "消费者开瓶明细"}`;
  const fields = [
    ["boxCode", "窜货箱码"], ["bottleCode", "窜货底码"], ["orderCode", "订单编码"],
    ["scanAddress", "扫码开瓶详细地址"], ["terminal", "入库终端名称"], ["contractCode", "合同编码"],
  ];
  return (
    <SubAnn name="汇总明细">
      <div className="fixed inset-0 z-50 flex justify-end bg-black/35" onClick={onClose}>
        <div className="flex h-full w-[calc(100vw-250px)] min-w-[900px] max-w-[1500px] flex-col overflow-hidden bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between border-b px-5 py-3">
            <div className="text-[15px] font-medium text-gray-800">{title}</div>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-700"><X size={18} /></button>
          </div>
          <div className="border-b bg-[#fafafa] px-5 py-3">
            <div className="grid grid-cols-3 gap-x-6 gap-y-3">
              {fields.map(([key, label]) => (
                <label key={key} className="flex items-center gap-2">
                  <span className="w-[112px] shrink-0 text-right text-[12px] text-gray-600"><A>{label}</A></span>
                  <input value={draft[key] || ""} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} onKeyDown={(e) => e.key === "Enter" && setQ(draft)} placeholder={`请输入${label}`} className="h-8 min-w-0 flex-1 rounded border border-gray-300 bg-white px-2 text-[12px] outline-none focus:border-[#9c1f1f]" />
                </label>
              ))}
              <div className="col-span-3 flex justify-end gap-2">
                <button onClick={() => setQ(draft)} className="flex h-8 items-center gap-1 rounded bg-[#9c1f1f] px-4 text-[12px] text-white hover:bg-[#811919]"><Search size={12} />查询</button>
                <button onClick={() => { setDraft({}); setQ({}); }} className="flex h-8 items-center gap-1 rounded border border-gray-300 bg-white px-4 text-[12px] text-gray-800 hover:bg-gray-50"><RotateCcw size={12} />重置</button>
              </div>
            </div>
          </div>
          <div className="flex items-center px-5 py-2.5">
            <ExportButton onClick={() => exportCsv(`${title}_${s.dealer}_${s.productCode}`, DETAIL_COLS.map((c) => c.label), rows.map((r) => DETAIL_COLS.map((c) => r[c.key])))} />
          </div>
          <div className="flex-1 overflow-auto border-t"><DetailTable rows={rows} /></div>
          <div className="flex items-center justify-between border-t px-5 py-3 text-[12px] text-gray-500">
            <span>共 {rows.length} 条{metric === "remote" ? "扫码" : "开瓶"}明细</span>
            <button onClick={onClose} className="rounded border border-gray-300 px-4 py-1.5 text-gray-700 hover:bg-gray-50">关闭</button>
          </div>
        </div>
      </div>
    </SubAnn>
  );
}
