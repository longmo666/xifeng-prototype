import { useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  FORMS,
  AnnotationContext,
  AnnotationBadge,
  AddAnnotationButton,
  AnnotatedDetailTh,
  encodeAnnotationsForUrl,
  decodeAnnotationsFromUrl,
  annotationBelongsToPage,
  makeAnnotationId,
  downloadCsv,
  genRows,
  samplePeople,
  sampleProducts,
  DEALERS,
  PRICE_BANDS,
  PRICE_BAND_FACTORS,
  STATUS_OPTIONS,
  ROLES,
  MARKETING_ORGS,
  IconX,
  IconPlus,
  IconTrash,
  IconDownload,
  IconSearch,
  IconReset,
  IconCalc,
  IconUpload,
  IconChevDown,
  IconChevRight,
  type FormKey,
  type FormDef,
  type Row,
  type PrototypeAnnotation,
  type FieldDef,
} from "./shared";
import { SupplyAdjustView } from "./SupplyAdjustView";
import { StoreFeeGenView } from "./StoreFeeGenView";
import { DirectInvestReportView } from "./DirectInvestReportView";
import { HistoricalUnfreezeView } from "./HistoricalUnfreezeView";
import { ProductScanRatioView } from "./ProductScanRatioView";
import { CrossProvinceScanRateReportView, InProvinceScanRateReportView, RemoteScanDetailReportView } from "./RemoteScanReportView";
import { TastingScanConfigView } from "./TastingScanConfigView";
import { TerminalWithdrawConfigView } from "./TerminalWithdrawConfigView";
import { BClassFreeOrderView } from "./BClassFreeOrderView";
import { TerminalRightsView } from "./TerminalRightsView";
import { MiniAddressView } from "./MiniAddressView";
import { MiniDealerAppView } from "./MiniDealerAppView";
import { ChannelDistributorView } from "./ChannelDistributorView";
import { DistributorOrderView } from "./DistributorOrderView";
import { DistOrderApprovalView } from "./DistOrderApprovalView";
import { AddressApprovalView } from "./AddressApprovalView";
import { DealerAddressView } from "./DealerAddressView";
import { MobileVisitView } from "./MobileVisitView";
import { TerminalCheckTaskView, TerminalCheckDetailView, TerminalCheckStatView } from "./TerminalCheckView";
import { BClassProductMaintainView } from "./BClassProductMaintainView";
import { QuotaProductView } from "./QuotaProductView";
import { QuotaParameterConfigView } from "./QuotaParameterConfigView";
import { ContractQuotaDesignView, DemandRequestDesignView, QuarterAssessmentDesignView, QuarterRewardDesignView, QuotaPoolDesignView, QuotaWarningDashboardView } from "./QuotaProductDesignView";

const INITIAL_DATA: Record<FormKey, Row[]> = (Object.keys(FORMS) as FormKey[]).reduce(
  (acc, k) => ({ ...acc, [k]: genRows(k) }),
  {} as Record<FormKey, Row[]>,
);
const DEFAULT_ANNOTATIONS: PrototypeAnnotation[] = [
  {
    "id": "A1796101938136_4",
    "page": "配额参数配置",
    "target": "产品组编码",
    "title": "产品组编码批注",
    "content": "比例统一配置在产品组上，产品组内所有产品共用该比例，产品自身不单独配置比例，且同一产品只能归属一个产品组，新增或调整归属时需校验该产品未被其他产品组占用；新增配置时，产品组下拉仅加载状态为 “启用” 的产品组，停用产品组既不可选，也不接受接口提交。保存时按两个维度校验重叠：①同一配额下四个季度的时间区间两两不可重叠，按生效开始时间升序排列，相邻季度校验 “后一季度开始时间不早于前季度结束时间”，边界是否相等按左闭右开口径放开；②同一产品在同一时间段内只能存在一条生效的比例配置，由于产品仅归属单一产品组，该校验以 “产品组 + 时间区间” 为对象执行即可覆盖组内全部产品，同一产品组在重叠时间段不可重复配置比例。任一维度命中即阻断保存，并明确提示冲突的季度或产品组名称；"
  },
  {
    "id": "A1796101888394_2",
    "page": "配额产品与产品组",
    "target": "编码",
    "title": "编码批注",
    "content": "产品组配置在独立页面完成，只用于配置年度（自然年）与产品价格。\n新增配额时，用户可编辑多个产品的配额外价格，保存后主表根据明细进行拆分展示。\n一个产品只能归属于一个产品组；若该产品组被禁用，则可以将产品加入其他产品组。\n存时校验唯一性：年度 + 产品 + 启用状态不可重复，即同一年度下同一产品只允许存在一条启用状态的配置。\n启用的时候也要有这个校验"
  },
  {
    "id": "A1784777007595_1",
    "page": "供货关系批量调整 / 新增编辑",
    "target": "变更后经销商",
    "title": "变更后经销商批注",
    "content": "变更：三个至少选一个\n新增：三个都是必选\n三个都是单选"
  },
  {
    "id": "A1784515783086_1",
    "page": "供货关系批量调整",
    "target": "名称",
    "title": "名称批注",
    "content": "客户信息在编辑负责人时，新增系列的选择—可选择全部（后台、sfa、云之家字段都要加，修改系列后重新走审批流）\n数据字典：角色（字典编码）+组织（字典值）\n查询登录人角色是否在数据字典中配置，若角色中存在数据字典配置的角色，则不走供货关系的修改限制（即：只有供货关系的负责人/创建人、经销商负责人、离职人员的且在同一市区的才能修改的限制），\n\n1、变更：\n\t1)数据字典未查询到角色：\n\t   变更前条件筛选\n\t\t组织：默认选择当前登录职位所属组织及下级，可多选（匹配供货关系职位的组织）\n\t\t区域：不做限制，可多选\n\t\t变更前经销商：当前登录人职位及下级负责的经销商，单选（匹配供货关系中的经销商+系列）\n\t\t变更前业务员：当前登录人职位及下级职位的业务员，多选（匹配供货关系中的职位）\n\t\t系列：根据客户信息查询到到到经销商，查找系列，为空则默认全部系列，单选\n\t\t变更前产品：根据查到的系列查询产品，多选\n\t\t筛选项目修改后清空供货关系\n\n\t   选择供货关系：\n\t\t默认数据权限：只展示可修改的供货关系（即：当前登录人创建/负责的供货关系+登录人及下级负责的经销商关联的供货关系、供货关系的经销商时当前登录人及下级负责的经销商、未在审批中的供货关系）\n\t\t用户在上面的筛选项目作用于默认的数据权限的数据筛选\n\n\t    变更后目标值设置\n\t\t用户可选择变更后的经销商、产品、业务员职位，若未选择，则默认不变\n\t2）登录人的角色可在数据字典中查到\n\t\t   变更前条件筛选\n\t\t\t组织：根据数据字典配置的组织及下级组织（匹配供货关系职位的组织）\n\t\t\t区域：不做限制，可多选\n\t\t\t变更前经销商：根据数据字典配置的组织及下级组织关联的职位，且职位中有负责的经销商，单选（匹配供货关系中的经销商+系列）\n\t\t\t变更前业务员：根据数据字典配置的组织及下级组织关联的职位，多选（匹配供货关系中的职位）\n\t\t\t系列：根据客户信息查询到到到经销商，查找系列，为空则默认全部系列，单选\n\t\t\t变更前产品：根据查到的系列查询产品，多选\n\n\t  \t 选择供货关系：\n\t\t\t默认数据权限：展示查到的所有的未在审批中的供货关系信息\n\t\t\t用户在上面的筛选项目作用于默认的数据权限的数据筛选\n\n\t   \t 变更后目标值设置\n\t\t\t用户可选择变更后的经销商、产品、业务员职位，若未选择，则默认不变\n\n新增时的数据权限和变更相同\n\n\n\n提交后需要走审批流，审批流通过弹出的侧边栏让用户选择流程，避免不同公司走不同流程，审批驳回后用户可重新编辑\n\n2、审批时的特殊情况\n\t1）变更：提交审批后需要将审批中的供货关系打上标识，在审批未完成之前不可编辑\n\t\t\t审批驳回后再次提交时，应校验待修改的供货关系是否存在，可能被驳回后有部分数据已经业务员修改，需提示终端+经销商+产品+业务员未找到对应的供货关系\n\t\t\t审批通过时应先查询是否存在同纬度下的供货关系（只用产品做限制），可能存在需修改的供货关系在审批期间被业务员手动新增，该部分数据不做处理记录为失败，并展示在主表的查看详情中，对数据进行分类\n\t\t\t审批通过时若该职位已经被分配给其他业务员时，不做处理同时记录为失败\n\t\t\t若职位/终端/经销商禁用、产品下架也不做处理记录为失败\n\n终端禁用\n经销商禁用\n职位禁用\n产品下架\n负责人职位变更\n供货关系已存在\n\n\n3、额外事项\n\t1）用户职位的关联用户变更、关联组织变更后应对mdm_terminal_supply、mdm_terminal_supply_detail、mdm_customer_supply表的数据根据职位编码对关联的用户及组织编码和组织名称进行更新\n\t"
  },
  {
    "id": "A1782801896667_6",
    "page": "新增网点数据导入",
    "target": "上级编码",
    "title": "上级编码批注",
    "content": "从人员上下级带出（根据人+营销组织+启用查）上级信息都从人员上下级关系查"
  },
  {
    "id": "A1782801886779_5",
    "page": "新增网点数据导入",
    "target": "角色",
    "title": "角色批注",
    "content": "从人员上下级带出（根据人+营销组织+启用查）"
  },
  {
    "id": "A1782801875857_4",
    "page": "新增网点数据导入",
    "target": "营销组织编码",
    "title": "营销组织编码批注",
    "content": "自己选，这个放在年度后面，先选营销组织，在选人"
  },
  {
    "id": "A1782801862811_3",
    "page": "新增网点数据导入",
    "target": "人员组织编码",
    "title": "人员组织编码批注",
    "content": "从人员上下级带出（根据人+营销组织+启用查）"
  },
  {
    "id": "A1782801779964_2",
    "page": "核心终端目标",
    "target": "适用角色",
    "title": "适用角色批注",
    "content": "从人员上下级带出（根据人+营销组织+启用查）"
  },
  {
    "id": "A1782801708934_1",
    "page": "核心终端目标",
    "target": "营销组织编码",
    "title": "营销组织编码批注",
    "content": "自己选，这个放在年度后面，先选营销组织，在选人"
  },
  {
    "id": "A1782800684136_14",
    "page": "核心终端目标",
    "target": "人员姓名",
    "title": "人员姓名批注",
    "content": "人员姓名、角色、组织编码、组织名称从人员上下级中带出（根据人+营销组织+启用查）"
  },
  {
    "id": "A1782800639918_13",
    "page": "人员与经销商/终端",
    "target": "人员姓名",
    "title": "人员姓名批注",
    "content": "人员姓名、角色从人员上下级中带出"
  },
  {
    "id": "A1782800620825_12",
    "page": "人员与经销商/终端",
    "target": "营销组织编码",
    "title": "营销组织编码批注",
    "content": "从人员上下级中查找带出"
  },
  {
    "id": "A1782800570990_10",
    "page": "新增网点数据导入",
    "target": "人员姓名",
    "title": "人员姓名批注",
    "content": "人员姓名、组织编码、名称、角色上级编码、上级名称、上级组织编码、上级组织名称、上级人员角色、营销组织编码、营销组织名称统一从「人员上下级」带出，若没有上下级则上级信息滞空，若该人员不存在则在导入后在下载文件中报错，提示那些人员在人员上下级中未找到"
  },
  {
    "id": "A1782800557622_9",
    "page": "终端动销业绩数据导入",
    "target": "人员组织编码",
    "title": "人员组织编码批注",
    "content": "人员姓名、组织编码、名称、角色上级编码、上级名称、上级组织编码、上级组织名称、上级人员角色、营销组织编码、营销组织名称统一从「人员上下级」带出，若没有上下级则上级信息滞空，若该人员不存在则在导入后在下载文件中报错，提示那些人员在人员上下级中未找到"
  },
  {
    "id": "A1782800513055_7",
    "page": "业绩目标",
    "target": "营销组织编码",
    "title": "营销组织编码批注",
    "content": "从人员上下级查寻带出"
  },
  {
    "id": "A1782800481803_6",
    "page": "业绩目标",
    "target": "上级编码",
    "title": "上级编码批注",
    "content": "上级信息都从人员上下级自动带出，没有则滞空，不设置必填"
  },
  {
    "id": "A1782800470841_5",
    "page": "业绩目标",
    "target": "指标编码",
    "title": "指标编码批注",
    "content": "自动生成"
  },
  {
    "id": "A1782800225226_3",
    "page": "业绩目标",
    "target": "人员姓名",
    "title": "人员姓名批注",
    "content": "人员姓名、组织编码、名称、角色上级编码、上级名称、上级组织编码、上级组织名称、上级人员角色、营销组织编码、营销组织名称统一从「人员上下级」带出，若没有上下级则上级信息滞空，若该人员不存在则在导入后在下载文件中报错，提示那些人员在人员上下级中未找到"
  },
  {
    "id": "A1782800204728_1",
    "page": "业绩目标",
    "target": "指标编码",
    "title": "指标编码批注",
    "content": "自动生成"
  },
  {
    "id": "A1782094719712_5",
    "page": "个性化指标",
    "target": "超时核销数量",
    "title": "超时核销数量批注",
    "content": "根据/tpm/tpmActExpireController/findExpireActByMonth的sql跑就行，这里我们只记录年+月+人（负责人）求出数量"
  },
  {
    "id": "A1782094481310_4",
    "page": "个性化指标",
    "target": "违规次数",
    "title": "违规次数批注",
    "content": "tpm_punishment_writ表的writ_code关联tpm_act_detail的act_detail_code，查到活动明细的负责人后给这个人+1\n分组：活动负责人+年+月，求出数量"
  },
  {
    "id": "A1782094209279_3",
    "page": "个性化指标",
    "target": "招商数量",
    "title": "招商数量批注",
    "content": "查询本月审批通过的经销商，因为客户新增编辑都会有审批流，所以不能按照审批通过+更新时间判断\n新建流程：新建客户审批流程/新建客户审批流程-发展公司\n分组：创建人+年+月，求出数量"
  },
  {
    "id": "A1782094166999_2",
    "page": "个性化指标",
    "target": "品鉴场次",
    "title": "品鉴场次批注",
    "content": "sfa_participation中创建时间在本月的查到数量+1\n次数计算：年+月+执行人（user_code）分组，然后对场次进行求和"
  },
  {
    "id": "A1781161862884_9",
    "page": "品鉴会达成报表 / 明细",
    "target": "序号",
    "title": "序号批注",
    "content": "这里我们根据sfa_participation的activity_id和activity_item_id在sfa_activity和sfa_activity_item能查到活动编码和活动明细编码以及活动名称\n执行人、执行人编码和执行时间在sfa_participation就能吵到。执行时间就是记录的创建时间"
  },
  {
    "id": "A1781161648227_8",
    "page": "品鉴会达成报表",
    "target": "年",
    "title": "年批注",
    "content": "这里的数据是从sfa_participation取的\n根据年+月+执行人（user_code）分组，然后对场次进行求和\n这里我们计算所有人的执行场次"
  },
  {
    "id": "A1781161439759_7",
    "page": "终端动销扫码明细",
    "target": "扫码时间",
    "title": "扫码时间批注",
    "content": "group_buying_outbound_performance的扫码时间直接用审批通过时间approve_time"
  },
  {
    "id": "A1781161309587_6",
    "page": "终端动销扫码明细",
    "target": "终端编码",
    "title": "终端编码批注",
    "content": "这里和外面的表单一样，group_buying_outbound_performance中的经销商编码直接写进来就行"
  },
  {
    "id": "A1781161023314_4",
    "page": "直营店业绩数据导入 / 业绩分配",
    "target": "人员编码",
    "title": "人员编码批注",
    "content": "明细中可多选人员进行业绩分配，这里只能选择当前人员的下级（根据人查职位编码，要带出所有职位的下级然后去重展示人员信息），再分配业绩时，需要对三个产品带的销量进行手动维护，这里总金额不能大于可分配金额，\n\n店长的业绩也会分为三个-》500元以上产品、其他产品、定制产品、如果这里再分配完后，还有剩余金额，就需要把剩余金额加到店长的其他产品的金额上"
  },
  {
    "id": "A1781149989791_4",
    "page": "月度业绩报表",
    "target": "指标编码",
    "title": "指标编码批注",
    "content": "展示匹配的导入目标表的指标编码"
  },
  {
    "id": "A1781149944754_2",
    "page": "月度业绩报表",
    "target": "指标名称",
    "title": "指标名称批注",
    "content": "展示匹配的导入目标表的指标名称"
  },
  {
    "id": "A1781159060813_33",
    "page": "直营店业绩报表",
    "target": "月度业绩金额",
    "title": "月度业绩金额批注",
    "content": "通过performance_dispatch_bill_send的年+月+直营店（response_code）对金额（discount_amount）求和"
  },
  {
    "id": "A1781159026446_32",
    "page": "直营店业绩报表",
    "target": "直营店名称",
    "title": "直营店名称批注",
    "content": "这里就根据直营店编码找经销商了"
  },
  {
    "id": "A1781158879849_31",
    "page": "直营店业绩报表",
    "target": "直营店编码",
    "title": "直营店编码批注",
    "content": "这里的直营店（直营店在crm就是经销商）编码是performance_dispatch_bill_send的response_code字段，因为erp对直营店是按照组织存储的，所以这里取的是组织编码，我们后面会吧这个erp编码写到对应的经销商erp编码上，这里就能展示经销商编码了\n"
  },
  {
    "id": "A1781158612646_30",
    "page": "月度终端动销业绩报表 / 动销明细",
    "target": "扫码数量",
    "title": "扫码数量批注",
    "content": "在hr业绩上只展示瓶数\n年月+终端+产品+人对数箱数做统计然后*规格"
  },
  {
    "id": "A1781158564901_28",
    "page": "月度终端动销业绩报表",
    "title": "新批注",
    "content": "这里展示终端扫码记录表的终端+产品+码值+扫码时间"
  },
  {
    "id": "A1781158515324_27",
    "page": "月度终端动销业绩报表 / 动销明细",
    "target": "业务员姓名",
    "title": "业务员姓名批注",
    "content": "这里加业务员主要是上级的明细里展示的时候，带上名字好区分"
  },
  {
    "id": "A1781158339545_26",
    "page": "月度终端动销业绩报表 / 动销明细",
    "target": "终端编码",
    "title": "终端编码批注",
    "content": "因为这里要展示的还有团购出库的信息，团购出库是经销商，如果是团购出库的话这里就展示经销商编码和名称就行，业务员账号就是创建人的账号\n\n明细里面展示查到的终端在本月卖的产品+价位代+数量+人\n终端编码+产品都可以在扫码就里面查到，产品价格和价位可以根据人员上下级拿到营销组织，通过营销组织+产品获得价位代"
  },
  {
    "id": "A1781151202990_23",
    "page": "月度终端动销业绩报表",
    "target": "100元（含）以下销售数量",
    "title": "100元（含）以下销售数量批注",
    "content": "这里在上一部分通过价位代分组求和计算"
  },
  {
    "id": "A1781151179896_22",
    "page": "月度终端动销业绩报表",
    "target": "月实际动销金额",
    "title": "月实际动销金额批注",
    "content": "通过终端动销业绩表，我们能拿到人+目标+营销公司\n\t这里计算金额时有两个表：\n\t\t1、通过terminal_scan_code_record表我们也能拿到产品，根据产品+营销公司，拿到对应的产品价格+价位带\n\t\t2、通过group_buying_outbound_performance表我们也能拿到产品，根据产品+营销公司，拿到对应的产品价格+价位带 \t（这个表记录的是经销商，这个不用管，我们只计算年月+人+产品的销售额就行）\n对terminal_scan_code_record中年+月+终端+产品+价位代+人（这里接上面说的，最好用编码）进行分组并统计箱数，这里箱数*规格*查到的单价，就能求出该表每个价位代的销售额\n\t对group_buying_outbound_performance的年+月（时间用approve_time）+产品+价位代+人（create_account）进行分组并统计瓶数（use_wine_num），这里瓶数*查到的单价，就能求出该表每个价位代的销售额\n\t这时候对两张表统计位带的求和，就是页面上各价位带的数据\n\t对两个表中各个价位代金额求和就是总的销售额"
  },
  {
    "id": "A1781151114378_21",
    "page": "月度新增网点业绩报表 / 新增网点明细",
    "target": "业务员姓名",
    "title": "业务员姓名批注",
    "content": "这里的终端+经销商+产品+业务员都是供货关系里的\n"
  },
  {
    "id": "A1781151011526_20",
    "page": "月度新增网点业绩报表 / 新增网点明细",
    "target": "首次扫码时间",
    "title": "首次扫码时间批注",
    "content": "这里会有个问题：业务员月中新建的供货关系并扫码，但是在结算日前删掉了，按照现有的逻辑就会查不到，若在第二个月他又把供货关系加上并扫码了（要是本月没扫码也会查不到），那这时候的扫码时间就应该是上个月的扫码时间，"
  },
  {
    "id": "A1781150963889_19",
    "page": "月度新增网点业绩报表 / 新增网点明细",
    "target": "终端编码",
    "title": "终端编码批注",
    "content": "明细展示的数据就是我们查到的本月应算业绩的终端信息"
  },
  {
    "id": "A1781150960161_18",
    "page": "月度新增网点业绩报表 / 新增网点明细",
    "target": "序号",
    "title": "序号批注",
    "content": "明细这里展示的是当前及下级的明细数据，这里的上下级关系是从上下级关系表取的，需要按照年+月去匹配"
  },
  {
    "id": "A1781150930495_16",
    "page": "月度新增网点业绩报表",
    "target": "月实际新增网点数",
    "title": "月实际新增网点数批注",
    "content": "对terminal_scan_code_record中年+月+终端+经销商+产品+人+职位进行分组（这个表没同步职位，得关联scan_code_record_rel_user表拿一下职位），这一步能得到那些供货关系在本月扫码了，然后根据终端+经销商+产品+职位去mdm_terminal_create_record_item查这四个维度有没有算过业绩，mdm_terminal_create_record_item中performance=Y就说明发过了，掠过就行，有N的就给个人+1，然后把标识改成Y。"
  },
  {
    "id": "A1781150876649_15",
    "page": "月度业绩报表 / 发货明细",
    "target": "序号",
    "title": "序号批注",
    "content": "明细这里展示的是当前及下级的明细数据，这里的上下级关系是从上下级关系表取的，需要按照年+月去匹配"
  },
  {
    "id": "A1781150723809_14",
    "page": "月度业绩报表 / 发货明细",
    "target": "发货金额",
    "title": "发货金额批注",
    "content": "分销订单的发货金额和折扣后发货金额dms_transit_order_detail-》total_amount\n产品单价和折扣后价格都是一样的dms_transit_order_detail—》product_price"
  },
  {
    "id": "A1781150677443_13",
    "page": "月度业绩报表 / 发货明细",
    "target": "发货日期",
    "title": "发货日期批注",
    "content": "分销订单的发货时间就是审批通过时间"
  },
  {
    "id": "A1781150492643_12",
    "page": "月度业绩报表 / 发货明细",
    "target": "erp_id",
    "title": "erp_id批注",
    "content": "这里分销订单没有erpid，直接展示中转订单编码"
  },
  {
    "id": "A1781150484680_10",
    "page": "月度业绩报表",
    "target": "100元（含）以下销售额",
    "title": "100元（含）以下销售额批注",
    "content": "\t\t通过performance_dispatch_bill_send和dms_transit_order_detail（total_amount金额），对年+月+经销商+价位代进行分组并对总金额求和，可算出各个价位代的销售额"
  },
  {
    "id": "A1781150336469_8",
    "page": "月度业绩报表",
    "target": "月换算达成率",
    "title": "月换算达成率批注",
    "content": "（通过各价位代的销售*产品的价位代系数并求和）/目标\n"
  },
  {
    "id": "A1781150330142_7",
    "page": "月度业绩报表",
    "target": "月完成率",
    "title": "月完成率批注",
    "content": "实际/目标"
  },
  {
    "id": "A1781150304238_6",
    "page": "月度业绩报表",
    "target": "月实际完成金额",
    "title": "月实际完成金额批注",
    "content": "根据人员和经销商的关系，拿到该业务员需要计算那些经销商/终端+系列的数据，其中系列为非必填，若系列为空，则默认计算该经销商所有数据\n\t\t各价位代销售额：\n\t\t通过人员与经销商的对应关系，拿到人+经销商+营销组织\n\t\t通过营销组织+产品查到各个产品的价位代和价位代系数\n\t\t通过performance_dispatch_bill_send和dms_transit_order_detail（total_amount金额），对年+月+经销商+价位代进行分组并对总金额求和，可算出各个价位代的销售额\n求和后就是实际完成金额\n\n注：中转订单筛选条件为：创建人不是admin，审批状态为审批通过，这里表中没存审批通过时间，要查一下"
  },
  {
    "id": "A1782093470824_1",
    "page": "个性化指标",
    "target": "宴席场次",
    "title": "宴席场次批注",
    "content": "管理：\n1、sfa_banquet_present中创建时间在本月的查到数量+1，根据上下级关系表判断是不是管理组织下的\n2、sfa_banquet_report_execute_record执行记录不为空，且终端宴席提报主表的总瓶数不为0（这里主表数量应该是根据cps_banquet_report_barcode_info表的箱码求和*规格算出来的，这里scan_type有两个状态，1代表扫码出库，2代表退货，我们只要确定出库量>退货量就可以+1）\n\n次数计算：年+月+执行人（user_code）分组，然后对场次进行求和\n发展待定"
  },
  {
    "id": "A1782801571022_9",
    "page": "产品价格/价位带系数表",
    "target": "指标编码",
    "title": "指标编码批注",
    "content": "产品编码+营销组织+启用+时间同纬度下只能有一个数据"
  },
  {
    "id": "A1782801538369_8",
    "page": "核心终端目标",
    "target": "指标名称",
    "title": "指标名称批注",
    "content": "年+人员编码只能有一个启用中的数据"
  },
  {
    "id": "A1782801474458_7",
    "page": "人员与经销商/终端",
    "target": "指标编码",
    "title": "指标编码批注",
    "content": "共享业绩如果是’是‘那就可以一个经销商+系列+营销公司的维度下关联多个业务员\n如果是否，一个经销商+系列+营销公司只能绑定一个业务员\n如果同纬度下第一个是’是‘第二个是否，也不能让导入进来"
  },
  {
    "id": "A1782801403832_6",
    "page": "人员上下级",
    "target": "指标编码",
    "title": "指标编码批注",
    "content": "年+月+人员编码+营销公司+启用人员编码不能重复，\n一个人员编码+营销公司只能有一个上级"
  },
  {
    "id": "A1782801374258_5",
    "page": "直营店业绩数据导入",
    "target": "营销组织编码",
    "title": "营销组织编码批注",
    "content": "这个表去掉营销组织编码和名称"
  },
  {
    "id": "A1782801332379_4",
    "page": "直营店业绩数据导入",
    "target": "直营店编码",
    "title": "直营店编码批注",
    "content": "年+月+直营店只能有一个数据"
  },
  {
    "id": "A1782801310696_3",
    "page": "新增网点数据导入",
    "target": "指标名称",
    "title": "指标名称批注",
    "content": "年+月+人员编码+营销公司只能有一个启用中的数据"
  },
  {
    "id": "A1782801302573_2",
    "page": "终端动销业绩数据导入",
    "target": "指标名称",
    "title": "指标名称批注",
    "content": "年+月+人员编码只能有一个启用中的数据"
  },
  {
    "id": "A1782801229431_1",
    "page": "业绩目标",
    "target": "指标名称",
    "title": "指标名称批注",
    "content": "年+月+人+营销组织只能有一个数据"
  },
  {
    "id": "A1784774926780_5",
    "page": "供货关系批量调整 / 新增编辑",
    "target": "终端编码",
    "title": "终端编码批注",
    "content": "匹配到数据字典：\n1、若上六个筛选均未选择，则默认展示数据字典配置的组织及下级关联的供货关系\n2、若有筛选则根据筛选项目进行数据展示（审批中数据不展示）\n未匹配到数据字典：\n1、默认数据权限：只展示可修改的供货关系（即：当前登录人创建/负责的供货关系+登录人及下级负责的经销商关联的供货关系、供货关系的经销商时当前登录人及下级负责的经销商、未在审批中的供货关系）\n2、若有筛选则根据筛选项目进行数据展示（审批中数据不展示）"
  },
  {
    "id": "A1784774724786_4",
    "page": "供货关系批量调整 / 新增编辑",
    "target": "变更前产品",
    "title": "变更前产品批注",
    "content": "根据系列筛选产品，若经销商系列都为空则展示所有产品，若经销商不为空，系列为空，则默认展示当前职位或下级负责的系列关联的产品"
  },
  {
    "id": "A1784774427404_3",
    "page": "供货关系批量调整 / 新增编辑",
    "target": "系列",
    "title": "系列批注",
    "content": "根据客户信息查询到到到经销商，查找系列\n若选择了经销商则此处系列为当前职位或下级负责的系列\n若未选择经销商则默认所有系列\n选择系列后清空产品信息\n多选"
  },
  {
    "id": "A1784774423623_2",
    "page": "供货关系批量调整 / 新增编辑",
    "target": "变更前业务员",
    "title": "变更前业务员批注",
    "content": "当前登录人职位及下级职位的业务员，多选（匹配供货关系中的职位）多选"
  },
  {
    "id": "A1784774416421_1",
    "page": "供货关系批量调整 / 新增编辑",
    "target": "变更前经销商",
    "title": "变更前经销商批注",
    "content": "当前登录人职位及下级负责的经销商，单选（匹配供货关系中的经销商+系列）单选"
  },
  {
    "id": "A1784774394828_2",
    "page": "供货关系批量调整 / 新增编辑",
    "target": "区域",
    "title": "区域批注",
    "content": "不做限制，可多选"
  },
  {
    "id": "A1784774388953_1",
    "page": "供货关系批量调整 / 新增编辑",
    "target": "组织",
    "title": "组织批注",
    "content": "默认选择当前登录职位所属组织及下级，可多选（匹配供货关系职位的组织）"
  },
  {
    "id": "A_di_main_act_code",
    "page": "直投活动数据报表",
    "target": "活动编码",
    "title": "活动编码同步规则",
    "content": "1、TPM直投活动审批通过后，将活动信息同步至该表\n2、TPM活动取消审批通过后，同步修改该表活动状态为活动取消"
  },
  {
    "id": "A_di_main_act_status",
    "page": "直投活动数据报表",
    "target": "活动状态",
    "title": "活动状态说明",
    "content": "除活动结算相关状态外与TPM活动主数据活动状态保持一致。\n\n活动结算发起后：该表状态更改为【结算审批中】\n\n活动结算审批通过后：同步修改TPM活动状态与该表活动状态为【活动已结算】，并同步修改所有协议状态为终止，备注【活动取消同步终止相关协议】"
  },
  {
    "id": "A_di_main_btn_settlement",
    "page": "直投活动数据报表",
    "target": "发起活动结算",
    "title": "发起活动结算按钮显示规则",
    "content": "活动状态为【活动取消】【结算审批中】【活动已结算】时，不展示该功能按钮"
  },
  {
    "id": "A_di_main_btn_view_settlement",
    "page": "直投活动数据报表",
    "target": "查看活动结算",
    "title": "查看活动结算按钮显示规则",
    "content": "活动状态为【结算审批中】【活动已结算】【结算审批驳回】时，展示该功能按钮"
  },
  {
    "id": "A_di_view_settlement_readonly",
    "page": "直投活动数据报表 / 查看活动结算",
    "target": "查看活动结算表单",
    "title": "查看活动结算表单说明",
    "content": "该表单仅做数据查看，不展示【生成结算报告】【取消】【确认】功能按钮"
  },
  {
    "id": "A_di_main_btn_task",
    "page": "直投活动数据报表",
    "target": "查看任务",
    "title": "查看任务按钮说明",
    "content": "查看活动下所有陈列任务信息，不区分状态"
  },
  {
    "id": "A_di_main_btn_agreement",
    "page": "直投活动数据报表",
    "target": "查看协议",
    "title": "查看协议按钮说明",
    "content": "查看活动下所有协议信息，不区分状态"
  },
  {
    "id": "A_di_main_btn_execution",
    "page": "直投活动数据报表",
    "target": "查看执行记录",
    "title": "查看执行记录按钮说明",
    "content": "查看活动下所有执行记录，不区分状态"
  },
  {
    "id": "A_di_main_btn_reward",
    "page": "直投活动数据报表",
    "target": "查看奖励",
    "title": "查看奖励按钮说明",
    "content": "查看活动下所有已生成的协议奖励"
  },
  {
    "id": "A_di_main_btn_gen_report",
    "page": "直投活动数据报表",
    "target": "生成结算报告",
    "title": "生成结算报告按钮说明",
    "content": "活动状态为【活动已结算】时展示该功能按钮，生成结算PDF"
  },
  {
    "id": "A_di_report_duifu_rate",
    "page": "直投活动数据报表",
    "target": "兑付率",
    "title": "兑付率计算说明",
    "content": "兑付率=兑付协议数量/下发协议数量"
  },
  {
    "id": "A_di_report_cost_rate",
    "page": "直投活动数据报表",
    "target": "费用兑付比",
    "title": "费用兑付比计算说明",
    "content": "费用兑付比=已发放金额/活动申请金额"
  },
  {
    "id": "A_settlement_duifu_rate",
    "page": "直投活动数据报表 / 活动结算",
    "target": "兑付率",
    "title": "兑付率计算说明",
    "content": "兑付率=兑付协议数量/下发协议数量"
  },
  {
    "id": "A_settlement_cost_rate",
    "page": "直投活动数据报表 / 活动结算",
    "target": "费用兑付比",
    "title": "费用兑付比计算说明",
    "content": "费用兑付比=已发放金额/活动申请金额"
  },
  {
    "id": "A_settlement_exec_detail",
    "page": "直投活动数据报表 / 活动结算",
    "target": "活动执行细则",
    "title": "活动执行细则来源",
    "content": "从活动上带出"
  },
  {
    "id": "A_settlement_tpl",
    "page": "直投活动数据报表 / 活动结算",
    "target": "关联协议模板",
    "title": "关联协议模板来源",
    "content": "从活动上带出关联的通用模板"
  },
  {
    "id": "A_settlement_apply_amt",
    "page": "直投活动数据报表 / 活动结算",
    "target": "活动申请金额",
    "title": "活动申请金额说明",
    "content": "陈列活动申请的金额"
  },
  {
    "id": "A_settlement_issued_amt",
    "page": "直投活动数据报表 / 活动结算",
    "target": "已发放金额",
    "title": "已发放金额统计口径",
    "content": "根据活动维度，统计活动下所有已兑付的协议奖励金额（带发起提现流程，审批中的不统计）"
  },
  {
    "id": "A_settlement_unissued_amt",
    "page": "直投活动数据报表 / 活动结算",
    "target": "未发放金额",
    "title": "未发放金额计算说明",
    "content": "未发放金额 = 活动申请金额 - 已发放金额"
  },
  {
    "id": "A_settlement_issued_info",
    "page": "直投活动数据报表 / 活动结算",
    "target": "已发放奖励协议信息",
    "title": "已发放奖励协议信息统计口径",
    "content": "统计展示活动下所有已兑付的协议信息（协议奖励发起提现流程，审批中的不统计）"
  },
  {
    "id": "A_settlement_unissued_info",
    "page": "直投活动数据报表 / 活动结算",
    "target": "未发放奖励协议信息",
    "title": "未发放奖励协议信息统计口径",
    "content": "不满足上述已发放奖励协议条件的，且协议签署状态为【已签署】、协议状态不等于stop的协议"
  },
  {
    "id": "A_settlement_gen_report",
    "page": "直投活动数据报表 / 活动结算",
    "target": "生成结算报告",
    "title": "生成结算报告说明",
    "content": "将整个活动结算页面生成PDF，所有的已发放协议和未发放协议均展示出来"
  },
  {
    "id": "A_settlement_submit_btn",
    "page": "直投活动数据报表 / 活动结算",
    "target": "确认提交",
    "title": "确认提交按钮说明",
    "content": "点击确认提交后，发起审批流程"
  },
  {
    "id": "A_settlement_confirm_1",
    "page": "直投活动数据报表 / 活动结算",
    "target": "确认",
    "title": "确认按钮逻辑",
    "content": "1、校验：确认提交时，需校验当前活动下是否还存在进行中的协议，若存在则报错提醒：【当前活动下存在进行中的协议，无法发起活动结算】\n\n2、确认提交时，若当前活动下不存在进行中协议，但未发放协议下存在待人工审核的陈列任务，则报错提醒：【当前活动下存在待人工审核的陈列任务，无法发起活动结算】\n\n3、二次确认弹窗：提示文本为：当前活动下存在【未发放金额】未发放奖励，是否确认进行活动结算，活动结算后未发放金额将退回预算池中"
  },
  {
    "id": "A_historical_unfreeze_status",
    "page": "历史动销奖励解冻",
    "target": "状态",
    "title": "状态说明",
    "content": "启用状态下经销商在小程序可查询到该条解冻信息，若禁用则无法查看到解冻数据信息"
  },
  {
    "id": "A1791512204282_1",
    "page": "经销商地址管理",
    "target": "经销商",
    "title": "经销商批注",
    "content": "1、用户只能选择自己负责的经销商\n2、该页面根据创建人的职位和组织关联的经销商做数据权限，即：用当前组织/职位在经销商负责人里面匹配，找到关联的经销商，然后把这些经销商的地址记录都带出来\n3、审批驳回的单据可以编辑，编辑后重新进入审批流，审批通过后计入到日志\n4、用户在变更经销商地址的时候，先选择经销商，然后选择新增/变更地址，如果选择变更，只能选择该经销商已经审批通过的地址进行变更\n"
  }
];
function useDraggablePanel(initialWidth: number, initialY = 56) {
  const [position, setPosition] = useState(() => ({
    x: Math.max(16, window.innerWidth - initialWidth - 16),
    y: initialY,
  }));

  useEffect(() => {
    const onResize = () => {
      setPosition((pos) => ({
        x: Math.min(Math.max(8, pos.x), Math.max(8, window.innerWidth - initialWidth - 8)),
        y: Math.min(Math.max(8, pos.y), Math.max(8, window.innerHeight - 80)),
      }));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [initialWidth]);

  const startDrag = (event: React.MouseEvent) => {
    const offsetX = event.clientX - position.x;
    const offsetY = event.clientY - position.y;
    const onMouseMove = (moveEvent: MouseEvent) => {
      setPosition({
        x: Math.min(Math.max(8, moveEvent.clientX - offsetX), Math.max(8, window.innerWidth - initialWidth - 8)),
        y: Math.min(Math.max(8, moveEvent.clientY - offsetY), Math.max(8, window.innerHeight - 80)),
      });
    };
    const onMouseUp = () => {
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseup", onMouseUp);
      document.body.style.userSelect = "";
    };
    document.body.style.userSelect = "none";
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
  };

  return { position, startDrag };
}


function AnnotationReadOnlyPanel({ activeTitle, annotations }: { activeTitle: string; annotations: PrototypeAnnotation[] }) {
  const [open, setOpen] = useState(true);
  const visible = annotations.filter((item) => annotationBelongsToPage(item.page, activeTitle) && item.content.trim());
  const { position, startDrag } = useDraggablePanel(320);
  if (visible.length === 0) return null;
  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        style={{ left: position.x, top: position.y }}
        className="fixed z-[70] rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 text-[12px] text-amber-800 shadow-lg hover:bg-amber-100"
      >
        批注 {visible.length}
      </button>
    );
  }
  return (
    <aside
      style={{ left: position.x, top: position.y }}
      className="fixed z-[70] w-[320px] overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-2xl shadow-amber-900/10"
    >
      <div onMouseDown={startDrag} className="flex cursor-move items-center justify-between border-b border-amber-100 bg-amber-50 px-4 py-3">
        <div>
          <div className="text-[13px] font-semibold text-gray-900">页面批注</div>
          <div className="text-[11px] text-gray-500">拖动标题栏可移动；开启批注模式可编辑</div>
        </div>
        <button onMouseDown={(e) => e.stopPropagation()} onClick={() => setOpen(false)} className="rounded-full p-1 text-gray-400 hover:bg-amber-100 hover:text-gray-700">
          <IconX size={14} />
        </button>
      </div>
      <div className="max-h-[calc(100vh-120px)] space-y-3 overflow-y-auto p-3">
        {visible.map((item) => (
          <div key={item.id} className="rounded-xl border border-gray-100 bg-[#fffdf8] p-3">
            {item.target && <div className="mb-1 text-[11px] text-amber-700">字段：{item.target}</div>}
            <div className="text-[13px] font-semibold text-gray-900">{item.title || "批注"}</div>
            <div className="mt-1 whitespace-pre-wrap break-words text-[12px] leading-5 text-gray-700">{item.content}</div>
          </div>
        ))}
      </div>
    </aside>
  );
}

function AnnotationPanel({
  activeTitle,
  annotations,
  setAnnotations,
  onSaveShare,
  onCopySource,
  onClose,
}: {
  activeTitle: string;
  annotations: PrototypeAnnotation[];
  setAnnotations: React.Dispatch<React.SetStateAction<PrototypeAnnotation[]>>;
  onSaveShare: () => void;
  onCopySource: () => void;
  onClose: () => void;
}) {
  const [pageFilter, setPageFilter] = useState<"current" | "all">("current");
  const visible = pageFilter === "current" ? annotations.filter((item) => annotationBelongsToPage(item.page, activeTitle)) : annotations;
  const { position, startDrag } = useDraggablePanel(380);

  const addAnnotation = () => {
    setAnnotations((prev) => [
      {
        id: makeAnnotationId(),
        page: activeTitle,
        title: "新批注",
        content: "",
      },
      ...prev,
    ]);
  };
  const updateAnnotation = (id: string, patch: Partial<PrototypeAnnotation>) => {
    setAnnotations((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };
  const deleteAnnotation = (id: string) => {
    setAnnotations((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <aside
      style={{ left: position.x, top: position.y }}
      className="fixed z-[80] w-[380px] overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-2xl shadow-amber-900/10"
    >
      <div onMouseDown={startDrag} className="flex cursor-move items-center justify-between border-b border-amber-100 bg-gradient-to-r from-amber-50 to-white px-4 py-3">
        <div>
          <div className="text-[13px] font-semibold text-gray-900">原型批注</div>
          <div className="mt-0.5 text-[11px] text-gray-500">拖动标题栏可移动；可新增、编辑、删除批注</div>
        </div>
        <button onMouseDown={(e) => e.stopPropagation()} onClick={onClose} className="rounded-full p-1 text-gray-400 hover:bg-amber-100 hover:text-gray-700">
          <IconX size={14} />
        </button>
      </div>
      <div className="flex items-center gap-2 border-b border-amber-100 px-3 py-2">
        <button onClick={addAnnotation} className="rounded bg-[#9c1f1f] px-3 py-1.5 text-[12px] text-white hover:bg-[#811919]">
          新增当前页批注
        </button>
        <button
          onClick={() => setPageFilter(pageFilter === "current" ? "all" : "current")}
          className="rounded border border-gray-300 bg-white px-3 py-1.5 text-[12px] hover:bg-gray-50"
        >
          {pageFilter === "current" ? "查看全部" : "只看当前页"}
        </button>
        <button onClick={onCopySource} className="ml-auto rounded border border-amber-300 bg-amber-50 px-3 py-1.5 text-[12px] text-amber-800 hover:bg-amber-100">
          复制批注源码
        </button>
      </div>
      <div className="max-h-[calc(100vh-150px)] space-y-3 overflow-y-auto p-3">
        {visible.length === 0 && (
          <div className="rounded-xl border border-dashed border-amber-200 bg-amber-50/60 p-4 text-[12px] leading-5 text-amber-800">
            还没有批注。点击“新增当前页批注”，或者在表格/弹窗字段旁点击“+批注”。写完后点“复制批注源码”，我可以帮你固化进代码。
          </div>
        )}
        {visible.map((item) => (
          <div key={item.id} className="rounded-xl border border-gray-100 bg-[#fffdf8] p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <input
                value={item.page}
                onChange={(e) => updateAnnotation(item.id, { page: e.target.value })}
                className="min-w-0 flex-1 rounded border border-gray-200 bg-white px-2 py-1 text-[11px] text-gray-500"
                placeholder="所属页面"
              />
              <button onClick={() => deleteAnnotation(item.id)} className="text-[12px] text-gray-400 hover:text-red-600">
                删除
              </button>
            </div>
            {item.target && <div className="mb-2 text-[11px] text-amber-700">字段：{item.target}</div>}
            <input
              value={item.title}
              onChange={(e) => updateAnnotation(item.id, { title: e.target.value })}
              className="w-full rounded border border-gray-200 bg-white px-2 py-1.5 text-[13px] font-semibold text-gray-900"
              placeholder="批注标题"
            />
            <textarea
              value={item.content}
              onChange={(e) => updateAnnotation(item.id, { content: e.target.value })}
              className="mt-2 min-h-20 w-full resize-y whitespace-pre-wrap break-words rounded border border-gray-200 bg-white px-2 py-1.5 text-[12px] leading-5 text-gray-700"
              placeholder="在这里输入你的批注内容"
            />
          </div>
        ))}
      </div>
    </aside>
  );
}

// -------------------- App --------------------
export default function App() {
  const [active, setActive] = useState<FormKey>("product-price");
  const [openTabs, setOpenTabs] = useState<FormKey[]>(["product-price"]);
  const [data, setData] = useState<Record<FormKey, Row[]>>(INITIAL_DATA);
  const [annotationMode, setAnnotationMode] = useState(false);
  const [sourceModal, setSourceModal] = useState<string | null>(null);
  const [annotations, setAnnotations] = useState<PrototypeAnnotation[]>(() => {
    const shared = decodeAnnotationsFromUrl();
    if (shared) return shared;
    // 把固化在代码里的默认批注与本地缓存按 id 合并，保证 DEFAULT_ANNOTATIONS 一定会显示，
    // 不会被早期写入 localStorage 的旧数据（甚至空数组）覆盖掉。
    const mergeWithDefaults = (saved: PrototypeAnnotation[]) => {
      const map = new Map<string, PrototypeAnnotation>();
      for (const item of DEFAULT_ANNOTATIONS) map.set(item.id, item);
      for (const item of saved) map.set(item.id, item); // 本地编辑覆盖同 id 的默认内容
      return Array.from(map.values());
    };
    try {
      const saved = window.localStorage.getItem("xifeng-prototype-annotations");
      const parsed = saved ? (JSON.parse(saved) as PrototypeAnnotation[]) : [];
      return mergeWithDefaults(Array.isArray(parsed) ? parsed : []);
    } catch {
      return DEFAULT_ANNOTATIONS;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem("xifeng-prototype-annotations", JSON.stringify(annotations));
    } catch {}
  }, [annotations]);

  const selectForm = (k: FormKey) => {
    setActive(k);
    if (!openTabs.includes(k)) setOpenTabs([...openTabs, k]);
  };

  const closeTab = (k: FormKey, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = openTabs.filter((t) => t !== k);
    setOpenTabs(next);
    if (active === k && next.length) setActive(next[next.length - 1]);
  };

  const def = FORMS[active] || FORMS["product-price"];
  const navGroups: { key: string; label: string; items: { key: FormKey; label: string }[] }[] = [
    {
      key: "sys-mgmt",
      label: "系统管理",
      items: [{ key: "address-approval", label: "地址审批" }, { key: "dist-order-approval", label: "分销订单审批" }],
    },
    {
      key: "master-data",
      label: "主数据中心",
      items: [
        {
          key: "product-center",
          label: "产品中心",
          children: [
            { key: "quota-product", label: "配额产品与产品组" },
            { key: "quota-parameter-config", label: "配额参数配置" },
          ],
        },
        {
          key: "customer-center",
          label: "客户中心",
          children: [{ key: "dealer-address", label: "经销商地址管理" }],
        },
        {
          key: "terminal-check",
          label: "终端信息检核",
          children: [
            { key: "terminal-check-task", label: "终端信息检核任务" },
            { key: "terminal-check-detail", label: "检核任务明细" },
            { key: "terminal-check-stat", label: "检核任务统计" },
          ],
        },
        { key: "supply-adjust", label: "供货关系批量调整" },
      ] as any[],
    },
    {
      key: "calc",
      label: "业绩计算",
      items: [
        { key: "product-price", label: "产品价格/价位带系数表" },
        { key: "performance-target", label: "业绩目标" },
        { key: "terminal-sales", label: "终端动销业绩数据导入" },
        { key: "new-outlet", label: "新增网点数据导入" },
        { key: "direct-store", label: "直营店业绩数据导入" },
        { key: "person-hierarchy", label: "人员上下级" },
        { key: "person-dealer", label: "人员与经销商/终端" },
        { key: "core-terminal-target", label: "核心终端目标" },
        {
          key: "report",
          label: "查看报表",
          children: [
            { key: "monthly-report", label: "月度业绩报表" },
            { key: "annual-report", label: "年度业绩报表" },
            { key: "monthly-outlet-report", label: "月度新增网点业绩报表" },
            { key: "annual-outlet-report", label: "年度新增网点业绩报表" },
            { key: "monthly-sales-report", label: "月度终端动销业绩报表" },
            { key: "annual-sales-report", label: "年度终端动销业绩报表" },
            { key: "core-outlet-report", label: "核心网点建设汇总报表" },
            { key: "direct-store-report", label: "直营店业绩报表" },
            // { key: "annual-direct-store-report", label: "直营店年度业绩报表" },
            { key: "custom-kpi", label: "个性化指标" },
          ],
        },
      ] as any[],
    },
    {
      key: "quota-product-design",
      label: "配额产品设计",
      items: [
        { key: "quota-design-contract", label: "合同配额" },
        { key: "quota-design-pool", label: "配额池" },
        { key: "quota-design-demand", label: "需货申请" },
        { key: "quota-design-reward", label: "季度奖励生成" },
        { key: "quota-design-assessment", label: "季度考核与扣减" },
        { key: "quota-design-warning", label: "预警与看板" },
      ],
    },
    {
      key: "dealer-mgmt",
      label: "经销商管理",
      items: [
        {
          key: "distributor-mgmt",
          label: "渠道分销商管理",
          children: [
            { key: "channel-distributor", label: "渠道分销商列表" },
            { key: "distributor-order", label: "分销订单" },
          ],
        },
        {
          key: "channel-fee",
          label: "渠道费用",
          children: [
            { key: "historical-unfreeze", label: "历史动销奖励解冻" },
          ],
        },
        {
          key: "order-mgmt",
          label: "订单管理",
          children: [
            { key: "class-b-free-order", label: "B类免费订单" },
            { key: "class-b-product", label: "B类免费订单产品维护" },
          ],
        },
      ] as any[],
    },
    {
      key: "channel",
      label: "渠道分利",
      items: [
        {
          key: "agreement-mgmt",
          label: "分利协议管理",
          children: [
            { key: "direct-invest-report", label: "直投活动数据报表" },
          ],
        },
        {
          key: "scan-record",
          label: "扫码记录",
          children: [
            {
              key: "remote-scan-data",
              label: "异地扫码数据表",
              children: [
                { key: "remote-scan-report", label: "异地扫码明细表" },
                { key: "in-province-scan-rate", label: "省内异地扫码率" },
                { key: "cross-province-scan-rate", label: "跨省异地扫码率" },
              ],
            },
          ],
        },
        { key: "product-scan-ratio", label: "产品扫码比例管理" },
      ] as any[],
    },
    {
      key: "activity-center",
      label: "活动中心",
      items: [{ key: "tasting-scan-config", label: "品鉴酒扫码配置" }],
    },
    {
      key: "fee-center",
      label: "费用中心",
      items: [{ key: "terminal-withdraw-config", label: "终端提现金额归纳配置" }],
    },
  ];
  const [navOpenMap, setNavOpenMap] = useState<Record<string, boolean>>({ calc: true, report: true, channel: true, "activity-center": true, "fee-center": true, "agreement-mgmt": true, "scan-record": true, "remote-scan-data": true, "quota-product-design": true, "dealer-mgmt": true, "channel-fee": true, "order-mgmt": true, web: true, miniapp: true, "sys-mgmt": true, "mp-dealer": true, "mp-mobile": true, "master-data": true, "product-center": true, "customer-center": true, "terminal-check": true });

  const saveAndCopyAnnotationLink = async () => {
    const encoded = encodeAnnotationsForUrl(annotations);
    if (!encoded) {
      alert("批注保存失败，请检查批注内容");
      return;
    }
    const url = new URL(window.location.href);
    url.searchParams.delete("annotations");
    url.hash = new URLSearchParams({ annotations: encoded }).toString();
    window.history.replaceState(null, "", url.toString());
    try {
      await navigator.clipboard.writeText(url.toString());
      alert("已保存到分享链接，并复制到剪贴板。把这个链接发给别人，对方打开即可看到批注。");
    } catch {
      window.prompt("已保存到分享链接，请复制这个链接发给别人：", url.toString());
    }
  };


  const copyAnnotationSource = () => {
    // 直接用当前渲染作用域里的 annotations（点击时已是最新、最全的状态，含 page / target / title / content 全部字段）。
    // 注意：不能用 setAnnotations(prev => ...) 去“读取”，因为更新函数是异步执行的，会读到旧值。
    const source = `const DEFAULT_ANNOTATIONS: PrototypeAnnotation[] = ${JSON.stringify(annotations, null, 2)};`;
    // 预览所在的 iframe 通常会禁用 navigator.clipboard 和 window.prompt，
    // 所以直接弹出一个内嵌弹窗、把源码放进可选中的文本框，保证一定能手动复制。
    setSourceModal(source);
  };

  const addAnnotationToPage = (page: string, target?: string) => {
    setAnnotations((prev) => [{ id: makeAnnotationId(), page, target, title: target ? `${target}批注` : "新批注", content: "" }, ...prev]);
  };

  return (
    <AnnotationContext.Provider value={{ annotationMode, annotations, addAnnotation: addAnnotationToPage }}>
    <div className="size-full flex flex-col bg-[#f0f2f5] text-gray-800" style={{ fontFamily: '"PingFang SC","Microsoft YaHei",sans-serif' }}>
      {/* Top bar */}
      <div className="h-10 bg-white border-b flex items-stretch shrink-0">
        <button className="px-4 text-[13px] hover:bg-gray-50 border-r">首页</button>
        <div className="flex-1 flex items-stretch overflow-x-auto">
          {openTabs.map((t) => (
            <div
              key={t}
              onClick={() => setActive(t)}
              className={`px-3 flex items-center gap-2 text-[12px] cursor-pointer border-r whitespace-nowrap ${
                active === t ? "bg-[#fef2f2] text-[#9c1f1f] border-b-2 border-b-[#9c1f1f]" : "hover:bg-gray-50"
              }`}
            >
              {FORMS[t]?.title ?? t}
              <button onClick={(e) => closeTab(t, e)} className="hover:bg-gray-200 rounded-full p-0.5">
                <IconX size={12} />
              </button>
            </div>
          ))}
        </div>
        <div className="px-4 flex items-center gap-2 text-[12px] text-gray-600 border-l">
          <button
            onClick={() => setAnnotationMode((v) => !v)}
            className={`rounded-full border px-3 py-1 text-[12px] transition ${annotationMode ? "border-amber-400 bg-amber-100 text-amber-800" : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"}`}
          >
            {annotationMode ? "关闭批注" : "批注模式"}
          </button>
          <div className="w-6 h-6 rounded-full bg-[#9c1f1f] text-white flex items-center justify-center text-[10px]">A</div>
          admin
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <aside className="w-[210px] bg-[#9c1f1f] text-white flex flex-col h-full overflow-y-auto shrink-0">
          <div className="px-3 py-3 border-b border-white/10 flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-[10px]">LOGO</div>
            <div className="leading-tight">
              <div className="text-[12px]">陕西西凤酒</div>
              <div className="text-[10px] opacity-80">营销管理有限公司</div>
            </div>
          </div>
          <nav className="flex-1 py-2">
            <button
              onClick={() => setNavOpenMap({ ...navOpenMap, web: !navOpenMap.web })}
              className="w-full flex items-center justify-between px-3 py-2.5 text-[13px] font-semibold tracking-wide bg-black/15 hover:bg-black/25 border-y border-white/10"
            >
              <span>Web端</span>
              {navOpenMap.web ? <IconChevDown size={14} /> : <IconChevRight size={14} />}
            </button>
            {navOpenMap.web && (
            <div>
            <button
              onClick={() => selectForm("store-fee-gen")}
              className={`w-full flex items-center gap-2 px-3 py-2 text-[13px] ${
                active === "store-fee-gen" ? "bg-white text-[#9c1f1f]" : "hover:bg-white/10 text-white"
              }`}
            >
              <IconCalc size={14} />
              专卖店费用生成
            </button>
            {navGroups.map((g) => {
              const open = navOpenMap[g.key];
              return (
                <div key={g.key}>
                  <button
                    onClick={() => setNavOpenMap({ ...navOpenMap, [g.key]: !open })}
                    className="w-full flex items-center justify-between px-3 py-2 hover:bg-white/10 text-[13px]"
                  >
                    <span className="flex items-center gap-2">
                      <IconCalc size={14} />
                      {g.label}
                    </span>
                    {open ? <IconChevDown size={14} /> : <IconChevRight size={14} />}
                  </button>
                  {open && (
                    <div className="bg-[#7a1818]">
                      {g.items.map((c: any) => {
                        if (c.children) {
                          const subOpen = navOpenMap[c.key];
                          return (
                            <div key={c.key}>
                              <button
                                onClick={() => setNavOpenMap({ ...navOpenMap, [c.key]: !subOpen })}
                                className="w-full flex items-center justify-between pl-9 pr-3 py-2 text-[12px] text-white/90 hover:bg-white/10"
                              >
                                <span>{c.label}</span>
                                {subOpen ? <IconChevDown size={12} /> : <IconChevRight size={12} />}
                              </button>
                              {subOpen && (
                                <div className="bg-[#6a1414]">
                                  {c.children.map((sc: any) => {
                                    if (sc.children) {
                                      const thirdOpen = navOpenMap[sc.key];
                                      return (
                                        <div key={sc.key}>
                                          <button
                                            onClick={() => setNavOpenMap({ ...navOpenMap, [sc.key]: !thirdOpen })}
                                            className="flex w-full items-center justify-between py-2 pl-14 pr-3 text-[12px] text-white/90 hover:bg-white/10"
                                          >
                                            <span>{sc.label}</span>
                                            {thirdOpen ? <IconChevDown size={12} /> : <IconChevRight size={12} />}
                                          </button>
                                          {thirdOpen && (
                                            <div className="bg-[#5b1111]">
                                              {sc.children.map((leaf: any) => (
                                                <button
                                                  key={leaf.key}
                                                  onClick={() => selectForm(leaf.key)}
                                                  className={`w-full py-2 pl-[72px] pr-3 text-left text-[12px] ${active === leaf.key ? "bg-white text-[#9c1f1f]" : "text-white/90 hover:bg-white/10"}`}
                                                >
                                                  {leaf.label}
                                                </button>
                                              ))}
                                            </div>
                                          )}
                                        </div>
                                      );
                                    }
                                    const isActive = active === sc.key;
                                    return (
                                      <button
                                        key={sc.key}
                                        onClick={() => selectForm(sc.key)}
                                        className={`w-full text-left pl-14 pr-3 py-2 text-[12px] ${
                                          isActive ? "bg-white text-[#9c1f1f]" : "hover:bg-white/10 text-white/90"
                                        }`}
                                      >
                                        {sc.label}
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        }
                        const isActive = active === c.key;
                        return (
                          <button
                            key={c.key}
                            onClick={() => selectForm(c.key)}
                            className={`w-full text-left pl-9 pr-3 py-2 text-[12px] ${
                              isActive ? "bg-white text-[#9c1f1f]" : "hover:bg-white/10 text-white/90"
                            }`}
                          >
                            {c.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
            </div>
            )}
            <button
              onClick={() => setNavOpenMap({ ...navOpenMap, miniapp: !navOpenMap.miniapp })}
              className="w-full flex items-center justify-between px-3 py-2.5 text-[13px] font-semibold tracking-wide bg-black/15 hover:bg-black/25 border-y border-white/10"
            >
              <span>小程序端</span>
              {navOpenMap.miniapp ? <IconChevDown size={14} /> : <IconChevRight size={14} />}
            </button>
            {navOpenMap.miniapp &&
              ([
                { key: "mp-dealer", label: "经销商小程序", items: [
                  { key: "mini-dealer-order" as FormKey, label: "商城 · 订单 · 服务中心" },
                ] },
                { key: "mp-terminal", label: "终端小程序", items: [{ key: "mini-terminal-rights" as FormKey, label: "凤香荟 · 更多权益" }] },
                { key: "mp-mobile", label: "移动访销", items: [{ key: "mini-terminal-check" as FormKey, label: "客户中心 · 终端检核" }] },
              ]).map((g) => {
                const open = navOpenMap[g.key];
                return (
                  <div key={g.key}>
                    <button
                      onClick={() => setNavOpenMap({ ...navOpenMap, [g.key]: !open })}
                      className="w-full flex items-center justify-between px-3 py-2 hover:bg-white/10 text-[13px]"
                    >
                      <span className="flex items-center gap-2">
                        <IconCalc size={14} />
                        {g.label}
                      </span>
                      {open ? <IconChevDown size={14} /> : <IconChevRight size={14} />}
                    </button>
                    {open && (
                      <div className="bg-[#7a1818]">
                        {g.items.length === 0 && <div className="pl-9 pr-3 py-2 text-[12px] text-white/50">暂无功能</div>}
                        {g.items.map((c) => (
                          <button
                            key={c.key}
                            onClick={() => selectForm(c.key)}
                            className={`w-full text-left pl-9 pr-3 py-2 text-[12px] ${
                              active === c.key ? "bg-white text-[#9c1f1f]" : "hover:bg-white/10 text-white/90"
                            }`}
                          >
                            {c.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
          </nav>
        </aside>

        {active === "supply-adjust" ? (
          <SupplyAdjustView />
        ) : active === "store-fee-gen" ? (
          <StoreFeeGenView />
        ) : active === "direct-invest-report" ? (
          <DirectInvestReportView />
        ) : active === "terminal-withdraw-config" ? (
          <TerminalWithdrawConfigView />
        ) : active === "tasting-scan-config" ? (
          <TastingScanConfigView />
        ) : active === "product-scan-ratio" ? (
          <ProductScanRatioView />
        ) : active === "quota-product" ? (
          <QuotaProductView />
        ) : active === "quota-parameter-config" ? (
          <QuotaParameterConfigView />
        ) : active === "quota-design-contract" ? (
          <ContractQuotaDesignView />
        ) : active === "quota-design-pool" ? (
          <QuotaPoolDesignView />
        ) : active === "quota-design-demand" ? (
          <DemandRequestDesignView />
        ) : active === "quota-design-reward" ? (
          <QuarterRewardDesignView />
        ) : active === "quota-design-assessment" ? (
          <QuarterAssessmentDesignView />
        ) : active === "quota-design-warning" ? (
          <QuotaWarningDashboardView />
        ) : active === "remote-scan-report" ? (
          <RemoteScanDetailReportView />
        ) : active === "in-province-scan-rate" ? (
          <InProvinceScanRateReportView />
        ) : active === "cross-province-scan-rate" ? (
          <CrossProvinceScanRateReportView />
        ) : active === "historical-unfreeze" ? (
          <HistoricalUnfreezeView />
        ) : active === "class-b-free-order" ? (
          <BClassFreeOrderView />
        ) : active === "terminal-check-task" ? (
          <TerminalCheckTaskView />
        ) : active === "terminal-check-detail" ? (
          <TerminalCheckDetailView />
        ) : active === "terminal-check-stat" ? (
          <TerminalCheckStatView />
        ) : active === "dealer-address" ? (
          <DealerAddressView />

        ) : active === "dist-order-approval" ? (
          <DistOrderApprovalView />
        ) : active === "address-approval" ? (
          <AddressApprovalView />
        ) : active === "mini-terminal-check" ? (
          <MobileVisitView />
        ) : active === "mini-terminal-rights" ? (
          <TerminalRightsView />
        ) : active === "mini-address" ? (
          <MiniAddressView />
        ) : active === "mini-dealer-order" ? (
          <MiniDealerAppView />
        ) : active === "channel-distributor" ? (
          <ChannelDistributorView />
        ) : active === "distributor-order" ? (
          <DistributorOrderView />
        ) : active === "class-b-product" ? (
          <BClassProductMaintainView />
        ) : (
          <ReportView
            def={def}
            data={data[active] || []}
            setData={(rows) => setData({ ...data, [active]: rows })}
            annotationMode={annotationMode}
            annotations={annotations}
            onAddAnnotation={(target) => setAnnotations((prev) => [{ id: makeAnnotationId(), page: def.title, target, title: target ? `${target}批注` : "新批注", content: "" }, ...prev])}
          />
        )}
        {!annotationMode && <AnnotationReadOnlyPanel activeTitle={def.title} annotations={annotations} />}
        {annotationMode && (
          <AnnotationPanel
            activeTitle={def.title}
            annotations={annotations}
            setAnnotations={setAnnotations}
            onSaveShare={saveAndCopyAnnotationLink}
            onCopySource={copyAnnotationSource}
            onClose={() => setAnnotationMode(false)}
          />
        )}
      </div>
      {sourceModal !== null && (
        <AnnotationSourceModal source={sourceModal} onClose={() => setSourceModal(null)} />
      )}
    </div>
    </AnnotationContext.Provider>
  );
}

function AnnotationSourceModal({ source, onClose }: { source: string; onClose: () => void }) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [copied, setCopied] = useState(false);
  const count = (() => {
    try {
      const arr = JSON.parse(source.slice(source.indexOf("["), source.lastIndexOf("]") + 1));
      return Array.isArray(arr) ? arr.length : 0;
    } catch {
      return 0;
    }
  })();

  useEffect(() => {
    // 打开即全选，方便直接 Ctrl/Cmd+C
    const t = textareaRef.current;
    if (t) {
      t.focus();
      t.select();
    }
  }, []);

  const doCopy = async () => {
    const t = textareaRef.current;
    if (t) {
      t.focus();
      t.select();
    }
    let ok = false;
    try {
      await navigator.clipboard.writeText(source);
      ok = true;
    } catch {
      try {
        ok = document.execCommand("copy");
      } catch {
        ok = false;
      }
    }
    setCopied(ok);
    if (!ok) {
      // 兜底：提示用户手动复制
      setCopied(false);
    } else {
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-[760px] max-w-[95vw] max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-[#f7f7f7]">
          <div className="text-[14px]">批注源码（共 {count} 条）</div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800"><IconX size={16} /></button>
        </div>
        <div className="px-4 pt-3 text-[12px] text-gray-600">
          下面是全部批注的源码。点“复制”自动复制；如果浏览器限制无法复制，请在文本框里手动全选（已自动选中）后按 Ctrl/Cmd+C，再发给我。
        </div>
        <div className="p-4 flex-1 overflow-hidden flex flex-col">
          <textarea
            ref={textareaRef}
            readOnly
            value={source}
            onFocus={(e) => e.currentTarget.select()}
            className="w-full flex-1 min-h-[320px] resize-none rounded border border-gray-300 bg-[#fbfbfb] p-3 font-mono text-[12px] leading-5 text-gray-800"
          />
        </div>
        <div className="px-4 py-3 border-t flex justify-end gap-2 bg-[#f7f7f7]">
          <button onClick={onClose} className="px-4 py-1.5 text-[12px] border border-gray-300 bg-white rounded hover:bg-gray-50">关闭</button>
          <button onClick={doCopy} className="px-4 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">
            {copied ? "已复制 ✓" : "复制"}
          </button>
        </div>
      </div>
    </div>
  );
}
// -------------------- ReportView --------------------
function ReportView({ def, data, setData, annotationMode, annotations, onAddAnnotation }: { def: FormDef; data: Row[]; setData: (rows: Row[]) => void; annotationMode: boolean; annotations: PrototypeAnnotation[]; onAddAnnotation: (target?: string) => void }) {
  const [filterStatus, setFilterStatus] = useState("");
  const [filterText, setFilterText] = useState("");
  const [filterYear, setFilterYear] = useState("");
  const [filterMonth, setFilterMonth] = useState("");
  const [filterKpiCode, setFilterKpiCode] = useState("");
  const [filterKpiName, setFilterKpiName] = useState("");
  const [filterPersonCode, setFilterPersonCode] = useState("");
  const [filterPersonName, setFilterPersonName] = useState("");
  const [filterOrgCode, setFilterOrgCode] = useState("");
  const [filterOrgName, setFilterOrgName] = useState("");
  const [filterAchieved, setFilterAchieved] = useState("");
  const isReportWithFilters = ["monthly-report", "annual-report", "monthly-outlet-report", "annual-outlet-report"].includes(def.key);
  const showMonth = ["monthly-report", "monthly-outlet-report"].includes(def.key);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Row | null>(null);
  const [detailRow, setDetailRow] = useState<Row | null>(null);
  const [allocateRow, setAllocateRow] = useState<Row | null>(null);

  useEffect(() => {
    setSelected(new Set());
    setFilterStatus("");
    setFilterText("");
    setFilterYear("");
    setFilterMonth("");
    setFilterKpiCode("");
    setFilterKpiName("");
    setFilterPersonCode("");
    setFilterPersonName("");
    setFilterOrgCode("");
    setFilterOrgName("");
    setFilterAchieved("");
  }, [def.key]);

  const filtered = useMemo(() => {
    return data.filter((r) => {
      if (filterStatus && r.status !== filterStatus) return false;
      if (filterText) {
        const blob = Object.values(r).join(" ").toLowerCase();
        if (!blob.includes(filterText.toLowerCase())) return false;
      }
      if (isReportWithFilters) {
        if (filterYear && String(r.year ?? "") !== filterYear) return false;
        if (showMonth && filterMonth && String(r.month ?? "") !== filterMonth) return false;
        if (filterKpiCode && !String(r.kpiCode ?? "").toLowerCase().includes(filterKpiCode.toLowerCase())) return false;
        if (filterKpiName && !String(r.kpiName ?? "").toLowerCase().includes(filterKpiName.toLowerCase())) return false;
        if (filterPersonCode && !String(r.personCode ?? "").toLowerCase().includes(filterPersonCode.toLowerCase())) return false;
        if (filterPersonName && !String(r.personName ?? "").toLowerCase().includes(filterPersonName.toLowerCase())) return false;
        if (filterOrgCode && !String(r.orgCode ?? "").toLowerCase().includes(filterOrgCode.toLowerCase())) return false;
        if (filterOrgName && !String(r.orgName ?? "").toLowerCase().includes(filterOrgName.toLowerCase())) return false;
        if (filterAchieved && String(r.isAchieved ?? "") !== filterAchieved) return false;
      }
      return true;
    });
  }, [data, filterStatus, filterText, filterYear, filterMonth, filterKpiCode, filterKpiName, filterPersonCode, filterPersonName, filterOrgCode, filterOrgName, filterAchieved, isReportWithFilters, showMonth]);

  const visibleFields = def.fields.filter((f) => f.key !== "remark");

  const toggleAll = () => {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map((r) => r.id)));
  };

  const toggleOne = (id: string) => {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  };

  const onAdd = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const onEdit = (r: Row) => {
    setEditing(r);
    setDialogOpen(true);
  };

  const onDelete = () => {
    if (selected.size === 0) return;
    if (!confirm(`确认删除选中的 ${selected.size} 条记录？`)) return;
    setData(data.filter((r) => !selected.has(r.id)));
    setSelected(new Set());
  };

  const onImport = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".csv,.xlsx,.xls";
    input.onchange = async (e: any) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const text = await file.text();
      const lines = text.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim());
      if (lines.length < 2) {
        alert("文件内容为空");
        return;
      }
      const headers = parseCsvLine(lines[0]);
      const labelToKey: Record<string, string> = {};
      def.fields.forEach((f) => (labelToKey[f.label] = f.key));
      const newRows: Row[] = [];
      const now = new Date().toISOString().slice(0, 19).replace("T", " ");
      for (let li = 1; li < lines.length; li++) {
        const cells = parseCsvLine(lines[li]);
        const row: any = { id: `R${Date.now()}_${li}` };
        headers.forEach((h, idx) => {
          const k = labelToKey[h.trim()];
          if (k) row[k] = cells[idx] ?? "";
        });
        row.createdByCode = row.createdByCode || "admin";
        row.createdByName = row.createdByName || "管理员";
        row.createdAt = row.createdAt || now;
        row.updatedByCode = "admin";
        row.updatedByName = "管理员";
        row.updatedAt = now;
        row.status = row.status || "启用";
        newRows.push(row);
      }
      setData([...newRows, ...data]);
      alert(`成功导入 ${newRows.length} 条数据`);
    };
    input.click();
  };

  const onTemplate = () => {
    const headers = def.fields
      .filter((f) => !["createdByCode", "createdByName", "createdAt", "updatedByCode", "updatedByName", "updatedAt"].includes(f.key))
      .map((f) => f.label);
    const csv = headers.map((h) => `"${h}"`).join(",");
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${def.title}_模板.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onExport = () => {
    const headers = def.fields.map((f) => f.label);
    const keys = def.fields.map((f) => f.key);
    const rows = filtered.map((r) => keys.map((k) => String(r[k] ?? "")));
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${def.title}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onSubmit = (row: Row) => {
    if (editing) setData(data.map((r) => (r.id === editing.id ? row : r)));
    else setData([row, ...data]);
    setDialogOpen(false);
  };

  return (
    <div className="flex-1 flex flex-col bg-[#f0f2f5] overflow-hidden">
      {/* Filter bar */}
      <div className="bg-white px-4 py-3 border-b flex items-center gap-3 flex-wrap shrink-0">
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white min-w-[160px]"
        >
          <option value="">请选择状态</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <input
          placeholder="请输入编码/名称"
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          className="border border-gray-300 rounded px-2 py-1.5 text-[12px] min-w-[200px]"
        />
        {isReportWithFilters && (
          <>
            <input
              placeholder="年"
              value={filterYear}
              onChange={(e) => setFilterYear(e.target.value)}
              className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[90px]"
            />
            {showMonth && (
              <select
                value={filterMonth}
                onChange={(e) => setFilterMonth(e.target.value)}
                className="border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white w-[110px]"
              >
                <option value="">请选择月</option>
                {Array.from({ length: 12 }, (_, i) => String(i + 1)).map((m) => (
                  <option key={m} value={m}>{m}月</option>
                ))}
              </select>
            )}
            <input
              placeholder="指标编码"
              value={filterKpiCode}
              onChange={(e) => setFilterKpiCode(e.target.value)}
              className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[130px]"
            />
            <input
              placeholder="指标名称"
              value={filterKpiName}
              onChange={(e) => setFilterKpiName(e.target.value)}
              className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[130px]"
            />
            <input
              placeholder="人员编码"
              value={filterPersonCode}
              onChange={(e) => setFilterPersonCode(e.target.value)}
              className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[130px]"
            />
            <input
              placeholder="人员名称"
              value={filterPersonName}
              onChange={(e) => setFilterPersonName(e.target.value)}
              className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[130px]"
            />
            <input
              placeholder="组织编码"
              value={filterOrgCode}
              onChange={(e) => setFilterOrgCode(e.target.value)}
              className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[130px]"
            />
            <input
              placeholder="组织名称"
              value={filterOrgName}
              onChange={(e) => setFilterOrgName(e.target.value)}
              className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[130px]"
            />
            <select
              value={filterAchieved}
              onChange={(e) => setFilterAchieved(e.target.value)}
              className="border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white w-[130px]"
            >
              <option value="">是否达标</option>
              <option value="是">是</option>
              <option value="否">否</option>
            </select>
          </>
        )}
        <div className="ml-auto flex items-center gap-2">
          <button className="bg-[#9c1f1f] text-white px-4 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-[#811919]">
            <IconSearch size={12} /> 查询
          </button>
          <button
            onClick={() => {
              setFilterStatus(""); setFilterText("");
              setFilterYear(""); setFilterMonth("");
              setFilterKpiCode(""); setFilterKpiName("");
              setFilterPersonCode(""); setFilterPersonName("");
              setFilterOrgCode(""); setFilterOrgName("");
              setFilterAchieved("");
            }}
            className="border border-gray-300 bg-white px-4 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50"
          >
            <IconReset size={12} /> 重置
          </button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white px-4 py-2 border-b flex items-center gap-2 shrink-0">
        {!def.readonly && (
          <>
            <button onClick={onAdd} className="border border-gray-300 px-3 py-1 text-[12px] rounded bg-white hover:bg-gray-50 flex items-center gap-1">
              <IconPlus size={12} /> 新增
            </button>
            <button onClick={onImport} className="border border-gray-300 px-3 py-1 text-[12px] rounded bg-white hover:bg-gray-50 flex items-center gap-1">
              <IconUpload size={12} /> 导入
            </button>
            <button onClick={onTemplate} className="border border-gray-300 px-3 py-1 text-[12px] rounded bg-white hover:bg-gray-50 flex items-center gap-1">
              <IconDownload size={12} /> 下载模板
            </button>
            <button
              onClick={() => {
                if (selected.size === 0) { alert("请先选中记录"); return; }
                setData(data.map((r) => selected.has(r.id) ? { ...r, status: "启用" } : r));
                setSelected(new Set());
              }}
              className="border border-gray-300 px-3 py-1 text-[12px] rounded bg-white hover:bg-gray-50 flex items-center gap-1"
            >
              启用
            </button>
            <button
              onClick={() => {
                if (selected.size === 0) { alert("请先选中记录"); return; }
                setData(data.map((r) => selected.has(r.id) ? { ...r, status: "禁用" } : r));
                setSelected(new Set());
              }}
              className="border border-gray-300 px-3 py-1 text-[12px] rounded bg-white hover:bg-gray-50 flex items-center gap-1"
            >
              禁用
            </button>
          </>
        )}
        <button onClick={onExport} className="border border-gray-300 px-3 py-1 text-[12px] rounded bg-white hover:bg-gray-50 flex items-center gap-1">
          <IconDownload size={12} /> 导出
        </button>
        {annotationMode && (
          <div className="ml-auto rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[12px] text-amber-700">
            批注模式已开启：点击字段旁“+批注”添加/编辑说明；关闭后仍可查看已保存批注
          </div>
        )}
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto bg-white mx-4 my-3 border">
        <table className="text-[12px] border-collapse min-w-max">
          <thead className="bg-[#fafafa] sticky top-0 z-10">
            <tr>
              <th className="border-b border-r px-2 py-2 w-10">
                <input
                  type="checkbox"
                  checked={selected.size > 0 && selected.size === filtered.length}
                  onChange={toggleAll}
                />
              </th>
              {visibleFields.map((f) => {
                const fieldNotes = annotations.filter((item) => item.page === def.title && item.target === f.label && item.content.trim());
                return (
                  <th key={f.key} className="border-b border-r px-3 py-2 text-left whitespace-nowrap text-gray-700">
                    {f.label}
                    {fieldNotes.map((item) => <AnnotationBadge key={item.id}>{item.content}</AnnotationBadge>)}
                    {annotationMode && <AddAnnotationButton onClick={() => onAddAnnotation(f.label)} />}
                  </th>
                );
              })}
              <th className="border-b px-3 py-2 text-left w-20 sticky right-0 bg-[#fafafa]">操作</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={visibleFields.length + 2} className="text-center py-10 text-gray-400">
                  暂无数据
                </td>
              </tr>
            )}
            {filtered.map((r) => (
              <tr key={r.id} className="hover:bg-[#fafafa]">
                <td className="border-b border-r px-2 py-2 text-center">
                  <input
                    type="checkbox"
                    checked={selected.has(r.id)}
                    onChange={() => toggleOne(r.id)}
                  />
                </td>
                {visibleFields.map((f) => {
                  const v = r[f.key];
                  const isCode = f.key.toLowerCase().endsWith("code");
                  return (
                    <td key={f.key} className="border-b border-r px-3 py-2 whitespace-nowrap">
                      {f.key === "status" ? (
                        <span className={
                          v === "启用" ? "text-green-600" :
                          v === "禁用" ? "text-gray-500" : ""
                        }>{v}</span>
                      ) : isCode ? (
                        <span className="text-[#9c1f1f]">{v}</span>
                      ) : (
                        String(v ?? "")
                      )}
                    </td>
                  );
                })}
                <td className="border-b px-3 py-2 sticky right-0 bg-white whitespace-nowrap">
                  {def.readonly ? (
                    def.key === "direct-store-report" ? (
                      <>
                        <button onClick={() => setAllocateRow(r)} className="text-[#9c1f1f] hover:underline mr-2">分配</button>
                        <button onClick={() => setDetailRow(r)} className="text-[#9c1f1f] hover:underline">明细</button>
                      </>
                    ) : ["monthly-report","annual-report","monthly-outlet-report","annual-outlet-report","monthly-sales-report","annual-sales-report","annual-direct-store-report"].includes(def.key) ? (
                      <button onClick={() => setDetailRow(r)} className="text-[#9c1f1f] hover:underline">
                        明细
                      </button>
                    ) : r._terminals ? (
                      <button onClick={() => setDetailRow(r)} className="text-[#9c1f1f] hover:underline">
                        明细
                      </button>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )
                  ) : (
                    <button onClick={() => onEdit(r)} className="text-[#9c1f1f] hover:underline">
                      编辑
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Footer pagination */}
      <div className="bg-white px-4 py-2 border-t flex items-center justify-between text-[12px] text-gray-600 shrink-0">
        <div>共 {filtered.length} 条</div>
        <div className="flex items-center gap-2">
          <button className="px-2 py-1 border border-gray-300 rounded hover:bg-gray-50">上一页</button>
          <span className="px-3 py-1 bg-[#9c1f1f] text-white rounded">1</span>
          <button className="px-2 py-1 border border-gray-300 rounded hover:bg-gray-50">下一页</button>
        </div>
      </div>

      {detailRow && def.key === "direct-store-report" && (
        <AllocationDetailDialog row={detailRow} onClose={() => setDetailRow(null)} />
      )}
      {detailRow && (def.key === "monthly-report" || def.key === "annual-report") && (
        <DeliveryDetailDialog row={detailRow} isAnnual={def.key === "annual-report"} onClose={() => setDetailRow(null)} />
      )}
      {detailRow && (def.key === "monthly-outlet-report" || def.key === "annual-outlet-report") && (
        <OutletDetailDialog row={detailRow} isAnnual={def.key === "annual-outlet-report"} onClose={() => setDetailRow(null)} />
      )}
      {detailRow && (def.key === "monthly-sales-report" || def.key === "annual-sales-report") && (
        <SalesDetailDialog row={detailRow} isAnnual={def.key === "annual-sales-report"} onClose={() => setDetailRow(null)} />
      )}
      {detailRow && def.key === "core-outlet-report" && (
        <TerminalDetailDialog row={detailRow} onClose={() => setDetailRow(null)} />
      )}
      {detailRow && def.key === "annual-direct-store-report" && (
        <DirectStoreAnnualDetailDialog row={detailRow} onClose={() => setDetailRow(null)} />
      )}
      {allocateRow && (
        <AllocateDialog
          row={allocateRow}
          onClose={() => setAllocateRow(null)}
          onSave={(updated) => {
            setData(data.map((r) => (r.id === updated.id ? updated : r)));
            setAllocateRow(null);
          }}
        />
      )}

      {dialogOpen && (
        <FormDialog
          title={def.title}
          fields={def.fields}
          initial={editing}
          onClose={() => setDialogOpen(false)}
          onSubmit={onSubmit}
          annotationMode={annotationMode}
          annotations={annotations}
          onAddAnnotation={(target) => onAddAnnotation(target)}
        />
      )}
    </div>
  );
}

// -------------------- FormDialog --------------------
function FormDialog({
  title, fields, initial, onClose, onSubmit, annotationMode = false, annotations = [], onAddAnnotation,
}: {
  title: string;
  fields: FieldDef[];
  initial?: Row | null;
  onClose: () => void;
  onSubmit: (row: Row, draft: boolean) => void;
  annotationMode?: boolean;
  annotations?: PrototypeAnnotation[];
  onAddAnnotation?: (target?: string) => void;
}) {
  const [values, setValues] = useState<Record<string, any>>(initial ? { ...initial } : {});
  const [pickerTarget, setPickerTarget] = useState<null | "personCode" | "superiorCode">(null);

  const editableFields = fields.filter(
    (f) => !["createdByCode", "createdByName", "createdAt", "updatedByCode", "updatedByName", "updatedAt"].includes(f.key),
  );

  const set = (k: string, v: any) => setValues((s) => ({ ...s, [k]: v }));

  const setProductByCode = (code: string) => {
    const p = sampleProducts.find((x) => x.code === code);
    setValues((s) => ({
      ...s,
      productCode: code,
      productName: p?.name || "",
      productSeries: p?.series || "",
      productSpec: p?.spec || "",
    }));
  };
  const setPersonByCode = (code: string) => {
    const p = samplePeople.find((x) => x.code === code);
    setValues((s) => ({
      ...s,
      personCode: code,
      personName: p?.name || "",
      personOrgCode: p?.org || "",
      personOrgName: p?.orgName || "",
    }));
  };
  const setSuperiorByCode = (code: string) => {
    const p = samplePeople.find((x) => x.code === code);
    setValues((s) => ({
      ...s,
      superiorCode: code,
      superiorName: p?.name || "",
      superiorOrgCode: p?.org || "",
      superiorOrgName: p?.orgName || "",
    }));
  };

  const renderLinked = (f: FieldDef) => {
    if (f.key === "marketingOrgCode") {
      return (
        <select className="w-full border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white"
          value={values.marketingOrgCode || ""}
          onChange={(e) => {
            const v = e.target.value;
            const o = MARKETING_ORGS.find((x) => x.code === v);
            setValues((s) => ({ ...s, marketingOrgCode: v, marketingOrgName: o?.name || "" }));
          }}>
          <option value="">请选择营销组织</option>
          {MARKETING_ORGS.map((o) => <option key={o.code} value={o.code}>{o.code} - {o.name}</option>)}
        </select>
      );
    }
    if (f.key === "priceBand") {
      return (
        <select className="w-full border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white"
          value={values.priceBand || ""}
          onChange={(e) => {
            const v = e.target.value;
            setValues((s) => ({ ...s, priceBand: v, priceBandFactor: PRICE_BAND_FACTORS[v] ?? "" }));
          }}>
          <option value="">请选择</option>
          {PRICE_BANDS.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      );
    }
    if (f.key === "productCode") {
      return (
        <select className="w-full border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white"
          value={values.productCode || ""} onChange={(e) => setProductByCode(e.target.value)}>
          <option value="">请选择产品</option>
          {sampleProducts.map((p) => <option key={p.code} value={p.code}>{p.code} - {p.name}</option>)}
        </select>
      );
    }
    if (f.key === "personCode") {
      return (
        <div className="flex gap-2">
          <input readOnly value={values.personCode ? `${values.personCode}${values.personName ? " - " + values.personName : ""}` : ""}
            placeholder="点击选择人员"
            onClick={() => setPickerTarget("personCode")}
            className="flex-1 border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white cursor-pointer" />
          <button type="button" onClick={() => setPickerTarget("personCode")}
            className="border border-gray-300 rounded px-3 py-1.5 text-[12px] bg-white hover:bg-gray-50 flex items-center gap-1">
            <IconSearch size={12} /> 选择
          </button>
        </div>
      );
    }
    if (f.key === "superiorCode") {
      return (
        <div className="flex gap-2">
          <input readOnly value={values.superiorCode ? `${values.superiorCode}${values.superiorName ? " - " + values.superiorName : ""}` : ""}
            placeholder="点击选择上级"
            onClick={() => setPickerTarget("superiorCode")}
            className="flex-1 border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white cursor-pointer" />
          <button type="button" onClick={() => setPickerTarget("superiorCode")}
            className="border border-gray-300 rounded px-3 py-1.5 text-[12px] bg-white hover:bg-gray-50 flex items-center gap-1">
            <IconSearch size={12} /> 选择
          </button>
        </div>
      );
    }
    return null;
  };

  const autoFilledKeys = new Set([
    "productName", "productSeries", "productSpec",
    "personName", "personOrgCode", "personOrgName",
    "superiorName", "superiorOrgCode", "superiorOrgName",
    "priceBandFactor",
    "marketingOrgName",
  ]);

  const submit = (draft: boolean) => {
    const now = new Date().toISOString().slice(0, 19).replace("T", " ");
    const row: Row = {
      id: initial?.id || `R${Date.now()}`,
      ...values,
      createdByCode: initial?.createdByCode || "admin",
      createdByName: initial?.createdByName || "管理员",
      createdAt: initial?.createdAt || now,
      updatedByCode: "admin",
      updatedByName: "管理员",
      updatedAt: now,
      status: values.status || "启用",
    };
    onSubmit(row, draft);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center">
      <div className="bg-white rounded shadow-lg w-[860px] max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-[#f7f7f7]">
          <div className="text-[14px]">{initial ? "编辑" : "新增"} - {title}</div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800">
            <IconX size={16} />
          </button>
        </div>
        <div className="p-4 overflow-y-auto grid grid-cols-2 gap-x-4 gap-y-3">
          {editableFields.map((f) => (
            <div key={f.key} className={`flex items-start gap-2 ${f.type === "textarea" ? "col-span-2" : ""}`}>
              <label className="w-[120px] text-right text-[12px] text-gray-700 pt-2 shrink-0">
                {f.label}：{annotations.filter((item) => item.page === title && item.target === f.label && item.content.trim()).map((item) => <AnnotationBadge key={item.id}>{item.content}</AnnotationBadge>)}{annotationMode && onAddAnnotation && <AddAnnotationButton onClick={() => onAddAnnotation(f.label)} />}
              </label>
              <div className="flex-1">
                {renderLinked(f) ? renderLinked(f) : autoFilledKeys.has(f.key) ? (
                  <input
                    type="text"
                    className="w-full border border-gray-200 bg-gray-50 rounded px-2 py-1.5 text-[12px] text-gray-600"
                    value={values[f.key] ?? ""}
                    readOnly
                    placeholder="选择上一字段后自动带出"
                  />
                ) : f.type === "select" ? (
                  <select
                    className="w-full border border-gray-300 rounded px-2 py-1.5 text-[12px] bg-white"
                    value={values[f.key] || ""}
                    onChange={(e) => set(f.key, e.target.value)}
                  >
                    <option value="">请选择</option>
                    {f.options?.map((o) => (
                      <option key={o} value={o}>{o}</option>
                    ))}
                  </select>
                ) : f.type === "multiselect" ? (
                  <div className="border border-gray-300 rounded px-2 py-1.5 bg-white flex flex-wrap gap-x-3 gap-y-1">
                    {f.options?.map((o) => {
                      const arr = String(values[f.key] || "").split(",").map((s) => s.trim()).filter(Boolean);
                      const checked = arr.includes(o);
                      return (
                        <label key={o} className="flex items-center gap-1 text-[12px] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              const next = e.target.checked ? [...arr, o] : arr.filter((x) => x !== o);
                              set(f.key, next.join(","));
                            }}
                          />
                          {o}
                        </label>
                      );
                    })}
                  </div>
                ) : f.type === "textarea" ? (
                  <textarea
                    className="w-full border border-gray-300 rounded px-2 py-1.5 text-[12px]"
                    rows={3}
                    value={values[f.key] || ""}
                    onChange={(e) => set(f.key, e.target.value)}
                  />
                ) : (
                  <input
                    type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"}
                    step={f.type === "number" ? "any" : undefined}
                    className="w-full border border-gray-300 rounded px-2 py-1.5 text-[12px]"
                    value={values[f.key] ?? ""}
                    onChange={(e) => set(f.key, e.target.value)}
                  />
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="px-4 py-3 border-t flex justify-end gap-2 bg-[#f7f7f7]">
          <button onClick={onClose} className="px-4 py-1.5 text-[12px] border border-gray-300 rounded bg-white hover:bg-gray-50">
            取消
          </button>
          <button onClick={() => submit(false)} className="px-4 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">
            保存
          </button>
        </div>
      </div>
      {pickerTarget && (
        <PersonPickerDialog
          onClose={() => setPickerTarget(null)}
          onPick={(p) => {
            if (pickerTarget === "personCode") setPersonByCode(p.code);
            else if (pickerTarget === "superiorCode") setSuperiorByCode(p.code);
          }}
        />
      )}
    </div>
  );
}


function TerminalDetailDialog({ row, onClose }: { row: Row; onClose: () => void }) {
  const annotationPage = "核心网点建设汇总报表 / 核心网点明细";
  let terminals: any[] = [];
  try {
    terminals = JSON.parse(String(row._terminals || "[]"));
  } catch {}
  const [tKw, setTKw] = useState("");
  const [pKw, setPKw] = useState("");
  const filtered = terminals.filter((t) => {
    if (tKw && !`${t.terminalCode} ${t.terminalName}`.toLowerCase().includes(tKw.toLowerCase())) return false;
    if (pKw && !`${t.productCode} ${t.productName}`.toLowerCase().includes(pKw.toLowerCase())) return false;
    return true;
  });
  const onExport = () => {
    downloadCsv(
      `${row.personName}_核心终端明细.csv`,
      ["序号", "终端编码", "终端名称", "产品编码", "产品名称", "数量", "单价(元)", "价位带", "总金额(元)"],
      filtered.map((t, i) => [i + 1, t.terminalCode, t.terminalName, t.productCode, t.productName, t.qty, t.price, t.priceBand, t.totalAmount]),
    );
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex justify-end">
      <div className="bg-white shadow-lg w-[1000px] max-w-[95vw] h-full flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-[#f7f7f7]">
          <div className="text-[14px]">
            核心网点明细
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800">
            <IconX size={16} />
          </button>
        </div>
        <div className="px-4 py-3 border-b flex items-center gap-2 bg-white flex-wrap">
          <input placeholder="终端编码/名称" value={tKw} onChange={(e) => setTKw(e.target.value)}
            className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[180px]" />
          <input placeholder="产品编码/名称" value={pKw} onChange={(e) => setPKw(e.target.value)}
            className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[180px]" />
          <button onClick={() => { setTKw(""); setPKw(""); }}
            className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50">
            <IconReset size={12} /> 重置
          </button>
          <button onClick={onExport} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50">
            <IconDownload size={12} /> 导出
          </button>
        </div>
        <div className="p-4 overflow-auto">
          <table className="w-full text-[12px] border-collapse border">
            <thead className="bg-[#fafafa]">
              <tr>
                <AnnotatedDetailTh page={annotationPage} label="序号" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="终端编码" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="终端名称" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="扫码进货产品编码" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="产品名称" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="数量" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="单价(元)" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="价位带" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="总金额(元)" className="border px-3 py-2 text-left" />
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={9} className="text-center py-10 text-gray-400">暂无终端明细</td></tr>
              )}
              {filtered.map((t, idx) => (
                <tr key={idx} className="hover:bg-[#fafafa]">
                  <td className="border px-3 py-2">{idx + 1}</td>
                  <td className="border px-3 py-2 text-[#9c1f1f]">{t.terminalCode}</td>
                  <td className="border px-3 py-2">{t.terminalName}</td>
                  <td className="border px-3 py-2 text-[#9c1f1f]">{t.productCode}</td>
                  <td className="border px-3 py-2">{t.productName}</td>
                  <td className="border px-3 py-2">{t.qty}</td>
                  <td className="border px-3 py-2">{Number(t.price).toLocaleString()}</td>
                  <td className="border px-3 py-2">{t.priceBand}</td>
                  <td className="border px-3 py-2">{Number(t.totalAmount).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t flex justify-end gap-2 bg-[#f7f7f7]">
          <button onClick={onClose} className="px-4 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">
            关闭
          </button>
        </div>
      </div>
    </div>
  );
}

function AllocationDetailDialog({ row, onClose }: { row: Row; onClose: () => void }) {
  const annotationPage = "直营店业绩报表 / 分配明细";
  let allocations: any[] = [];
  try { allocations = JSON.parse(String(row._allocations || "[]")); } catch {}
  const sumOf = (a: any) => Number(a.amount500 || 0) + Number(a.amountOther || 0) + Number(a.amountCustom || 0) + Number(a.amount || 0);
  const onExport = () => {
    downloadCsv(
      `${row.storeName}_${row.year}_${row.month}_分配明细.csv`,
      ["序号", "人员编码", "人员姓名", "人员类型", "直营店", "500元(含)以上(元)", "其他产品(元)", "定制产品(元)", "合计(元)"],
      allocations.map((a, i) => [i + 1, a.personCode, a.personName, a.personType || "店员", String(row.storeName), Number(a.amount500 || 0), Number(a.amountOther || a.amount || 0), Number(a.amountCustom || 0), sumOf(a)]),
    );
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex justify-end">
      <div className="bg-white shadow-lg w-[860px] max-w-[95vw] h-full flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-[#f7f7f7]">
          <div className="text-[14px]">
            分配明细
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800"><IconX size={16} /></button>
        </div>
        <div className="px-4 py-3 border-b flex justify-start bg-white">
          <button onClick={onExport} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50">
            <IconDownload size={12} /> 导出
          </button>
        </div>
        <div className="p-4 overflow-auto">
          <table className="w-full text-[12px] border-collapse border">
            <thead className="bg-[#fafafa]">
              <tr>
                <AnnotatedDetailTh page={annotationPage} label="序号" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="人员编码" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="人员姓名" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="人员类型" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="直营店" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="500元(含)以上(元)" className="border px-3 py-2 text-right" />
                <AnnotatedDetailTh page={annotationPage} label="其他产品(元)" className="border px-3 py-2 text-right" />
                <AnnotatedDetailTh page={annotationPage} label="定制产品(元)" className="border px-3 py-2 text-right" />
                <AnnotatedDetailTh page={annotationPage} label="合计(元)" className="border px-3 py-2 text-right" />
              </tr>
            </thead>
            <tbody>
              {allocations.length === 0 && (
                <tr><td colSpan={9} className="text-center py-10 text-gray-400">暂无分配数据，请先点击"分配"</td></tr>
              )}
              {allocations.map((a, idx) => (
                <tr key={idx} className="hover:bg-[#fafafa]">
                  <td className="border px-3 py-2">{idx + 1}</td>
                  <td className="border px-3 py-2 text-[#9c1f1f]">{a.personCode}</td>
                  <td className="border px-3 py-2">{a.personName}</td>
                  <td className="border px-3 py-2">{a.personType || "店员"}</td>
                  <td className="border px-3 py-2">{row.storeName}</td>
                  <td className="border px-3 py-2 text-right">{Number(a.amount500 || 0).toLocaleString()}</td>
                  <td className="border px-3 py-2 text-right">{Number(a.amountOther || a.amount || 0).toLocaleString()}</td>
                  <td className="border px-3 py-2 text-right">{Number(a.amountCustom || 0).toLocaleString()}</td>
                  <td className="border px-3 py-2 text-right">{sumOf(a).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t flex justify-end gap-2 bg-[#f7f7f7]">
          <button onClick={onClose} className="px-4 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">关闭</button>
        </div>
      </div>
    </div>
  );
}

function DirectStoreAnnualDetailDialog({ row, onClose }: { row: Row; onClose: () => void }) {
  const annotationPage = "直营店年度业绩报表 / 明细";
  type Clerk = {
    personCode: string; personName: string; personType: string;
    annualSales: number;
    monthly: { month: string; sales: number }[];
  };
  let clerks: Clerk[] = [];
  try { clerks = JSON.parse(String(row._clerks || "[]")); } catch {}
  const [kw, setKw] = useState("");
  const filtered = clerks.filter((c) => {
    if (kw && !`${c.personCode} ${c.personName}`.toLowerCase().includes(kw.toLowerCase())) return false;
    return true;
  });
  const onExport = () => {
    const headers = ["序号", "人员编码", "人员姓名", "年度销售总额(元)"];
    for (let m = 1; m <= 12; m++) headers.push(`${m}月销售(元)`);
    const data = filtered.map((c, i) => {
      const base: (string | number)[] = [i + 1, c.personCode, c.personName, c.annualSales];
      c.monthly.forEach((mo) => base.push(mo.sales));
      return base;
    });
    downloadCsv(`${row.storeName}_${row.year}_店员销售明细.csv`, headers, data);
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex justify-end">
      <div className="bg-white shadow-lg w-[1200px] max-w-[97vw] h-full flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-[#f7f7f7]">
          <div className="text-[14px]">店员销售明细</div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800"><IconX size={16} /></button>
        </div>
        <div className="px-4 py-3 border-b flex items-center gap-2 bg-white flex-wrap">
          <input placeholder="人员编码/姓名" value={kw} onChange={(e) => setKw(e.target.value)}
            className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[180px]" />
          <button onClick={() => setKw("")}
            className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50">
            <IconReset size={12} /> 重置
          </button>
          <button onClick={onExport} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50">
            <IconDownload size={12} /> 导出
          </button>
        </div>
        <div className="p-4 overflow-auto flex-1">
          <table className="text-[12px] border-collapse border min-w-max">
            <thead className="bg-[#fafafa] sticky top-0">
              <tr>
                <AnnotatedDetailTh page={annotationPage} label="序号" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="人员编码" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="人员姓名" className="border px-3 py-2 text-left" />
                <th className="border px-3 py-2 text-right">年度销售总额</th>
                {Array.from({ length: 12 }, (_, m) => (
                  <th key={m} className="border px-3 py-2 text-right whitespace-nowrap">{m + 1}月销售</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={16} className="text-center py-10 text-gray-400 border">暂无数据</td></tr>
              )}
              {filtered.map((c, idx) => (
                <tr key={c.personCode} className="hover:bg-[#fafafa]">
                  <td className="border px-3 py-2">{idx + 1}</td>
                  <td className="border px-3 py-2 text-[#9c1f1f]">{c.personCode}</td>
                  <td className="border px-3 py-2">{c.personName}</td>
                  <td className="border px-3 py-2 text-right">{c.annualSales.toLocaleString()}</td>
                  {c.monthly.map((mo) => (
                    <td key={mo.month} className="border px-3 py-2 text-right">{mo.sales.toLocaleString()}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t flex justify-end gap-2 bg-[#f7f7f7]">
          <button onClick={onClose} className="px-4 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">关闭</button>
        </div>
      </div>
    </div>
  );
}

function AllocateDialog({ row, onClose, onSave }: { row: Row; onClose: () => void; onSave: (r: Row) => void }) {
  const annotationPage = "直营店业绩数据导入 / 业绩分配";
  type Alloc = { personCode: string; personName: string; personType: string; amount500: number; amountOther: number; amountCustom: number };
  const totalSales = Number(row.monthlySales);
  const initList: Alloc[] = (() => {
    try {
      const parsed = JSON.parse(String(row._allocations || "[]"));
      if (Array.isArray(parsed) && parsed.some((x) => x.personType === "店长")) return parsed;
    } catch {}
    return [{
      personCode: String(row.managerAccount || "").toUpperCase() || "MGR",
      personName: String(row.managerName || ""),
      personType: "店长",
      amount500: 0,
      amountOther: totalSales,
      amountCustom: 0,
    }];
  })();
  const [list, setList] = useState<Alloc[]>(initList);
  type Draft = { personCode: string; personName: string; amount500: string; amountOther: string; amountCustom: string };
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);

  const managerIdx = list.findIndex((a) => a.personType === "店长");
  const poolTotal = managerIdx >= 0
    ? Number(list[managerIdx].amount500 || 0) + Number(list[managerIdx].amountOther || 0) + Number(list[managerIdx].amountCustom || 0)
    : 0;

  const onPickPeople = (ps: any[]) => {
    setDrafts((prev) => {
      const existing = new Set(prev.map((d) => d.personCode));
      const adds = ps
        .filter((p) => !existing.has(p.code))
        .map<Draft>((p) => ({ personCode: p.code, personName: p.name, amount500: "", amountOther: "", amountCustom: "" }));
      return [...prev, ...adds];
    });
  };
  const updateDraft = (code: string, key: keyof Draft, val: string) => {
    setDrafts((prev) => prev.map((d) => d.personCode === code ? { ...d, [key]: val } : d));
  };
  const removeDraft = (code: string) => {
    setDrafts((prev) => prev.filter((d) => d.personCode !== code));
  };

  const draftSum500 = drafts.reduce((a, d) => a + Number(d.amount500 || 0), 0);
  const draftSumOther = drafts.reduce((a, d) => a + Number(d.amountOther || 0), 0);
  const draftSumCustom = drafts.reduce((a, d) => a + Number(d.amountCustom || 0), 0);

  const add = () => {
    if (drafts.length === 0) { alert("请先选择人员"); return; }
    const invalid = drafts.find((d) => {
      const v500 = Number(d.amount500 || 0), vO = Number(d.amountOther || 0), vC = Number(d.amountCustom || 0);
      return v500 < 0 || vO < 0 || vC < 0 || v500 + vO + vC <= 0;
    });
    if (invalid) { alert(`「${invalid.personName}」的金额无效，请至少在一类中填写正数，且不能为负数`); return; }
    const draftTotal = draftSum500 + draftSumOther + draftSumCustom;
    if (draftTotal > poolTotal) { alert(`可分配金额剩余仅 ${poolTotal.toLocaleString()} 元，当前合计 ${draftTotal.toLocaleString()}，不足`); return; }
    const summary = drafts.map((d) => `「${d.personName}」(${(Number(d.amount500||0)+Number(d.amountOther||0)+Number(d.amountCustom||0)).toLocaleString()})`).join("、");
    if (!confirm(`确认分配给 ${drafts.length} 名店员：${summary}？`)) return;
    const next: Alloc[] = list.map((a, i) =>
      i === managerIdx
        ? { ...a, amount500: 0, amountOther: poolTotal - draftTotal, amountCustom: 0 }
        : a
    );
    drafts.forEach((d) => {
      next.push({
        personCode: d.personCode, personName: d.personName, personType: "店员",
        amount500: Number(d.amount500 || 0),
        amountOther: Number(d.amountOther || 0),
        amountCustom: Number(d.amountCustom || 0),
      });
    });
    setList(next);
    setDrafts([]);
  };

  const save = () => {
    const total = list.reduce((a, b) => a + Number(b.amount500 || 0) + Number(b.amountOther || 0) + Number(b.amountCustom || 0), 0);
    onSave({
      ...row,
      allocatedTotal: total,
      unallocated: totalSales - total,
      _allocations: JSON.stringify(list),
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center">
      <div className="bg-white rounded shadow-lg w-[920px] max-h-[88vh] flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-[#f7f7f7]">
          <div className="text-[14px]">分配业绩</div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800"><IconX size={16} /></button>
        </div>
        <div className="p-4 overflow-auto">
          <div className="mb-3 p-3 bg-[#fafafa] rounded border space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-[12px] text-gray-700">待分配店员（每人可输入不同金额）</div>
              <button type="button" onClick={() => setPickerOpen(true)}
                className="border border-gray-300 rounded px-3 py-1.5 text-[12px] bg-white hover:bg-gray-50 flex items-center gap-1">
                <IconSearch size={12} /> 选择人员（可多选）
              </button>
            </div>
            {drafts.length === 0 ? (
              <div className="text-center text-[12px] text-gray-400 py-6 border border-dashed rounded bg-white">
                暂未选择人员，点击右上角"选择人员"开始
              </div>
            ) : (
              <>
                <table className="w-full text-[12px] border-collapse border bg-white">
                  <thead className="bg-[#fafafa]">
                    <tr>
                      <th className="border px-2 py-1.5 text-left">人员编码</th>
                      <th className="border px-2 py-1.5 text-left">人员姓名</th>
                      <th className="border px-2 py-1.5 text-right">500元(含)以上(元)</th>
                      <th className="border px-2 py-1.5 text-right">其他产品(元)</th>
                      <th className="border px-2 py-1.5 text-right">定制产品(元)</th>
                      <th className="border px-2 py-1.5 text-right">合计(元)</th>
                      <th className="border px-2 py-1.5 text-center w-14">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {drafts.map((d) => {
                      const sum = Number(d.amount500 || 0) + Number(d.amountOther || 0) + Number(d.amountCustom || 0);
                      return (
                        <tr key={d.personCode}>
                          <td className="border px-2 py-1 text-[#9c1f1f]">{d.personCode}</td>
                          <td className="border px-2 py-1">{d.personName}</td>
                          <td className="border px-2 py-1">
                            <input type="number" value={d.amount500} onChange={(e) => updateDraft(d.personCode, "amount500", e.target.value)}
                              className="w-full border border-gray-300 rounded px-1.5 py-1 text-right" placeholder="0" />
                          </td>
                          <td className="border px-2 py-1">
                            <input type="number" value={d.amountOther} onChange={(e) => updateDraft(d.personCode, "amountOther", e.target.value)}
                              className="w-full border border-gray-300 rounded px-1.5 py-1 text-right" placeholder="0" />
                          </td>
                          <td className="border px-2 py-1">
                            <input type="number" value={d.amountCustom} onChange={(e) => updateDraft(d.personCode, "amountCustom", e.target.value)}
                              className="w-full border border-gray-300 rounded px-1.5 py-1 text-right" placeholder="0" />
                          </td>
                          <td className="border px-2 py-1 text-right">{sum.toLocaleString()}</td>
                          <td className="border px-2 py-1 text-center">
                            <button onClick={() => removeDraft(d.personCode)} className="text-gray-500 hover:text-[#9c1f1f]"><IconX size={12} /></button>
                          </td>
                        </tr>
                      );
                    })}
                    <tr className="bg-[#fafafa]">
                      <td className="border px-2 py-1.5" colSpan={2}>合计</td>
                      <td className="border px-2 py-1.5 text-right">{draftSum500.toLocaleString()}</td>
                      <td className="border px-2 py-1.5 text-right">{draftSumOther.toLocaleString()}</td>
                      <td className="border px-2 py-1.5 text-right">{draftSumCustom.toLocaleString()}</td>
                      <td className={`border px-2 py-1.5 text-right ${(draftSum500 + draftSumOther + draftSumCustom) > poolTotal ? "text-red-600" : ""}`}>{(draftSum500 + draftSumOther + draftSumCustom).toLocaleString()}</td>
                      <td className="border px-2 py-1.5"></td>
                    </tr>
                  </tbody>
                </table>
                <div className="flex justify-end gap-2">
                  <button onClick={() => setDrafts([])} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded hover:bg-gray-50">清空</button>
                  <button onClick={add} className="px-3 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">
                    确认分配 ({drafts.length}人)
                  </button>
                </div>
              </>
            )}
          </div>
          <div className="text-[12px] text-gray-600 mb-2">
            可分配金额剩余 <span className="text-green-600">{poolTotal.toLocaleString()}</span> 元
          </div>
          <table className="w-full text-[12px] border-collapse border">
            <thead className="bg-[#fafafa]">
              <tr>
                <AnnotatedDetailTh page={annotationPage} label="人员编码" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="人员姓名" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="人员类型" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="500元(含)以上(元)" className="border px-3 py-2 text-right" />
                <AnnotatedDetailTh page={annotationPage} label="其他产品(元)" className="border px-3 py-2 text-right" />
                <AnnotatedDetailTh page={annotationPage} label="定制产品(元)" className="border px-3 py-2 text-right" />
                <AnnotatedDetailTh page={annotationPage} label="合计(元)" className="border px-3 py-2 text-right" />
              </tr>
            </thead>
            <tbody>
              {list.map((a, idx) => {
                const sum = Number(a.amount500 || 0) + Number(a.amountOther || 0) + Number(a.amountCustom || 0);
                return (
                  <tr key={idx} className="hover:bg-[#fafafa]">
                    <td className="border px-3 py-2 text-[#9c1f1f]">{a.personCode}</td>
                    <td className="border px-3 py-2">{a.personName}</td>
                    <td className="border px-3 py-2">{a.personType || "店员"}</td>
                    <td className="border px-3 py-2 text-right">{Number(a.amount500 || 0).toLocaleString()}</td>
                    <td className="border px-3 py-2 text-right">{Number(a.amountOther || 0).toLocaleString()}</td>
                    <td className="border px-3 py-2 text-right">{Number(a.amountCustom || 0).toLocaleString()}</td>
                    <td className="border px-3 py-2 text-right">{sum.toLocaleString()}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t flex justify-end gap-2 bg-[#f7f7f7]">
          <button onClick={onClose} className="px-4 py-1.5 text-[12px] border border-gray-300 rounded bg-white hover:bg-gray-50">取消</button>
          <button onClick={save} className="px-4 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">保存分配</button>
        </div>
      </div>
      {pickerOpen && (
        <PersonPickerDialog
          multi
          onClose={() => setPickerOpen(false)}
          onPickMulti={onPickPeople}
        />
      )}
    </div>
  );
}

function DeliveryDetailDialog({ row, isAnnual, onClose }: { row: Row; isAnnual: boolean; onClose: () => void }) {
  const annotationPage = isAnnual ? "年度业绩报表 / 发货明细" : "月度业绩报表 / 发货明细";
  const lines: any[] = [];
  const months = isAnnual ? [1,2,3,4,5,6,7,8,9,10,11,12] : [Number(row.month) || 5];
  const productPool = sampleProducts;
  const orgCode = String(row.personOrgCode || "ORG01");
  const orgName = String(row.personOrgName || "陕西省公司");
  const custPool = [
    { code: "C001", name: "西安华润万家钟楼店" },
    { code: "C002", name: "西安永辉超市曲江店" },
    { code: "C003", name: "咸阳人人乐超市" },
    { code: "C004", name: "宝鸡商超有限公司" },
    { code: "C005", name: "渭南家美佳超市" },
    { code: "C006", name: "汉中天汉百货" },
  ];
  let lineNo = 1;
  months.forEach((m) => {
    const n = 3 + (m % 3);
    for (let k = 0; k < n; k++) {
      const p = productPool[(lineNo + k) % productPool.length];
      const cust = custPool[(lineNo + k) % custPool.length];
      const price = 200 + ((lineNo * 31) % 7) * 80;
      const box = 10 + ((lineNo * 7) % 20);
      const amount = price * box;
      const discPrice = +(price * 0.92).toFixed(2);
      const discAmount = +(discPrice * box).toFixed(2);
      lines.push({
        erpId: `ERP${pad(lineNo, 6)}`,
        month: String(m),
        deliverDate: `2026-${pad(m)}-${pad(((lineNo * 3) % 27) + 1)} 09:30:00`,
        productCode: p.code,
        productName: p.name,
        spec: p.spec,
        productPrice: price,
        deliverBox: box,
        deliverAmount: amount,
        discountPrice: discPrice,
        discountAmount: discAmount,
        custCode: cust.code,
        custName: cust.name,
        orgCode,
        orgName,
        responseCode: "BR01",
        responseName: "陕西分公司",
        orderCode: `PO${pad(lineNo, 8)}`,
        orderLineCode: k + 1,
        deliveryCompanyCode: "DC001",
        deliveryCompanyName: "陕西西凤酒营销管理有限公司",
      });
      lineNo++;
    }
  });

  const cols = [
    { k: "erpId", l: "erp_id" },
    { k: "month", l: "月份" },
    { k: "deliverDate", l: "发货日期" },
    { k: "productCode", l: "产品编码" },
    { k: "productName", l: "产品名称" },
    { k: "spec", l: "规格" },
    { k: "productPrice", l: "产品单价" },
    { k: "deliverBox", l: "发货盒数" },
    { k: "deliverAmount", l: "发货金额" },
    { k: "discountPrice", l: "折扣后价格" },
    { k: "discountAmount", l: "折扣后发货金额" },
    { k: "custCode", l: "客户编码" },
    { k: "custName", l: "客户名称" },
    { k: "orgCode", l: "组织编码" },
    { k: "orgName", l: "组织名称" },
    { k: "responseCode", l: "分公司编码" },
    { k: "responseName", l: "分公司名称" },
    { k: "orderCode", l: "订单编码" },
    { k: "orderLineCode", l: "订单行号" },
    { k: "deliveryCompanyCode", l: "主体编码" },
    { k: "deliveryCompanyName", l: "主体名称" },
  ];

  const [pKw, setPKw] = useState("");
  const [cKw, setCKw] = useState("");
  const filtered = lines.filter((l) => {
    if (pKw && !`${l.productCode} ${l.productName}`.toLowerCase().includes(pKw.toLowerCase())) return false;
    if (cKw && !`${l.custCode} ${l.custName}`.toLowerCase().includes(cKw.toLowerCase())) return false;
    return true;
  });
  const onExport = () => {
    downloadCsv(
      `${row.personName}_发货明细.csv`,
      ["序号", ...cols.map((c) => c.l)],
      filtered.map((l, i) => [i + 1, ...cols.map((c) => l[c.k])]),
    );
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex justify-end">
      <div className="bg-white shadow-lg w-[1100px] max-w-[95vw] h-full flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-[#f7f7f7]">
          <div className="text-[14px]">
            发货明细
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800"><IconX size={16} /></button>
        </div>
        <div className="px-4 py-3 border-b flex items-center gap-2 bg-white">
          <input placeholder="产品编码/名称" value={pKw} onChange={(e) => setPKw(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[180px]" />
          <input placeholder="客户编码/名称" value={cKw} onChange={(e) => setCKw(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[180px]" />
          <button onClick={() => { setPKw(""); setCKw(""); }} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50"><IconReset size={12} /> 重置</button>
          <button onClick={onExport} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50"><IconDownload size={12} /> 导出</button>
        </div>
        <div className="p-4 overflow-auto">
          <table className="text-[12px] border-collapse border min-w-max">
            <thead className="bg-[#fafafa] sticky top-0">
              <tr>
                <AnnotatedDetailTh page={annotationPage} label="序号" className="border px-3 py-2 text-left" />
                {cols.map((c) => (
                  <AnnotatedDetailTh key={c.k} page={annotationPage} label={c.l} className="border px-3 py-2 text-left whitespace-nowrap" />
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={cols.length + 1} className="text-center py-10 text-gray-400 border">暂无数据</td></tr>
              )}
              {filtered.map((l, idx) => (
                <tr key={idx} className="hover:bg-[#fafafa]">
                  <td className="border px-3 py-2">{idx + 1}</td>
                  {cols.map((c) => {
                    const v = l[c.k];
                    const isCode = c.k.toLowerCase().endsWith("code") || c.k === "erpId";
                    return (
                      <td key={c.k} className={`border px-3 py-2 whitespace-nowrap ${isCode ? "text-[#9c1f1f]" : ""}`}>
                        {typeof v === "number" && c.k.toLowerCase().includes("amount") ? Number(v).toLocaleString() : String(v)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t flex justify-end bg-[#f7f7f7]">
          <button onClick={onClose} className="px-4 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">关闭</button>
        </div>
      </div>
    </div>
  );
}

function OutletDetailDialog({ row, isAnnual, onClose }: { row: Row; isAnnual: boolean; onClose: () => void }) {
  const annotationPage = isAnnual ? "年度新增网点业绩报表 / 新增网点明细" : "月度新增网点业绩报表 / 新增网点明细";
  const monthCount = isAnnual ? 12 : 1;
  const total = Number(row.annualActual || row.monthActual || 0) || 8;
  const cnt = Math.max(3, Math.min(30, Math.round(total)));
  const orgCode = String(row.personOrgCode || "ORG01");
  const orgName = String(row.personOrgName || "陕西省公司");
  const lines = Array.from({ length: cnt }, (_, k) => {
    const d = DEALERS[k % DEALERS.length];
    const p = sampleProducts[k % sampleProducts.length];
    const m = ((k % monthCount) + 1);
    return {
      terminalCode: `T${pad(k + 1, 5)}`,
      terminalName: `${orgName}新增网点${k + 1}号`,
      dealerCode: d.code,
      dealerName: d.name,
      productCode: p.code,
      productName: p.name,
      salesAccount: String(row.personCode).toLowerCase(),
      salesName: row.personName,
      createdAt: `2026-${pad(m)}-${pad(((k * 5) % 27) + 1)} 10:00:00`,
      firstScanAt: `2026-${pad(m)}-${pad(((k * 5) % 27) + 2)} 14:30:00`,
    };
  });
  const [tKw, setTKw] = useState("");
  const [dKw, setDKw] = useState("");
  const [pKw, setPKw] = useState("");
  const [sKw, setSKw] = useState("");
  const filtered = lines.filter((l) => {
    if (tKw && !`${l.terminalCode} ${l.terminalName}`.toLowerCase().includes(tKw.toLowerCase())) return false;
    if (dKw && !`${l.dealerCode} ${l.dealerName}`.toLowerCase().includes(dKw.toLowerCase())) return false;
    if (pKw && !`${l.productCode} ${l.productName}`.toLowerCase().includes(pKw.toLowerCase())) return false;
    if (sKw && !`${l.salesAccount} ${l.salesName}`.toLowerCase().includes(sKw.toLowerCase())) return false;
    return true;
  });
  const onExport = () => {
    downloadCsv(
      `${row.personName}_新增网点明细.csv`,
      ["序号", "终端编码", "终端名称", "供货经销商编码", "供货经销商名称", "产品编码", "产品名称", "业务员账号", "业务员姓名", "创建时间", "首次扫码时间"],
      filtered.map((l, i) => [i + 1, l.terminalCode, l.terminalName, l.dealerCode, l.dealerName, l.productCode, l.productName, l.salesAccount, l.salesName, l.createdAt, l.firstScanAt]),
    );
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex justify-end">
      <div className="bg-white shadow-lg w-[1100px] max-w-[95vw] h-full flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-[#f7f7f7]">
          <div className="text-[14px]">新增网点明细</div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800"><IconX size={16} /></button>
        </div>
        <div className="px-4 py-3 border-b flex items-center gap-2 bg-white flex-wrap">
          <input placeholder="终端编码/名称" value={tKw} onChange={(e) => setTKw(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[160px]" />
          <input placeholder="经销商编码/名称" value={dKw} onChange={(e) => setDKw(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[160px]" />
          <input placeholder="产品编码/名称" value={pKw} onChange={(e) => setPKw(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[160px]" />
          <input placeholder="业务员账号/姓名" value={sKw} onChange={(e) => setSKw(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[160px]" />
          <button onClick={() => { setTKw(""); setDKw(""); setPKw(""); setSKw(""); }} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50"><IconReset size={12} /> 重置</button>
          <button onClick={onExport} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50"><IconDownload size={12} /> 导出</button>
        </div>
        <div className="p-4 overflow-auto">
          <table className="text-[12px] border-collapse border min-w-max">
            <thead className="bg-[#fafafa] sticky top-0">
              <tr>
                <AnnotatedDetailTh page={annotationPage} label="序号" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="终端编码" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="终端名称" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="供货经销商编码" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="供货经销商名称" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="产品编码" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="产品名称" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="业务员账号" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="业务员姓名" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="创建时间" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="首次扫码时间" className="border px-3 py-2 text-left" />
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={11} className="text-center py-10 text-gray-400 border">暂无数据</td></tr>
              )}
              {filtered.map((l, idx) => (
                <tr key={idx} className="hover:bg-[#fafafa]">
                  <td className="border px-3 py-2">{idx + 1}</td>
                  <td className="border px-3 py-2 text-[#9c1f1f]">{l.terminalCode}</td>
                  <td className="border px-3 py-2">{l.terminalName}</td>
                  <td className="border px-3 py-2 text-[#9c1f1f]">{l.dealerCode}</td>
                  <td className="border px-3 py-2">{l.dealerName}</td>
                  <td className="border px-3 py-2 text-[#9c1f1f]">{l.productCode}</td>
                  <td className="border px-3 py-2">{l.productName}</td>
                  <td className="border px-3 py-2">{l.salesAccount}</td>
                  <td className="border px-3 py-2">{l.salesName}</td>
                  <td className="border px-3 py-2">{l.createdAt}</td>
                  <td className="border px-3 py-2">{l.firstScanAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t flex justify-end bg-[#f7f7f7]">
          <button onClick={onClose} className="px-4 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">关闭</button>
        </div>
      </div>
    </div>
  );
}

function SalesDetailDialog({ row, isAnnual, onClose }: { row: Row; isAnnual: boolean; onClose: () => void }) {
  const annotationPage = isAnnual ? "年度终端动销业绩报表 / 动销明细" : "月度终端动销业绩报表 / 动销明细";
  const [scanRow, setScanRow] = useState<any | null>(null);
  const monthCount = isAnnual ? 12 : 1;
  const cnt = 12;
  const lines = Array.from({ length: cnt }, (_, k) => {
    const p = sampleProducts[k % sampleProducts.length];
    const price = 200 + ((k * 31) % 400);
    return {
      terminalCode: `T${pad(k + 1, 5)}`,
      terminalName: `${row.personOrgName || "陕西省公司"}终端${k + 1}号`,
      productCode: p.code,
      productName: p.name,
      price,
      priceBand:
        price <= 100 ? "100元（含）以下" :
        price <= 300 ? "100-300（含）元产品" :
        price <= 500 ? "300-500（含）元产品" : "500元以上产品",
      salesAccount: String(row.personCode).toLowerCase(),
      salesName: row.personName,
      scanQty: 20 + (k * 7) % 80,
      _month: ((k % monthCount) + 1),
    };
  });
  const [tKw, setTKw] = useState("");
  const [pKw, setPKw] = useState("");
  const [sKw, setSKw] = useState("");
  const filtered = lines.filter((l) => {
    if (tKw && !`${l.terminalCode} ${l.terminalName}`.toLowerCase().includes(tKw.toLowerCase())) return false;
    if (pKw && !`${l.productCode} ${l.productName}`.toLowerCase().includes(pKw.toLowerCase())) return false;
    if (sKw && !`${l.salesAccount} ${l.salesName}`.toLowerCase().includes(sKw.toLowerCase())) return false;
    return true;
  });
  const onExport = () => {
    downloadCsv(
      `${row.personName}_终端动销明细.csv`,
      ["序号", "终端编码", "终端名称", "产品编码", "产品名称", "产品价格", "价位带", "业务员账号", "业务员姓名", "扫码数量"],
      filtered.map((l, i) => [i + 1, l.terminalCode, l.terminalName, l.productCode, l.productName, l.price, l.priceBand, l.salesAccount, l.salesName, l.scanQty]),
    );
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex justify-end">
      <div className="bg-white shadow-lg w-[1100px] max-w-[95vw] h-full flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-[#f7f7f7]">
          <div className="text-[14px]">终端动销明细</div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800"><IconX size={16} /></button>
        </div>
        <div className="px-4 py-3 border-b flex items-center gap-2 bg-white flex-wrap">
          <input placeholder="终端编码/名称" value={tKw} onChange={(e) => setTKw(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[160px]" />
          <input placeholder="产品编码/名称" value={pKw} onChange={(e) => setPKw(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[160px]" />
          <input placeholder="业务员账号/姓名" value={sKw} onChange={(e) => setSKw(e.target.value)} className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[160px]" />
          <button onClick={() => { setTKw(""); setPKw(""); setSKw(""); }} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50"><IconReset size={12} /> 重置</button>
          <button onClick={onExport} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50"><IconDownload size={12} /> 导出</button>
        </div>
        <div className="p-4 overflow-auto">
          <table className="text-[12px] border-collapse border min-w-max">
            <thead className="bg-[#fafafa] sticky top-0">
              <tr>
                <AnnotatedDetailTh page={annotationPage} label="序号" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="终端编码" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="终端名称" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="产品编码" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="产品名称" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="产品价格" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="价位带" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="业务员账号" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="业务员姓名" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="扫码数量" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="操作" className="border px-3 py-2 text-left" />
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={11} className="text-center py-10 text-gray-400 border">暂无数据</td></tr>
              )}
              {filtered.map((l, idx) => (
                <tr key={idx} className="hover:bg-[#fafafa]">
                  <td className="border px-3 py-2">{idx + 1}</td>
                  <td className="border px-3 py-2 text-[#9c1f1f]">{l.terminalCode}</td>
                  <td className="border px-3 py-2">{l.terminalName}</td>
                  <td className="border px-3 py-2 text-[#9c1f1f]">{l.productCode}</td>
                  <td className="border px-3 py-2">{l.productName}</td>
                  <td className="border px-3 py-2">{Number(l.price).toLocaleString()}</td>
                  <td className="border px-3 py-2">{l.priceBand}</td>
                  <td className="border px-3 py-2">{l.salesAccount}</td>
                  <td className="border px-3 py-2">{l.salesName}</td>
                  <td className="border px-3 py-2">{l.scanQty}</td>
                  <td className="border px-3 py-2">
                    <button onClick={() => setScanRow(l)} className="text-[#9c1f1f] hover:underline">扫码明细</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t flex justify-end bg-[#f7f7f7]">
          <button onClick={onClose} className="px-4 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">关闭</button>
        </div>
      </div>
      {scanRow && <ScanCodeDetailDialog parent={scanRow} year={String(row.year)} onClose={() => setScanRow(null)} />}
    </div>
  );
}

function PersonPickerDialog({ onClose, onPick, multi = false, onPickMulti }: { onClose: () => void; onPick?: (p: any) => void; multi?: boolean; onPickMulti?: (ps: any[]) => void }) {
  const [orgCodeKw, setOrgCodeKw] = useState("");
  const [orgNameKw, setOrgNameKw] = useState("");
  const [personCodeKw, setPersonCodeKw] = useState("");
  const [personNameKw, setPersonNameKw] = useState("");
  const [selectedCode, setSelectedCode] = useState<string>("");
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);
  const filtered = samplePeople.filter((p) => {
    if (orgCodeKw && !String(p.org).toLowerCase().includes(orgCodeKw.toLowerCase())) return false;
    if (orgNameKw && !String(p.orgName).toLowerCase().includes(orgNameKw.toLowerCase())) return false;
    if (personCodeKw && !String(p.code).toLowerCase().includes(personCodeKw.toLowerCase())) return false;
    if (personNameKw && !String(p.name).toLowerCase().includes(personNameKw.toLowerCase())) return false;
    return true;
  });
  const toggleMulti = (code: string) => {
    setSelectedCodes((prev) => prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]);
  };
  const allOnPageSelected = filtered.length > 0 && filtered.every((p) => selectedCodes.includes(p.code));
  const toggleAll = () => {
    if (allOnPageSelected) {
      setSelectedCodes((prev) => prev.filter((c) => !filtered.some((p) => p.code === c)));
    } else {
      setSelectedCodes((prev) => Array.from(new Set([...prev, ...filtered.map((p) => p.code)])));
    }
  };
  const onSubmit = () => {
    if (multi) {
      const ps = samplePeople.filter((x) => selectedCodes.includes(x.code));
      if (ps.length === 0) { alert("请先选择人员"); return; }
      onPickMulti?.(ps);
      onClose();
    } else {
      const p = samplePeople.find((x) => x.code === selectedCode);
      if (!p) { alert("请先选择人员"); return; }
      onPick?.(p);
      onClose();
    }
  };
  return (
    <div className="fixed inset-0 z-[70] bg-black/40 flex items-center justify-center">
      <div className="bg-white rounded shadow-lg w-[820px] max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-[#f7f7f7]">
          <div className="text-[14px]">选择人员</div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800"><IconX size={16} /></button>
        </div>
        <div className="px-4 py-3 border-b flex items-center gap-2 bg-white flex-wrap">
          <input
            placeholder="组织编码"
            value={orgCodeKw}
            onChange={(e) => setOrgCodeKw(e.target.value)}
            className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[140px]"
          />
          <input
            placeholder="组织名称"
            value={orgNameKw}
            onChange={(e) => setOrgNameKw(e.target.value)}
            className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[140px]"
          />
          <input
            placeholder="人员编码"
            value={personCodeKw}
            onChange={(e) => setPersonCodeKw(e.target.value)}
            className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[140px]"
          />
          <input
            placeholder="人员姓名"
            value={personNameKw}
            onChange={(e) => setPersonNameKw(e.target.value)}
            className="border border-gray-300 rounded px-2 py-1.5 text-[12px] w-[140px]"
          />
          <button
            onClick={() => { setOrgCodeKw(""); setOrgNameKw(""); setPersonCodeKw(""); setPersonNameKw(""); }}
            className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50"
          >
            <IconReset size={12} /> 重置
          </button>
          <div className="ml-auto text-[12px] text-gray-500">
            {multi && <span className="mr-3">已选 <span className="text-[#9c1f1f]">{selectedCodes.length}</span></span>}
            共 {filtered.length} 条
          </div>
        </div>
        <div className="flex-1 overflow-auto">
          <table className="w-full text-[12px] border-collapse">
            <thead className="bg-[#fafafa] sticky top-0">
              <tr>
                <th className="border-b border-r px-3 py-2 text-left w-12">
                  {multi ? (
                    <input type="checkbox" checked={allOnPageSelected} onChange={toggleAll} className="accent-[#9c1f1f]" />
                  ) : "选择"}
                </th>
                <th className="border-b border-r px-3 py-2 text-left">职位编码</th>
                <th className="border-b border-r px-3 py-2 text-left">职位名称</th>
                <th className="border-b border-r px-3 py-2 text-left">组织编码</th>
                <th className="border-b border-r px-3 py-2 text-left">组织名称</th>
                <th className="border-b border-r px-3 py-2 text-left">人员编码</th>
                <th className="border-b px-3 py-2 text-left">人员姓名</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={7} className="text-center py-10 text-gray-400">暂无匹配人员</td></tr>
              )}
              {filtered.map((p) => (
                <tr key={p.code} className="hover:bg-[#fafafa] cursor-pointer" onClick={() => multi ? toggleMulti(p.code) : setSelectedCode(p.code)}>
                  <td className="border-b border-r px-3 py-2">
                    {multi ? (
                      <input
                        type="checkbox"
                        checked={selectedCodes.includes(p.code)}
                        onChange={() => toggleMulti(p.code)}
                        onClick={(e) => e.stopPropagation()}
                        className="accent-[#9c1f1f]"
                      />
                    ) : (
                      <input
                        type="radio"
                        name="person-picker"
                        checked={selectedCode === p.code}
                        onChange={() => setSelectedCode(p.code)}
                        className="accent-[#9c1f1f]"
                      />
                    )}
                  </td>
                  <td className="border-b border-r px-3 py-2 text-[#9c1f1f]">{(p as any).positionCode}</td>
                  <td className="border-b border-r px-3 py-2">{(p as any).positionName}</td>
                  <td className="border-b border-r px-3 py-2 text-[#9c1f1f]">{p.org}</td>
                  <td className="border-b border-r px-3 py-2">{p.orgName}</td>
                  <td className="border-b border-r px-3 py-2 text-[#9c1f1f]">{p.code}</td>
                  <td className="border-b px-3 py-2">{p.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t flex justify-end gap-2 bg-[#f7f7f7]">
          <button onClick={onClose} className="px-4 py-1.5 text-[12px] border border-gray-300 rounded bg-white hover:bg-gray-50">关闭</button>
          <button onClick={onSubmit} className="px-4 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">提交</button>
        </div>
      </div>
    </div>
  );
}

function ScanCodeDetailDialog({ parent, year, onClose }: { parent: any; year: string; onClose: () => void }) {
  const annotationPage = "终端动销扫码明细";
  const codes = Array.from({ length: parent.scanQty }, (_, i) => ({
    codeValue: `${parent.productCode}-${pad(i + 1, 6)}-${pad(Math.floor(Math.random() * 9999), 4)}`,
    scanAt: `${year}-${pad(parent._month)}-${pad(((i * 3) % 27) + 1)} ${pad(8 + (i % 12), 2)}:${pad((i * 7) % 60, 2)}:00`,
  }));
  const onExport = () => {
    downloadCsv(
      `${parent.terminalName}_${parent.productName}_扫码明细.csv`,
      ["序号", "终端编码", "终端名称", "产品编码", "产品名称", "码值", "扫码时间"],
      codes.map((c, i) => [i + 1, parent.terminalCode, parent.terminalName, parent.productCode, parent.productName, c.codeValue, c.scanAt]),
    );
  };
  return (
    <div className="fixed inset-0 z-[60] bg-black/40 flex justify-end">
      <div className="bg-white shadow-lg w-[860px] max-w-[95vw] h-full flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-[#f7f7f7]">
          <div className="text-[14px]">扫码明细</div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800"><IconX size={16} /></button>
        </div>
        <div className="px-4 py-2 border-b flex justify-start bg-white">
          <button onClick={onExport} className="border border-gray-300 bg-white px-3 py-1.5 text-[12px] rounded flex items-center gap-1 hover:bg-gray-50"><IconDownload size={12} /> 导出</button>
        </div>
        <div className="p-4 overflow-auto">
          <table className="w-full text-[12px] border-collapse border">
            <thead className="bg-[#fafafa] sticky top-0">
              <tr>
                <AnnotatedDetailTh page={annotationPage} label="序号" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="终端编码" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="终端名称" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="产品编码" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="产品名称" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="码值" className="border px-3 py-2 text-left" />
                <AnnotatedDetailTh page={annotationPage} label="扫码时间" className="border px-3 py-2 text-left" />
              </tr>
            </thead>
            <tbody>
              {codes.map((c, idx) => (
                <tr key={idx} className="hover:bg-[#fafafa]">
                  <td className="border px-3 py-2">{idx + 1}</td>
                  <td className="border px-3 py-2 text-[#9c1f1f]">{parent.terminalCode}</td>
                  <td className="border px-3 py-2">{parent.terminalName}</td>
                  <td className="border px-3 py-2 text-[#9c1f1f]">{parent.productCode}</td>
                  <td className="border px-3 py-2">{parent.productName}</td>
                  <td className="border px-3 py-2 font-mono">{c.codeValue}</td>
                  <td className="border px-3 py-2">{c.scanAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t flex justify-end bg-[#f7f7f7]">
          <button onClick={onClose} className="px-4 py-1.5 text-[12px] bg-[#9c1f1f] text-white rounded hover:bg-[#811919]">关闭</button>
        </div>
      </div>
    </div>
  );
}
