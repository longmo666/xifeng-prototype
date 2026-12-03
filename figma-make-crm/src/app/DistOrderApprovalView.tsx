import { useState } from "react";
import { Eye, FileCheck2, RotateCcw } from "lucide-react";
import { A, AnnPage, ExportButton, FilterBar, exportCsv, match } from "./WebFilterBar";
import { ApproveDrawer, distOrderStore, money, restoreDemoOrders, stepApproval, useDistOrders, type Order } from "./DistributorOrderView";

const toDate = (t: string) => new Date(t.replace(" ", "T"));
const fmtDur = (ms: number) => {
  const m = Math.max(0, Math.round(ms / 60000));
  const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60;
  return d ? `${d}天${h}小时${mm}分` : h ? `${h}小时${mm}分` : `${mm}分`;
};

// 审批流主列表字段
function flowInfo(o: Order) {
  const running = !!o.node;
  // 最后一次经销商确认通过的时刻，才是正式流程的起点。
  const first = [...o.logs].reverse().find(l => l.action === "通过" && (l.node === "渠道分销商确认" || l.node === "实际发货经销商确认"));
  const last = o.logs[o.logs.length - 1];
  const start = first?.time || `${o.date} 00:00:00`;
  const end = running ? "" : last?.time || "";
  return {
    taskId: `TASK${start.replace(/\D/g, "").slice(2, 12)}${o.code.slice(-4)}`,
    code: o.code,
    initiator: first?.user ?? "—",
    distributor: o.distributor.name,
    dealer: o.dealer.name,
    shipper: o.shipper?.name ?? "—",
    status: running ? "审批中" : o.approval,
    node: o.node ?? "—",
    handler: running ? last.user : "—",
    branch: o.dealer.branch,
    procState: running ? "运行中" : "已结束",
    amount: money(o.lines.reduce((s, l) => s + l.price * l.qty, 0)),
    start,
    end: end || "—",
    flowCode: o.flowCode,
    procName: "渠道分销订单审批流程",
    duration: fmtDur((end ? toDate(end) : new Date()).getTime() - toDate(start).getTime()),
  };
}

const HEAD: [keyof ReturnType<typeof flowInfo>, string][] = [
  ["taskId", "任务ID"], ["code", "订单编码"], ["initiator", "发起人"], ["distributor", "渠道分销商名称"], ["dealer", "经销商名称"], ["shipper", "实际发货经销商"],
  ["status", "审批状态"], ["node", "当前节点"], ["handler", "当前任务处理人"], ["branch", "所属分公司"], ["procState", "流程状态"], ["amount", "订单金额(元)"],
  ["start", "开始时间"], ["end", "结束时间"], ["flowCode", "流程编码"], ["procName", "流程名称"], ["duration", "耗时"],
];
const STATUS_CLS: Record<string, string> = { 审批中: "text-amber-600", 审批通过: "text-green-600", 已驳回: "text-rose-500" };

export function DistOrderApprovalView() {
  return <AnnPage.Provider value="分销订单审批"><Page /></AnnPage.Provider>;
}

function Page() {
  const list = useDistOrders().filter(o => !!o.flowCode);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [q, setQ] = useState<Record<string, string>>({});
  const [open, setOpen] = useState<{ code: string; readonly: boolean }>();
  const [msg, setMsg] = useState("");
  const rows = list.filter((o) => match(q, flowInfo(o) as unknown as Record<string, string>));
  const cur = open && list.find((o) => o.code === open.code);
  const counts = (s: string) => list.filter((o) => flowInfo(o).status === s).length;

  const act = (code: string, pass: boolean, opinion: string) => {
    const o = distOrderStore.get().find((x) => x.code === code);
    if (o?.node !== "厂家业务员审核") return;
    const { next, tip } = stepApproval(o, pass, opinion);
    distOrderStore.set(distOrderStore.get().map((x) => (x.code === code ? next : x)));
    setOpen(undefined);
    setMsg(tip);
    setTimeout(() => setMsg(""), 2500);
  };

  return (
    <main className="flex-1 overflow-auto p-4">
      <div className="mb-3 grid grid-cols-3 gap-3">
        {(["审批中", "已驳回", "审批通过"] as const).map((s) => (
          <button key={s} onClick={() => { const n = { ...draft, status: s }; setDraft(n); setQ(n); }} className={`rounded border bg-white px-4 py-3 text-left hover:border-[#9c1f1f]/40 ${q.status === s ? "border-[#9c1f1f]" : "border-transparent"}`}>
            <div className="text-[12px] text-gray-500">{s}</div>
            <div className="mt-1 text-[22px] font-semibold text-gray-800">{counts(s)}</div>
          </button>
        ))}
      </div>
      <FilterBar
        fields={[
          { key: "taskId", label: "任务ID" },
          { key: "code", label: "订单编码" },
          { key: "distributor", label: "渠道分销商名称" },
          { key: "dealer", label: "经销商名称" },
          { key: "handler", label: "当前任务处理人" },
          { key: "node", label: "当前节点" },
          { key: "status", label: "审批状态", options: ["审批中", "已驳回", "审批通过"] },
          { key: "procState", label: "流程状态", options: ["运行中", "已结束"] },
        ]}
        value={draft} onChange={setDraft} onSearch={() => setQ(draft)} onReset={() => { setDraft({}); setQ({}); }}
      />
      <div className="rounded bg-white">
        <div className="flex items-center gap-2 px-4 py-3">
          <ExportButton onClick={() => exportCsv("分销订单审批", HEAD.map((h) => h[1]), rows.map((o) => { const f = flowInfo(o); return HEAD.map(([k]) => f[k]); }))} />
          <button className="flex h-8 items-center gap-1.5 rounded border px-3 text-[12px] hover:bg-gray-50" onClick={() => {
            if (!window.confirm("还原所有预置分销订单的状态和日志？自行新增的订单及草稿会保留。")) return;
            restoreDemoOrders(); setOpen(undefined); setDraft({}); setQ({}); setMsg("已还原预置分销订单");
          }}><RotateCcw size={13}/>一键还原测试数据</button>
          {msg && <span className="ml-2 text-[12px] text-green-600">{msg}</span>}
        </div>
        <div className="overflow-auto">
          <table className="w-full min-w-[2400px] border-collapse text-[12px]">
            <thead><tr className="bg-[#fafafa] text-left text-gray-600">
              <th className="whitespace-nowrap border-b border-r px-3 py-2 font-medium">序号</th>
              {HEAD.map(([k, h]) => <th key={k} className="whitespace-nowrap border-b border-r px-3 py-2 font-medium"><A>{h}</A></th>)}
              <th className="sticky right-0 border-b border-l bg-[#fafafa] px-3 py-2 font-medium shadow-[-4px_0_6px_-4px_rgba(0,0,0,0.12)]">操作</th>
            </tr></thead>
            <tbody>
              {rows.map((o, i) => {
                const f = flowInfo(o);
                const td = "whitespace-nowrap border-r px-3 py-2";
                return (
                  <tr key={o.code} className="group border-b hover:bg-[#fef9f9]">
                    <td className={`${td} text-center`}>{i + 1}</td>
                    {HEAD.map(([k]) => (
                      <td key={k} className={`${td} ${["taskId", "code", "flowCode"].includes(k) ? "font-mono" : ""} ${k === "amount" ? "text-right" : ""} ${k === "status" ? STATUS_CLS[f.status] ?? "" : ""} ${k === "node" && o.node ? "text-[#9c1f1f]" : ""}`}>{f[k]}</td>
                    ))}
                    <td className="sticky right-0 border-l bg-white px-3 py-2 shadow-[-4px_0_6px_-4px_rgba(0,0,0,0.12)] group-hover:bg-[#fef9f9]">
                      {o.node === "厂家业务员审核"
                        ? <button onClick={() => setOpen({ code: o.code, readonly: false })} className="flex items-center gap-1 whitespace-nowrap text-[#9c1f1f] hover:underline"><FileCheck2 size={12} />审批</button>
                        : <button onClick={() => setOpen({ code: o.code, readonly: true })} className="flex items-center gap-1 whitespace-nowrap text-gray-600 hover:underline"><Eye size={12} />查看</button>}
                    </td>
                  </tr>
                );
              })}
              {!rows.length && <tr><td colSpan={HEAD.length + 2} className="py-12 text-center text-gray-400">暂无数据</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="border-t px-4 py-2.5 text-right text-[12px] text-gray-500">共 {rows.length} 条</div>
      </div>
      {cur && <ApproveDrawer key={`${cur.code}-${cur.node ?? "end"}`} order={cur} readonly={open!.readonly || cur.node !== "厂家业务员审核"} onClose={() => setOpen(undefined)} onDone={act} />}
    </main>
  );
}
