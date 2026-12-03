import React, { useState } from "react";
import { ChevronLeft, ChevronRight, ClipboardList, History, Plus, Search, Trash2, UserRound } from "lucide-react";
import { A, AnnTag, SubAnn } from "./WebFilterBar";
import { distOrderMaster as master, distOrderStore, money, useDistOrders, type Order } from "./DistributorOrderView";
import { nowStr } from "./LogReport";

type Draft = Pick<Order, "address" | "contact" | "phone" | "remark" | "images" | "attachment" | "lines" | "channel"> &
  Partial<Pick<Order, "dealer" | "distributor">>;
const blank = (): Draft => ({ channel: "", address: "", contact: "", phone: "", remark: "", images: [], attachment: "", lines: [] });
const drafts = new Map<string, { actor: string; orderedAt: string; data: Draft }>();
const sampleBuyer = master.buyers[0];
drafts.set("DSDD2026120300000122", { actor: "王海涛", orderedAt: "2026-12-03 09:20:15", data: {
  ...blank(), channel: "流通", distributor: master.distributors[0], dealer: sampleBuyer,
  address: master.fullAddr(sampleBuyer), contact: sampleBuyer.owner, phone: sampleBuyer.phone,
  lines: [master.line("352010410091071", 6), master.line("352010410091072", 12)],
  remark: "周末陈列补货，分两款配送。", images: ["陈列确认.jpg"], attachment: "补货清单.pdf",
} });
const total = (d: Draft) => d.lines.reduce((n, l) => n + l.price * l.qty, 0);
function nextOrderCode(time: string) {
  const prefix = `DSDD${time.slice(0,10).replaceAll("-","")}`;
  const used = new Set([...drafts.keys(), ...distOrderStore.get().map(x => x.code)]);
  let seq = 1;
  while (used.has(prefix + String(seq).padStart(8,"0"))) seq++;
  return prefix + String(seq).padStart(8,"0");
}
const orderTime = (o: Order) => o.orderedAt ?? o.logs.find(l => l.action === "提交")?.time ?? o.date;
const button = "rounded-lg bg-[#0a6cff] px-4 py-2.5 font-medium text-white";
const ctl = "min-w-0 w-full bg-transparent py-1 text-right text-gray-900 outline-none";
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="mb-3 bg-white px-4 pb-2"><h3 className="flex items-center gap-2 border-b border-gray-100 py-3 text-[15px] font-semibold"><i className="h-4 w-[3px] rounded bg-[#0a6cff]" /><A>{title}</A></h3>{children}</section>;
}
function Field({ name, children, req }: { name: string; children?: React.ReactNode; req?: boolean }) {
  return <div className="flex items-start justify-between gap-3 border-b border-gray-100 py-2.5 last:border-0"><span className="shrink-0 text-gray-500">{req && <i className="mr-0.5 text-red-500">*</i>}<A>{name}</A></span><div className="min-w-0 flex-1 break-words text-right">{children || "—"}</div></div>;
}
type Picker = "渠道分销商" | "购货经销商" | "商品";
export function VisitDistOrders({ actor, onExit }: { actor: string; onExit: () => void }) {
  const orders = useDistOrders().filter(o => o.logs.some(l => l.action === "提交" && l.user === actor));
  const [page, go] = useState<"list" | "edit" | "view" | "log">("list");
  const [id, setId] = useState("");
  const [d, setD] = useState<Draft>(blank);
  const [pick, setPick] = useState<Picker>();
  const [query, search] = useState("");
  const [err, error] = useState("");
  const [filter, setFilter] = useState("全部");
  const [keyword, setKeyword] = useState("");
  const [discard, setDiscard] = useState(false);
  const [dirty, setDirty] = useState(false);
  const o = page === "view" || page === "log" ? orders.find(x => x.code === id) : undefined;
  const form = o ?? d;
  const editing = page === "edit";
  const patch = (v: Partial<Draft>) => { setD(x => ({ ...x, ...v })); error(""); setDirty(true); };
  const edit = (key?: string) => { setId(key ?? ""); setD(key ? drafts.get(key)!.data : blank()); setDirty(false); error(""); go("edit"); };
  const openPick = (p: Picker) => { search(""); setPick(p); };
  const save = () => {
    const orderedAt = drafts.get(id)?.orderedAt ?? nowStr();
    drafts.set(id || nextOrderCode(orderedAt), { actor, orderedAt, data: d });
    setFilter("暂存"); setKeyword(""); go("list");
  };
  const submit = () => {
    const { dealer, distributor } = d;
    if (!distributor || !d.channel || !dealer || !d.address.trim() || !d.lines.length || !d.images.length) return error("请补齐购货经销商、渠道分销商、渠道、收货地址、商品与图片");
    if (d.lines.some(l => !Number.isSafeInteger(l.qty) || l.qty < 1 || l.qty > l.stock)) return error("商品数量须为正整数，且不能超过库存");
    const t = nowStr(), day = t.slice(0, 10).replaceAll("-", ""), suffix = String(Date.now()).slice(-8);
    const orderedAt = drafts.get(id)?.orderedAt ?? t;
    const order: Order = { ...d, dealer, distributor, subject: master.subjectOf(dealer), code: id || nextOrderCode(t), orderedAt, flowCode: `LC${day}${suffix.slice(-6)}`, date: orderedAt.slice(0, 10), budgetLog: "否", status: "待审批", approval: "审批中", node: "渠道分销商审批", logs: [{ node: "提交", action: "提交", user: actor, time: t }, { node: "渠道分销商审批", action: "待审批", user: distributor.owner, time: "" }] };
    distOrderStore.set([order, ...distOrderStore.get()]); drafts.delete(id); setFilter("全部"); setKeyword(""); setId(order.code); go("view");
  };
  const back = () => { if (pick) setPick(undefined); else if (page === "list") onExit(); else if (editing && dirty) setDiscard(true); else go("list"); };
  const field = (name: string, key: "address" | "contact" | "phone" | "remark", req = false) => <Field name={name} req={req}>{editing ? <input aria-label={name} className={ctl} value={d[key]} placeholder="请输入" onChange={e => patch({ [key]: e.target.value })} /> : form[key]}</Field>;
  const choose = (kind: Picker, value?: string) => editing ? <button className="inline-flex items-center gap-1 text-[#0a6cff]" onClick={() => openPick(kind)} aria-label={`选择${kind}`}>{value || "请选择"}<ChevronRight size={14} /></button> : value;
  const rows = pick === "渠道分销商" ? master.distributors : pick === "购货经销商" ? master.buyers : master.products;
  const select = (code: string) => {
    if (pick === "渠道分销商") patch({ distributor: master.distributors.find(x => x.code === code) });
    else if (pick === "购货经销商") { const dealer = master.buyers.find(x => x.code === code)!; patch({ dealer, address: master.fullAddr(dealer), contact: dealer.owner, phone: dealer.phone }); }
    else if (!d.lines.some(l => l.code === code)) patch({ lines: [...d.lines, master.line(code, 1)] });
    setPick(undefined);
  };
  const ownDrafts = [...drafts].filter(([, x]) => x.actor === actor).reverse();
  const needle = keyword.trim().toLowerCase();
  const cards = [
    ...ownDrafts.map(([code,x]) => ({code, data:x.data, shipper:undefined, time:x.orderedAt, status:"暂存", open:() => edit(code)})),
    ...orders.map(x => ({code:x.code, data:x, shipper:x.shipper, time:orderTime(x), status:x.status, open:() => {setId(x.code); go("view");}})),
  ].filter(({status, code, data}) => {
    if (filter !== "全部" && filter !== status) return false;
    if (!needle) return true;
    const matches = (value?: string) => value?.toLowerCase().includes(needle);
    return [code, data.dealer?.name, data.dealer?.code, data.distributor?.name,
      data.distributor?.code, data.remark].some(matches)
      || data.lines.some(line => matches(line.name) || matches(line.code));
  })
   .sort((a,b) => b.time.localeCompare(a.time));
  const title = pick ? `选择${pick}` : page === "list" ? "分销订单" : page === "log" ? "流程日志" : editing ? id ? "编辑分销订单" : "新增分销订单" : "分销订单详情";
  return <SubAnn name="分销下单"><div className="relative flex min-h-0 flex-1 flex-col bg-[#f2f3f5] text-[13px] text-gray-900">
    <header className="relative shrink-0 bg-[#0a6cff] py-2.5 text-center text-[17px] font-semibold text-white"><button aria-label="返回" className="absolute left-2 p-0.5" onClick={back}><ChevronLeft size={23}/></button>{title}</header>
    {pick ? <><label className="m-3 flex items-center gap-2 rounded-lg bg-white px-3 py-2"><Search size={15}/><input autoFocus aria-label="搜索" placeholder="搜索名称或编码" value={query} onChange={e => search(e.target.value)} /></label><div className="min-h-0 overflow-auto bg-white">{rows.filter(r => `${r.code}${r.name}`.toLowerCase().includes(query.trim().toLowerCase())).map(r => <button key={r.code} disabled={pick === "商品" && d.lines.some(l => l.code === r.code)} onClick={() => select(r.code)} className="block w-full border-b border-gray-100 px-4 py-3 text-left disabled:opacity-40">{r.name}<small className="block text-gray-500">{r.code}</small></button>)}{!rows.some(r => `${r.code}${r.name}`.toLowerCase().includes(query.trim().toLowerCase())) && <p className="p-8 text-center text-gray-500">暂无匹配结果</p>}</div></> :
    page === "list" ? <><div className="flex items-center gap-3 bg-white px-3 py-2">
        <select aria-label="订单状态" className="h-9 bg-transparent" value={filter} onChange={e => setFilter(e.target.value)}>{["全部","暂存","待审批","待发货","已发货","已完成","已关闭"].map(v => <option key={v}>{v}</option>)}</select>
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded bg-gray-50 px-2 text-gray-500"><Search size={15}/><input type="search" aria-label="查询分销订单" placeholder="搜经销商、产品或订单编码" className="h-9 w-0 flex-1 bg-transparent" value={keyword} onChange={e=>setKeyword(e.target.value)}/></label></div>
      <div className="flex-1 overflow-auto p-3">{cards.map(r => <article key={r.code} className="mb-2 rounded-lg bg-white px-3.5 py-3">
        <div className="flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="break-words text-[15px] font-semibold">{r.data.dealer?.name || "未选择购货经销商"}</h3><span className="text-xs text-gray-500"><A>购货经销商</A>{r.data.dealer && <> · {r.data.dealer.code}</>}</span></div><span className="shrink-0 rounded border border-blue-100 px-2 text-xs leading-5 text-blue-700">{r.status}<AnnTag name="订单状态"/></span></div>
        <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-1 text-[13px] leading-5">
          <dt className="text-gray-500"><A>渠道分销商</A></dt><dd className="break-words">{r.data.distributor?.name || "尚未选择"}{r.data.distributor && <small className="block text-gray-500">{r.data.distributor.code}<AnnTag name="渠道分销商编码"/></small>}</dd>
          <dt className="text-gray-500"><A>实际发货经销商</A></dt><dd className="min-w-0 break-words">{r.shipper ? <>{r.shipper.name}<small className="block text-gray-500">{r.shipper.code}<AnnTag name="实际发货经销商编码"/></small></> : "尚未指定"}</dd>
          {([["渠道",r.data.channel],["订单编码",r.code],["下单时间",r.time],["备注",r.data.remark]] as const).map(([k,v])=><React.Fragment key={k}><dt className="text-gray-500"><A>{k}</A></dt><dd className="break-words tabular-nums">{v || "—"}</dd></React.Fragment>)}
        </dl><div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-2"><span><A>订单金额</A>　¥{money(total(r.data))}</span><div className="ml-auto flex gap-2">
          {r.status !== "暂存" && <button onClick={() => {setId(r.code); go("log");}} className="inline-flex items-center gap-1 rounded border border-blue-200 px-2 py-1 text-blue-700"><History size={14}/>流程日志</button>}
          <button onClick={r.open} className="rounded border border-blue-200 px-3 py-1 text-blue-700">{r.status === "暂存" ? "编辑" : "查看"}</button></div></div>
      </article>)}
      {!cards.length && <div className="flex flex-col items-center gap-3 py-24 text-gray-400"><ClipboardList size={34}/><p>暂无匹配的分销订单</p></div>}</div>
      <footer className="bg-white p-3"><button className={`${button} flex w-full items-center justify-center gap-1`} onClick={() => edit()}><Plus size={16}/>新增分销订单</button></footer></> :
    page === "log" ? <div className="min-h-0 flex-1 overflow-auto bg-white px-4 py-5">
      {o?.logs.length ? <ol aria-label="订单流程记录">{[...o.logs].reverse().map((l,i) =>
        <li key={i} className="relative flex gap-3 pb-5 last:pb-0">
          {i < o.logs.length-1 && <span aria-hidden className="absolute bottom-0 left-[11px] top-5 w-px bg-blue-200"/>}
          <span className="relative grid h-6 w-6 shrink-0 place-items-center rounded-full bg-blue-50 text-blue-600"><UserRound size={15}/></span>
          <div className="min-w-0 flex-1 break-words"><b>{l.node}</b><span className="ml-2 text-blue-700">{l.action === "提交" ? "发起流程" : l.action === "待审批" ? "待处理" : l.action}</span>
            <p className="mt-1">{l.action === "提交" ? "发起人" : "审批人"}：{l.user}</p>
            {l.time && <time className="text-xs text-gray-500">{l.time}</time>}
            {l.action === "待审批" && <p className="text-xs text-blue-700">当前待办节点</p>}
            {l.remark && <p className="mt-1 text-gray-600">{l.remark}</p>}
          </div>
        </li>)}</ol> : <p className="text-center text-gray-500">暂无流程记录</p>}
    </div> :
    <><div key={`${page}-${id}`} className="min-h-0 flex-1 overflow-auto pt-3">
      <Section title="购货经销商信息"><Field name="购货经销商名称" req>{choose("购货经销商", form.dealer?.name)}</Field><Field name="购货经销商编码">{form.dealer?.code}</Field><Field name="所属公司主体">{o?.subject ?? (form.dealer && master.subjectOf(form.dealer))}</Field><Field name="所属分公司">{form.dealer?.branch}</Field>{field("收货地址","address",true)}{field("姓名","contact")}{field("电话","phone")}</Section>
      <Section title="渠道分销商信息"><Field name="渠道分销商名称" req>{choose("渠道分销商", form.distributor?.name)}</Field><Field name="渠道分销商编码">{form.distributor?.code}</Field><Field name="渠道" req>{editing ? <select aria-label="渠道" className={ctl} value={d.channel} onChange={e => patch({channel:e.target.value})}><option value="">请选择</option>{master.channels.map(c => <option key={c}>{c}</option>)}</select> : form.channel}</Field></Section>
      {page === "view" && o && <Section title="发货信息"><Field name="实际发货经销商">{o.shipper?.name ?? "尚未指定"}</Field>{o.shipper && <Field name="实际发货经销商编码">{o.shipper.code}</Field>}</Section>}
      <section aria-label="商品信息" className="mx-2 mb-3 rounded-lg border border-gray-200 bg-white px-3">
        <div className="flex min-h-10 items-center justify-between border-b border-gray-100">
          <h3 className="text-[15px] font-semibold"><A>商品信息</A></h3>
          {editing && <button aria-label="添加商品" className="flex items-center gap-1 py-2 text-[#0a6cff]" onClick={() => openPick("商品")}><Plus size={16}/>选择</button>}
        </div>
        <ol className="divide-y divide-gray-200">
          {form.lines.map((l,i) => <li key={l.code} className="py-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="break-words text-[14px] font-medium"><span className="mr-1.5 text-xs text-gray-500">{i+1}.<AnnTag name="行号"/></span>{l.name}<AnnTag name="商品名称"/></div>
                <span className="inline-block rounded-sm bg-amber-50 px-1 text-xs tabular-nums text-amber-800">{l.code}<AnnTag name="商品编码"/></span>
              </div>
              {editing && <button aria-label={`删除${l.name}`} title="删除商品" className="shrink-0 p-1.5 text-gray-500" onClick={() => patch({lines:d.lines.filter(x=>x.code!==l.code)})}><Trash2 size={15}/></button>}
            </div>
            <div className="mt-1 grid grid-cols-2 items-center gap-x-2 gap-y-1 text-xs leading-5 text-gray-700">
              <span><A>单价</A>：¥{money(l.price)}</span><span className="break-words"><A>规格</A>：{l.spec}</span>
              <span><A>数量</A>：{editing ? <input aria-label="数量" type="number" min={1} max={l.stock} value={l.qty || ""} className="h-6 w-14 rounded border border-gray-300 px-1 text-center" onChange={e => patch({lines:d.lines.map(x=>x.code===l.code ? {...x,qty:Number(e.target.value)}:x)})}/> : l.qty} 瓶</span><span><A>库存</A>：{l.stock} 瓶</span>
              <span className="col-span-2 text-right font-medium text-gray-900"><A>总价</A>：¥{money(l.qty*l.price)}</span>
            </div>
          </li>)}
        </ol>
        {!form.lines.length && <p className="py-3 text-xs text-gray-500">暂无商品</p>}
        <div className="flex justify-between border-t border-gray-100 py-2"><A>订单金额</A><b>¥{money(total(form))}</b></div>
      </section>
      <Section title="随单资料">{field("备注","remark")}<Field name="图片" req>{form.images.map(n=><div key={n}>{n} {editing && <button aria-label={`移除${n}`} onClick={()=>patch({images:d.images.filter(x=>x!==n)})}>×</button>}</div>)}{editing ? <label className="cursor-pointer text-blue-600">添加图片<input className="sr-only" type="file" accept="image/*" multiple onChange={e=>{const files=Array.from(e.target.files??[]); if(files.some(f=>!f.type.startsWith("image/"))) return error("请选择图片文件"); patch({images:[...new Set([...d.images,...files.map(f=>f.name)])]});e.target.value="";}}/></label> : !form.images.length && "—"}</Field>
      <Field name="附件">{form.attachment || (!editing && "—")}{editing && <><label className="ml-2 cursor-pointer text-blue-600">{d.attachment?"更换附件":"添加附件"}<input className="sr-only" type="file" accept=".doc,.docx,.pdf" onChange={e=>{const f=e.target.files?.[0];e.target.value="";if(f && /\.(pdf|docx?)$/i.test(f.name) && f.size<=100*1024*1024) patch({attachment:f.name});else if(f) error("附件须为 PDF 或 Word，且不超过 100 MB");}}/></label>{d.attachment && <button aria-label="移除附件" className="ml-2" onClick={()=>patch({attachment:""})}>×</button>}</>}</Field></Section>
    </div>{editing && <footer className="shrink-0 border-t border-gray-100 bg-white p-3">{err && <p role="alert" className="mb-2 text-red-600">{err}</p>}<div className="flex items-center gap-2"><b className="flex-1">¥{money(total(d))}</b><button className="rounded-lg border px-3 py-2" onClick={save}>暂存</button><button className={button} onClick={submit}>提交订单</button></div></footer>}</>}
    {discard && <div className="absolute inset-0 z-10 grid place-items-center bg-black/40 p-5"><div role="dialog" className="rounded-lg bg-white p-5"><b>放弃未保存的修改？</b><div className="mt-4 flex gap-4"><button onClick={()=>setDiscard(false)}>继续编辑</button><button className="text-blue-600" onClick={()=>{setDiscard(false); go("list");}}>放弃修改</button></div></div></div>}
  </div></SubAnn>;
}
