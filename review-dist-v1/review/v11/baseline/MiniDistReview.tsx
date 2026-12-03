import { useState } from "react";
import { ChevronLeft, ChevronRight, Search, ClipboardCheck } from "lucide-react";
import { DEALER_POOL, type Dealer } from "./ChannelDistributorView";
import { distOrderStore, money, stepApproval, useDistOrders, type Order } from "./DistributorOrderView";
import { A, SubAnn } from "./WebFilterBar";

const channel = "渠道分销商确认", shipping = "实际发货经销商确认";
const pending = (o: Order, code: string) => o.status === "待经销商确认" &&
  ((o.node === channel && o.distributor.code === code) || (o.node === shipping && o.shipper?.code === code));
const handled = (o: Order, account: Dealer) => o.logs.some(l => {
  if (l.action === "待审批" || (l.node !== channel && l.node !== shipping)) return false;
  if (l.dealerCode) return l.dealerCode === account.code;
  const party = l.node === channel ? o.distributor : o.shipper;
  return party?.code === account.code && l.user === party.owner;
});
const amount = (o: Order) => money(o.lines.reduce((s,l) => s+l.price*l.qty,0));
const party = (d?: Dealer) => d ? `${d.name}（${d.code}）` : "尚未指定";
function Row({label,value}: {label:string; value:string}) {
  return <div className="flex justify-between gap-3 py-1.5"><span className="shrink-0 text-neutral-500"><A>{label}</A></span><span className="min-w-0 break-words text-right">{value || "—"}</span></div>;
}
export function MiniDistReview({onExit}: {onExit:()=>void}) {
  const list = useDistOrders();
  const [accountCode, setAccount] = useState("XFJ00006702");
  const account = DEALER_POOL.find(d=>d.code===accountCode)!;
  const [history, setHistory] = useState(false);
  const [code, setCode] = useState("");
  const [query, setQuery] = useState("");
  const [shipCode, setShip] = useState("");
  const [picker, setPicker] = useState(false);
  const [shipQuery, setShipQuery] = useState("");
  const [opinion, setOpinion] = useState("");
  const [notice, setNotice] = useState("");
  const order = list.find(o=>o.code===code && (pending(o,accountCode) || handled(o,account)));
  const active = !!order && !history && pending(order,accountCode);
  const selfNode = order?.node === channel;
  const shipper = DEALER_POOL.find(d=>d.code===shipCode);
  const visible = list.filter(o=>history ? handled(o,account) : pending(o,accountCode)).filter(o=>
    [o.code,o.dealer.name,o.dealer.code,o.distributor.name,o.distributor.code,o.shipper?.name,o.shipper?.code,...o.lines.flatMap(l=>[l.name,l.code])].some(v=>v?.toLowerCase().includes(query.trim().toLowerCase())));
  function open(o:Order) {
    setCode(o.code); setShip(""); setOpinion(""); setNotice("");
  }
  function act(pass:boolean) {
    const current = distOrderStore.get().find(o=>o.code===code);
    if (!current || !active || order?.node!==current.node || !pending(current,accountCode)) return setNotice("待办已变更，请返回列表");
    if (!pass && !opinion.trim()) return setNotice(selfNode ? "请填写驳回原因" : "请填写退回原因");
    if (pass && selfNode && !shipper) return setNotice("请选择实际发货经销商");
    const {next,tip} = stepApproval(current,pass,opinion.trim(),shipper);
    distOrderStore.set(distOrderStore.get().map(o=>o.code===code ? next : o));
    setCode("");setHistory(true);setNotice(tip);setQuery("");
  }
  const back = () => { if (picker) setPicker(false); else if (code) {setCode("");setNotice("");} else onExit(); };
  const options = DEALER_POOL.filter(d=>`${d.name} ${d.code}`.toLowerCase().includes(shipQuery.trim().toLowerCase()));
  return <SubAnn name="分销订单审核"><div className="flex min-h-0 flex-1 flex-col bg-[#f5f5f7] text-[13px] text-neutral-900">
    <header className="relative shrink-0 bg-[#e8423b] py-2.5 text-center text-[16px] font-semibold text-white"><button aria-label="返回" onClick={back} className="absolute left-2 p-1"><ChevronLeft size={20}/></button>{picker?"选择实际发货经销商":order?(active?"审核订单":"审核详情"):"分销订单审核"}</header>
    {picker ? <><input autoFocus aria-label="搜索发货经销商" className="m-3 rounded bg-white p-2" placeholder="搜索名称或编码" value={shipQuery} onChange={e=>setShipQuery(e.target.value)}/><div className="flex-1 overflow-auto bg-white">{options.map(d=><button key={d.code} onClick={()=>{setShip(d.code);setNotice("");setPicker(false);}} className="block w-full border-b border-neutral-100 px-4 py-3 text-left">{d.name}<small className="block text-neutral-500">{d.code}</small></button>)}{!options.length && <p className="p-6 text-center">暂无匹配的经销商</p>}</div></> :
    !order ? <><div className="bg-white px-3 pt-3"><label className="flex items-center gap-2 text-xs text-neutral-500">演示账户<select aria-label="演示账户" className="min-w-0 flex-1 rounded border p-1.5 text-neutral-900" value={accountCode} onChange={e=>{setAccount(e.target.value);setNotice("");setHistory(false);setQuery("");setCode("");}}>{DEALER_POOL.map(d=><option key={d.code} value={d.code}>{d.name}</option>)}</select></label>
      <label className="mt-2 flex items-center gap-2 rounded bg-neutral-100 px-2"><Search size={15}/><input aria-label="查询审核订单" placeholder="搜经销商、产品或订单编码" value={query} onChange={e=>setQuery(e.target.value)} className="h-9 min-w-0 flex-1 bg-transparent"/></label>
      <div className="flex">{[false,true].map(h=><button className={`flex-1 border-b-2 py-2.5 ${h===history?"border-[#e8423b] text-[#cf342e]":"border-transparent"}`} key={String(h)} onClick={()=>{setHistory(h);setNotice("");}}>{h?"已处理":"待我审核"}</button>)}</div></div>
      {notice && <p role="status" className="bg-green-50 px-3 py-2 text-green-800">{notice}</p>}
      <div className="flex-1 overflow-auto p-3">{visible.map(o=><article key={o.code} className="mb-2 rounded-lg bg-white p-3"><div className="flex items-start justify-between gap-2"><b>{o.dealer.name}</b><small className="shrink-0 text-[#c63d35]">{o.node ?? o.approval}</small></div><small className="text-neutral-500">购货经销商 · {o.code}</small><Row label="渠道分销商" value={o.distributor.name}/><Row label="实际发货经销商" value={o.shipper?.name ?? "尚未指定"}/><div className="flex items-center justify-between border-t border-neutral-100 pt-2"><b>¥{amount(o)}</b><button onClick={()=>open(o)} className="rounded border border-red-200 px-3 py-1 text-[#c63d35]">{history?"查看":"去审核"}</button></div></article>)}{!visible.length && <div className="grid justify-items-center gap-3 py-16 text-neutral-400"><ClipboardCheck size={28}/>{query?"暂无匹配订单":history?"暂无已处理订单":"暂无待审核订单"}</div>}</div></> :
    <><div className="min-h-0 flex-1 space-y-2 overflow-auto">
      <section className="bg-white p-3"><small className="text-neutral-500">购货经销商</small><h3 className="text-[16px] font-semibold">{order.dealer.name}</h3><small>{order.dealer.code}</small><Row label="订单编码" value={order.code}/><Row label="当前节点" value={order.node ?? order.approval}/><Row label="渠道分销商" value={party(order.distributor)}/><Row label="渠道" value={order.channel}/><Row label="实际发货经销商" value={party(order.shipper)}/><Row label="收货地址" value={order.address}/><Row label="联系人" value={`${order.contact} ${order.phone}`}/></section>
      <section className="bg-white p-3"><b><A>商品信息</A></b>{order.lines.map(l=><div key={l.code} className="border-b border-neutral-100 py-2"><b>{l.name}</b><small className="block text-neutral-500">{l.code} · {l.spec}</small><div className="flex justify-between"><span>¥{money(l.price)} × {l.qty} 瓶</span><span>¥{money(l.price*l.qty)}</span></div></div>)}<Row label="订单金额" value={`¥${amount(order)}`}/><Row label="备注" value={order.remark}/><Row label="图片" value={order.images.join("、")}/><Row label="附件" value={order.attachment}/></section>
      {active && <section className="bg-white p-3"><b>{order.node}</b>{selfNode && <>
        <button onClick={()=>{setShipQuery("");setPicker(true);}} aria-label={`实际发货经销商（必填）：${shipper?.name ?? "请选择"}`} className="my-2 flex w-full items-center justify-between gap-2 rounded border p-2 text-left">
          <span><small className="block text-neutral-500"><span className="text-red-600">* </span>实际发货经销商</small>{shipper?.name ?? <span className="text-neutral-500">请选择</span>}</span><ChevronRight size={16}/>
        </button>
        {shipper && <small className="text-neutral-500">下一节点：{shipCode===accountCode?"厂家业务员审核":"实际发货经销商确认"}</small>}
      </>}<label className="mt-2 block"><A>审核意见</A><textarea maxLength={200} aria-label="审核意见" placeholder={selfNode?"驳回时必填":"退回时必填"} className="mt-1 w-full rounded border p-2" value={opinion} onChange={e=>{setOpinion(e.target.value);setNotice("");}}/></label></section>}
      <section className="bg-white p-3"><b><A>流程日志</A></b><ol>{[...order.logs].reverse().map((l,i)=><li key={i} className="mt-2 border-l-2 border-red-100 pl-2"><div>{l.node} · {l.action}</div><small className="text-neutral-500">{l.user} {l.time}</small>{l.remark && <p>{l.remark}</p>}</li>)}</ol></section></div>
      {active && <footer className="border-t border-neutral-100 bg-white p-3">{notice && <p role="alert" className="mb-2 text-red-700">{notice}</p>}<div className="flex gap-2"><button className="flex-1 rounded border border-red-200 py-2.5 text-[#c63d35]" onClick={()=>act(false)}>{selfNode?"驳回":"退回重选"}</button><button className="flex-1 rounded bg-[#d53c35] py-2.5 text-white" onClick={()=>act(true)}>{selfNode?"审核通过":"同意发货"}</button></div></footer>}</>}
  </div></SubAnn>;
}
