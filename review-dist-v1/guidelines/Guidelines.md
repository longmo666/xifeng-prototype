# 项目规范（必须遵守）

## Web 端新增 / 编辑表单
* 所有新增、编辑一律使用 `src/app/FormKit.tsx` 中的 `FormDrawer`：右侧宽抽屉，标题在左上，三列表单（`FormField`，标签右对齐、必填红色 *），底部右侧「提交 / 关闭」按钮。不要再用居中弹窗或单列抽屉。
* 所有「查看明细」一律使用右侧侧边弹窗（宽抽屉），不要使用居中弹窗；抽屉内可按业务需要展示查询、导出和明细表格。
* 「查看明细」抽屉内的搜索条件必须按字段逐项展示，禁止把多个字段合并到一个搜索框；导出按钮放在明细列表左上方。
* 组织、主体、产品（含品鉴酒/正品）、经销商等主数据字段一律使用 `PickField` 弹窗选择（搜索 + 表格单选，双击确定），不要用下拉框。数据源使用 `SRC_ORG` / `SRC_SUBJECT` / `SRC_DEALER` / `srcProduct()`。
* 选项 ≤ 3 个的枚举（是否、启禁用、配置对象类型等）使用 `Radios` 单选。
* 列表页搜索区的查询条件一律使用输入框（模糊匹配），不使用下拉框。
* 列表页：启用 / 禁用放在工具栏，与「新增」同级，勾选后批量操作；行内操作只保留编辑、日志等。
* 操作日志使用报表形式（查询条件 + 表格 + 导出），用「操作类型」字段区分新增 / 编辑 / 启用 / 禁用，编辑按变更字段记录变更前后值。

**Add your own guidelines here**
<!--

System Guidelines

Use this file to provide the AI with rules and guidelines you want it to follow.
This template outlines a few examples of things you can add. You can add your own sections and format it to suit your needs

TIP: More context isn't always better. It can confuse the LLM. Try and add the most important rules you need

# General guidelines

Any general rules you want the AI to follow.
For example:

* Only use absolute positioning when necessary. Opt for responsive and well structured layouts that use flexbox and grid by default
* Refactor code as you go to keep code clean
* Keep file sizes small and put helper functions and components in their own files.

--------------

# Design system guidelines
Rules for how the AI should make generations look like your company's design system

Additionally, if you select a design system to use in the prompt box, you can reference
your design system's components, tokens, variables and components.
For example:

* Use a base font-size of 14px
* Date formats should always be in the format “Jun 10”
* The bottom toolbar should only ever have a maximum of 4 items
* Never use the floating action button with the bottom toolbar
* Chips should always come in sets of 3 or more
* Don't use a dropdown if there are 2 or fewer options

You can also create sub sections and add more specific details
For example:


## Button
The Button component is a fundamental interactive element in our design system, designed to trigger actions or navigate
users through the application. It provides visual feedback and clear affordances to enhance user experience.

### Usage
Buttons should be used for important actions that users need to take, such as form submissions, confirming choices,
or initiating processes. They communicate interactivity and should have clear, action-oriented labels.

### Variants
* Primary Button
  * Purpose : Used for the main action in a section or page
  * Visual Style : Bold, filled with the primary brand color
  * Usage : One primary button per section to guide users toward the most important action
* Secondary Button
  * Purpose : Used for alternative or supporting actions
  * Visual Style : Outlined with the primary color, transparent background
  * Usage : Can appear alongside a primary button for less important actions
* Tertiary Button
  * Purpose : Used for the least important actions
  * Visual Style : Text-only with no border, using primary color
  * Usage : For actions that should be available but not emphasized
-->
