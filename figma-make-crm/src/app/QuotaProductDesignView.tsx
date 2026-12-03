import React, { useState } from "react";
import { AlertTriangle, Check, Plus, Send, X } from "lucide-react";
import { A, AnnPage, ExportButton, FilterBar, SubAnn, exportCsv } from "./WebFilterBar";
import { FormDrawer, FormField, Radios, formCtl } from "./FormKit";

const th = "whitespace-nowrap border-b border-r px-3 py-2 font-medium";
const td = "whitespace-nowrap border-r px-3 py-2";
const red = "text-[#9c1f1f] hover:underline";
const btn = "flex h-8 items-center gap-1 rounded border border-gray-300 bg-white px-3 text-[12px] text-gray-800 hover:bg-gray-50";
const primary = "flex h-8 items-center gap-1 rounded bg-[#9c1f1f] px-4 text-[12px] text-white hover:bg-[#811919]";
const money = (n: number) => n.toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function DetailDrawer({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return <SubAnn name="查看明细"><div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={onClose}><div className="flex h-full w-[1200px] max-w-[92vw] flex-col bg-white shadow-xl" onClick={(e) => e.stopPropagation()}><div className="flex items-center justify-between border-b px-6 py-4"><div className="text-[17px] font-semibold text-gray-900">{title}</div><button onClick={onClose} className="text-gray-400 hover:text-gray-700"><X size={18} /></button></div><div className="flex-1 overflow-auto p-6">{children}</div><div className="flex justify-end border-t px-6 py-4"><button onClick={onClose} className="h-9 rounded border border-gray-300 px-5 text-[13px]">关闭</button></div></div></div></SubAnn>;
}
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="mb-4 rounded bg-white"><div className="border-b px-4 py-3 text-[13px] font-medium text-gray-800"><A>{title}</A></div><div className="p-4">{children}</div></div>;
}
function InfoGrid({ rows }: { rows: [string, React.ReactNode][] }) {
  return <div className="grid grid-cols-3 border-l border-t text-[12px]">{rows.map(([k, v]) => <div key={k} className="flex border-b border-r"><span className="w-28 shrink-0 bg-[#fafafa] px-3 py-2 text-gray-500"><A>{k}</A></span><span className="px-3 py-2 text-gray-800">{v}</span></div>)}</div>;
}

/* ---------------- 合同配额 ---------------- */
export function ContractQuotaDesignView() {
  const [levelsByGroup, setLevelsByGroup] = useState<Record<string, string>>({ "红西凤1952": "300" });
  const products = [
    { code: "352010410091071", name: "52度红西凤酒（公元壹玖伍贰）", spec: "500mL×4盒", qty: 300, price: 730, group: "红西凤1952", outP: 735 },
    { code: "352010410091072", name: "45度红西凤酒（1952）", spec: "500mL×4盒", qty: 0, price: 730, group: "红西凤1952", outP: 735 },
  ];
  const level = levelsByGroup[products[0].group] || "";
  const quota = Number(level || 0); const qs = [35, 25, 20, 20].map((x) => Math.round(quota * x / 100));
  return <AnnPage.Provider value="合同配额"><main className="flex-1 overflow-auto p-4">
    <div className="mb-3 rounded border border-blue-100 bg-blue-50 px-4 py-3 text-[12px] text-blue-700">配额信息已并入“可购商品”：选择配额产品后必须选择档级，配额产品组及配额外价由系统自动带出。</div>
    <Section title="基本信息"><InfoGrid rows={[["合同编号", "HT2026005538"], ["客户名称", "富平煜轩商贸有限公司"], ["合同类型", "合同"], ["签订日期", "2026-11-29"], ["合同有效期", "2026-12-01 至 2027-12-31"], ["合同状态", "待生效"]]} /></Section>
    <Section title="可购商品"><div className="overflow-auto"><table className="w-full min-w-[1550px] border-collapse text-[12px]"><thead><tr className="bg-[#fafafa] text-left text-gray-600">{["行号","商品编码","商品名称","规格","数量","商品单价","配额产品组","配额档级","配额外价","Q1目标","Q2目标","Q3目标","Q4目标"].map((h)=><th key={h} className={th}><A>{h}</A></th>)}</tr></thead><tbody>{products.map((p,i)=><tr key={p.code} className="border-b"><td className={td}>{i+1}</td><td className={`${td} font-mono`}>{p.code}</td><td className={td}>{p.name}</td><td className={td}>{p.spec}</td><td className={`${td} text-right`}>{p.qty}</td><td className={`${td} text-right`}>{money(p.price)}</td><td className={td}>{p.group}</td><td className={td}><select className="h-8 rounded border px-2" value={levelsByGroup[p.group] || ""} onChange={(e)=>setLevelsByGroup(current=>({...current,[p.group]:e.target.value}))}><option value="">请选择</option><option value="100">100箱</option><option value="200">200箱</option><option value="300">300箱</option></select></td><td className={`${td} text-right`}>{money(p.outP)}</td>{qs.map((q,j)=><td key={j} className={`${td} text-right`}>{i===0?q:"—"}</td>)}</tr>)}</tbody></table></div>
    <div className="mt-3 rounded border-l-[3px] border-[#9c1f1f] bg-gray-50 px-4 py-3 text-[12px] text-gray-700">红西凤1952年度配额 <b>{quota || 0}</b> 箱，按35% / 25% / 20% / 20%拆分：Q1 <b>{qs[0]}</b>箱、Q2 <b>{qs[1]}</b>箱、Q3 <b>{qs[2]}</b>箱、Q4 <b>{qs[3]}</b>箱。</div></Section>
    <div className="flex justify-end gap-2"><button className={btn}>暂存</button><button className={primary}><Send size={13}/>提交审批</button></div>
    <div className="mt-4 rounded border border-dashed border-gray-300 bg-white px-5 py-4 text-[12px] text-gray-600">
      <div className="mb-2 font-medium text-gray-900">前端交互说明</div>
      <ol className="list-decimal space-y-1 pl-5">
        <li>配额档级按“配额产品组”统一维护，同一产品组内的多个产品共用一个档级。</li>
        <li>在同组任一产品行修改档级，其他同组产品行立即同步更新；不同产品组之间互不影响。</li>
        <li>档级变化后，年度配额及 Q1—Q4 目标同步重新计算。</li>
      </ol>
    </div>
  </main></AnnPage.Provider>;
}

/* ---------------- 配额池 ---------------- */
type Pool = { id:string; customer:string; group:string; year:string; level:string; total:number; occupied:number; invoiced:number; available:number; status:string };
const poolSeed: Pool[] = [
  {id:"1",customer:"富平煜轩商贸有限公司",group:"红西凤1952",year:"2027",level:"300",total:300,occupied:120,invoiced:96,available:180,status:"正常"},
  {id:"2",customer:"蒲城县老张商贸",group:"红西凤1952",year:"2027",level:"200",total:200,occupied:200,invoiced:200,available:0,status:"额度用完"},
  {id:"3",customer:"渭南直营店（专卖店）",group:"红西凤1952",year:"2027",level:"—",total:50,occupied:0,invoiced:30,available:50,status:"例外客户"},
];
export function QuotaPoolDesignView() {
  const [draft,setDraft]=useState<Record<string,string>>({}); const [q,setQ]=useState<Record<string,string>>({}); const [detail,setDetail]=useState<Pool>(); const [adjust,setAdjust]=useState<Pool>();
  const rows=poolSeed.filter(r=>Object.entries(q).every(([k,v])=>!v||String(r[k as keyof Pool]).includes(v)));
  return <AnnPage.Provider value="配额池"><main className="flex-1 overflow-auto p-4"><FilterBar fields={[{key:"customer",label:"客户"},{key:"group",label:"产品组"},{key:"year",label:"年度"},{key:"status",label:"状态"}]} value={draft} onChange={setDraft} onSearch={()=>setQ(draft)} onReset={()=>{setDraft({});setQ({});}}/>
    <div className="mb-3 grid grid-cols-3 gap-3">{[["年度额度合计（盒）",12600,"42家客户"],["订单占用",1840,"含审批中订单"],["可用余额",10760,"年度额度－订单占用±调整"]].map(([l,v,s])=><div key={String(l)} className="rounded bg-white p-4"><div className="text-[12px] text-gray-500">{l}</div><div className="mt-1 text-[24px] font-semibold text-gray-900">{v}</div><div className="text-[11px] text-gray-400">{s}</div></div>)}</div>
    <div className="rounded bg-white"><div className="px-4 py-3"><ExportButton onClick={()=>exportCsv("配额池",["客户","产品组","年度","档级","年度额度","订单占用","发票已发","可用","状态"],rows.map(r=>[r.customer,r.group,r.year,r.level,r.total,r.occupied,r.invoiced,r.available,r.status]))}/></div><table className="w-full min-w-[1200px] border-collapse text-[12px]"><thead><tr className="bg-[#fafafa] text-left text-gray-600">{["客户名称","产品组","年度","档级","年度额度","订单占用","发票已发","可用","状态","操作"].map(h=><th key={h} className={th}><A>{h}</A></th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.id} className="border-b"><td className={td}>{r.customer}</td><td className={td}>{r.group}</td><td className={td}>{r.year}</td><td className={`${td} text-right`}>{r.level}</td><td className={`${td} text-right`}>{r.total}</td><td className={`${td} text-right`}>{r.occupied}</td><td className={`${td} text-right`}>{r.invoiced}</td><td className={`${td} text-right font-medium`}>{r.available}</td><td className={td}>{r.status}</td><td className={td}><div className="flex gap-3"><button className={red} onClick={()=>setDetail(r)}>查看明细</button><button className={red} onClick={()=>setAdjust(r)}>调整配额</button></div></td></tr>)}</tbody></table></div>
    {detail&&<PoolDetail row={detail} onClose={()=>setDetail(undefined)}/>}
    {adjust&&<AdjustQuota row={adjust} onClose={()=>setAdjust(undefined)}/>}
  </main></AnnPage.Provider>;
}
function PoolDetail({row,onClose}:{row:Pool;onClose:()=>void}) {
  const flows = [
    ["PL202611300001", "XSSQ2026113000000012", row.group, "52度红西凤酒（1952）", "订单占用", 300, -120, 180, "审批中"],
    ["PL202611280031", "FP2026112800031", row.group, "52度红西凤酒（1952）", "发票已发", 0, 96, 96, "计入Q1达成"],
  ];
  return <DetailDrawer title={`配额池明细 · ${row.customer} / ${row.group} / ${row.year}`} onClose={onClose}>
    <InfoGrid rows={[["年度额度",row.total],["订单占用",row.occupied],["可用",row.available]]}/>
    <h3 className="mb-2 mt-6 text-[13px] font-medium">季度额度与进度</h3>
    <table className="w-full border-collapse text-[12px]"><thead><tr className="bg-[#fafafa]">{["季度","额度","发票已达","达成率","状态"].map(h=><th key={h} className={th}>{h}</th>)}</tr></thead><tbody>{[["Q1",105,96,"91.4%","进行中"],["Q2",75,0,"—","未开始"],["Q3",60,0,"—","未开始"],["Q4",60,0,"—","未开始"]].map(x=><tr key={String(x[0])} className="border-b">{x.map((v,i)=><td key={i} className={td}>{v}</td>)}</tr>)}</tbody></table>
    <h3 className="mb-2 mt-6 text-[13px] font-medium">占用流水</h3>
    <div className="overflow-auto"><table className="w-full min-w-[1300px] border-collapse text-[12px]"><thead><tr className="bg-[#fafafa]">{["流水编码","业务编码","产品组名称","产品名称","变更类型","变更前数量","变更数量","变更后数量","备注"].map(h=><th key={h} className={th}>{h}</th>)}</tr></thead><tbody>{flows.map(flow=><tr key={String(flow[0])} className="border-b">{flow.map((value,index)=><td key={index} className={`${td} ${index>=5&&index<=7?"text-right":""}`}>{value}</td>)}</tr>)}</tbody></table></div>
  </DetailDrawer>;
}
function AdjustQuota({row,onClose}:{row:Pool;onClose:()=>void}) {
  const [reason,setReason]=useState("合同签错档级");
  const [level,setLevel]=useState("300");
  const [operation,setOperation]=useState<"增加"|"扣减">("增加");
  const [amount,setAmount]=useState("");
  const [note,setNote]=useState("");
  const [err,setErr]=useState("");
  const changeLevel=reason==="合同签错档级";
  const result=changeLevel?Number(level)-row.occupied:row.available+(operation==="增加"?1:-1)*Number(amount||0);
  const submit=()=>{
    if(changeLevel&&!level)return setErr("请选择新档级");
    if(!changeLevel&&(!/^[1-9]\d*$/.test(amount)))return setErr("调整数量必须输入正整数");
    if(result<0)return setErr("扣减数量不能大于当前可用余额");
    if(reason==="其他"&&!note.trim())return setErr("选择其他时请填写原因说明");
    alert("已提交审批");onClose();
  };
  return <FormDrawer title="调整配额" onClose={onClose} onSubmit={submit} error={err}>
    <FormField label="客户"><input className={formCtl} disabled value={row.customer}/></FormField>
    <FormField label="配额产品组"><input className={formCtl} disabled value={row.group}/></FormField>
    <FormField label="年度"><input className={formCtl} disabled value={row.year}/></FormField>
    <FormField label="当前档级"><input className={formCtl} disabled value={row.level==="—"?"—":`${row.level}箱`}/></FormField>
    <FormField label="已使用数量"><input className={formCtl} disabled value={row.occupied}/></FormField>
    <FormField label="当前可用余额"><input className={formCtl} disabled value={row.available}/></FormField>
    <FormField label="调整原因" req><select className={formCtl} value={reason} onChange={e=>{setReason(e.target.value);setAmount("");setErr("");}}><option>合同签错档级</option><option>退货回补</option><option>例外客户</option><option>其他</option></select></FormField>
    {changeLevel?<>
      <FormField label="新档级" req><select className={formCtl} value={level} onChange={e=>setLevel(e.target.value)}><option value="">请选择</option><option value="100">100箱</option><option value="200">200箱</option><option value="300">300箱</option></select></FormField>
      <FormField label="调整后可用余额"><input className={formCtl} disabled value={Math.max(0,result)}/></FormField>
    </>:<>
      <FormField label="调整操作" req><Radios value={operation} options={["增加","扣减"] as const} onChange={setOperation}/></FormField>
      <FormField label="调整数量" req><input className={formCtl} inputMode="numeric" value={amount} onChange={e=>setAmount(e.target.value.replace(/\D/g,""))} placeholder="请输入正整数"/></FormField>
      <FormField label="调整后可用余额"><input className={formCtl} disabled value={result}/></FormField>
    </>}
    <FormField label="原因说明" req={reason==="其他"} span={3}><textarea className={`${formCtl} h-20 resize-none py-2`} value={note} onChange={e=>setNote(e.target.value)} placeholder={reason==="其他"?"请输入具体调整原因":"选填"}/></FormField>
  </FormDrawer>;
}

/* ---------------- 需货申请 ---------------- */
export function DemandRequestDesignView() {
  const available = 120;
  const [requestedQty, setRequestedQty] = useState(150);
  const [quantityDraft, setQuantityDraft] = useState("120");
  const [hasProduct, setHasProduct] = useState(true);
  const inQty = hasProduct ? Math.min(requestedQty, available) : 0;
  const outQty = hasProduct ? Math.max(0, requestedQty - available) : 0;
  const total = inQty * 730 + outQty * 735;

  const applyQuantity = () => {
    const next = Math.max(0, Math.floor(Number(quantityDraft) || 0));
    if (next === 0) {
      setHasProduct(false);
      setRequestedQty(0);
      setQuantityDraft("");
      return;
    }
    setHasProduct(true);
    setRequestedQty(next);
    setQuantityDraft(String(Math.min(next, available)));
  };

  const removeMainRow = () => {
    setHasProduct(false);
    setRequestedQty(0);
    setQuantityDraft("");
  };

  const removeOverflowRow = () => {
    setRequestedQty(inQty);
    setQuantityDraft(String(inQty));
  };

  return <AnnPage.Provider value="需货申请"><main className="flex-1 overflow-auto p-4">
    <div className="mb-3 rounded border border-amber-200 bg-amber-50 px-4 py-3 text-[12px] text-amber-700">在商品行输入数量后，系统按可用配额自动拆行：配额内行可编辑；超配额行数量由系统计算，不可编辑，仅可删除。</div>
    <Section title="基本信息"><InfoGrid rows={[["单据编号","HBSQ2026002283"],["客户名称","富平煜轩商贸有限公司"],["订单类型","货补订单"],["负责人","张康 / 业务经理_2789"],["销售渠道","流通"],["公司主体","西安西凤酒销售有限公司"]]}/></Section>
    <Section title="商品信息">
      <div className="mb-3">
        <button
          className={`${primary} disabled:cursor-not-allowed disabled:bg-gray-300`}
          disabled={hasProduct}
          onClick={() => {
            setHasProduct(true);
            setRequestedQty(1);
            setQuantityDraft("1");
          }}
        >
          <Plus size={14}/>添加商品
        </button>
      </div>
      <table className="w-full min-w-[1200px] border-collapse text-[12px]"><thead><tr className="bg-[#fafafa]">{["行号","商品","规格","数量","价格类型","单价","金额","配额可用（快照）","本次占用","操作"].map(h=><th key={h} className={th}>{h}</th>)}</tr></thead><tbody>
        {hasProduct ? <>
          <tr className="border-b"><td className={td}>1</td><td className={td}>52度红西凤酒（1952）</td><td className={td}>500mL×4盒</td><td className={td}><input type="number" min={1} value={quantityDraft} onChange={e=>setQuantityDraft(e.target.value)} onBlur={applyQuantity} onKeyDown={e=>{if(e.key==="Enter") e.currentTarget.blur();}} className="h-8 w-24 rounded border px-2 text-right"/></td><td className={td}>配额内</td><td className={`${td} text-right`}>730.00</td><td className={`${td} text-right`}>{money(inQty*730)}</td><td className={`${td} text-right`}>{available}</td><td className={`${td} text-right`}>{inQty}</td><td className={td}><button className={red} onClick={removeMainRow}>删除</button></td></tr>
          {outQty>0&&<tr className="border-b bg-amber-50/40"><td className={td}>2</td><td className={td}>52度红西凤酒（1952）</td><td className={td}>500mL×4盒</td><td className={`${td} text-right`}>{outQty}</td><td className={td}>超配额</td><td className={`${td} text-right`}>735.00</td><td className={`${td} text-right`}>{money(outQty*735)}</td><td className={`${td} text-right`}>0</td><td className={`${td} text-right`}>0</td><td className={td}><button className={red} onClick={removeOverflowRow}>删除</button></td></tr>}
        </> : <tr><td colSpan={10} className="px-4 py-10 text-center text-gray-400">暂无商品</td></tr>}
      </tbody></table>
      {hasProduct&&<div className="mt-3 rounded bg-gray-50 p-3 text-[12px]">拆行说明：当前可用配额{available}盒，配额内{inQty}盒按配额内价{outQty>0?`，超配额${outQty}盒按配额外价`:"，未产生超配额行"}。</div>}
    </Section>
    <div className="ml-auto w-[420px] rounded bg-white p-4 text-[13px]"><div className="flex justify-between"><span>订单总金额</span><b>{money(total)}</b></div><div className="mt-2 flex justify-between text-gray-500"><span>配额内金额</span><span>{money(inQty*730)}</span></div><div className="mt-1 flex justify-between text-gray-500"><span>配额外金额</span><span>{money(outQty*735)}</span></div><div className="mt-3 flex justify-end gap-2 border-t pt-3"><button className={btn}>暂存</button><button className={primary}>提交审批</button></div></div>
    <div className="mt-4 rounded border border-dashed border-gray-300 bg-white px-5 py-4 text-[12px] text-gray-600">
      <div className="mb-2 font-medium text-gray-900">前端交互说明</div>
      <ol className="list-decimal space-y-1 pl-5">
        <li>删除主商品后可点击“添加商品”重新生成商品行；商品存在时按钮不可重复点击。</li>
        <li>配额内商品行的数量可编辑，输入数量并失焦或按 Enter 后，系统按当前可用配额 120 盒自动拆行。</li>
        <li>输入 150 时拆为 120 + 30；输入 110 时仅保留 110；输入 180 时更新为 120 + 60。</li>
        <li>超配额行数量不可编辑，只能删除；删除后仅保留配额内数量。删除配额内主行时，超配额行同步删除。</li>
      </ol>
    </div>
  </main></AnnPage.Provider>;
}

/* ---------------- 奖励/考核 ---------------- */
const rewards=[{customer:"富平煜轩商贸有限公司",group:"红西凤1952",quarter:"2027 Q1",inside:96,outside:18,total:114,price:20,amount:2280,status:"待复核",countdown:"5天后自动审批"},{customer:"蒲城县老张商贸",group:"红西凤1952",quarter:"2027 Q1",inside:200,outside:0,total:200,price:20,amount:4000,status:"已生效",countdown:"—"},{customer:"渭南直营店（专卖店）",group:"红西凤1952",quarter:"2027 Q1",inside:30,outside:0,total:30,price:20,amount:600,status:"草稿",countdown:"—"}];
export function QuarterRewardDesignView(){
 const[draft,setDraft]=useState<Record<string,string>>({});const[q,setQ]=useState<Record<string,string>>({});const[detail,setDetail]=useState<typeof rewards[number]>();const[generated,setGenerated]=useState(false);const rows=rewards.filter(r=>Object.entries(q).every(([k,v])=>!v||String(r[k as keyof typeof r]).includes(v)));
 return <AnnPage.Provider value="季度奖励生成"><main className="flex-1 overflow-auto p-4"><FilterBar fields={[{key:"quarter",label:"考核季度"},{key:"group",label:"产品组"},{key:"status",label:"状态"}]} value={draft} onChange={setDraft} onSearch={()=>setQ(draft)} onReset={()=>{setDraft({});setQ({});}}/><div className="rounded bg-white"><div className="flex gap-2 px-4 py-3"><button className={primary} onClick={()=>setGenerated(true)}><Check size={13}/>统计并生成草稿</button><ExportButton onClick={()=>exportCsv("季度奖励",["客户","产品组","季度","配额内数量","超配额数量","发票合计","单价","奖励金额","状态"],rows.map(r=>[r.customer,r.group,r.quarter,r.inside,r.outside,r.total,r.price,r.amount,r.status]))}/>{generated&&<span className="self-center text-[12px] text-green-600">草稿生成成功</span>}</div><table className="w-full min-w-[1400px] border-collapse text-[12px]"><thead><tr className="bg-[#fafafa]">{["客户","产品组","季度","配额内数量","超配额数量","发票合计","单价","奖励金额","状态","复核倒计时","操作"].map(h=><th key={h} className={th}>{h}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.customer} className="border-b"><td className={td}>{r.customer}</td><td className={td}>{r.group}</td><td className={td}>{r.quarter}</td>{[r.inside,r.outside,r.total,r.price,money(r.amount)].map((v,i)=><td key={i} className={`${td} text-right`}>{v}</td>)}<td className={td}>{r.status}</td><td className={td}>{r.countdown}</td><td className={td}><button className={red} onClick={()=>setDetail(r)}>{r.status==="草稿"?"提交复核":"查看明细"}</button></td></tr>)}</tbody></table></div>{detail&&<DetailDrawer title={`季度奖励明细 · ${detail.customer}`} onClose={()=>setDetail(undefined)}><InfoGrid rows={[["产品组",detail.group],["季度",detail.quarter],["配额内数量",detail.inside],["超配额数量",detail.outside],["发票合计",detail.total],["奖励金额",money(detail.amount)]]}/></DetailDrawer>}</main></AnnPage.Provider>;
}
const assessments=[{customer:"富平煜轩商贸有限公司",group:"红西凤1952",target:105,invoice:114,rate:"108.6%",result:"达标",reward:2280,deduct:0,pay:2280,status:"待复核"},{customer:"蒲城县老张商贸",group:"红西凤1952",target:70,invoice:52,rate:"74.3%",result:"未达标",reward:1040,deduct:-832,pay:208,status:"待扣减确认"},{customer:"渭南直营店（专卖店）",group:"红西凤1952",target:0,invoice:30,rate:"—",result:"例外客户不考核",reward:600,deduct:0,pay:600,status:"已生效"}];
export function QuarterAssessmentDesignView(){
 const[draft,setDraft]=useState<Record<string,string>>({});const[q,setQ]=useState<Record<string,string>>({});const[confirm,setConfirm]=useState<typeof assessments[number]>();const rows=assessments.filter(r=>Object.entries(q).every(([k,v])=>!v||String(r[k as keyof typeof r]).includes(v)));
 return <AnnPage.Provider value="季度考核与扣减"><main className="flex-1 overflow-auto p-4"><FilterBar fields={[{key:"result",label:"判定"},{key:"group",label:"产品组"},{key:"status",label:"状态"}]} value={draft} onChange={setDraft} onSearch={()=>setQ(draft)} onReset={()=>{setDraft({});setQ({});}}/><div className="rounded bg-white"><div className="flex gap-2 px-4 py-3"><button className={primary}>生成考核结果</button><ExportButton onClick={()=>exportCsv("季度考核测算",["客户","产品组","季度目标","发票数量","达成率","判定","奖励","扣减","实发","状态"],rows.map(r=>[r.customer,r.group,r.target,r.invoice,r.rate,r.result,r.reward,r.deduct,r.pay,r.status]))}/></div><table className="w-full min-w-[1350px] border-collapse text-[12px]"><thead><tr className="bg-[#fafafa]">{["客户","产品组","季度目标","发票数量","达成率","判定","奖励(20)","扣减(16)","实发","状态","操作"].map(h=><th key={h} className={th}>{h}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.customer} className="border-b"><td className={td}>{r.customer}</td><td className={td}>{r.group}</td><td className={`${td} text-right`}>{r.target||"—"}</td><td className={`${td} text-right`}>{r.invoice}</td><td className={`${td} text-right`}>{r.rate}</td><td className={td}>{r.result}</td><td className={`${td} text-right`}>{money(r.reward)}</td><td className={`${td} text-right`}>{money(r.deduct)}</td><td className={`${td} text-right font-medium`}>{money(r.pay)}</td><td className={td}>{r.status}</td><td className={td}><button className={red} onClick={()=>setConfirm(r)}>{r.result==="未达标"?"确认扣减":"查看明细"}</button></td></tr>)}</tbody></table></div>{confirm&&<DetailDrawer title={`${confirm.result==="未达标"?"确认扣减":"考核明细"} · ${confirm.customer}`} onClose={()=>setConfirm(undefined)}><InfoGrid rows={[["季度目标",confirm.target||"—"],["季度发票数量",confirm.invoice],["达成率",confirm.rate],["季度奖励",money(confirm.reward)],["扣减",money(confirm.deduct)],["实发",money(confirm.pay)]]}/>{confirm.result==="未达标"&&<div className="mt-5 rounded border border-amber-200 bg-amber-50 p-4 text-[12px] text-amber-700">确认后生成负数渠道费用单冲减该客户季返单；已扣不补。</div>}</DetailDrawer>}</main></AnnPage.Provider>;
}

/* ---------------- 预警看板 ---------------- */
const warnings=[{level:"紧急 · T-7",customer:"蒲城县老张商贸",group:"红西凤1952",quarter:"Q1",target:70,invoice:52,gap:18,deduct:"832.00",receiver:"张康（业务员）、李婷（城市经理）",time:"2027-03-24 09:00"},{level:"预警 · T-15",customer:"渭南直营店（专卖店）",group:"红西凤1952",quarter:"Q1",target:0,invoice:30,gap:0,deduct:"—",receiver:"张康（业务员）",time:"2027-03-16 09:00"},{level:"提示 · 超期未开票",customer:"华州区鑫源酒业",group:"红西凤1952",quarter:"Q1",target:0,invoice:0,gap:0,deduct:"—",receiver:"张康（业务员）",time:"2027-03-10 09:00"}];
export function QuotaWarningDashboardView(){
 const[detail,setDetail]=useState<typeof warnings[number]>();return <AnnPage.Provider value="配额预警与达成看板"><main className="flex-1 overflow-auto p-4"><div className="mb-3 grid grid-cols-3 gap-3">{[["本赛季未达标客户","7","涉及5个分公司"],["预计扣减金额","¥12,480","按当前发票数量测算"],["超30天未开票订单","3","占用中，需人工处理"]].map(([a,b,c])=><div key={a} className="rounded bg-white p-4"><div className="text-[12px] text-gray-500">{a}</div><div className="mt-1 text-[25px] font-semibold">{b}</div><div className="text-[11px] text-gray-400">{c}</div></div>)}</div><Section title="预警待办"><div className="mb-3"><ExportButton onClick={()=>exportCsv("配额预警",["级别","客户","产品组","季度","目标","已开票","缺口","若未达标将扣减","接收人","触发"],warnings.map(r=>[r.level,r.customer,r.group,r.quarter,r.target,r.invoice,r.gap,r.deduct,r.receiver,r.time]))}/></div><table className="w-full min-w-[1500px] border-collapse text-[12px]"><thead><tr className="bg-[#fafafa]">{["级别","客户","产品组","季度","目标","已开票","缺口","若未达标将扣减","接收人（职位）","触发","操作"].map(h=><th key={h} className={th}>{h}</th>)}</tr></thead><tbody>{warnings.map(r=><tr key={r.customer} className="border-b"><td className={td}><span className={r.level.startsWith("紧急")?"text-rose-600":r.level.startsWith("预警")?"text-amber-600":"text-blue-600"}>{r.level}</span></td><td className={td}>{r.customer}</td><td className={td}>{r.group}</td><td className={td}>{r.quarter}</td><td className={`${td} text-right`}>{r.target||"—"}</td><td className={`${td} text-right`}>{r.invoice||"—"}</td><td className={`${td} text-right`}>{r.gap||"—"}</td><td className={`${td} text-right`}>{r.deduct}</td><td className={td}>{r.receiver}</td><td className={td}>{r.time}</td><td className={td}><button className={red} onClick={()=>setDetail(r)}>查看明细</button></td></tr>)}</tbody></table></Section><Section title="分公司达成看板（Q1）"><table className="w-full border-collapse text-[12px]"><thead><tr className="bg-[#fafafa]">{["分公司","客户数","季度目标","已开票","达成率","进度"].map(h=><th key={h} className={th}>{h}</th>)}</tr></thead><tbody>{[["渭南分公司",12,1050,1180,112.4],["西安分公司",9,840,760,90.5],["宝鸡分公司",7,560,352,62.9]].map(x=><tr key={String(x[0])} className="border-b"><td className={td}>{x[0]}</td><td className={`${td} text-right`}>{x[1]}</td><td className={`${td} text-right`}>{x[2]}</td><td className={`${td} text-right`}>{x[3]}</td><td className={`${td} text-right`}>{x[4]}%</td><td className={td}><div className="h-2 w-40 overflow-hidden rounded bg-gray-100"><div className={`h-full ${Number(x[4])>=100?"bg-green-500":Number(x[4])>=80?"bg-amber-500":"bg-rose-500"}`} style={{width:`${Math.min(100,Number(x[4]))}%`}}/></div></td></tr>)}</tbody></table></Section>{detail&&<DetailDrawer title={`预警明细 · ${detail.customer}`} onClose={()=>setDetail(undefined)}><div className="mb-4 flex items-center gap-2 rounded bg-amber-50 p-3 text-[12px] text-amber-700"><AlertTriangle size={15}/>{detail.level}，当前缺口{detail.gap||0}盒</div><InfoGrid rows={[["客户",detail.customer],["产品组",detail.group],["季度",detail.quarter],["季度目标",detail.target||"—"],["已开票",detail.invoice||"—"],["预计扣减",detail.deduct],["接收人",detail.receiver],["触发时间",detail.time]]}/></DetailDrawer>}</main></AnnPage.Provider>;
}
