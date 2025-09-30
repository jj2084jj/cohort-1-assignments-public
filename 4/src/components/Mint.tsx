"use client";
import { useState } from "react";
import { parseUnits } from "ethers";
import { useContracts } from "@/hooks/useContracts";

export default function Mint() {
  const { erc20_0, erc20_1 } = useContracts();
  const [amount0, setAmount0] = useState<string>("");
  const [amount1, setAmount1] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function mint(which: 0 | 1) {
    try {
      setBusy(true);
      setError(null);
      const token = which === 0 ? erc20_0 : erc20_1;
      if (!token) throw new Error("지갑이 연결되어 있지 않습니다.");
      const dec = Number(await token.decimals());
      const typed = which === 0 ? amount0 : amount1;
      const value = parseUnits(typed || "0", dec);
      const tx = await token.freeMintToSender(value);
      await tx.wait();
      window.dispatchEvent(new Event("tx:updated"));
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "민팅 실패";
      setError(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="w-full border rounded-md p-4 space-y-3">
      <h2 className="text-base font-semibold">Mint MockERC20</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex gap-2 items-center">
          <input
            type="number"
            min="0"
            step="any"
            value={amount0}
            onChange={(e) => setAmount0(e.target.value)}
            placeholder="Token0 amount"
            className="w-full border rounded px-3 py-2 bg-transparent"
          />
          <button
            disabled={busy}
            onClick={() => mint(0)}
            className="px-3 py-2 rounded border disabled:opacity-50"
          >
            Mint 0
          </button>
        </div>
        <div className="flex gap-2 items-center">
          <input
            type="number"
            min="0"
            step="any"
            value={amount1}
            onChange={(e) => setAmount1(e.target.value)}
            placeholder="Token1 amount"
            className="w-full border rounded px-3 py-2 bg-transparent"
          />
          <button
            disabled={busy}
            onClick={() => mint(1)}
            className="px-3 py-2 rounded border disabled:opacity-50"
          >
            Mint 1
          </button>
        </div>
      </div>
      {error && <p className="text-sm text-red-500">{error}</p>}
    </section>
  );
}


