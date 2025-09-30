"use client";
import { useCallback, useEffect, useState } from "react";
import { parseUnits } from "ethers";
import { useContracts } from "@/hooks/useContracts";

export default function Approve() {
  const { erc20_0, erc20_1, miniAmm, address } = useContracts();
  const [need0, setNeed0] = useState<boolean>(false);
  const [need1, setNeed1] = useState<boolean>(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [amount0, setAmount0] = useState("1000000000000000000000000");
  const [amount1, setAmount1] = useState("1000000000000000000000000");

  const checkAllowances = useCallback(async () => {
    if (!address || !miniAmm || !erc20_0 || !erc20_1) return;
    const [d0, d1] = [Number(await erc20_0.decimals()), Number(await erc20_1.decimals())];
    const [a0, a1] = await Promise.all([
      erc20_0.allowance(address, miniAmm),
      erc20_1.allowance(address, miniAmm),
    ]);
    setNeed0(a0 === BigInt(0));
    setNeed1(a1 === BigInt(0));
    // default amount inputs as 1e6 units to minimize re-approval
    setAmount0(parseUnits("1000000", d0).toString());
    setAmount1(parseUnits("1000000", d1).toString());
  }, [address, miniAmm, erc20_0, erc20_1]);

  useEffect(() => {
    checkAllowances();
  }, [checkAllowances]);

  async function approve(which: 0 | 1) {
    try {
      setBusy(true);
      setError(null);
      const token = which === 0 ? erc20_0 : erc20_1;
      const amount = which === 0 ? amount0 : amount1;
      if (!token || !miniAmm) throw new Error("지갑 연결이 필요합니다.");
      const tx = await token.approve(miniAmm, amount);
      await tx.wait();
      window.dispatchEvent(new Event("tx:updated"));
      await checkAllowances();
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "승인 실패";
      setError(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="w-full border rounded-md p-4 space-y-3">
      <h2 className="text-base font-semibold">Approve MiniAMM</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex gap-2 items-center">
          <input
            type="text"
            value={amount0}
            onChange={(e) => setAmount0(e.target.value)}
            className="w-full border rounded px-3 py-2 bg-transparent"
          />
          <button
            disabled={busy || !need0}
            onClick={() => approve(0)}
            className="px-3 py-2 rounded border disabled:opacity-50"
          >
            Approve 0
          </button>
        </div>
        <div className="flex gap-2 items-center">
          <input
            type="text"
            value={amount1}
            onChange={(e) => setAmount1(e.target.value)}
            className="w-full border rounded px-3 py-2 bg-transparent"
          />
          <button
            disabled={busy || !need1}
            onClick={() => approve(1)}
            className="px-3 py-2 rounded border disabled:opacity-50"
          >
            Approve 1
          </button>
        </div>
      </div>
      {error && <p className="text-sm text-red-500">{error}</p>}
    </section>
  );
}


