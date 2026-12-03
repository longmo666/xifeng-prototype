import { useState } from "react";
import { X, Check, Ban, Eye } from "lucide-react";
import { FilterBar, ExportButton, exportCsv, match, A, AnnPage } from "./WebFilterBar";
import { Addr, DEALER_ACCOUNT, FlowTimeline, PENDING, STATUS_STYLE, addrStore, now, useAddrList } from "./MiniAddressView";

// 审批节点链：区域经理 → 物流部
const NEXT_NODE: Record<string, [string, string, string] | null> = {
  区域经理审批: ["物流部审批", "陈晓东", "物流专员"],
  物流部审批: null,
};

export const code = (a: Addr) => `DZSP${a.createdAt.replace(/\D/g, "").slice(0, 8)}${a.id.slice(-4).padStart(4, "0")}`;

const toDate = (t: string) => new Date(t.replace(" ", "T"));
const fmtDur = (ms: number) => {
  const m = Math.max(0, Math.round(ms / 60000));
  const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60;
  return d ? `${d}天${h}小时${mm}分` : h ? `${h}小时${mm}分` : `${mm}分`;
};

// 审批流主列表字段
export function flowInfo(a: Addr) {
  const last = a.logs[a.logs.length - 1];
  const running = a.status === "审批中";
  const start = a.logs[0]?.time || a.createdAt;
  const end = running ? "" : last.time || "";
  const dealer = a.dealer ?? DEALER_ACCOUNT;
  const initiator = a.initiator ?? dealer;
  const seq = a.id.slice(-4).padStart(4, "0");
  return {
    taskId: `TASK${start.replace(/\D/g, "").slice(2, 12)}${seq}`,
    initiator,
    status: a.status,
    billType: a.billType ?? "新增",
    position: running ? last.role : "—",
    handler: running ? last.operator : "—",
    branch: a.branch ?? "河北分公司",
    procState: running ? "运行中" : "已结束",
    start,
    end: end || "—",
    formCode: code(a),
    procNo: `PROC${start.replace(/\D/g, "").slice(0, 8)}${seq}`,
    procName: "经销商地址审批流程",
    procTitle: `${initiator}提交的经销商地址${a.billType === "变更" ? "变更" : "新增"}申请-${dealer}`,
    duration: fmtDur((end ? toDate(end) : new Date()).getTime() - toDate(start).getTime()),
    procKey: "dealer_address_approval",
    dealer,
  };
}

export function AddressApprovalView() {
  return <AnnPage.Provider value="地址审批"><AddressApprovalPage /></AnnPage.Provider>;
}
function AddressApprovalPage() {
  const list = useAddrList();
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [q, setQ] = useState<Record<string, string>>({});
  const [openId, setOpenId] = useState("");
  const [opinion, setOpinion] = useState("");
  const [err, setErr] = useState("");

  const rows = list.filter((a) => match(q, flowInfo(a) as unknown as Record<string, string>));
  const HEAD = ["任务ID", "单据类型", "发起人", "审批状态", "当前职位名称", "当前任务处理人", "发起人分公司", "流程状态", "开始时间", "结束时间", "表单编码", "流程编号", "流程名称", "流程标题", "耗时", "流程key"];
  const doExport = () => exportCsv("地址审批", HEAD, rows.map((a) => { const f = flowInfo(a); return [f.taskId, f.billType, f.initiator, f.status, f.position, f.handler, f.branch, f.procState, f.start, f.end, f.formCode, f.procNo, f.procName, f.procTitle, f.duration, f.procKey]; }));
  const cur = list.find((a) => a.id === openId);
  const pending = cur?.logs[cur.logs.length - 1];
  const canAct = cur?.status === "审批中" && pending?.action === "待审批";

  const act = (ok: boolean) => {
    if (!cur || !pending) return;
    if (!ok && !opinion.trim()) return setErr("驳回时请填写审批意见");
    const t = now();
    const done = { ...pending, action: ok ? "同意" : "驳回", time: t, remark: opinion.trim() || undefined } as const;
    const logs = [...cur.logs.slice(0, -1), done];
    let next: Addr;
    if (!ok) next = { ...cur, logs, status: "已驳回", reason: opinion.trim() };
    else {
      const n = NEXT_NODE[pending.node];
      next = n ? { ...cur, logs: [...logs, PENDING(...n)] } : { ...cur, logs, status: "审批通过" };
    }
    // 变更单据终审通过后，原地址标记为已变更，由新单据替代
    const done2 = next.status === "审批通过" && next.srcId;
    addrStore.set(list.map((a) => (a.id === cur.id ? next : done2 && a.id === next.srcId ? { ...a, replacedBy: next.id } : a)));
    setOpinion("");
    setErr("");
    setOpenId("");
  };

  const counts = (s: string) => list.filter((a) => a.status === s).length;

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
          { key: "initiator", label: "发起人" },
          { key: "handler", label: "当前任务处理人" },
          { key: "branch", label: "发起人分公司" },
          { key: "formCode", label: "表单编码" },
          { key: "procNo", label: "流程编号" },
          { key: "billType", label: "单据类型", options: ["新增", "变更"] },
          { key: "status", label: "审批状态", options: ["审批中", "已驳回", "审批通过"] },
          { key: "procState", label: "流程状态", options: ["运行中", "已结束"] },
        ]}
        value={draft}
        onChange={setDraft}
        onSearch={() => setQ(draft)}
        onReset={() => { setDraft({}); setQ({}); }}
      />

      <div className="rounded bg-white">
        <div className="flex items-center gap-2 px-4 py-3">
          <ExportButton onClick={doExport} />
        </div>
        <div className="overflow-auto">
          <table className="w-full min-w-[2200px] border-collapse text-[12px]">
            <thead>
              <tr className="bg-[#fafafa] text-left text-gray-600">
                {["序号", "任务ID", "单据类型", "发起人", "审批状态", "当前职位名称", "当前任务处理人", "发起人分公司", "流程状态", "开始时间", "结束时间", "表单编码", "流程编号", "流程名称", "流程标题", "耗时", "流程key", "操作"].map((h, i, arr) => (
                  <th key={h} className={`whitespace-nowrap border-b border-r px-3 py-2 font-medium ${i === arr.length - 1 ? "sticky right-0 bg-[#fafafa] border-l shadow-[-4px_0_6px_-4px_rgba(0,0,0,0.12)]" : ""}`}><A>{h}</A></th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((a, i) => {
                const f = flowInfo(a);
                const td = "border-r px-3 py-2 whitespace-nowrap";
                return (
                  <tr key={a.id} className="group border-b hover:bg-[#fef9f9]">
                    <td className={`${td} text-center`}>{i + 1}</td>
                    <td className={`${td} text-[#9c1f1f] cursor-pointer hover:underline`} onClick={() => setOpenId(a.id)}>{f.taskId}</td>
                    <td className={td}><span className={`rounded px-1.5 py-0.5 text-[11px] ${a.billType === "变更" ? "bg-amber-50 text-amber-600" : "bg-sky-50 text-sky-600"}`}>{f.billType}</span></td>
                    <td className={td}>{f.initiator}{a.initiatorRole === "业务员" && <span className="ml-1 rounded bg-sky-50 px-1 text-[10px] text-sky-600">业务员</span>}</td>
                    <td className={td}><span className={`rounded-full border px-2 py-0.5 text-[11px] ${STATUS_STYLE[a.status]}`}>{a.status}</span></td>
                    <td className={td}>{f.position}</td>
                    <td className={td}>{f.handler}</td>
                    <td className={td}>{f.branch}</td>
                    <td className={td}><span className={`inline-flex items-center gap-1 ${f.procState === "运行中" ? "text-sky-600" : "text-gray-500"}`}><span className={`h-1.5 w-1.5 rounded-full ${f.procState === "运行中" ? "bg-sky-500" : "bg-gray-400"}`} />{f.procState}</span></td>
                    <td className={td}>{f.start}</td>
                    <td className={td}>{f.end}</td>
                    <td className={td}>{f.formCode}</td>
                    <td className={td}>{f.procNo}</td>
                    <td className={td}>{f.procName}</td>
                    <td className={`${td} max-w-[260px] truncate`} title={f.procTitle}>{f.procTitle}</td>
                    <td className={td}>{f.duration}</td>
                    <td className={`${td} font-mono text-[11px] text-gray-500`}>{f.procKey}</td>
                    <td className="sticky right-0 border-l bg-white px-3 py-2 whitespace-nowrap shadow-[-4px_0_6px_-4px_rgba(0,0,0,0.12)] group-hover:bg-[#fef9f9]">
                      <button onClick={() => setOpenId(a.id)} className={`flex items-center gap-1 ${a.status === "审批中" ? "text-[#9c1f1f]" : "text-gray-600"} hover:underline`}>
                        {a.status === "审批中" ? <><Check size={12} />审批</> : <><Eye size={12} />查看</>}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && <tr><td colSpan={18} className="py-12 text-center text-gray-400">暂无数据</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-2.5 text-right text-[12px] text-gray-500">共 {rows.length} 条</div>
      </div>

      {cur && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={() => setOpenId("")}>
          <div className="flex h-full w-[560px] max-w-[95vw] flex-col bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b px-5 py-3">
              <div className="text-[15px] font-medium text-gray-800">地址审批 · {code(cur)}</div>
              <button onClick={() => setOpenId("")} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
            </div>
            <div className="flex-1 overflow-auto px-5 py-4">
              <div className="mb-2 border-l-[3px] border-[#9c1f1f] pl-2 text-[13px] font-medium text-gray-800">地址信息</div>
              {(() => {
                // 与新增/变更单据表单保持一致，只读展示
                const src = cur.srcId ? list.find((x) => x.id === cur.srcId) : undefined;
                const ipt = "w-full rounded border border-gray-300 bg-gray-50 px-2 py-1.5 text-[12px] text-gray-800";
                const L = ({ t, req }: { t: string; req?: boolean }) => <label className="mb-1 block text-[12px] text-gray-600">{req && <span className="mr-0.5 text-rose-500">*</span>}<A>{t}</A></label>;
                const V = ({ v, cls = "" }: { v: string; cls?: string }) => <div className={`${ipt} ${cls}`}>{v || "—"}</div>;
                return (
                  <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                    <div className="col-span-2"><L t="经销商" req /><V v={cur.dealer ?? DEALER_ACCOUNT} /></div>
                    <div className="col-span-2">
                      <L t="单据类型" req />
                      <div className="flex gap-5 text-[12px] text-gray-700">
                        {(["新增", "变更"] as const).map((t) => (
                          <label key={t} className="flex items-center gap-1.5">
                            <input type="radio" disabled checked={(cur.billType ?? "新增") === t} readOnly className="accent-[#9c1f1f]" />
                            {t === "新增" ? "新增地址" : "变更已审批通过的地址"}
                          </label>
                        ))}
                      </div>
                    </div>
                    {cur.billType === "变更" && src && <>
                      <div className="col-span-2"><L t="原地址：" /><V v={`${src.province}${src.city}${src.district}${src.detail}`} /></div>
                      <div className="col-span-2"><L t="原联系人信息：" /></div>
                      <div className="-mt-2"><L t="联系人" /><V v={src.name} /></div>
                      <div className="-mt-2"><L t="联系人电话" /><V v={src.phone} /></div>
                    </>}
                    <div className="col-span-2"><L t={cur.billType === "变更" ? "现地址：" : "地址："} req /><V v={`${cur.province}${cur.city}${cur.district}${cur.detail}`} cls={cur.billType === "变更" ? "border-amber-300 bg-amber-50/40" : ""} /></div>
                    <div className="col-span-2"><L t={cur.billType === "变更" ? "现联系人信息：" : "联系人信息："} req /></div>
                    <div className="-mt-2"><L t="联系人" req /><V v={cur.name} cls={cur.billType === "变更" ? "border-amber-300 bg-amber-50/40" : ""} /></div>
                    <div className="-mt-2"><L t="联系人电话" req /><V v={cur.phone} cls={cur.billType === "变更" ? "border-amber-300 bg-amber-50/40" : ""} /></div>
                    <div className="col-span-2"><L t="备注" /><V v={cur.remark || ""} cls="min-h-[48px]" /></div>
                    <div className="col-span-2 text-[12px] text-gray-400">发起人：{flowInfo(cur).initiator}（{cur.initiatorRole === "业务员" ? "业务员" : "经销商"} · {flowInfo(cur).branch}）　提交时间：{cur.createdAt}　表单编码：{code(cur)}</div>
                  </div>
                );
              })()}

              <div className="mb-3 mt-5 text-[13px] font-medium text-gray-800 border-l-[3px] border-[#9c1f1f] pl-2">流程日志</div>
              <FlowTimeline logs={cur.logs} />

              {canAct && (
                <>
                  <div className="mb-2 mt-5 text-[13px] font-medium text-gray-800 border-l-[3px] border-[#9c1f1f] pl-2">审批意见 <span className="text-[11px] font-normal text-gray-400">当前节点：{pending!.node}</span></div>
                  <textarea rows={3} value={opinion} onChange={(e) => { setOpinion(e.target.value); setErr(""); }} placeholder="同意可不填，驳回必填" className="w-full rounded border border-gray-300 p-2 text-[12px] outline-none focus:border-[#9c1f1f]" />
                  {err && <div className="mt-1 text-[12px] text-rose-500">{err}</div>}
                </>
              )}
            </div>
            <div className="flex justify-end gap-3 border-t px-5 py-3">
              <button onClick={() => setOpenId("")} className="rounded border border-gray-300 px-5 py-1.5 text-[12px] hover:bg-gray-50">关闭</button>
              {canAct && (
                <>
                  <button onClick={() => act(false)} className="flex items-center gap-1 rounded border border-rose-300 px-5 py-1.5 text-[12px] text-rose-600 hover:bg-rose-50"><Ban size={12} />驳回</button>
                  <button onClick={() => act(true)} className="flex items-center gap-1 rounded bg-[#9c1f1f] px-5 py-1.5 text-[12px] text-white hover:bg-[#811919]"><Check size={12} />同意</button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
