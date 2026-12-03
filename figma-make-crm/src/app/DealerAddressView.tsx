import { useState } from "react";
import { X, Pencil, Eye, GitCommitVertical, History } from "lucide-react";
import { FilterBar, AddButton, ExportButton, exportCsv, match, A, AnnPage, SubAnn } from "./WebFilterBar";
import { Addr, DEALER_ACCOUNT, FlowTimeline, PENDING, REGIONS, STATUS_STYLE, addrStore, canEdit, changeable, fullAddr, BillType, diffAddr, now, opLogStore, submitLog, useAddrList } from "./MiniAddressView";
import { code } from "./AddressApprovalView";
import { AddrOpLogDrawer } from "./AddressOpLogView";

// 当前登录业务员
const ME = { name: "王海涛", branch: "陕西分公司" };
const DEALERS = [DEALER_ACCOUNT, "西安曲江酒业有限公司", "宝鸡凤鸣商贸有限公司", "咸阳秦都酒类经营部", "郑州金水名酒商行"];

type FormVal = { billType?: BillType; srcId?: string; dealer: string; name: string; phone: string; province: string; city: string; district: string; detail: string; remark: string };
const EMPTY: FormVal = { dealer: "", name: "", phone: "", province: "", city: "", district: "", detail: "", remark: "" };

function EditModal({ init, onClose, onSubmit }: { init?: Addr; onClose: () => void; onSubmit: (v: FormVal) => void }) {
  const [f, setF] = useState<FormVal>(init ? { billType: init.billType, srcId: init.srcId, dealer: init.dealer ?? DEALER_ACCOUNT, name: init.name, phone: init.phone, province: init.province, city: init.city, district: init.district, detail: init.detail, remark: init.remark || "" } : EMPTY);
  const [err, setErr] = useState("");
  const all = useAddrList();
  const bt = f.billType ?? "新增";
  const sources = changeable(all).filter((a) => (a.dealer ?? DEALER_ACCOUNT) === f.dealer);
  const src = f.srcId ? all.find((a) => a.id === f.srcId) : undefined;
  const pickSrc = (id: string) => {
    const a = all.find((x) => x.id === id);
    setF(a ? { billType: "变更", srcId: a.id, dealer: a.dealer ?? DEALER_ACCOUNT, name: a.name, phone: a.phone, province: a.province, city: a.city, district: a.district, detail: a.detail, remark: a.remark || "" } : { ...EMPTY, billType: "变更" });
  };
  const cities = f.province ? Object.keys(REGIONS[f.province]) : [];
  const districts = f.province && f.city ? REGIONS[f.province][f.city] : [];

  const submit = () => {
    if (!f.dealer) return setErr("请选择经销商");
    if (bt === "变更" && !src) return setErr("请选择需要变更的原地址");
    if (!f.province || !f.city || !f.district) return setErr("请选择省市区");
    if (!f.detail.trim()) return setErr("请填写详细地址");
    if (!f.name.trim()) return setErr("请填写收货人");
    if (!/^1\d{10}$/.test(f.phone)) return setErr("请输入正确的 11 位手机号");
    if (src && !diffAddr(src, f).some((c) => c.before !== c.after)) return setErr("未修改任何信息，无需提交变更");
    onSubmit(f);
  };

  const ipt = "w-full rounded border border-gray-300 px-2 py-1.5 text-[12px] outline-none focus:border-[#9c1f1f] disabled:bg-gray-50";
  const L = ({ t, req }: { t: string; req?: boolean }) => <label className="mb-1 block text-[12px] text-gray-600">{req && <span className="mr-0.5 text-rose-500">*</span>}<A>{t}</A></label>;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-auto bg-black/30 py-16">
      <div className="w-[640px] max-w-[95vw] rounded-lg bg-white shadow-xl">
        <div className="flex items-center justify-between border-b px-5 py-3">
          <div className="text-[15px] font-medium text-gray-800">{init ? "编辑经销商地址" : "新增经销商地址"}</div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 px-5 py-4">
          {init?.status === "已驳回" && init.reason && (
            <div className="col-span-2 rounded border border-rose-100 bg-rose-50 px-3 py-2 text-[12px] text-rose-600">驳回原因：{init.reason}</div>
          )}
          <div className="col-span-2">
            <L t="经销商" req />
            <select className={ipt} value={f.dealer} disabled={!!init} onChange={(e) => setF(bt === "变更" ? { ...EMPTY, billType: "变更", dealer: e.target.value } : { ...f, dealer: e.target.value })}>
              <option value="">请选择经销商</option>
              {DEALERS.map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
          <div className="col-span-2">
            <L t="单据类型" req />
            <div className="flex gap-5 text-[12px] text-gray-700">
              {(["新增", "变更"] as const).map((t) => (
                <label key={t} className={`flex items-center gap-1.5 ${init ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}>
                  <input type="radio" disabled={!!init} checked={bt === t} onChange={() => setF(t === "新增" ? { ...EMPTY, dealer: f.dealer } : { ...EMPTY, billType: "变更", dealer: f.dealer })} className="accent-[#9c1f1f]" />
                  {t === "新增" ? "新增地址" : "变更已审批通过的地址"}
                </label>
              ))}
            </div>
          </div>
          {bt === "变更" && (
            <div className="col-span-2">
              <L t="原地址" req />
              <select className={ipt} value={f.srcId ?? ""} disabled={!!init || !f.dealer} onChange={(e) => pickSrc(e.target.value)}>
                <option value="">{f.dealer ? "请选择该经销商审批通过的地址" : "请先选择经销商"}</option>
                {(init && src ? [src, ...sources.filter((a) => a.id !== src.id)] : sources).map((a) => <option key={a.id} value={a.id}>{fullAddr(a)}｜{a.name} {a.phone}</option>)}
              </select>
              {!init && f.dealer && !sources.length && <div className="mt-1 text-[11px] text-gray-400">暂无可变更的地址（已有变更单在审批中的地址不可重复发起）</div>}
            </div>
          )}
          {bt === "变更" && <div className="col-span-2 mt-1 flex items-center gap-2 border-t border-dashed pt-3 text-[13px] font-medium text-gray-800"><span className="h-3 w-[3px] rounded bg-[#9c1f1f]" />变更后地址：</div>}
          <div className="col-span-2 grid grid-cols-3 gap-2">
            <div>
              <L t="省" req />
              <select className={ipt} value={f.province} onChange={(e) => setF({ ...f, province: e.target.value, city: "", district: "" })}>
                <option value="">请选择</option>
                {Object.keys(REGIONS).map((p) => <option key={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <L t="市" req />
              <select className={ipt} value={f.city} disabled={!f.province} onChange={(e) => setF({ ...f, city: e.target.value, district: "" })}>
                <option value="">请选择</option>
                {cities.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <L t="区/县" req />
              <select className={ipt} value={f.district} disabled={!f.city} onChange={(e) => setF({ ...f, district: e.target.value })}>
                <option value="">请选择</option>
                {districts.map((d) => <option key={d}>{d}</option>)}
              </select>
            </div>
          </div>
          <div className="col-span-2">
            <L t="详细地址" req />
            <input className={ipt} value={f.detail} onChange={(e) => setF({ ...f, detail: e.target.value })} placeholder="街道、门牌号、楼栋等" />
          </div>
          <div>
            <L t="收货人" req />
            <input className={ipt} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          </div>
          <div>
            <L t="手机号" req />
            <input className={ipt} value={f.phone} maxLength={11} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, "") })} />
          </div>
          <div className="col-span-2">
            <L t="备注" />
            <textarea rows={2} maxLength={200} className={`${ipt} resize-none`} value={f.remark} onChange={(e) => setF({ ...f, remark: e.target.value })} placeholder="选填" />
          </div>
          <div className="col-span-2 text-[12px] text-gray-400">发起人：{ME.name}（业务员 · {ME.branch}）　提交后进入「区域经理审批 → 物流部审批」流程</div>
          {err && <div className="col-span-2 text-[12px] text-rose-500">{err}</div>}
        </div>
        <div className="flex justify-end gap-3 border-t px-5 py-3">
          <button onClick={onClose} className="rounded border border-gray-300 px-5 py-1.5 text-[12px] hover:bg-gray-50">取消</button>
          <button onClick={submit} className="rounded bg-[#9c1f1f] px-5 py-1.5 text-[12px] text-white hover:bg-[#811919]">提交审批</button>
        </div>
      </div>
    </div>
  );
}

export function DealerAddressView() {
  return <AnnPage.Provider value="经销商地址管理"><DealerAddressPage /></AnnPage.Provider>;
}
function DealerAddressPage() {
  const list = useAddrList();
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [q, setQ] = useState<Record<string, string>>({});
  const [modal, setModal] = useState<{ open: boolean; init?: Addr }>({ open: false });
  const [logId, setLogId] = useState("");
  const [opId, setOpId] = useState("");
  const [toast, setToast] = useState("");

  const rows = list.filter((a) =>
    match(q, {
      formCode: code(a),
      dealer: a.dealer ?? DEALER_ACCOUNT,
      name: a.name,
      phone: a.phone,
      detail: a.detail,
      initiator: a.initiator ?? a.dealer ?? DEALER_ACCOUNT,
      status: a.status,
      province: a.province,
    })
  );
  const HEAD = ["表单编码", "单据类型", "原地址单号", "经销商", "收货人", "手机号", "省", "市", "区", "详细地址", "备注", "审批状态", "发起人", "发起人分公司", "提交时间"];
  const doExport = () => exportCsv("经销商地址管理", HEAD, rows.map((a) => [code(a), a.dealer ?? DEALER_ACCOUNT, a.name, a.phone, a.province, a.city, a.district, a.detail, a.remark || "", a.status, a.initiator ?? a.dealer ?? DEALER_ACCOUNT, a.branch ?? "河北分公司", a.createdAt]));
  const logAddr = list.find((a) => a.id === logId);

  const submit = (v: FormVal) => {
    const t = now();
    const logs = [submitLog(ME.name, t, !!modal.init, "业务员"), PENDING("区域经理审批", "刘志远", "区域经理")];
    const base = { ...v, remark: v.remark || undefined, initiator: ME.name, initiatorRole: "业务员" as const, branch: ME.branch, status: "审批中" as const, reason: undefined, createdAt: t };
    if (modal.init) {
      const id = modal.init.id;
      addrStore.set(list.map((a) => (a.id === id ? { ...a, ...base, logs: [...a.logs, ...logs] } : a)));
      opLogStore.add({ addrId: id, action: "修改", operator: ME.name, role: "业务员", dealer: modal.init.dealer ?? DEALER_ACCOUNT, time: t, prevStatus: modal.init.status, changes: diffAddr(modal.init, base) });
    } else {
      const id = String(Date.now());
      const src = v.srcId ? list.find((a) => a.id === v.srcId) : undefined;
      addrStore.set([{ ...base, billType: v.billType ?? "新增", id, logs }, ...list]);
      opLogStore.add({ addrId: id, action: src ? "修改" : "新增", operator: ME.name, role: "业务员", dealer: base.dealer ?? DEALER_ACCOUNT, time: t, prevStatus: src?.status, changes: diffAddr(src, base) });
    }
    setModal({ open: false });
    setToast("已提交审批");
    setTimeout(() => setToast(""), 1800);
  };

  const td = "border-r px-3 py-2 whitespace-nowrap";

  return (
    <main className="flex-1 overflow-auto p-4">
      <FilterBar
        fields={[
          { key: "formCode", label: "表单编码" },
          { key: "dealer", label: "经销商名称" },
          { key: "name", label: "收货人" },
          { key: "phone", label: "手机号" },
          { key: "detail", label: "详细地址" },
          { key: "initiator", label: "发起人" },
          { key: "province", label: "省", options: Object.keys(REGIONS) },
          { key: "status", label: "审批状态", options: ["审批中", "已驳回", "审批通过"] },
        ]}
        value={draft}
        onChange={setDraft}
        onSearch={() => setQ(draft)}
        onReset={() => { setDraft({}); setQ({}); }}
      />

      <div className="rounded bg-white">
        <div className="flex items-center gap-2 px-4 py-3">
          <AddButton onClick={() => setModal({ open: true })} />
          <ExportButton onClick={doExport} />
        </div>
        <div className="overflow-auto">
          <table className="w-full min-w-[1700px] border-collapse text-[12px]">
            <thead>
              <tr className="bg-[#fafafa] text-left text-gray-600">
                {["序号", "表单编码", "单据类型", "原地址单号", "经销商", "收货人", "手机号", "省", "市", "区", "详细地址", "备注", "审批状态", "发起人", "发起人分公司", "提交时间", "操作"].map((h) => (
                  <th key={h} className="whitespace-nowrap border-b border-r px-3 py-2 font-medium"><A>{h}</A></th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((a, i) => (
                <tr key={a.id} className="border-b hover:bg-[#fef9f9]">
                  <td className={`${td} text-center`}>{i + 1}</td>
                  <td className={`${td} text-[#9c1f1f]`}>{code(a)}</td>
                  <td className={td}><span className={`rounded px-1.5 py-0.5 text-[11px] ${a.billType === "变更" ? "bg-amber-50 text-amber-600" : "bg-sky-50 text-sky-600"}`}>{a.billType ?? "新增"}</span></td>
                  <td className={td}>{(() => { const o = a.srcId && list.find((x) => x.id === a.srcId); return o ? code(o) : "—"; })()}</td>
                  <td className={td}>{a.dealer ?? DEALER_ACCOUNT}</td>
                  <td className={td}>{a.name}</td>
                  <td className={td}>{a.phone}</td>
                  <td className={td}>{a.province}</td>
                  <td className={td}>{a.city}</td>
                  <td className={td}>{a.district}</td>
                  <td className={`${td} max-w-[240px] truncate`} title={a.detail}>{a.detail}</td>
                  <td className={`${td} max-w-[160px] truncate text-gray-500`} title={a.remark}>{a.remark || "—"}</td>
                  <td className={td}><span className={`rounded-full border px-2 py-0.5 text-[11px] ${STATUS_STYLE[a.status]}`}>{a.status}</span>{a.replacedBy && <span className="ml-1 rounded border border-gray-200 bg-gray-50 px-1.5 py-0.5 text-[11px] text-gray-400">已变更</span>}</td>
                  <td className={td}>{a.initiator ?? a.dealer ?? DEALER_ACCOUNT}<span className={`ml-1 rounded px-1 text-[10px] ${a.initiatorRole === "业务员" ? "bg-sky-50 text-sky-600" : "bg-orange-50 text-orange-600"}`}>{a.initiatorRole === "业务员" ? "业务员" : "经销商小程序"}</span></td>
                  <td className={td}>{a.branch ?? "河北分公司"}</td>
                  <td className={td}>{a.createdAt}</td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      <button onClick={() => setLogId(a.id)} className="flex items-center gap-1 text-gray-600 hover:text-[#9c1f1f]"><GitCommitVertical size={12} />流程日志</button>
                      <button onClick={() => setOpId(a.id)} className="flex items-center gap-1 text-gray-600 hover:text-[#9c1f1f]"><History size={12} />操作日志</button>
                      {canEdit(a) ? (
                        <button onClick={() => setModal({ open: true, init: a })} className="flex items-center gap-1 text-[#9c1f1f] hover:underline"><Pencil size={12} />编辑</button>
                      ) : (
                        <span className="flex items-center gap-1 text-gray-300" title="审批中的地址不可编辑"><Pencil size={12} />编辑</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={17} className="py-12 text-center text-gray-400">暂无数据</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-2.5 text-right text-[12px] text-gray-500">共 {rows.length} 条</div>
      </div>

      {modal.open && <SubAnn name="新增/编辑地址"><EditModal key={modal.init?.id || "new"} init={modal.init} onClose={() => setModal({ open: false })} onSubmit={submit} /></SubAnn>}

      {opId && list.find((a) => a.id === opId) && <AddrOpLogDrawer a={list.find((a) => a.id === opId)!} onClose={() => setOpId("")} />}
      {logAddr && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={() => setLogId("")}>
          <div className="flex h-full w-[440px] max-w-[95vw] flex-col bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b px-5 py-3">
              <div className="text-[15px] font-medium text-gray-800">流程日志 · {code(logAddr)}</div>
              <button onClick={() => setLogId("")} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
            </div>
            <div className="flex-1 overflow-auto px-5 py-4">
              <div className="mb-4 rounded bg-gray-50 px-3 py-2 text-[12px] text-gray-600">
                <div className="flex items-center gap-1"><Eye size={12} />{logAddr.dealer ?? DEALER_ACCOUNT}</div>
                <div className="mt-1 text-gray-800">{logAddr.province}{logAddr.city}{logAddr.district} {logAddr.detail}</div>
              </div>
              <FlowTimeline logs={logAddr.logs} />
            </div>
          </div>
        </div>
      )}

      {toast && <div className="fixed left-1/2 top-20 z-[60] -translate-x-1/2 rounded bg-black/75 px-4 py-2 text-[13px] text-white">{toast}</div>}
    </main>
  );
}
