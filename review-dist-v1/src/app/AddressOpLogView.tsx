import { X } from "lucide-react";
import { A, SubAnn } from "./WebFilterBar";
import { Addr, opSnapshot, useOpLogs } from "./MiniAddressView";
import { code } from "./AddressApprovalView";

const ACTION_STYLE = { 新增: "bg-emerald-50 text-emerald-600 border-emerald-200", 修改: "bg-sky-50 text-sky-600 border-sky-200" };
const HEAD = ["序号", "操作人", "操作类型", "操作时间", "原收货地址", "原联系人", "原联系人手机号", "修改后收货地址", "修改后联系人", "修改后手机号", "备注"];

// 行操作「操作日志」：以列表展示该地址的新增 / 修改记录
export function AddrOpLogDrawer({ a, onClose }: { a: Addr; onClose: () => void }) {
  const ops = useOpLogs().filter((l) => l.addrId === a.id);
  const td = "border px-3 py-2 align-top";
  const diff = (b: string, n: string) => (b && b !== n ? "text-[#9c1f1f]" : "text-gray-800");
  return (
    <SubAnn name="操作日志">
      <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={onClose}>
        <div className="flex h-full w-[1000px] max-w-[95vw] flex-col bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between border-b px-5 py-3">
            <div className="text-[15px] font-medium text-gray-800">操作日志 · {code(a)}</div>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
          </div>
          <div className="flex-1 overflow-auto p-5">
            <table className="w-full min-w-[1100px] border-collapse text-left text-[12px]">
              <thead>
                <tr className="bg-[#fafafa] text-gray-600">
                  {HEAD.map((h) => <th key={h} className="whitespace-nowrap border px-3 py-2 font-medium"><A>{h}</A></th>)}
                </tr>
              </thead>
              <tbody>
                {ops.map((l, i) => {
                  const b = opSnapshot(l, "before"), n = opSnapshot(l, "after"), add = l.action === "新增";
                  return (
                    <tr key={l.id} className="hover:bg-[#fef9f9]">
                      <td className={`${td} text-center`}>{i + 1}</td>
                      <td className={`${td} whitespace-nowrap`}>{l.operator}<div className="text-[11px] text-gray-400">{l.role}</div></td>
                      <td className={td}><span className={`whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] ${ACTION_STYLE[l.action]}`}>{l.action}</span></td>
                      <td className={`${td} whitespace-nowrap`}>{l.time}</td>
                      <td className={`${td} max-w-[200px] text-gray-500`}>{add ? "—" : b.addr}</td>
                      <td className={`${td} whitespace-nowrap text-gray-500`}>{add ? "—" : b.name}</td>
                      <td className={`${td} whitespace-nowrap text-gray-500`}>{add ? "—" : b.phone}</td>
                      <td className={`${td} max-w-[200px] ${diff(b.addr, n.addr)}`}>{n.addr}</td>
                      <td className={`${td} whitespace-nowrap ${diff(b.name, n.name)}`}>{n.name}</td>
                      <td className={`${td} whitespace-nowrap ${diff(b.phone, n.phone)}`}>{n.phone}</td>
                      <td className={`${td} max-w-[160px] text-gray-600`}>{n.remark || "—"}</td>
                    </tr>
                  );
                })}
                {!ops.length && <tr><td colSpan={HEAD.length} className="border py-8 text-center text-gray-400">暂无操作记录</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </SubAnn>
  );
}
