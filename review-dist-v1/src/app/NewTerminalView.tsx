import React, { useState } from "react";
import { Camera, ShieldCheck, Loader2, AlertCircle, CheckCircle2, ChevronRight, Home as HomeIcon, RefreshCw, PlusCircle, X, ScanText, Check, Trash2, Sparkles, Image as ImageIcon, ChevronDown } from "lucide-react";
import { Photo, PRODUCTS } from "./TerminalCheckView";
import { MY_DEALERS } from "./MiniAddressView";
import { A, SubAnn } from "./WebFilterBar";

const BLUE = "#0a6cff";
const ME = { name: "师杏伟", post: "测试考勤_1", org: "沧州区域" };
const TERM_TYPES = ["名烟名酒店", "商超", "餐饮", "便利店", "团购单位", "烟酒行"];
const INVOICE_TYPES = ["增值税专用发票", "增值税普通发票", "不开票"];
const OWNERS = ["王海涛", "刘志远", "师杏伟"];
const ORG_OF: Record<string, string> = { 西安曲江酒业有限公司: "西安区域", 宝鸡凤鸣商贸有限公司: "宝鸡区域", 咸阳秦都酒类经营部: "咸阳区域" };
const LOCS = ["陕西省宝鸡市凤翔区西凤大道", "陕西省宝鸡市凤翔区西凤大道 18 号", "陕西省宝鸡市凤翔区东大街 66 号"];

// OCR 模拟识别结果（原型：轮换样本；可出现低置信度字段）
const OCR_SAMPLES = [
  { no: "91610322MA6X8K2L4R", name: "凤翔区西凤名酒行", legal: "张建国", conf: [0.99, 0.97, 0.98] },
  { no: "92610322MA6Y3P7Q1C", name: "宝鸡市凤翔区福临烟酒商行", legal: "李秀兰", conf: [0.98, 0.95, 0.72] },
];

// 企查查工商登记库（原型模拟：样本 2 的 OCR 法人姓名误识别，用于演示校验不通过）
const QCC_DB: Record<string, { name: string; legal: string }> = {
  "91610322MA6X8K2L4R": { name: "凤翔区西凤名酒行", legal: "张建国" },
  "92610322MA6Y3P7Q1C": { name: "宝鸡市凤翔区福临烟酒商行", legal: "李秀芝" },
};
const QCC_MAX_FAIL = 3;
const qccVerify = (l: { no: string; name: string; legal: string }) =>
  new Promise<{ ok: boolean; msg: string }>((res) => setTimeout(() => {
    const hit = QCC_DB[l.no.trim()];
    if (!hit) return res({ ok: false, msg: "企查查未查询到该注册号对应的企业，请核对营业执照注册号" });
    const diff = [hit.name !== l.name.trim() && "企业名称", hit.legal !== l.legal.trim() && "法人姓名"].filter(Boolean);
    res(diff.length ? { ok: false, msg: `营业执照${diff.join("、")}与工商登记信息不一致，请核对后重试` } : { ok: true, msg: "营业执照信息与工商登记一致，认证通过" });
  }, 1200));

type Supply = { dealer: string; owner: string; products: string[] };
type Lic = { no: string; name: string; legal: string; img: boolean; ocr?: boolean[]; low?: boolean[] };
type Sheet = { title: string; options: string[]; multi?: boolean; value: string | string[]; onDone: (v: any) => void } | null;

const Req = () => <span className="mr-0.5 text-rose-500">*</span>;
function Sec({ title, right, children }: { title: string; right?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-white px-4 py-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[15px] text-gray-900"><span className="h-4 w-[3px] rounded" style={{ background: BLUE }} /><A>{title}</A></div>
        {right}
      </div>
      {children && <div className="mt-1">{children}</div>}
    </div>
  );
}
function Row({ label, req, children, onClick, arrow }: { label: string; req?: boolean; children: React.ReactNode; onClick?: () => void; arrow?: boolean }) {
  return (
    <div onClick={onClick} className={`flex min-h-[44px] items-center gap-1 border-b border-gray-50 py-2 text-[14px] last:border-0 ${onClick ? "cursor-pointer" : ""}`}>
      <span className="shrink-0 text-gray-800">{req && <Req />}<A>{label}</A>：</span>
      <div className="min-w-0 flex-1">{children}</div>
      {arrow && <ChevronRight size={16} className="shrink-0 text-gray-300" />}
    </div>
  );
}
const Ph = ({ v, ph }: { v?: string; ph: string }) => <span className={v ? "text-gray-900" : "text-gray-400"}>{v || ph}</span>;
const Inp = (p: React.InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={`w-full bg-transparent text-gray-900 outline-none placeholder:text-gray-400 ${p.className ?? ""}`} />;

function Shots({ label, tip, n, v, set }: { label: string; tip: string; n: number; v: number; set: (k: number) => void }) {
  return (
    <div className="py-2">
      <div className="text-[14px] text-gray-800"><Req /><A>{label}</A><span className="text-gray-400">（{tip}）</span></div>
      <div className="mt-2 flex flex-wrap gap-2">
        {Array.from({ length: v }).map((_, i) => (
          <div key={i} className="relative w-[84px]">
            <Photo kind={label === "门头照" ? "门头" : "陈列"} seed={i + label.length} variant={(i % 2) as 0 | 1} label="" />
            <button onClick={() => set(v - 1)} className="absolute -right-1.5 -top-1.5 rounded-full bg-black/60 p-0.5 text-white"><X size={11} /></button>
          </div>
        ))}
        {v < n && <button onClick={() => set(v + 1)} className="flex h-[84px] w-[84px] items-center justify-center rounded-lg bg-gray-100 text-gray-400"><Camera size={26} /></button>}
      </div>
    </div>
  );
}

export function NewTerminal({ step, setStep, toast, onDone }: { step: 1 | 2; setStep: (s: 1 | 2) => void; toast: (m: string) => void; onDone: () => void }) {
  const [name, setName] = useState("");
  const [loc, setLoc] = useState(0);
  const [locating, setLocating] = useState(false);
  const [f, setF] = useState({ contact: "", phone: "", area: "", ctrl: "否", type: "", invoice: "" });
  const [shots, setShots] = useState({ door: 0, front: 0, inside: 0 });
  const [lic, setLic] = useState<Lic>({ no: "", name: "", legal: "", img: false });
  const [ocrState, setOcrState] = useState<"" | "pick" | "scan">("");
  const [ocrTimes, setOcrTimes] = useState(0);
  // 企查查校验：verified=本次执照信息已通过；fails=累计未通过次数（≥3 次开放手动编辑）
  const [verified, setVerified] = useState(false);
  const [fails, setFails] = useState(0);
  const [checking, setChecking] = useState<"" | "btn" | "submit">("");
  const [dlg, setDlg] = useState<{ ok: boolean; title: string; msg: string } | null>(null);
  const canEdit = fails >= QCC_MAX_FAIL;
  const updLic = (p: Partial<Lic>) => { setLic((l) => ({ ...l, ...p })); setVerified(false); };
  const [sup, setSup] = useState<Supply[]>([]);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [own, setOwn] = useState({ open: false, products: [] as string[] });
  const [comp, setComp] = useState({ open: false, brands: "" });
  const [done, setDone] = useState(false);

  const relocate = () => { setLocating(true); setTimeout(() => { setLoc((l) => (l + 1) % LOCS.length); setLocating(false); toast("已重新定位"); }, 800); };
  const next = () => { if (!name.trim()) return toast("请输入终端名称"); setStep(2); };

  const runOcr = (src: string) => {
    setOcrState("scan");
    setTimeout(() => {
      const s = OCR_SAMPLES[ocrTimes % OCR_SAMPLES.length];
      setOcrTimes((t) => t + 1);
      setVerified(false);
      setLic({ no: s.no, name: s.name, legal: s.legal, img: true, ocr: [true, true, true], low: s.conf.map((c) => c < 0.9) });
      setOcrState("");
      toast(`${src}识别成功，已自动填入`);
    }, 1600);
  };

  const pick = (title: string, options: string[], value: string, onDone: (v: string) => void) => setSheet({ title, options, value, onDone });
  const updSup = (i: number, p: Partial<Supply>) => setSup(sup.map((s, k) => (k === i ? { ...s, ...p } : s)));

  const verifyLic = async () => {
    if (!lic.no || !lic.name || !lic.legal) return toast(canEdit ? "请完整填写营业执照三项信息" : "请先拍照识别营业执照");
    setChecking("btn");
    const r = await qccVerify(lic);
    setChecking("");
    if (r.ok) { setVerified(true); return setDlg({ ok: true, title: "认证通过", msg: r.msg }); }
    const n = fails + 1;
    setFails(n);
    setDlg({ ok: false, title: "营业执照信息不正确", msg: n >= QCC_MAX_FAIL ? `${r.msg}。已累计 ${n} 次未通过，现已开放手动编辑，请对照执照原件修改后再次验证。` : `${r.msg}。（已失败 ${n} 次，累计 ${QCC_MAX_FAIL} 次后可手动编辑）` });
  };

  const submit = async () => {
    if (checking) return;
    const miss = !f.contact ? "联系人姓名" : !/^1\d{10}$/.test(f.phone) ? "正确的联系人电话" : !f.type ? "终端类型" : !shots.door ? "门头照" : shots.front < 2 ? "两张正面陈列照" : shots.inside < 2 ? "两张店内全景照" : "";
    if (miss) return toast(`请填写/上传${miss}`);
    if (lic.no && !/^[0-9A-Z]{18}$/.test(lic.no)) return toast("营业执照注册号应为 18 位统一社会信用代码");
    if (!sup.length) return toast("请至少添加一条供货关系");
    const bad = sup.findIndex((s) => !s.dealer || !s.owner || !s.products.length);
    if (bad >= 0) return toast(`请完善供货关系${bad + 1}`);
    // 已点击验证并通过则不再调用企查查；否则提交时兜底校验
    if (lic.no && !verified) {
      setChecking("submit");
      const r = await qccVerify(lic);
      setChecking("");
      if (!r.ok) return setDlg({ ok: false, title: "营业执照校验未通过，无法注册", msg: r.msg });
      setVerified(true);
    }
    setDone(true);
  };

  if (done) return (
    <div className="flex h-full flex-col items-center px-8 pt-20 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-white"><Check size={34} /></span>
      <div className="mt-4 text-[18px] font-medium text-gray-900">提交成功</div>
      <div className="mt-2 text-[13px] leading-relaxed text-gray-500">终端「{name}」已提交，进入审批流程。<br />审批通过后生成终端编码。</div>
      <button onClick={onDone} className="mt-8 h-11 w-full rounded-full text-[15px] text-white" style={{ background: BLUE }}>返回工作台</button>
    </div>
  );

  const licField = (field: "no" | "name" | "legal", label: string) => (
    <Row label={label}>
      {canEdit ? (
        <input value={lic[field]} onChange={(e) => updLic({ [field]: field === "no" ? e.target.value.toUpperCase() : e.target.value })} placeholder={`请输入${label.replace("营业执照", "")}`} className="w-full bg-transparent text-right text-gray-900 outline-none placeholder:text-gray-400" />
      ) : (
        <span className={lic[field] ? "text-gray-900" : "text-gray-400"}>{lic[field] || "拍照后自动识别"}</span>
      )}
    </Row>
  );

  return (
    <div className="relative flex h-full flex-col">
      <div className="flex-1 space-y-2.5 overflow-auto p-3 pb-4">
        {step === 1 ? (
          <div className="rounded-xl bg-white px-4 py-3">
            <div className="pb-2 text-[16px] text-gray-900"><A>终端信息</A></div>
            <Row label="终端名称" req><Inp value={name} onChange={(e) => setName(e.target.value)} placeholder="请输入终端名称" /></Row>
            <div className="flex items-start gap-1.5 py-3 text-[14px]">
              <HomeIcon size={15} className="mt-0.5 shrink-0 text-gray-500" />
              <span className="shrink-0 text-gray-800"><A>终端地址</A>：</span>
              <span className="flex-1 text-gray-900">{locating ? <span className="text-gray-400">定位中…</span> : LOCS[loc]}</span>
              <button onClick={relocate}><RefreshCw size={18} className={`text-amber-500 ${locating ? "animate-spin" : ""}`} /></button>
            </div>
          </div>
        ) : (
          <>
            <div className="rounded-xl bg-white px-4 py-3 text-[14px]">
              <div className="py-1.5 text-gray-900">{name}</div>
              <div className="py-1.5 text-gray-800"><A>客户地址</A>：{LOCS[loc]}</div>
            </div>
            <Sec title="店铺信息">
              <Row label="联系人姓名" req><Inp value={f.contact} onChange={(e) => setF({ ...f, contact: e.target.value })} placeholder="请输入联系人姓名" /></Row>
              <Row label="联系人电话" req><Inp inputMode="numeric" maxLength={11} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, "") })} placeholder="请输入联系人电话" /></Row>
              <Row label="区域"><Inp value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })} placeholder="请输入区域" /></Row>
              <Row label="是否纳入控盘分利" req arrow onClick={() => pick("是否纳入控盘分利", ["是", "否"], f.ctrl, (v) => setF({ ...f, ctrl: v }))}><Ph v={f.ctrl} ph="请选择" /></Row>
              <Row label="终端类型" req arrow onClick={() => pick("终端类型", TERM_TYPES, f.type, (v) => setF({ ...f, type: v }))}><Ph v={f.type} ph="请选择终端类型" /></Row>
              <Row label="开票类型" arrow onClick={() => pick("开票类型", INVOICE_TYPES, f.invoice, (v) => setF({ ...f, invoice: v }))}><Ph v={f.invoice} ph="请选择开票类型" /></Row>
              <Shots label="门头照" tip="请上传一张门店正照" n={1} v={shots.door} set={(v) => setShots({ ...shots, door: v })} />
              <Shots label="正面陈列照" tip="请上传二张正面陈列照" n={2} v={shots.front} set={(v) => setShots({ ...shots, front: v })} />
              <Shots label="店内全景照" tip="请上传二张店内全景照" n={2} v={shots.inside} set={(v) => setShots({ ...shots, inside: v })} />
            </Sec>

            <Sec title="营业执照信息" right={<span className="flex items-center gap-1 text-[11px] text-[#0a6cff]"><Sparkles size={12} />{canEdit ? "已开放手动编辑，请对照原件填写" : "仅支持拍照识别，不可手动填写"}</span>}>
              <div className="py-2">
                <div className="text-[14px] text-gray-800"><A>营业执照图片</A>：<span className="text-gray-400">（请拍摄带有注册号的一面，信息将自动识别填入）</span></div>
                <div className="mt-2 flex items-end gap-3">
                  {lic.img ? (
                    <div className="relative w-[120px]">
                      <Photo kind="执照" seed={ocrTimes} variant={0} label="" />
                      <button onClick={() => { setLic({ no: "", name: "", legal: "", img: false }); setVerified(false); }} className="absolute -right-1.5 -top-1.5 rounded-full bg-black/60 p-0.5 text-white"><X size={11} /></button>
                    </div>
                  ) : (
                    <button onClick={() => setOcrState("pick")} className="flex h-[90px] w-[120px] flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-blue-200 bg-blue-50/50 text-[#0a6cff]"><ScanText size={26} /><span className="text-[11px]">拍照识别</span></button>
                  )}
                  {lic.img && <button onClick={() => setOcrState("pick")} className="flex items-center gap-1 text-[12px] text-[#0a6cff]"><RefreshCw size={12} />重新拍照识别</button>}
                </div>
              </div>
              {licField("no", "营业执照注册号")}
              {licField("name", "营业执照企业名称")}
              {licField("legal", "营业执照法人姓名")}
              <div className="flex items-center justify-between gap-2 pt-2.5">
                <span className={`flex items-center gap-1 text-[12px] ${verified ? "text-emerald-600" : fails ? "text-rose-500" : "text-gray-400"}`}>
                  {verified ? <><CheckCircle2 size={13} />企查查认证通过</> : fails ? <><AlertCircle size={13} />未通过 {fails} 次{canEdit ? "，已开放手动编辑" : ""}</> : "未验证，提交时将自动校验"}
                </span>
                <button onClick={verifyLic} disabled={!!checking || verified} className="flex h-8 items-center gap-1 rounded-full border border-[#0a6cff] px-3 text-[12px] text-[#0a6cff] disabled:border-gray-200 disabled:text-gray-400">
                  {checking === "btn" ? <Loader2 size={13} className="animate-spin" /> : <ShieldCheck size={13} />}{checking === "btn" ? "验证中…" : verified ? "已验证" : "企查查验证"}
                </button>
              </div>
            </Sec>

            <Sec title="供货关系" right={<button onClick={() => setSup([...sup, { dealer: "", owner: "", products: [] }])}><PlusCircle size={20} className="text-[#0a6cff]" /></button>}>
              {sup.length === 0 && <div className="py-2 text-[12px] text-gray-400">点击右侧 ⊕ 添加供货关系</div>}
              {sup.map((s, i) => (
                <div key={i} className="border-t border-gray-100 pt-2">
                  <div className="flex items-center justify-between py-1 text-[14px] text-gray-500">供货关系{i + 1}<button onClick={() => setSup(sup.filter((_, k) => k !== i))}><Trash2 size={15} className="text-gray-400" /></button></div>
                  <Row label="供货经销商" req arrow onClick={() => pick("供货经销商", MY_DEALERS.map((d) => d.name), s.dealer, (v) => updSup(i, { dealer: v }))}><Ph v={s.dealer} ph="请选择供货经销商" /></Row>
                  <Row label="负责人" req arrow onClick={() => pick("负责人", OWNERS, s.owner, (v) => updSup(i, { owner: v }))}><Ph v={s.owner} ph="请选择负责人" /></Row>
                  <Row label="所属组织" req><Ph v={s.dealer && (ORG_OF[s.dealer] ?? ME.org)} ph="自动填入" /></Row>
                  <Row label="业务员姓名"><span>{ME.name}</span></Row>
                  <Row label="业务员岗位"><span>{ME.post}</span></Row>
                  <Row label="业务员组织"><span>{ME.org}</span></Row>
                  <Row label="销售产品" req arrow onClick={() => setSheet({ title: "销售产品", options: PRODUCTS.map((p) => p[1]), multi: true, value: s.products, onDone: (v) => updSup(i, { products: v }) })}><Ph v={s.products.join("、")} ph="请选择销售产品" /></Row>
                </div>
              ))}
            </Sec>

            <Sec title="本品信息" right={<button onClick={() => setOwn({ ...own, open: !own.open })}><ChevronDown size={18} className={`text-gray-400 transition ${own.open ? "rotate-180" : ""}`} /></button>}>
              {own.open && <Row label="在售本品" arrow onClick={() => setSheet({ title: "在售本品", options: PRODUCTS.map((p) => p[1]), multi: true, value: own.products, onDone: (v) => setOwn({ ...own, products: v }) })}><Ph v={own.products.join("、")} ph="请选择" /></Row>}
            </Sec>
            <Sec title="竞品信息" right={<button onClick={() => setComp({ ...comp, open: !comp.open })}><ChevronDown size={18} className={`text-gray-400 transition ${comp.open ? "rotate-180" : ""}`} /></button>}>
              {comp.open && <Row label="竞品品牌"><Inp value={comp.brands} onChange={(e) => setComp({ ...comp, brands: e.target.value })} placeholder="如：汾酒、五粮液" /></Row>}
            </Sec>
          </>
        )}
      </div>
      <div className="bg-[#f2f3f5] px-3 pb-5 pt-2">
        <button onClick={step === 1 ? next : submit} className="h-11 w-full rounded-full text-[15px] text-white active:opacity-80" style={{ background: BLUE }}>{step === 1 ? "下一步" : checking === "submit" ? "正在校验营业执照…" : "提交"}</button>
      </div>

      {/* 拍照方式选择 */}
      {ocrState === "pick" && (
        <SubAnn name="营业执照拍照">
          <div className="absolute inset-0 z-30 flex flex-col justify-end bg-black/40" onClick={() => setOcrState("")}>
            <div className="rounded-t-2xl bg-white text-center text-[15px]" onClick={(e) => e.stopPropagation()}>
              <div className="py-3 text-[12px] text-gray-400">请拍摄带有注册号的一面，保持四角完整、无反光</div>
              <button onClick={() => runOcr("拍照")} className="flex w-full items-center justify-center gap-2 border-t py-3.5"><Camera size={17} />拍照</button>
              <button onClick={() => runOcr("相册")} className="flex w-full items-center justify-center gap-2 border-t py-3.5"><ImageIcon size={17} />从相册选择</button>
              <button onClick={() => setOcrState("")} className="w-full border-t-8 border-gray-100 py-3.5 text-gray-500">取消</button>
            </div>
          </div>
        </SubAnn>
      )}
      {/* 识别中 */}
      {ocrState === "scan" && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/80 text-white">
          <div className="relative w-[240px] overflow-hidden rounded-lg">
            <Photo kind="执照" seed={ocrTimes} variant={0} label="" />
            <div className="absolute inset-x-0 h-0.5 bg-[#4da3ff] shadow-[0_0_12px_4px_rgba(77,163,255,0.7)] [animation:ocrscan_1.2s_ease-in-out_infinite]" />
            {["left-0 top-0 border-l-2 border-t-2", "right-0 top-0 border-r-2 border-t-2", "left-0 bottom-0 border-b-2 border-l-2", "right-0 bottom-0 border-b-2 border-r-2"].map((c) => <span key={c} className={`absolute h-5 w-5 border-[#4da3ff] ${c}`} />)}
          </div>
          <div className="mt-5 flex items-center gap-2 text-[14px]"><ScanText size={16} />正在识别营业执照…</div>
          <div className="mt-1 text-[12px] text-white/60">识别注册号 / 企业名称 / 法人姓名</div>
          <style>{`@keyframes ocrscan{0%{top:0}50%{top:100%}100%{top:0}}`}</style>
        </div>
      )}
      {/* 企查查校验结果 */}
      {dlg && (
        <SubAnn name="营业执照校验结果">
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/45 px-10">
            <div className="w-full overflow-hidden rounded-2xl bg-white text-center">
              <div className="px-5 pb-4 pt-6">
                <span className={`mx-auto flex h-11 w-11 items-center justify-center rounded-full ${dlg.ok ? "bg-emerald-50 text-emerald-500" : "bg-rose-50 text-rose-500"}`}>{dlg.ok ? <CheckCircle2 size={26} /> : <AlertCircle size={26} />}</span>
                <div className="mt-3 text-[16px] font-medium text-gray-900">{dlg.title}</div>
                <div className="mt-2 text-[13px] leading-relaxed text-gray-500">{dlg.msg}</div>
              </div>
              <button onClick={() => setDlg(null)} className="h-11 w-full border-t text-[15px] text-[#0a6cff]">我知道了</button>
            </div>
          </div>
        </SubAnn>
      )}
      {/* 选择器 */}
      {sheet && <PickSheet s={sheet} close={() => setSheet(null)} />}
    </div>
  );
}

function PickSheet({ s, close }: { s: NonNullable<Sheet>; close: () => void }) {
  const [v, setV] = useState<string[]>(Array.isArray(s.value) ? s.value : s.value ? [s.value] : []);
  const tap = (o: string) => {
    if (!s.multi) { s.onDone(o); close(); return; }
    setV(v.includes(o) ? v.filter((x) => x !== o) : [...v, o]);
  };
  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-end bg-black/40" onClick={close}>
      <div className="rounded-t-2xl bg-white" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b px-4 py-3 text-[15px]">
          <button onClick={close} className="text-gray-500">取消</button>
          <span className="font-medium text-gray-900">{s.title}</span>
          {s.multi ? <button onClick={() => { s.onDone(v); close(); }} className="text-[#0a6cff]">确定</button> : <span className="w-8" />}
        </div>
        <div className="max-h-[300px] overflow-auto pb-4">
          {s.options.map((o) => (
            <button key={o} onClick={() => tap(o)} className="flex w-full items-center justify-between px-5 py-3 text-left text-[14px] text-gray-800 active:bg-gray-50">
              {o}{v.includes(o) && <Check size={16} className="text-[#0a6cff]" />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
