// CRM-MCP-PROBE-1203-01
import React, { useMemo, useState, useSyncExternalStore } from "react"
import {
  Check,
  FileText,
  ImagePlus,
  Plus,
  RotateCcw,
  ScanLine,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react"
import {
  A,
  AnnPage,
  ExportButton,
  FilterBar,
  SubAnn,
  exportCsv,
} from "./WebFilterBar"
import {
  FormDrawer,
  FormField,
  FormSection,
  MD_PRODUCTS,
  PickField,
  PickerMultiModal,
  formCtl,
  srcProduct,
  type PickSource,
} from "./FormKit"
import { CURRENT_USER, nowStr } from "./LogReport"
import {
  DEALER_POOL,
  SEED as DISTRIBUTORS,
  type Dealer,
} from "./ChannelDistributorView"

export type Approval = "未发起" | "审批中" | "审批通过" | "已驳回"
export type OrderStatus = "待经销商确认" | "待审批" | "待发货" | "已发货" | "已完成" | "已关闭"
export type ApprovalNode = "渠道分销商确认" | "实际发货经销商确认" | "厂家业务员审核"
export type FlowLog = {
  node: string
  action: "提交" | "通过" | "驳回" | "退回" | "待审批"
  user: string
  time: string
  remark?: string
  dealerCode?: string
}
export type Line = {
  code: string
  name: string
  spec: string
  price: number
  qty: number
  stock: number
  posted: number
}
export type Order = {
  code: string
  dealer: Dealer
  channel: string
  distributor: Dealer
  address: string
  contact: string
  phone: string
  shipper?: Dealer
  subject: string
  lines: Line[]
  date: string
  budgetLog: "是" | "否"
  status: OrderStatus
  approval: Approval
  flowCode: string
  remark: string
  images: string[]
  attachment: string
  opinion?: string
  node?: ApprovalNode
  logs: FlowLog[]
  orderedAt?: string
}
// 原型中厂家业务员由固定人员扮演
export const FACTORY = { name: "李倩", role: "厂家业务员" }

const CHANNELS = ["流通", "团购", "商超", "餐饮"]
const SUBJECT_OF: Record<string, string> = {
  西安分公司: "西安西凤酒销售有限公司",
  北京分公司: "北京西凤酒营销管理有限公司",
  江苏分公司: "上海西凤酒营销管理有限公司",
  山东分公司: "上海西凤酒营销管理有限公司",
}
const subjectOf = (d: Dealer) =>
  SUBJECT_OF[d.branch] ?? "西安西凤酒销售有限公司"
const PRICE: Record<string, number> = {
  "352010410091071": 182.5,
  "352010410091072": 130,
  "352010410091078": 150,
  "352010410091080": 67.5,
}
const STOCK: Record<string, number> = {
  "352010410091071": 1200,
  "352010410091072": 860,
  "352010410091078": 540,
  "352010410091080": 2400,
}
const prod = (code: string, qty: number, posted = 0): Line => {
  const p = MD_PRODUCTS.find((x) => x.code === code)!
  return {
    code,
    name: p.name,
    spec: p.spec,
    price: PRICE[code] ?? 100,
    qty,
    stock: STOCK[code] ?? 300,
    posted,
  }
}
const dealer = (code: string) => DEALER_POOL.find((d) => d.code === code)!
const fullAddr = (d: Dealer) =>
  `${d.province}${d.city}${d.district}${d.address}`
// 分销商（下单经销商）候选：排除已在渠道分销商管理中的经销商
const BIG_DEALERS = DEALER_POOL.filter(
  (d) => !DISTRIBUTORS.some((x) => x.code === d.code),
)
export const distOrderMaster = {
  channels: CHANNELS,
  buyers: BIG_DEALERS,
  distributors: DISTRIBUTORS.filter((d) => d.status === "启用"),
  products: MD_PRODUCTS.filter((p) => p.kind === "正品"),
  line: prod,
  subjectOf,
  fullAddr,
}

const mk = (
  o: Omit<Order, "address" | "contact" | "phone" | "subject" | "images" | "attachment" | "logs"> & Partial<Order>,
): Order => ({
  logs: [],
  address: fullAddr(o.dealer),
  contact: o.dealer.owner,
  phone: o.dealer.phone,
  subject: subjectOf(o.dealer),
  images: ["收货凭证.jpg"],
  attachment: "",
  ...o,
})
const D = DISTRIBUTORS
const sub = (user: string, time: string): FlowLog => ({
  node: "提交",
  action: "提交",
  user,
  time,
})
const SEED_ORDERS: Order[] = [
  mk({
    code: "DSDD2026120300000123",
    dealer: dealer("XFJ00006655"),
    distributor: D[0],
    shipper: dealer("XFJ00006702"),
    channel: "流通",
    date: "2026-12-03",
    subject: subjectOf(dealer("XFJ00006655")),
    lines: [prod("352010410091071", 12), prod("352010410091078", 6)],
    status: "待经销商确认",
    approval: "未发起",
    budgetLog: "否",
    flowCode: "",
    remark: "门店补货，分两款配送",
    node: "实际发货经销商确认",
    logs: [
      sub("王海涛", "2026-12-03 10:00:00"),
      {
        node: "渠道分销商确认",
        action: "通过",
        user: D[0].owner,
        time: "2026-12-03 10:12:00",
        dealerCode: D[0].code,
        remark: "指定任丘市华岐酒类有限公司发货",
      },
      {
        node: "实际发货经销商确认",
        action: "待审批",
        user: dealer("XFJ00006702").owner,
        time: "",
      },
    ],
  }),
  mk({
    code: "DSDD2026120200000121",
    dealer: dealer("XFJ00006520"),
    channel: "团购",
    distributor: D[0],
    lines: [prod("352010410091078", 18), prod("352010410091080", 12)],
    date: "2026-12-02",
    budgetLog: "否",
    status: "待经销商确认",
    approval: "未发起",
    flowCode: "",
    remark: "团购客户节前备货",
    node: "渠道分销商确认",
    logs: [
      sub("王海涛", "2026-12-02 10:15:00"),
      { node: "渠道分销商确认", action: "待审批", user: D[0].owner, time: "" },
    ],
  }),
  mk({
    code: "DSDD2026120100000120",
    dealer: dealer("XFJ00006655"),
    channel: "流通",
    distributor: D[1],
    shipper: D[1],
    lines: [prod("352010410091072", 24)],
    date: "2026-12-01",
    budgetLog: "否",
    status: "待发货",
    approval: "审批通过",
    flowCode: "LC20261201000220",
    remark: "首批铺货，按约定地址配送",
    logs: [
      sub("王海涛", "2026-12-01 09:00:00"),
      {
        node: "渠道分销商确认",
        action: "通过",
        user: D[1].owner,
        time: "2026-12-01 10:05:00",
        remark: "本渠道分销商发货",
      },
      {
        node: "厂家业务员审核",
        action: "通过",
        user: FACTORY.name,
        time: "2026-12-01 11:10:00",
      },
    ],
  }),
  mk({
    code: "DSDD2026120300000006",
    dealer: dealer("XFJ00006702"),
    channel: "流通",
    distributor: D[0],
    lines: [prod("352010410091071", 48), prod("352010410091072", 24)],
    date: "2026-12-03",
    budgetLog: "否",
    status: "待经销商确认",
    approval: "未发起",
    flowCode: "",
    remark: "春节备货",
    node: "渠道分销商确认",
    logs: [
      sub("刘志远", "2026-12-03 09:20:11"),
      { node: "渠道分销商确认", action: "待审批", user: D[0].owner, time: "" },
    ],
  }),
  mk({
    code: "DSDD2026120200000008",
    dealer: dealer("XFJ00006655"),
    channel: "流通",
    distributor: D[1],
    shipper: dealer("XFJ00002688"),
    lines: [prod("352010410091078", 30)],
    date: "2026-12-02",
    budgetLog: "否",
    status: "待经销商确认",
    approval: "未发起",
    flowCode: "",
    node: "实际发货经销商确认",
    logs: [
      sub("何磊", "2026-12-02 10:05:40"),
      {
        node: "渠道分销商确认",
        action: "通过",
        user: D[1].owner,
        time: "2026-12-02 11:30:02",
        remark: "实际发货经销商：北京朝阳区凤香酒业有限公司",
      },
      {
        node: "实际发货经销商确认",
        action: "待审批",
        user: dealer("XFJ00002688").owner,
        time: "",
      },
    ],
  }),
  mk({
    code: "DSDD2026120100000007",
    dealer: dealer("XFJ00006520"),
    channel: "团购",
    distributor: D[2],
    shipper: D[2],
    lines: [prod("352010410091071", 24)],
    date: "2026-12-01",
    budgetLog: "否",
    status: "待审批",
    approval: "审批中",
    flowCode: "LC20261201000102",
    node: "厂家业务员审核",
    logs: [
      sub("杨帆", "2026-12-01 14:12:09"),
      {
        node: "渠道分销商确认",
        action: "通过",
        user: D[2].owner,
        time: "2026-12-01 15:40:33",
        remark: "实际发货经销商：本渠道分销商",
      },
      {
        node: "厂家业务员审核",
        action: "待审批",
        user: FACTORY.name,
        time: "",
      },
    ],
  }),
  mk({
    code: "DSDD2026112800000005",
    dealer: dealer("XFJ00002689"),
    channel: "团购",
    distributor: D[1],
    shipper: dealer("XFJ00006702"),
    lines: [prod("352010410091078", 36)],
    date: "2026-11-28",
    budgetLog: "否",
    status: "待发货",
    approval: "审批通过",
    flowCode: "LC20261128000098",
    logs: [
      sub("刘志远", "2026-11-28 09:02:16"),
      {
        node: "渠道分销商确认",
        action: "通过",
        user: D[1].owner,
        time: "2026-11-28 10:15:20",
        remark: "实际发货经销商：任丘市华岐酒类有限公司",
      },
      {
        node: "实际发货经销商确认",
        action: "通过",
        user: dealer("XFJ00006702").owner,
        time: "2026-11-28 13:47:51",
      },
      {
        node: "厂家业务员审核",
        action: "通过",
        user: FACTORY.name,
        time: "2026-11-28 16:20:05",
      },
    ],
  }),
  mk({
    code: "DSDD2026112000000004",
    dealer: dealer("XFJ00007360"),
    channel: "流通",
    distributor: D[2],
    shipper: D[2],
    lines: [prod("352010410091071", 60, 36), prod("352010410091080", 30, 30)],
    date: "2026-11-20",
    budgetLog: "否",
    status: "已发货",
    approval: "审批通过",
    flowCode: "LC20261120000071",
    logs: [
      sub("陈晨", "2026-11-20 08:51:37"),
      {
        node: "渠道分销商确认",
        action: "通过",
        user: D[2].owner,
        time: "2026-11-20 10:08:44",
        remark: "实际发货经销商：本渠道分销商",
      },
      {
        node: "厂家业务员审核",
        action: "通过",
        user: FACTORY.name,
        time: "2026-11-20 14:33:18",
      },
    ],
  }),
  mk({
    code: "DSDD2026111100000003",
    dealer: dealer("XFJ00006702"),
    channel: "流通",
    distributor: D[0],
    shipper: dealer("XFJ00002690"),
    lines: [prod("352010410091072", 24, 24)],
    date: "2026-11-11",
    budgetLog: "是",
    status: "已完成",
    approval: "审批通过",
    flowCode: "LC20261111000045",
    logs: [
      sub("刘志远", "2026-11-11 09:30:00"),
      {
        node: "渠道分销商确认",
        action: "通过",
        user: D[0].owner,
        time: "2026-11-11 10:12:41",
        remark: "实际发货经销商：西安雁塔区盛世名酒行",
      },
      {
        node: "实际发货经销商确认",
        action: "通过",
        user: dealer("XFJ00002690").owner,
        time: "2026-11-11 11:05:19",
      },
      {
        node: "厂家业务员审核",
        action: "通过",
        user: FACTORY.name,
        time: "2026-11-11 15:26:02",
      },
    ],
  }),
  mk({
    code: "DSDD2026110500000002",
    dealer: dealer("XFJ00007304"),
    channel: "商超",
    distributor: D[3],
    shipper: D[3],
    lines: [prod("352010410091080", 12)],
    date: "2026-11-05",
    budgetLog: "否",
    status: "已关闭",
    approval: "已驳回",
    flowCode: "LC20261105000023",
    opinion: "价格政策不符",
    logs: [
      sub("高峰", "2026-11-05 09:12:55"),
      {
        node: "渠道分销商确认",
        action: "通过",
        user: D[3].owner,
        time: "2026-11-05 10:40:13",
        remark: "实际发货经销商：本渠道分销商",
      },
      {
        node: "厂家业务员审核",
        action: "驳回",
        user: FACTORY.name,
        time: "2026-11-05 16:02:47",
        remark: "价格政策不符",
      },
    ],
  }),
]

// 分销订单列表与「系统管理 → 分销订单审批」共享的订单数据
function demoOrders(): Order[] {
  const orders = structuredClone(SEED_ORDERS)
  const base = orders.find((o) => o.code.endsWith("0121"))!
  const delegated = dealer("XFJ00006702")
  for (const [i, scenario] of [
    "本方发货",
    "委托发货",
    "退回重选",
    "业务员驳回",
  ].entries()) {
    let sample: Order = {
      ...structuredClone(base),
      code: `DSDD202612020000013${i}`,
      remark: `演示：${scenario}`,
    }
    sample = stepApproval(
      sample,
      true,
      "",
      i === 0 ? base.distributor : delegated,
      "2026-12-02 10:20:00",
    ).next
    if (i > 0)
      sample = stepApproval(
        sample,
        i !== 2,
        i === 2 ? "库存不足，请重新指定" : "",
        undefined,
        "2026-12-02 10:30:00",
      ).next
    if (i === 3)
      sample = stepApproval(
        sample,
        false,
        "请核对订货数量",
        undefined,
        "2026-12-02 10:40:00",
      ).next
    orders.unshift(sample)
  }
  const incoming = [
    ["0140", "XFJ00006520", D[0], "团购", "352010410091078", 18, "团购备货"],
    ["0141", "XFJ00006655", D[1], "流通", "352010410091071", 36, "门店补货"],
    ["0142", "XFJ00006702", D[2], "商超", "352010410091080", 24, "商超陈列"],
    ["0143", "XFJ00007360", D[0], "餐饮", "352010410091072", 12, "餐饮配送"],
  ] as const
  return [
    ...incoming.map(
      ([suffix, buyer, distributor, channel, product, qty, remark]) => {
        const order = mk({
          code: `DSDD202612030000${suffix}`,
          dealer: dealer(buyer),
          distributor,
          channel,
          lines: [prod(product, qty)],
          date: "2026-12-03",
          budgetLog: "否",
          flowCode: "",
          status: "待经销商确认",
          approval: "未发起",
          node: "渠道分销商确认",
          remark,
          logs: [
            sub("王海涛", "2026-12-03 10:00:00"),
            {
              node: "渠道分销商确认",
              action: "待审批",
              user: distributor.owner,
              time: "",
            },
          ],
        })
        return suffix === "0143"
          ? stepApproval(order, true, "", delegated, "2026-12-03 10:15:00").next
          : order
      },
    ),
    ...orders,
  ]
}
let STORE: Order[] = demoOrders()
const subs = new Set<() => void>()
export const distOrderStore = {
  get: () => STORE,
  set: (next: Order[]) => {
    STORE = next
    subs.forEach((f) => f())
  },
  sub: (f: () => void) => {
    subs.add(f)
    return () => {
      subs.delete(f)
    }
  },
}
export const useDistOrders = () =>
  useSyncExternalStore(distOrderStore.sub, distOrderStore.get)
export function restoreDemoOrders() {
  const samples = demoOrders(),
    ids = new Set(samples.map((o) => o.code))
  distOrderStore.set([...STORE.filter((o) => !ids.has(o.code)), ...samples])
}

/** 审批流：渠道分销商确认（选实际发货经销商）→ 选他人则由该经销商审批 → 厂家业务员审核。 */
export function stepApproval(
  o: Order,
  pass: boolean,
  opinion: string,
  shipper?: Dealer,
  t = nowStr(),
): {
  next: Order
  tip: string
} {
  const pending = o.logs.filter((x) => x.action !== "待审批")
  const actor =
    o.node === "渠道分销商确认"
      ? o.distributor.owner
      : o.node === "实际发货经销商确认"
        ? o.shipper!.owner
        : FACTORY.name
  const done = (action: FlowLog["action"], remark?: string): FlowLog => ({
    node: o.node!,
    action,
    user: actor,
    time: t,
    remark: remark || undefined,
    dealerCode:
      o.node === "渠道分销商确认"
        ? o.distributor.code
        : o.node === "实际发货经销商确认"
          ? o.shipper?.code
          : undefined,
  })
  const toNode = (node: ApprovalNode, user: string): FlowLog => ({
    node,
    action: "待审批",
    user,
    time: "",
  })
  const close = (): Order => ({
    ...o,
    node: undefined,
    approval: "已驳回",
    status: "已关闭",
    opinion,
    logs: [...pending, done("驳回", opinion)],
  })
  const formal = {
    flowCode: `LC${o.code.replace(/^DSDD/, "")}`,
    status: "待审批",
    approval: "审批中",
  } as const
  if (o.node === "渠道分销商确认") {
    if (!pass)
      return {
        next: { ...close(), approval: "未发起" },
        tip: "订单已驳回，未发起审批流",
      }
    if (!shipper) return { next: o, tip: "请选择实际发货经销商" }
    const self = shipper!.code === o.distributor.code
    const node: ApprovalNode = self ? "厂家业务员审核" : "实际发货经销商确认"
    return {
      next: {
        ...o,
        ...(self ? formal : {}),
        shipper,
        node,
        logs: [
          ...pending,
          done(
            "通过",
            [
              `实际发货经销商：${self ? "本渠道分销商" : shipper!.name}`,
              opinion,
            ]
              .filter(Boolean)
              .join("；"),
          ),
          toNode(node, self ? FACTORY.name : shipper!.owner),
        ],
      },
      tip: self
        ? "已选择本渠道分销商发货，进入厂家业务员审核"
        : `已提交给「${shipper!.name}」审批`,
    }
  }
  if (o.node === "实际发货经销商确认") {
    // 实际发货经销商不同意时退回渠道分销商重新选择
    if (!pass)
      return {
        next: {
          ...o,
          shipper: undefined,
          node: "渠道分销商确认",
          logs: [
            ...pending,
            done("退回", opinion),
            toNode("渠道分销商确认", o.distributor.owner),
          ],
        },
        tip: "已退回渠道分销商重新选择实际发货经销商",
      }
    return {
      next: {
        ...o,
        ...formal,
        node: "厂家业务员审核",
        logs: [
          ...pending,
          done("通过", opinion),
          toNode("厂家业务员审核", FACTORY.name),
        ],
      },
      tip: "实际发货经销商已同意，进入厂家业务员审核",
    }
  }
  if (!pass) return { next: close(), tip: "已驳回" }
  return {
    next: {
      ...o,
      node: undefined,
      approval: "审批通过",
      status: "待发货",
      logs: [...pending, done("通过", opinion)],
    },
    tip: "厂家业务员审核通过，订单待发货",
  }
}

const APPROVAL_STYLE: Record<Approval, string> = {
  未发起: "text-gray-500",
  审批中: "text-amber-600",
  审批通过: "text-green-600",
  已驳回: "text-rose-500",
}
const th = "whitespace-nowrap border-b border-r px-3 py-2 font-medium"
const td = "whitespace-nowrap border-r px-3 py-2"
const toolBtn =
  "flex h-8 items-center gap-1 rounded border border-gray-300 bg-white px-3 text-[12px] text-gray-900 hover:bg-gray-50"
export const money = (n: number) =>
  n.toLocaleString("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

export function DistributorOrderView() {
  return (
    <AnnPage.Provider value="分销订单">
      <Page />
    </AnnPage.Provider>
  )
}

function Page() {
  const list = useDistOrders()
  const setList = (f: (l: Order[]) => Order[]) =>
    distOrderStore.set(f(distOrderStore.get()))
  const [draft, setDraft] = useState<Record<string, string>>({})
  const [q, setQ] = useState<Record<string, string>>({})
  const [selected, setSelected] = useState<string[]>([])
  const [creating, setCreating] = useState(false)
  const [detailCode, setDetailCode] = useState("")
  const [scanOf, setScanOf] = useState<{
    order: Order
    line: Line
  }>()
  const [msg, setMsg] = useState<{
    text: string
    ok: boolean
  }>()
  const flash = (text: string, ok = true) => {
    setMsg({ text, ok })
    setTimeout(() => setMsg(undefined), 2200)
  }

  // 主列表按订单产品行展开
  const rows = useMemo(
    () =>
      list
        .flatMap((o) =>
          o.lines.map((l) => ({ o, l, key: `${o.code}-${l.code}` })),
        )
        .filter(
          ({ o, l }) =>
            (!q.code || o.code.includes(q.code)) &&
            (!q.dealer || o.dealer.name.includes(q.dealer)) &&
            (!q.distributor || o.distributor.name.includes(q.distributor)) &&
            (!q.shipper || (o.shipper?.name ?? "").includes(q.shipper)) &&
            (!q.product || l.name.includes(q.product)) &&
            (!q.status || o.status === q.status) &&
            (!q.approval || o.approval === q.approval) &&
            (!q.date_s || o.date >= q.date_s) &&
            (!q.date_e || o.date <= q.date_e),
        ),
    [list, q],
  )
  const all = rows.length > 0 && rows.every((r) => selected.includes(r.key))

  const heads = [
    "订单编码",
    "经销商编码",
    "经销商名称",
    "渠道分销商管理编码",
    "渠道分销商管理名称",
    "实际发货经销商编码",
    "实际发货经销商名称",
    "所属公司主体",
    "所属分公司",
    "产品编码",
    "产品名称",
    "金额(元)",
    "数量(瓶)",
    "订单生成日期",
    "是否生成大商预算日志",
    "订单状态",
    "已上账数量",
    "审批状态",
    "流程编码",
  ]
  const cells = (o: Order, l: Line) => [
    o.code,
    o.dealer.code,
    o.dealer.name,
    o.distributor.code,
    o.distributor.name,
    o.shipper?.code ?? "",
    o.shipper?.name ?? "",
    o.subject,
    o.dealer.branch,
    l.code,
    l.name,
    money(l.price * l.qty),
    l.qty,
    o.date,
    o.budgetLog,
    o.status,
    l.posted,
    o.approval,
    o.flowCode,
  ]
  return (
    <main className="flex-1 overflow-auto p-4">
      <FilterBar
        fields={[
          { key: "code", label: "订单编码" },
          { key: "dealer", label: "经销商名称" },
          { key: "distributor", label: "渠道分销商" },
          { key: "shipper", label: "实际发货经销商" },
          { key: "product", label: "产品名称" },
          {
            key: "status",
            label: "订单状态",
            options: [
              "待经销商确认",
              "待审批",
              "待发货",
              "已发货",
              "已完成",
              "已关闭",
            ],
          },
          {
            key: "approval",
            label: "审批状态",
            options: ["未发起", "审批中", "审批通过", "已驳回"],
          },
          { key: "date", label: "订单生成日期", range: true },
        ]}
        value={draft}
        onChange={setDraft}
        onSearch={() => setQ(draft)}
        onReset={() => {
          setDraft({})
          setQ({})
        }}
      />
      <div className="rounded bg-white">
        <div className="flex items-center gap-2 px-4 py-3">
          <button className={toolBtn} onClick={() => setCreating(true)}>
            <Plus size={13} />
            新增
          </button>
          <ExportButton
            onClick={() =>
              exportCsv(
                "分销订单",
                heads,
                rows.map(({ o, l }) => cells(o, l)),
              )
            }
          />
          {!!selected.length && (
            <span className="text-[12px] text-gray-500">
              已选{" "}
              <b className="font-normal text-[#9c1f1f]">{selected.length}</b> 行
            </span>
          )}
          {msg && (
            <span
              className={`ml-2 text-[12px] ${
                msg.ok ? "text-green-600" : "text-rose-500"
              }`}
            >
              {msg.text}
            </span>
          )}
        </div>
        <div className="overflow-auto">
          <table className="w-full min-w-[2900px] border-collapse text-[12px]">
            <thead>
              <tr className="bg-[#fafafa] text-left text-gray-600">
                <th className="w-10 border-b border-r px-3 py-2 text-center">
                  <input
                    type="checkbox"
                    className="accent-[#9c1f1f]"
                    checked={all}
                    onChange={() =>
                      setSelected(all ? [] : rows.map((r) => r.key))
                    }
                  />
                </th>
                <th className={th}>序号</th>
                {heads.map((h) => (
                  <th key={h} className={th}>
                    <A>{h}</A>
                  </th>
                ))}
                <th className="sticky right-0 border-b border-l bg-[#fafafa] px-3 py-2 font-medium">
                  操作
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ o, l, key }, i) => (
                <tr key={key} className="group border-b hover:bg-[#fef9f9]">
                  <td className="border-r px-3 py-2 text-center">
                    <input
                      type="checkbox"
                      className="accent-[#9c1f1f]"
                      checked={selected.includes(key)}
                      onChange={() =>
                        setSelected((s) =>
                          s.includes(key)
                            ? s.filter((x) => x !== key)
                            : [...s, key],
                        )
                      }
                    />
                  </td>
                  <td className={`${td} text-center`}>{i + 1}</td>
                  {cells(o, l).map((v, j) => (
                    <td
                      key={j}
                      className={`${td} ${
                        [0, 1, 3, 5, 9, 18].includes(j) ? "font-mono" : ""
                      } ${[11, 12, 16].includes(j) ? "text-right" : ""} ${
                        j === 17 ? APPROVAL_STYLE[o.approval] : ""
                      }`}
                    >
                      {j === 0 ? (
                        <button
                          onClick={() => setDetailCode(o.code)}
                          className="text-[#9c1f1f] hover:underline"
                        >
                          {v}
                        </button>
                      ) : v === "" ? (
                        "—"
                      ) : (
                        v
                      )}
                    </td>
                  ))}
                  <td className="sticky right-0 border-l bg-white px-3 py-2 group-hover:bg-[#fef9f9]">
                    <button
                      onClick={() => setScanOf({ order: o, line: l })}
                      className="flex items-center gap-1 whitespace-nowrap text-[#9c1f1f] hover:underline"
                    >
                      <ScanLine size={12} />
                      扫码明细
                    </button>
                  </td>
                </tr>
              ))}
              {!rows.length && (
                <tr>
                  <td
                    colSpan={heads.length + 3}
                    className="py-12 text-center text-gray-400"
                  >
                    暂无数据
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t px-4 py-2.5 text-right text-[12px] text-gray-500">
          共 {rows.length} 条
        </div>
      </div>
      {creating && (
        <CreateDrawer
          onClose={() => setCreating(false)}
          onSubmit={(o) => {
            setList((l) => [o, ...l])
            setCreating(false)
            flash("已提交，待渠道分销商在小程序确认")
          }}
        />
      )}
      {detailCode && list.find((o) => o.code === detailCode) && (
        <ApproveDrawer
          order={list.find((o) => o.code === detailCode)!}
          readonly
          readonlyTitle="订单详情"
          onClose={() => setDetailCode("")}
          onDone={() => undefined}
        />
      )}
      {scanOf && (
        <ScanDrawer
          order={scanOf.order}
          line={scanOf.line}
          onClose={() => setScanOf(undefined)}
        />
      )}
    </main>
  )
}

/* ---------- 新增：渠道分销商信息 / 分销商信息 / 商品信息 / 备注 / 图片 / 附件 ---------- */
// 渠道分销商取自「渠道分销商管理」中启用的记录；分销商（下单经销商）取其他经销商
const SRC_CHANNEL_DIST: PickSource = {
  title: "渠道分销商",
  rows: DISTRIBUTORS.filter((d) => d.status === "启用").map((d) => ({
    code: d.code,
    name: d.name,
    branch: d.branch,
    area: `${d.province}${d.city}`,
  })),
  cols: [
    ["code", "渠道分销商编码"],
    ["name", "渠道分销商名称"],
    ["branch", "所属分公司"],
    ["area", "省市"],
  ],
}
const SRC_DIST: PickSource = {
  title: "分销商",
  rows: BIG_DEALERS.map((d) => ({
    code: d.code,
    name: d.name,
    branch: d.branch,
    area: `${d.province}${d.city}${d.district}`,
  })),
  cols: [
    ["code", "分销商编码"],
    ["name", "分销商名称"],
    ["branch", "所属分公司"],
    ["area", "省市区"],
  ],
}

function CreateDrawer({
  onClose,
  onSubmit,
}: {
  onClose: () => void
  onSubmit: (o: Order) => void
}) {
  const [big, setBig] = useState<Dealer>()
  const [channel, setChannel] = useState("")
  const [dist, setDist] = useState<Dealer>()
  const [address, setAddress] = useState("")
  const [contact, setContact] = useState("")
  const [phone, setPhone] = useState("")
  const [lines, setLines] = useState<Line[]>([])
  const [remark, setRemark] = useState("")
  const [images, setImages] = useState<string[]>([])
  const [attachment, setAttachment] = useState("")
  const [picker, setPicker] = useState(false)
  const [err, setErr] = useState("")
  const pickDist = (code: string) => {
    const d = dealer(code)
    setDist(d)
    setAddress(fullAddr(d))
    setContact(d.owner)
    setPhone(d.phone)
  }
  const submit = () => {
    if (!big) return setErr("请选择渠道分销商名称")
    if (!channel) return setErr("请选择渠道")
    if (!dist) return setErr("请选择分销商信息")
    if (!address.trim()) return setErr("请填写收货地址")
    if (!lines.length) return setErr("请添加商品")
    if (lines.some((l) => !(l.qty > 0))) return setErr("请为每个商品填写数量")
    if (lines.some((l) => l.qty > l.stock))
      return setErr("商品数量不能超过库存")
    if (!images.length) return setErr("请上传图片")
    const t = nowStr()
    const code = `DSDD${t.replace(/\D/g, "").slice(0, 8)}${String(Date.now()).slice(-8)}`
    onSubmit({
      code,
      dealer: dist,
      channel,
      distributor: big,
      address: address.trim(),
      contact,
      phone,
      subject: subjectOf(dist),
      lines,
      date: t.slice(0, 10),
      budgetLog: "否",
      status: "待经销商确认",
      approval: "未发起",
      flowCode: "",
      remark,
      images,
      attachment,
      node: "渠道分销商确认",
      logs: [
        { node: "提交", action: "提交", user: CURRENT_USER.name, time: t },
        { node: "渠道分销商确认", action: "待审批", user: big.owner, time: "" },
      ],
    })
  }
  const ctlSm =
    "h-8 w-24 rounded border px-2 text-right outline-none focus:border-[#9c1f1f]"
  return (
    <FormDrawer title="新增" onClose={onClose} onSubmit={submit} error={err}>
      <FormSection title="渠道分销商信息" />
      <FormField label="渠道分销商名称" req>
        <PickField
          source={SRC_CHANNEL_DIST}
          value={big?.name ?? ""}
          placeholder="渠道分销商名称"
          onPick={(r) => {
            setErr("")
            setBig(dealer(r.code))
          }}
          onClear={() => setBig(undefined)}
        />
      </FormField>
      <FormField label="渠道" req>
        <select
          className={formCtl}
          value={channel}
          onChange={(e) => {
            setErr("")
            setChannel(e.target.value)
          }}
        >
          <option value="">渠道</option>
          {CHANNELS.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </FormField>
      <div />
      <FormSection title="分销商信息" />
      <FormField label="分销商信息" req>
        <PickField
          source={SRC_DIST}
          value={dist?.name ?? ""}
          placeholder="分销商名称"
          onPick={(r) => {
            setErr("")
            pickDist(r.code)
          }}
          onClear={() => {
            setDist(undefined)
            setAddress("")
            setContact("")
            setPhone("")
          }}
        />
      </FormField>
      <FormField label="收货地址" req>
        <input
          className={formCtl}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="收货地址"
        />
      </FormField>
      <FormField label="姓名">
        <input
          className={formCtl}
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          placeholder="姓名"
        />
      </FormField>
      <FormField label="电话">
        <input
          className={formCtl}
          value={phone}
          onChange={(e) => setPhone(e.target.value.replace(/[^\d-]/g, ""))}
          placeholder="电话"
        />
      </FormField>
      <FormSection title="商品信息" />
      <div className="col-span-3">
        <div className="mb-3 flex gap-2">
          <button onClick={() => setPicker(true)} className={toolBtn}>
            添加
          </button>
          <button onClick={() => setLines([])} className={toolBtn}>
            清空
          </button>
        </div>
        <div className="overflow-auto rounded border">
          <table className="w-full min-w-[1000px] border-collapse text-[12px]">
            <thead>
              <tr className="bg-[#fafafa] text-left text-gray-600">
                {[
                  "行号",
                  "商品编码",
                  "商品名称",
                  "单价",
                  "规格",
                  "数量",
                  "库存",
                  "总价",
                  "操作",
                ].map((h) => (
                  <th key={h} className={th}>
                    <A>{h}</A>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {lines.map((l, i) => (
                <tr key={l.code} className="border-b last:border-0">
                  <td className={`${td} text-center`}>{i + 1}</td>
                  <td className={`${td} font-mono`}>{l.code}</td>
                  <td className={td}>{l.name}</td>
                  <td className={`${td} text-right`}>{money(l.price)}</td>
                  <td className={td}>{l.spec}</td>
                  <td className="border-r p-2">
                    <input
                      className={`${ctlSm} ${
                        l.qty > l.stock ? "border-rose-400 bg-rose-50" : ""
                      }`}
                      value={l.qty || ""}
                      placeholder="0"
                      onChange={(e) =>
                        setLines((ls) =>
                          ls.map((x) =>
                            x.code === l.code
                              ? {
                                  ...x,
                                  qty: Number(
                                    e.target.value.replace(/\D/g, ""),
                                  ),
                                }
                              : x,
                          ),
                        )
                      }
                    />
                  </td>
                  <td className={`${td} text-right`}>{l.stock}</td>
                  <td className={`${td} text-right`}>
                    {money(l.price * (l.qty || 0))}
                  </td>
                  <td className="px-3 py-2">
                    <button
                      onClick={() =>
                        setLines((ls) => ls.filter((x) => x.code !== l.code))
                      }
                      className="flex items-center gap-1 text-rose-500 hover:underline"
                    >
                      <Trash2 size={12} />
                      删除
                    </button>
                  </td>
                </tr>
              ))}
              {!lines.length && (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-gray-400">
                    暂无数据
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <FormField label="备注" span={3}>
        <input
          className={formCtl}
          value={remark}
          onChange={(e) => setRemark(e.target.value)}
          placeholder="备注"
        />
      </FormField>
      <FormField label="图片" req span={3}>
        <div className="flex flex-wrap items-center gap-3">
          {images.map((n) => (
            <div
              key={n}
              className="relative flex h-24 w-24 flex-col items-center justify-center gap-1 rounded border bg-gray-50 px-1 text-center text-[11px] text-gray-500"
            >
              <ImagePlus size={18} className="text-[#9c1f1f]" />
              <span className="line-clamp-2 break-all">{n}</span>
              <button
                onClick={() => setImages((s) => s.filter((x) => x !== n))}
                className="absolute -right-2 -top-2 rounded-full bg-white text-gray-400 shadow hover:text-rose-500"
              >
                <X size={14} />
              </button>
            </div>
          ))}
          <label className="flex h-24 w-24 cursor-pointer items-center justify-center rounded border border-dashed border-gray-300 text-gray-400 hover:border-[#9c1f1f] hover:text-[#9c1f1f]">
            <Upload size={16} />
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                setErr("")
                setImages((s) =>
                  Array.from(
                    new Set([
                      ...s,
                      ...Array.from(e.target.files ?? []).map((f) => f.name),
                    ]),
                  ),
                )
                e.target.value = ""
              }}
            />
          </label>
        </div>
      </FormField>
      <FormField label="附件" span={3}>
        <div className="flex items-center gap-3">
          <label className="flex h-9 cursor-pointer items-center rounded bg-[#b5302a] px-4 text-[13px] text-white hover:bg-[#9c1f1f]">
            点击上传
            <input
              type="file"
              accept=".pdf,.doc,.docx"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                e.target.value = ""
                if (!f) return
                if (!/\.(pdf|docx?)$/i.test(f.name))
                  return setErr("附件只能上传pdf/word文件")
                if (f.size > 100 * 1024 * 1024)
                  return setErr("附件不能超过100M")
                setErr("")
                setAttachment(f.name)
              }}
            />
          </label>
          {attachment && (
            <span className="flex items-center gap-2 rounded bg-gray-50 px-3 py-1.5 text-[12px] text-gray-700">
              <FileText size={14} className="text-[#9c1f1f]" />
              {attachment}
              <button
                onClick={() => setAttachment("")}
                className="text-gray-400 hover:text-rose-500"
              >
                <Trash2 size={13} />
              </button>
            </span>
          )}
        </div>
        <div className="mt-2 text-[12px] text-gray-500">
          只能上传pdf/word文件，且不超过100M
        </div>
      </FormField>
      {picker && (
        <PickerMultiModal
          source={srcProduct("商品", (r) => r.kind === "正品")}
          value={lines.map((l) => l.name)}
          onClose={() => setPicker(false)}
          onConfirm={(names) => {
            setLines((ls) =>
              names.map(
                (n) =>
                  ls.find((l) => l.name === n) ??
                  prod(MD_PRODUCTS.find((p) => p.name === n)!.code, 0),
              ),
            )
            setPicker(false)
          }}
        />
      )}
    </FormDrawer>
  )
}

/* ---------- 通用右侧宽抽屉 ---------- */
function Drawer({
  title,
  sub,
  onClose,
  footer,
  children,
}: {
  title: string
  sub?: string
  onClose: () => void
  footer?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <SubAnn name={title}>
      <div
        className="fixed inset-0 z-50 flex justify-end bg-black/30"
        onClick={onClose}
      >
        <div
          className="flex h-full w-[1200px] max-w-[92vw] flex-col bg-white shadow-xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b px-6 py-4">
            <div>
              <div className="text-[18px] font-semibold text-gray-900">
                {title}
              </div>
              {sub && (
                <div className="mt-0.5 text-[12px] text-gray-400">{sub}</div>
              )}
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-700"
            >
              <X size={18} />
            </button>
          </div>
          <div className="flex-1 overflow-auto px-6 py-5">{children}</div>
          <div className="flex items-center justify-end gap-3 border-t px-6 py-4">
            {footer ?? <CloseBtn onClick={onClose} />}
          </div>
        </div>
      </div>
    </SubAnn>
  )
}
const CloseBtn = ({ onClick }: { onClick: () => void }) => (
  <button
    onClick={onClick}
    className="flex h-10 items-center gap-1.5 rounded bg-[#f47a72] px-6 text-[14px] text-white hover:bg-[#ee645b]"
  >
    <X size={15} />
    关闭
  </button>
)
const SectionTitle = ({ title }: { title: string }) => (
  <div className="mb-3 mt-1 text-[16px] font-semibold text-gray-800">
    <A>{title}</A>
  </div>
)
function InfoGrid({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <div className="mb-6 grid grid-cols-3 border-l border-t text-[12px]">
      {rows.map(([k, v]) => (
        <div key={k} className="flex border-b border-r">
          <span className="w-28 shrink-0 bg-[#fafafa] px-3 py-2 text-gray-500">
            <A>{k}</A>
          </span>
          <span className="min-w-0 break-all px-3 py-2 text-gray-800">{v}</span>
        </div>
      ))}
    </div>
  )
}

/* ---------- 审批流 ---------- */
function FlowTimeline({ logs }: { logs: FlowLog[] }) {
  const dot: Record<FlowLog["action"], string> = {
    提交: "bg-sky-500",
    通过: "bg-green-500",
    驳回: "bg-rose-500",
    退回: "bg-orange-400",
    待审批: "bg-amber-400 ring-4 ring-amber-100",
  }
  return (
    <ol className="mb-6 rounded border px-5 py-4">
      {logs.map((l, i) => (
        <li key={i} className="relative flex gap-3 pb-4 last:pb-0">
          {i < logs.length - 1 && (
            <span className="absolute left-[5px] top-4 h-full w-px bg-gray-200" />
          )}
          <span
            className={`relative mt-1 h-[11px] w-[11px] shrink-0 rounded-full ${dot[l.action]}`}
          />
          <div className="flex-1 text-[12px]">
            <div className="flex items-center gap-3">
              <span className="font-medium text-gray-900">{l.node}</span>
              <span
                className={
                  l.action === "待审批" ? "text-amber-600" : "text-gray-500"
                }
              >
                {l.action === "待审批" ? "审批中" : l.action}
              </span>
            </div>
            <div className="mt-0.5 text-gray-500">
              {l.user}
              {l.time && ` · ${l.time}`}
            </div>
            {l.remark && (
              <div
                className={`mt-1.5 inline-block rounded px-2.5 py-1 ${
                  l.action === "驳回"
                    ? "bg-rose-50 text-rose-600"
                    : l.action === "退回"
                      ? "bg-orange-50 text-orange-600"
                      : "bg-gray-50 text-gray-600"
                }`}
              >
                {l.remark}
              </div>
            )}
          </div>
        </li>
      ))}
    </ol>
  )
}

export function ApproveDrawer({
  order: o,
  onClose,
  onDone,
  readonly,
  readonlyTitle = "审批详情",
}: {
  order: Order
  onClose: () => void
  onDone: (code: string, pass: boolean, opinion: string) => void
  readonly?: boolean
  readonlyTitle?: string
}) {
  const node = o.node ?? "厂家业务员审核"
  const [opinion, setOpinion] = useState("")
  const [err, setErr] = useState("")
  const actor = FACTORY.role,
    passLabel = "审核通过",
    rejectLabel = "驳回"
  const pass = () => onDone(o.code, true, opinion.trim())
  return (
    <Drawer
      title={readonly ? readonlyTitle : "审批"}
      sub={
        readonly
          ? `${o.code} · ${o.approval}`
          : `${o.code} · 当前节点：${node}（${actor}）`
      }
      onClose={onClose}
      footer={
        readonly ? undefined : (
          <>
            {err && (
              <div className="mr-auto rounded bg-red-50 px-3 py-1.5 text-[12px] text-red-600">
                {err}
              </div>
            )}
            <button
              onClick={pass}
              className="flex h-10 items-center gap-1.5 rounded bg-[#b5302a] px-6 text-[14px] text-white hover:bg-[#9c1f1f]"
            >
              <Check size={15} />
              {passLabel}
            </button>
            <button
              onClick={() =>
                opinion.trim()
                  ? onDone(o.code, false, opinion.trim())
                  : setErr(`${rejectLabel}时请填写审批意见`)
              }
              className="flex h-10 items-center gap-1.5 rounded border border-[#b5302a] px-6 text-[14px] text-[#b5302a] hover:bg-red-50"
            >
              <RotateCcw size={15} />
              {rejectLabel}
            </button>
            <CloseBtn onClick={onClose} />
          </>
        )
      }
    >
      {readonly && (
        <>
          <SectionTitle title="订单信息" />
          <InfoGrid
            rows={[
              ["订单编码", o.code],
              ["订单生成日期", o.date],
              ["订单状态", o.status],
              ["审批状态", o.approval],
              ["实际发货经销商", o.shipper?.name ?? "—"],
              ["流程编码", o.flowCode],
            ]}
          />
        </>
      )}
      <SectionTitle title="渠道分销商信息" />
      <InfoGrid
        rows={[
          ["渠道分销商名称", o.distributor.name],
          ["渠道分销商编码", o.distributor.code],
          ["渠道", o.channel],
          ["所属公司主体", o.subject],
          ["所属分公司", o.dealer.branch],
          ["流程编码", o.flowCode],
        ]}
      />
      <SectionTitle title="分销商信息" />
      <InfoGrid
        rows={[
          ["分销商名称", o.dealer.name],
          ["分销商编码", o.dealer.code],
          ["收货地址", o.address],
          ["姓名", o.contact],
          ["电话", o.phone],
          ["图片", o.images.join("、") || "—"],
        ]}
      />
      <SectionTitle title="商品信息" />
      <div className="mb-6 overflow-auto rounded border">
        <table className="w-full min-w-[900px] border-collapse text-[12px]">
          <thead>
            <tr className="bg-[#fafafa] text-left text-gray-600">
              {[
                "行号",
                "商品编码",
                "商品名称",
                "单价",
                "规格",
                "数量",
                "库存",
                "总价",
              ].map((h) => (
                <th key={h} className={th}>
                  <A>{h}</A>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {o.lines.map((l, i) => (
              <tr key={l.code} className="border-b last:border-0">
                <td className={`${td} text-center`}>{i + 1}</td>
                <td className={`${td} font-mono`}>{l.code}</td>
                <td className={td}>{l.name}</td>
                <td className={`${td} text-right`}>{money(l.price)}</td>
                <td className={td}>{l.spec}</td>
                <td className={`${td} text-right`}>{l.qty}</td>
                <td className={`${td} text-right`}>{l.stock}</td>
                <td className={`${td} text-right`}>{money(l.price * l.qty)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <SectionTitle title="订单与经销商确认记录" />
      <FlowTimeline logs={o.logs.filter((l) => l.node !== "厂家业务员审核")} />
      {o.flowCode && (
        <>
          <SectionTitle title="正式审批流程" />
          <FlowTimeline
            logs={o.logs.filter((l) => l.node === "厂家业务员审核")}
          />
        </>
      )}
      {readonly ? (
        <InfoGrid
          rows={[
            ["实际发货经销商", o.shipper?.name ?? "—"],
            ["实际发货经销商编码", o.shipper?.code ?? "—"],
            ["审批状态", o.approval],
          ]}
        />
      ) : (
        <>
          <SectionTitle title="审批信息" />
          <div className="grid grid-cols-3 gap-x-8 gap-y-5">
            <FormField label="实际发货经销商">
              <input
                className={formCtl}
                disabled
                value={o.shipper?.name ?? ""}
              />
            </FormField>
            <FormField label="实际发货经销商编码">
              <input
                className={formCtl}
                disabled
                value={o.shipper?.code ?? ""}
              />
            </FormField>
            <FormField label="通过后订单状态">
              <input className={formCtl} disabled value="待发货" />
            </FormField>
            <FormField label="审批意见" span={3}>
              <textarea
                className={`${formCtl} h-20 resize-none py-2`}
                value={opinion}
                onChange={(e) => {
                  setErr("")
                  setOpinion(e.target.value.slice(0, 200))
                }}
                placeholder={`通过时选填；${rejectLabel}时必填`}
              />
            </FormField>
          </div>
        </>
      )}
    </Drawer>
  )
}

/* ---------- 扫码明细 ---------- */
type ScanRow = {
  demand: string
  shipperCode: string
  shipperName: string
  customerCode: string
  customerName: string
  subject: string
  branch: string
  productCode: string
  productName: string
  box: string
}
const BOTTLES_PER_BOX = 6

function ScanDrawer({
  order: o,
  line,
  onClose,
}: {
  order: Order
  line: Line
  onClose: () => void
}) {
  // 已发货/已完成订单按已上账数量生成箱码（每箱 6 瓶）
  const all: ScanRow[] = useMemo(() => {
    const boxes = Math.ceil(
      (o.status === "已发货" || o.status === "已完成" ? line.posted : 0) /
        BOTTLES_PER_BOX,
    )
    return Array.from({ length: boxes }, (_, i) => ({
      demand: o.code,
      shipperCode: o.shipper?.code ?? "",
      shipperName: o.shipper?.name ?? "",
      customerCode: o.dealer.code,
      customerName: o.dealer.name,
      subject: o.subject,
      branch: o.dealer.branch,
      productCode: line.code,
      productName: line.name,
      box: `XF${line.code.slice(-6)}${o.code.slice(-6)}${String(i + 1).padStart(3, "0")}`,
    }))
  }, [o, line])
  const [draft, setDraft] = useState<Record<string, string>>({})
  const [q, setQ] = useState<Record<string, string>>({})
  const rows = all.filter(
    (r) =>
      (!q.demand || r.demand.includes(q.demand)) &&
      (!q.customer || r.customerName.includes(q.customer)) &&
      (!q.box || r.box.includes(q.box)),
  )
  const heads = [
    "需货编码",
    "实际发货经销商编码",
    "实际发货经销商名称",
    "客户编码",
    "客户名称",
    "公司主体",
    "分公司名称",
    "产品编码",
    "产品名称",
    "箱码",
  ]
  const ctl =
    "h-8 w-full rounded border border-gray-300 bg-white px-2 text-[12px] outline-none focus:border-[#9c1f1f]"
  const empty =
    o.approval !== "审批通过"
      ? "订单未审批通过，暂无扫码数据"
      : o.status === "待发货"
        ? "订单待发货，暂无扫码数据"
        : "暂无数据"
  return (
    <Drawer title="扫码明细" sub={`${o.code} · ${line.name}`} onClose={onClose}>
      <div className="mb-3 grid grid-cols-4 items-center gap-x-5 gap-y-3">
        {[
          ["demand", "需货编码"],
          ["customer", "客户名称"],
          ["box", "箱码"],
        ].map(([k, l]) => (
          <label key={k} className="flex items-center gap-2">
            <span className="w-[72px] shrink-0 text-right text-[12px] text-gray-600">
              <A>{l}</A>
            </span>
            <input
              className={ctl}
              value={draft[k] || ""}
              placeholder={`请输入${l}`}
              onChange={(e) => setDraft({ ...draft, [k]: e.target.value })}
              onKeyDown={(e) => e.key === "Enter" && setQ(draft)}
            />
          </label>
        ))}
        <div className="flex justify-end gap-2">
          <button
            onClick={() => setQ(draft)}
            className="flex h-8 items-center gap-1 rounded bg-[#9c1f1f] px-4 text-[12px] text-white hover:bg-[#811919]"
          >
            <Search size={12} />
            查询
          </button>
          <button
            onClick={() => {
              setDraft({})
              setQ({})
            }}
            className="flex h-8 items-center gap-1 rounded border border-gray-300 bg-white px-4 text-[12px] text-gray-800 hover:bg-gray-50"
          >
            <RotateCcw size={12} />
            重置
          </button>
        </div>
      </div>
      <div className="mb-3">
        <ExportButton
          onClick={() =>
            exportCsv(
              `扫码明细-${o.code}`,
              heads,
              rows.map((r) => [
                r.demand,
                r.shipperCode,
                r.shipperName,
                r.customerCode,
                r.customerName,
                r.subject,
                r.branch,
                r.productCode,
                r.productName,
                r.box,
              ]),
            )
          }
        />
      </div>
      <div className="overflow-auto rounded border">
        <table className="w-full min-w-[1500px] border-collapse text-[12px]">
          <thead>
            <tr className="bg-[#fafafa] text-left text-gray-600">
              <th className={th}>序号</th>
              {heads.map((h) => (
                <th key={h} className={th}>
                  <A>{h}</A>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr
                key={r.box}
                className="border-b last:border-0 hover:bg-[#fef9f9]"
              >
                <td className={`${td} text-center`}>{i + 1}</td>
                <td className={`${td} font-mono`}>{r.demand}</td>
                <td className={`${td} font-mono`}>{r.shipperCode}</td>
                <td className={td}>{r.shipperName}</td>
                <td className={`${td} font-mono`}>{r.customerCode}</td>
                <td className={td}>{r.customerName}</td>
                <td className={td}>{r.subject}</td>
                <td className={td}>{r.branch}</td>
                <td className={`${td} font-mono`}>{r.productCode}</td>
                <td className={td}>{r.productName}</td>
                <td className={`${td} font-mono`}>{r.box}</td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td
                  colSpan={heads.length + 1}
                  className="py-12 text-center text-gray-400"
                >
                  {empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="py-2.5 text-right text-[12px] text-gray-500">
        共 {rows.length} 条
      </div>
    </Drawer>
  )
}
