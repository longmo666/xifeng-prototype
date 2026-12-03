import React, { useState, useContext, useMemo } from "react";
import {
  AnnotationContext,
  AnnotationBadge,
  AddAnnotationButton,
  IconX,
  IconSearch,
  IconReset,
  IconDownload,
  IconPlus,
  IconTrash,
} from "./shared";

// ==================== B类免费订单 ====================

const PAGE = "B类免费订单";

const BF_APPLY_STATUSES = ["待提交", "待报车", "关闭"];

interface BfRecord {
  id: string;
  billNo: string;
  customerName: string;
  applyStatus: string;       // 需货申请状态
  approvalStatus: string;    // 审批状态
  branch: string;            // 分公司
  orderAmount: number;       // 订单金额
  applyTime: string;         // 申请时间
  bizType: string;           // 业务类型
  customerType: string;      // 客户类型
  owner: string;             // 负责人
  company: string;           // 公司主体
  customerCode: string;      // 客户编码
  org: string;               // 所属组织
  orderType: string;         // 订单类型
  payTotal: number;          // 支付总额
  scanned: string;           // 是否已扫码
  confirmedIn: string;       // 确认入库
  activityCode: string;      // 活动编码
  activityName: string;      // 活动名称
  activityDetailCode: string;// 活动明细编码
  approveTime: string;       // 审批通过时间
  currentApprover: string;   // 当前审批人
}

const CUST = "宝鸡市印象成都餐饮有限公司";
const CODE = "XFJ00005877";
const BJ = "北京西凤酒营销管理有限公司";
const XA = "西安西凤酒销售有限公司";
const ORG1 = "市区团购、眉县";
const ORG2 = "市区团购、眉县（红西凤）";
const BR1 = "红西凤事业部宝鸡分公司";
const BR2 = "宝鸡分公司（红西凤）";

const BF_RECORDS: BfRecord[] = [
  { id: "1", billNo: "BLMFSQ2026001710", customerName: CUST, applyStatus: "待报车", approvalStatus: "审批中", branch: BR1, orderAmount: 21600, applyTime: "2026-09-22 16:42:46", bizType: "综合类", customerType: "经销商", owner: "李铭华", company: BJ, customerCode: CODE, org: ORG1, orderType: "B类免费订单", payTotal: 21600, scanned: "否", confirmedIn: "否", activityCode: "", activityName: "", activityDetailCode: "", approveTime: "", currentApprover: "股份市场服务部专员" },
  { id: "2", billNo: "BLMFSQ2026001629", customerName: CUST, applyStatus: "待报车", approvalStatus: "审批中", branch: BR1, orderAmount: 2340, applyTime: "2026-09-17 13:23:46", bizType: "综合类", customerType: "经销商", owner: "付康康", company: BJ, customerCode: CODE, org: ORG1, orderType: "B类免费订单", payTotal: 2340, scanned: "否", confirmedIn: "否", activityCode: "", activityName: "", activityDetailCode: "", approveTime: "", currentApprover: "股份市场服务部专员" },
  { id: "3", billNo: "BLMFSQ2026001627", customerName: CUST, applyStatus: "关闭", approvalStatus: "审批通过", branch: BR1, orderAmount: 3600, applyTime: "2026-09-17 13:06:08", bizType: "综合类", customerType: "经销商", owner: "李铭华", company: BJ, customerCode: CODE, org: ORG1, orderType: "B类免费订单", payTotal: 3600, scanned: "否", confirmedIn: "否", activityCode: "", activityName: "", activityDetailCode: "", approveTime: "2026-09-17", currentApprover: "审批通过" },
  { id: "4", billNo: "BLMFSQ2026001626", customerName: CUST, applyStatus: "待提交", approvalStatus: "", branch: BR1, orderAmount: 3600, applyTime: "2026-09-17 13:02:17", bizType: "综合类", customerType: "经销商", owner: "付康康", company: BJ, customerCode: CODE, org: ORG1, orderType: "B类免费订单", payTotal: 3600, scanned: "否", confirmedIn: "否", activityCode: "", activityName: "", activityDetailCode: "", approveTime: "", currentApprover: "待提交" },
  { id: "5", billNo: "BLMFSQ2026005746", customerName: CUST, applyStatus: "关闭", approvalStatus: "审批通过", branch: BR1, orderAmount: 252000, applyTime: "2026-09-06 11:02:59", bizType: "综合类", customerType: "经销商", owner: "李铭华", company: XA, customerCode: CODE, org: ORG1, orderType: "B类免费订单", payTotal: 252000, scanned: "否", confirmedIn: "否", activityCode: "", activityName: "", activityDetailCode: "", approveTime: "2026-09-07", currentApprover: "审批通过" },
  { id: "6", billNo: "BLMFSQ2026005745", customerName: CUST, applyStatus: "待报车", approvalStatus: "审批驳回", branch: BR1, orderAmount: 252000, applyTime: "2026-09-06 10:41:38", bizType: "综合类", customerType: "经销商", owner: "李铭华", company: XA, customerCode: CODE, org: ORG1, orderType: "B类免费订单", payTotal: 252000, scanned: "否", confirmedIn: "否", activityCode: "", activityName: "", activityDetailCode: "", approveTime: "", currentApprover: "审批驳回" },
  { id: "7", billNo: "BLMFSQ2026005550", customerName: CUST, applyStatus: "关闭", approvalStatus: "审批通过", branch: BR1, orderAmount: 93600, applyTime: "2026-08-25 17:24:46", bizType: "综合类", customerType: "经销商", owner: "李铭华", company: XA, customerCode: CODE, org: ORG1, orderType: "B类免费订单", payTotal: 93600, scanned: "否", confirmedIn: "否", activityCode: "", activityName: "", activityDetailCode: "", approveTime: "2026-08-26", currentApprover: "审批通过" },
  { id: "8", billNo: "BLMFSQ2026005549", customerName: CUST, applyStatus: "关闭", approvalStatus: "审批通过", branch: BR1, orderAmount: 57600, applyTime: "2026-08-25 17:23:52", bizType: "综合类", customerType: "经销商", owner: "李铭华", company: XA, customerCode: CODE, org: ORG1, orderType: "B类免费订单", payTotal: 57600, scanned: "是", confirmedIn: "是", activityCode: "", activityName: "", activityDetailCode: "", approveTime: "2026-08-26", currentApprover: "审批通过" },
  { id: "9", billNo: "BLMFSQ2026005546", customerName: CUST, applyStatus: "待报车", approvalStatus: "审批驳回", branch: BR1, orderAmount: 57600, applyTime: "2026-08-25 17:10:29", bizType: "综合类", customerType: "经销商", owner: "李铭华", company: XA, customerCode: CODE, org: ORG1, orderType: "B类免费订单", payTotal: 57600, scanned: "否", confirmedIn: "否", activityCode: "", activityName: "", activityDetailCode: "", approveTime: "", currentApprover: "审批驳回" },
  { id: "10", billNo: "BLMFSQ2026005150", customerName: CUST, applyStatus: "关闭", approvalStatus: "审批通过", branch: BR2, orderAmount: 23400, applyTime: "2026-07-02 15:47:55", bizType: "综合类", customerType: "经销商", owner: "李铭华", company: BJ, customerCode: CODE, org: ORG2, orderType: "B类免费订单", payTotal: 23400, scanned: "是", confirmedIn: "是", activityCode: "", activityName: "", activityDetailCode: "", approveTime: "2026-07-03", currentApprover: "审批通过" },
  { id: "11", billNo: "BLMFSQ2026000869", customerName: CUST, applyStatus: "关闭", approvalStatus: "审批通过", branch: BR2, orderAmount: 129600, applyTime: "2026-06-11 14:55:40", bizType: "综合类", customerType: "经销商", owner: "付康康", company: BJ, customerCode: CODE, org: ORG2, orderType: "B类免费订单", payTotal: 129600, scanned: "否", confirmedIn: "否", activityCode: "", activityName: "", activityDetailCode: "", approveTime: "2026-06-11", currentApprover: "审批通过" },
  { id: "12", billNo: "BLMFSQ2026000868", customerName: CUST, applyStatus: "待提交", approvalStatus: "", branch: BR2, orderAmount: 129600, applyTime: "2026-06-11 14:53:32", bizType: "综合类", customerType: "经销商", owner: "付康康", company: BJ, customerCode: CODE, org: ORG2, orderType: "B类免费订单", payTotal: 129600, scanned: "否", confirmedIn: "否", activityCode: "", activityName: "", activityDetailCode: "", approveTime: "", currentApprover: "待提交" },
  { id: "13", billNo: "BLMFSQ2026003571", customerName: CUST, applyStatus: "待报车", approvalStatus: "审批驳回", branch: BR2, orderAmount: 15000, applyTime: "2026-05-21 14:49:07", bizType: "综合类", customerType: "经销商", owner: "李铭华", company: BJ, customerCode: CODE, org: ORG2, orderType: "B类免费订单", payTotal: 15000, scanned: "否", confirmedIn: "否", activityCode: "", activityName: "", activityDetailCode: "", approveTime: "", currentApprover: "审批驳回" },
  { id: "14", billNo: "BLMFSQ2026003550", customerName: CUST, applyStatus: "关闭", approvalStatus: "审批通过", branch: BR2, orderAmount: 14040, applyTime: "2026-05-20 15:38:10", bizType: "综合类", customerType: "经销商", owner: "李铭华", company: BJ, customerCode: CODE, org: ORG2, orderType: "B类免费订单", payTotal: 14040, scanned: "是", confirmedIn: "是", activityCode: "", activityName: "", activityDetailCode: "", approveTime: "2026-05-21", currentApprover: "审批通过" },
  { id: "15", billNo: "BLMFSQ2026003548", customerName: CUST, applyStatus: "待报车", approvalStatus: "审批驳回", branch: BR2, orderAmount: 34640, applyTime: "2026-05-20 15:26:46", bizType: "综合类", customerType: "经销商", owner: "李铭华", company: BJ, customerCode: CODE, org: ORG2, orderType: "B类免费订单", payTotal: 34640, scanned: "否", confirmedIn: "否", activityCode: "", activityName: "", activityDetailCode: "", approveTime: "", currentApprover: "审批驳回" },
];

const approvalColors: Record<string, string> = {
  审批中: "bg-blue-100 text-blue-700",
  审批通过: "bg-green-100 text-green-700",
  审批驳回: "bg-red-100 text-red-700",
};
const applyColors: Record<string, string> = {
  待提交: "bg-gray-100 text-gray-600",
  待报车: "bg-amber-100 text-amber-700",
  关闭: "bg-gray-200 text-gray-500",
};

// ---------- 表单输入控件 ----------
const inputCls =
  "w-full border border-gray-300 rounded px-3 py-1.5 text-[12px] outline-none focus:border-[#9c1f1f] bg-white";

function FormField({
  label,
  required,
  children,
  wide,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className={wide ? "col-span-3" : ""}>
      <div className="text-[12px] text-gray-600 mb-1">
        {required && <span className="text-red-500 mr-0.5">*</span>}
        {label}
      </div>
      {children}
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 mt-6 mb-3 first:mt-0">
      <span className="w-1 h-3.5 bg-[#9c1f1f] rounded-sm" />
      <span className="text-[13px] font-semibold text-gray-800">{children}</span>
    </div>
  );
}

interface GoodsRow {
  id: number;
  code: string;
  name: string;
  spec: string;
  type: string;
  qty: number;
  price: number;
  discountPrice: number;
  settleAmt: number;
  discountUnit: number;
  discountTotal: number;
  total: number;
  shipStatus: string;
}

let goodsSeq = 0;
function makeGoodsRow(): GoodsRow {
  goodsSeq += 1;
  return {
    id: goodsSeq,
    code: "352010410073091",
    name: "52度红西凤酒",
    spec: "500mL×4盒",
    type: "本品",
    qty: 4,
    price: 900,
    discountPrice: 900,
    settleAmt: 3600,
    discountUnit: 0,
    discountTotal: 3600,
    total: 3600,
    shipStatus: "未关闭",
  };
}

// ---------- 新增 / 编辑 / 查看 表单弹窗 ----------
function OrderFormModal({
  mode,
  record,
  onClose,
}: {
  mode: "add" | "edit" | "view";
  record: BfRecord | null;
  onClose: () => void;
}) {
  const { annotationMode, annotations, addAnnotation } = useContext(AnnotationContext);
  const readOnly = mode === "view";
  const [toast, setToast] = useState("");
  const [goods, setGoods] = useState<GoodsRow[]>(record ? [makeGoodsRow()] : []);

  const submitNotes = annotations.filter((a) => a.page === PAGE && a.target === "提交" && a.content.trim());
  const fieldNotes = (t: string) => annotations.filter((a) => a.page === PAGE && a.target === t && a.content.trim());

  const orderTotal = goods.reduce((s, g) => s + g.total, 0);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 1800);
  };

  const title = mode === "add" ? "新增" : mode === "edit" ? "编辑" : "查看";

  return (
    <div className="fixed inset-0 z-50 bg-black/30 flex items-start justify-center overflow-auto py-8">
      <div className="bg-white rounded-lg shadow-xl w-[1120px] max-w-[95vw] flex flex-col">
        {/* header */}
        <div className="flex items-center justify-between px-5 py-3 border-b shrink-0">
          <div className="text-[15px] font-medium text-gray-800">{title} · B类免费订单</div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <IconX size={18} />
          </button>
        </div>

        {/* body */}
        <div className="px-6 py-4 overflow-auto">
          {/* 基本信息 */}
          <SectionTitle>基本信息</SectionTitle>
          <div className="grid grid-cols-3 gap-x-6 gap-y-3">
            <FormField label="客户名称" required>
              <input className={inputCls} defaultValue={record?.customerName || ""} placeholder="请选择客户名称" readOnly={readOnly} />
            </FormField>
            <FormField label="客户类型" required>
              <select className={inputCls} defaultValue={record?.customerType || ""} disabled={readOnly}>
                <option value="">请选择客户类型</option>
                <option value="经销商">经销商</option>
                <option value="专卖店/团购商">专卖店/团购商</option>
              </select>
            </FormField>
            <FormField label="订单类型" required>
              <div className="flex items-center gap-1">
                <select className={`${inputCls} bg-[#f7f8fa]`} value="B类免费订单" disabled>
                  <option value="B类免费订单">B类免费订单</option>
                </select>
                {fieldNotes("订单类型").map((n) => <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>)}
                {annotationMode && <AddAnnotationButton onClick={() => addAnnotation(PAGE, "订单类型")} />}
              </div>
            </FormField>
            <FormField label="公司主体" required>
              <select className={inputCls} defaultValue={record?.company || ""} disabled={readOnly}>
                <option value="">请选择公司主体</option>
                <option value={BJ}>{BJ}</option>
                <option value={XA}>{XA}</option>
                <option value="上海西凤酒营销管理有限公司">上海西凤酒营销管理有限公司</option>
              </select>
            </FormField>
            <FormField label="业务类型">
              <select className={inputCls} defaultValue={record?.bizType || ""} disabled={readOnly}>
                <option value="">请选择业务类型</option>
                <option value="综合类">综合类</option>
              </select>
            </FormField>
            <FormField label="负责人">
              <input className={inputCls} defaultValue={record?.owner || ""} placeholder="请选择负责人" readOnly={readOnly} />
            </FormField>
            <FormField label="职位">
              <input className={inputCls} placeholder="请输入职位" defaultValue={record ? "业务经理" : ""} readOnly={readOnly} />
            </FormField>
            <FormField label="业务部门">
              <input className={inputCls} placeholder="请输入业务部门" defaultValue={record ? "宝鸡区域" : ""} readOnly={readOnly} />
            </FormField>
            <FormField label="销售渠道" required>
              <select className={inputCls} defaultValue={record ? "流通" : ""} disabled={readOnly}>
                <option value="">请选择销售渠道</option>
                <option value="流通">流通</option>
                <option value="团购">团购</option>
                <option value="直营">直营</option>
              </select>
            </FormField>
            <FormField label="渠道类型" required>
              <select className={inputCls} defaultValue={record ? "流通" : ""} disabled={readOnly}>
                <option value="">请选择渠道类型</option>
                <option value="流通">流通</option>
                <option value="团购">团购</option>
              </select>
            </FormField>
            <div />
            <FormField label="备注" wide>
              <textarea className={`${inputCls} resize-none`} rows={3} placeholder="请输入备注" readOnly={readOnly} />
            </FormField>
            <FormField label="附件" wide>
              <div className="flex items-center gap-2">
                <button disabled={readOnly} className="border border-gray-300 rounded px-3 py-1.5 text-[12px] text-gray-600 hover:bg-gray-50 disabled:opacity-50">选择文件</button>
                <span className="text-[12px] text-gray-400">未选择任何文件</span>
              </div>
              <div className="text-[11px] text-gray-400 mt-1">请上传: pdf,docx,xlsx,ppt,png,jpg 等类型</div>
            </FormField>
          </div>

          {/* 发运信息 */}
          <SectionTitle>发运信息</SectionTitle>
          <div className="grid grid-cols-3 gap-x-6 gap-y-3">
            <FormField label="收货地址" required wide>
              <select className={inputCls} disabled={readOnly}>
                <option value="">请选择收货地址</option>
                <option>宝鸡市渭滨区经二路 联系电话：15699919999</option>
              </select>
            </FormField>
            <FormField label="客户收货联系人" required>
              <input className={inputCls} placeholder="请输入客户收货联系人" readOnly={readOnly} />
            </FormField>
            <FormField label="联系电话">
              <input className={inputCls} placeholder="请输入联系电话" readOnly={readOnly} />
            </FormField>
            <FormField label="发货时间">
              <input className={inputCls} placeholder="请选择日期" readOnly={readOnly} />
            </FormField>
            <FormField label="是否报车">
              <select className={inputCls} disabled={readOnly}>
                <option value="">请选择是否报车</option>
                <option value="是">是</option>
                <option value="否">否</option>
              </select>
            </FormField>
            <FormField label="报车时间">
              <input className={inputCls} placeholder="请选择日期" readOnly={readOnly} />
            </FormField>
            <FormField label="驾驶证号">
              <input className={inputCls} placeholder="请输入驾驶证号" readOnly={readOnly} />
            </FormField>
            <FormField label="承运人">
              <input className={inputCls} placeholder="请输入承运人" readOnly={readOnly} />
            </FormField>
            <FormField label="承运人电话">
              <input className={inputCls} placeholder="请输入承运人电话" readOnly={readOnly} />
            </FormField>
            <FormField label="承运人车号">
              <input className={inputCls} placeholder="请输入承运人车号" readOnly={readOnly} />
            </FormField>
          </div>

          {/* 开票信息 */}
          <SectionTitle>开票信息</SectionTitle>
          <div className="grid grid-cols-3 gap-x-6 gap-y-3">
            <FormField label="开票方式" required>
              <select className={inputCls} disabled={readOnly}>
                <option value="">请选择开票方式</option>
                <option value="增值税专用发票">增值税专用发票</option>
                <option value="增值税普通发票">增值税普通发票</option>
              </select>
            </FormField>
            <FormField label="开票时间">
              <input className={inputCls} placeholder="请选择日期" readOnly={readOnly} />
            </FormField>
            <FormField label="开票人">
              <input className={inputCls} placeholder="请输入开票人" readOnly={readOnly} />
            </FormField>
          </div>

          {/* 商品信息 */}
          <SectionTitle>商品信息</SectionTitle>
          {!readOnly && (
            <div className="flex items-center gap-2 mb-2">
              <button
                onClick={() => setGoods((g) => [...g, makeGoodsRow()])}
                className="bg-[#9c1f1f] text-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-[#811919]"
              >
                <IconPlus size={12} /> 添加商品
              </button>
              <button
                onClick={() => setGoods([])}
                className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded hover:bg-gray-50"
              >
                清空
              </button>
            </div>
          )}
          <div className="overflow-x-auto border border-gray-200 rounded">
            <table className="w-full text-[12px] border-collapse">
              <thead>
                <tr className="bg-[#fafafa]">
                  {["行号", "产品编码", "产品名称", "规格", "类型", "数量（瓶/盒）", "单价", "折后价", "实际计算金额", "折扣后单价", "折扣后总价", "总金额", "发货状态", "操作"].map((h) => (
                    <th key={h} className="border-b border-r px-3 py-2 text-left font-medium text-gray-600 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {goods.map((g, i) => (
                  <tr key={g.id} className="border-b">
                    <td className="border-r px-3 py-2">{i + 1}</td>
                    <td className="border-r px-3 py-2 whitespace-nowrap">{g.code}</td>
                    <td className="border-r px-3 py-2 whitespace-nowrap">{g.name}</td>
                    <td className="border-r px-3 py-2 whitespace-nowrap">{g.spec}</td>
                    <td className="border-r px-3 py-2">{g.type}</td>
                    <td className="border-r px-3 py-2 text-right">{g.qty}</td>
                    <td className="border-r px-3 py-2 text-right">{g.price}</td>
                    <td className="border-r px-3 py-2 text-right">{g.discountPrice}</td>
                    <td className="border-r px-3 py-2 text-right">{g.settleAmt}</td>
                    <td className="border-r px-3 py-2 text-right">{g.discountUnit}</td>
                    <td className="border-r px-3 py-2 text-right">{g.discountTotal}</td>
                    <td className="border-r px-3 py-2 text-right">{g.total}</td>
                    <td className="border-r px-3 py-2">{g.shipStatus}</td>
                    <td className="px-3 py-2">
                      {readOnly ? (
                        <span className="text-gray-300">—</span>
                      ) : (
                        <button
                          onClick={() => setGoods((rows) => rows.filter((r) => r.id !== g.id))}
                          className="text-[#9c1f1f] hover:text-[#811919] flex items-center gap-0.5"
                        >
                          <IconTrash size={12} /> 删除
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {goods.length === 0 && (
                  <tr>
                    <td colSpan={14} className="px-3 py-8 text-center text-gray-400">暂无商品，请点击「添加商品」</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* 结算信息 —— 保持不变 */}
          <SectionTitle>结算信息</SectionTitle>
          <div className="grid grid-cols-3 gap-x-6 gap-y-3">
            <FormField label="订单总金额（元）：">
              <div className="flex items-center gap-1">
                <input className={`${inputCls} bg-[#f7f8fa]`} value={orderTotal} readOnly />
                {fieldNotes("订单总金额").map((n) => <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>)}
                {annotationMode && <AddAnnotationButton onClick={() => addAnnotation(PAGE, "订单总金额")} />}
              </div>
            </FormField>
            <FormField label="应付合计（元）：">
              <div className="flex items-center gap-1">
                <input className={`${inputCls} bg-[#f7f8fa]`} value={orderTotal} readOnly />
                {fieldNotes("应付合计").map((n) => <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>)}
                {annotationMode && <AddAnnotationButton onClick={() => addAnnotation(PAGE, "应付合计")} />}
              </div>
            </FormField>
            <FormField label="实际结算金额（元）：">
              <div className="flex items-center gap-1">
                <input className={`${inputCls} bg-[#f7f8fa]`} value={orderTotal} readOnly />
                {fieldNotes("实际结算金额").map((n) => <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>)}
                {annotationMode && <AddAnnotationButton onClick={() => addAnnotation(PAGE, "实际结算金额")} />}
              </div>
            </FormField>
          </div>

          {/* 结算方式 —— 保持不变 */}
          <SectionTitle>结算方式</SectionTitle>
          <div className="grid grid-cols-3 gap-x-6 gap-y-3">
            <FormField label="B类资金账户实际支付（元）：">
              <div className="flex items-center gap-1">
                <input className={`${inputCls} bg-[#f7f8fa]`} value={orderTotal} readOnly />
                {fieldNotes("B类资金账户实际支付").map((n) => <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>)}
                {annotationMode && <AddAnnotationButton onClick={() => addAnnotation(PAGE, "B类资金账户实际支付")} />}
              </div>
            </FormField>
          </div>
        </div>

        {/* footer 按钮 */}
        <div className="flex items-center justify-end gap-3 px-6 py-3 border-t shrink-0">
          {toast && <span className="mr-auto text-[12px] text-green-600">{toast}</span>}
          {readOnly ? (
            <button onClick={onClose} className="px-5 py-1.5 text-[12px] border border-gray-300 rounded hover:bg-gray-50">关闭</button>
          ) : (
            <>
              <button onClick={() => flash("已暂存")} className="px-5 py-1.5 text-[12px] border border-gray-300 rounded hover:bg-gray-50">暂存</button>
              <div className="flex items-center gap-1">
                <button onClick={() => flash("已提交，发起审批流程")} className="px-5 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">提交</button>
                {submitNotes.map((n) => <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>)}
                {annotationMode && <AddAnnotationButton onClick={() => addAnnotation(PAGE, "提交")} />}
              </div>
              <button onClick={onClose} className="px-5 py-1.5 text-[12px] border border-gray-300 rounded hover:bg-gray-50">关闭</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function ExportModal({ onClose }: { onClose: () => void }) {
  const [progress, setProgress] = useState(0);
  React.useEffect(() => {
    const t = setInterval(() => setProgress((p) => (p >= 100 ? 100 : p + 20)), 240);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-xl w-[380px] p-5">
        <div className="text-[14px] font-medium text-gray-800 mb-4">导出 B类免费订单</div>
        <div className="h-2 bg-gray-100 rounded overflow-hidden">
          <div className="h-full bg-[#9c1f1f] transition-all" style={{ width: `${progress}%` }} />
        </div>
        <div className="text-[12px] text-gray-500 mt-2">{progress >= 100 ? "导出完成" : `导出中… ${progress}%`}</div>
        <div className="flex justify-end mt-4">
          <button onClick={onClose} className="px-4 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">关闭</button>
        </div>
      </div>
    </div>
  );
}

export function BClassFreeOrderView() {
  const { annotationMode, annotations, addAnnotation } = useContext(AnnotationContext);
  const [searchBill, setSearchBill] = useState("");
  const [searchCustomer, setSearchCustomer] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [form, setForm] = useState<{ mode: "add" | "edit" | "view"; record: BfRecord | null } | null>(null);
  const [showExport, setShowExport] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const filtered = useMemo(
    () =>
      BF_RECORDS.filter((r) => {
        if (searchBill && !r.billNo.includes(searchBill)) return false;
        if (searchCustomer && !r.customerName.includes(searchCustomer)) return false;
        if (filterStatus && r.applyStatus !== filterStatus) return false;
        return true;
      }),
    [searchBill, searchCustomer, filterStatus]
  );

  const allChecked = filtered.length > 0 && filtered.every((r) => selected.has(r.id));
  const toggleAll = () => {
    if (allChecked) setSelected(new Set());
    else setSelected(new Set(filtered.map((r) => r.id)));
  };
  const toggleOne = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const orderTypeNotes = annotations.filter((a) => a.page === PAGE && a.target === "订单类型" && a.content.trim());
  const dash = (v: string) => v || "　";

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#f0f2f5]">
      {/* 页头 */}
      <div className="bg-white border-b px-4 py-3 shrink-0">
        <div className="text-[14px] font-medium text-gray-800">B类免费订单</div>
      </div>

      {/* 筛选栏 */}
      <div className="bg-white border-b px-4 py-3 shrink-0 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 border border-gray-300 rounded bg-white px-2 py-1.5">
          <IconSearch size={13} className="text-gray-400" />
          <input value={searchBill} onChange={(e) => setSearchBill(e.target.value)} placeholder="请输入单据编号" className="text-[12px] outline-none w-44" />
        </div>
        <input value={searchCustomer} onChange={(e) => setSearchCustomer(e.target.value)} placeholder="请输入客户名称" className="text-[12px] outline-none border border-gray-300 rounded px-2 py-1.5 w-56" />
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white">
          <option value="">请选择需货申请状态</option>
          {BF_APPLY_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <button className="bg-[#9c1f1f] text-white px-4 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-[#811919]">
          <IconSearch size={12} /> 查询
        </button>
        <button onClick={() => { setSearchBill(""); setSearchCustomer(""); setFilterStatus(""); }} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50">
          <IconReset size={12} /> 重置
        </button>
      </div>

      {/* 操作按钮 */}
      <div className="bg-white border-b px-4 py-2.5 shrink-0 flex items-center gap-2">
        <button onClick={() => setForm({ mode: "add", record: null })} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded hover:bg-gray-50">新增</button>
        <button onClick={() => setShowExport(true)} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50">
          <IconDownload size={12} /> 导出
        </button>
        {selected.size > 0 && <span className="text-[12px] text-gray-500 ml-2">已选 {selected.size} 项</span>}
      </div>

      {/* 表格 */}
      <div className="flex-1 overflow-auto">
        <table className="w-full text-[12px] border-collapse bg-white">
          <thead className="sticky top-0 z-10">
            <tr>
              <th className="border-b border-r px-3 py-2 bg-[#fafafa] w-10 text-center">
                <input type="checkbox" checked={allChecked} onChange={toggleAll} />
              </th>
              {["单据编号", "客户名称", "需货申请状态", "审批状态", "分公司", "订单金额", "申请时间", "业务类型", "客户类型", "负责人", "公司主体", "客户编码", "所属组织"].map((h) => (
                <th key={h} className="border-b border-r px-3 py-2 text-left font-medium text-gray-600 whitespace-nowrap bg-[#fafafa]">{h}</th>
              ))}
              <th className="border-b border-r px-3 py-2 text-left font-medium text-gray-600 whitespace-nowrap bg-[#fafafa]">
                <div className="flex items-center gap-1">
                  <span>订单类型</span>
                  {orderTypeNotes.map((n) => <AnnotationBadge key={n.id}>{n.content}</AnnotationBadge>)}
                  {annotationMode && <AddAnnotationButton onClick={() => addAnnotation(PAGE, "订单类型")} />}
                </div>
              </th>
              {["支付总额", "是否已扫码", "确认入库", "活动编码", "活动名称", "活动明细编码", "审批通过时间", "当前审批人", "操作"].map((h) => (
                <th key={h} className="border-b border-r px-3 py-2 text-left font-medium text-gray-600 whitespace-nowrap bg-[#fafafa]">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id} className={`hover:bg-[#fef9f9] border-b ${selected.has(r.id) ? "bg-[#fef9f9]" : ""}`}>
                <td className="border-r px-3 py-2 text-center">
                  <input type="checkbox" checked={selected.has(r.id)} onChange={() => toggleOne(r.id)} />
                </td>
                <td className="border-r px-3 py-2 text-[#9c1f1f] whitespace-nowrap">{r.billNo}</td>
                <td className="border-r px-3 py-2 max-w-[180px] truncate" title={r.customerName}>{r.customerName}</td>
                <td className="border-r px-3 py-2">
                  <span className={`inline-block rounded px-2 py-0.5 text-[11px] ${applyColors[r.applyStatus] || "bg-gray-100 text-gray-600"}`}>{r.applyStatus}</span>
                </td>
                <td className="border-r px-3 py-2">
                  {r.approvalStatus ? <span className={`inline-block rounded px-2 py-0.5 text-[11px] ${approvalColors[r.approvalStatus] || "bg-gray-100 text-gray-600"}`}>{r.approvalStatus}</span> : "　"}
                </td>
                <td className="border-r px-3 py-2 whitespace-nowrap">{r.branch}</td>
                <td className="border-r px-3 py-2 text-right">{r.orderAmount.toLocaleString()}</td>
                <td className="border-r px-3 py-2 whitespace-nowrap text-gray-500">{r.applyTime}</td>
                <td className="border-r px-3 py-2">{r.bizType}</td>
                <td className="border-r px-3 py-2">{r.customerType}</td>
                <td className="border-r px-3 py-2 whitespace-nowrap">{r.owner}</td>
                <td className="border-r px-3 py-2 max-w-[160px] truncate" title={r.company}>{r.company}</td>
                <td className="border-r px-3 py-2 text-[#9c1f1f] whitespace-nowrap">{r.customerCode}</td>
                <td className="border-r px-3 py-2 whitespace-nowrap">{r.org}</td>
                <td className="border-r px-3 py-2 whitespace-nowrap">
                  <span className="inline-block rounded px-2 py-0.5 text-[11px] bg-[#fbeaea] text-[#9c1f1f]">{r.orderType}</span>
                </td>
                <td className="border-r px-3 py-2 text-right">{r.payTotal.toLocaleString()}</td>
                <td className="border-r px-3 py-2 text-center">{r.scanned}</td>
                <td className="border-r px-3 py-2 text-center">{r.confirmedIn}</td>
                <td className="border-r px-3 py-2 whitespace-nowrap">{dash(r.activityCode)}</td>
                <td className="border-r px-3 py-2 whitespace-nowrap">{dash(r.activityName)}</td>
                <td className="border-r px-3 py-2 whitespace-nowrap">{dash(r.activityDetailCode)}</td>
                <td className="border-r px-3 py-2 whitespace-nowrap text-gray-500">{dash(r.approveTime)}</td>
                <td className="border-r px-3 py-2 whitespace-nowrap">{r.currentApprover}</td>
                <td className="px-3 py-2 whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    <button onClick={() => setForm({ mode: "view", record: r })} className="text-[11px] text-[#9c1f1f] hover:underline">查看</button>
                    {r.approvalStatus === "审批通过" && (
                      <button className="text-[11px] text-[#9c1f1f] hover:underline">发货详情</button>
                    )}
                    {(r.applyStatus === "待提交" || r.approvalStatus === "审批驳回") && (
                      <button onClick={() => setForm({ mode: "edit", record: r })} className="text-[11px] text-[#9c1f1f] hover:underline">编辑</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={23} className="px-3 py-10 text-center text-gray-400 text-[13px]">暂无数据</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* 分页 */}
      <div className="bg-white border-t px-4 py-2.5 shrink-0 flex items-center justify-end gap-4 text-[12px] text-gray-500">
        <span>共 38 条</span>
        <span className="border border-gray-300 rounded px-2 py-1">15条/页</span>
        <div className="flex items-center gap-1">
          <button className="w-6 h-6 border border-gray-300 rounded">{"<"}</button>
          <button className="w-6 h-6 border border-[#9c1f1f] text-[#9c1f1f] rounded">1</button>
          <button className="w-6 h-6 border border-gray-300 rounded">2</button>
          <button className="w-6 h-6 border border-gray-300 rounded">3</button>
          <button className="w-6 h-6 border border-gray-300 rounded">{">"}</button>
        </div>
        <span>前往</span>
        <input className="w-10 border border-gray-300 rounded px-1 py-0.5 text-center" defaultValue={1} />
        <span>页</span>
      </div>

      {form && <OrderFormModal mode={form.mode} record={form.record} onClose={() => setForm(null)} />}
      {showExport && <ExportModal onClose={() => setShowExport(false)} />}
    </div>
  );
}
