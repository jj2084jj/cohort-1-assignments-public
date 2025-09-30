"use client";
import { useEffect, useState } from "react";
import { parseUnits } from "ethers";
import { useContracts } from "@/hooks/useContracts";

export default function Liquidity() {
  const { amm, erc20_0, erc20_1, miniAmm, address } = useContracts();
  const [dec0, setDec0] = useState(18);
  const [dec1, setDec1] = useState(18);
  const [xIn, setXIn] = useState("");
  const [yIn, setYIn] = useState("");
  const [lpRemove, setLpRemove] = useState("");
  const [k, setK] = useState<string>("-");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function init() {
      if (!amm || !erc20_0 || !erc20_1) return;
      const [dx, dy, kVal] = await Promise.all([
        erc20_0.decimals(),
        erc20_1.decimals(),
        amm.k(),
      ]);
      setDec0(Number(dx));
      setDec1(Number(dy));
      setK(String(kVal));
    }
    init();
  }, [amm, erc20_0, erc20_1]);

  async function add() {
    try {
      setBusy(true);
      setError(null);
      if (!amm || !erc20_0 || !erc20_1 || !address || !miniAmm) {
        throw new Error("지갑 연결이 필요합니다.");
      }

      const x = parseUnits(xIn || "0", dec0);
      const y = parseUnits(yIn || "0", dec1);
      if (x <= 0n || y <= 0n) throw new Error("양수를 입력하세요.");

      // 잔액 확인
      const [balX, balY] = await Promise.all([
        erc20_0.balanceOf(address),
        erc20_1.balanceOf(address),
      ]);
      if (balX < x) throw new Error("Token0 잔액이 부족합니다.");
      if (balY < y) throw new Error("Token1 잔액이 부족합니다.");

      // 허용량 확인 및 보충 승인
      const [allowX, allowY] = await Promise.all([
        erc20_0.allowance(address, miniAmm),
        erc20_1.allowance(address, miniAmm),
      ]);
      if (allowX < x) {
        const ax = await erc20_0.approve(miniAmm, x);
        await ax.wait();
      }
      if (allowY < y) {
        const ay = await erc20_1.approve(miniAmm, y);
        await ay.wait();
      }

      const tx = await amm.addLiquidity(x, y);
      await tx.wait();
      window.dispatchEvent(new Event("tx:updated"));
    } catch (e: unknown) {
      const message =
        typeof e === "object" && e !== null && "shortMessage" in e
          ? (e as { shortMessage?: string }).shortMessage || "유동성 추가 실패"
          : e instanceof Error
          ? e.message
          : "유동성 추가 실패";
      setError(message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    try {
      setBusy(true);
      setError(null);
      if (!amm) throw new Error("지갑 연결이 필요합니다.");
      const tx = await amm.removeLiquidity(parseUnits(lpRemove || "0", 18));
      await tx.wait();
      window.dispatchEvent(new Event("tx:updated"));
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "유동성 제거 실패";
      setError(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="w-full border rounded-md p-4 space-y-3">
      <h2 className="text-base font-semibold">Liquidity</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex gap-2 items-center">
          <input
            type="number"
            min="0"
            step="any"
            value={xIn}
            onChange={(e) => setXIn(e.target.value)}
            placeholder="Token0 amount"
            className="w-full border rounded px-3 py-2 bg-transparent"
          />
          <input
            type="number"
            min="0"
            step="any"
            value={yIn}
            onChange={(e) => setYIn(e.target.value)}
            placeholder="Token1 amount"
            className="w-full border rounded px-3 py-2 bg-transparent"
          />
          <button
            disabled={busy}
            onClick={add}
            className="px-3 py-2 rounded border disabled:opacity-50"
          >
            Add
          </button>
        </div>
        <div className="flex gap-2 items-center">
          <input
            type="number"
            min="0"
            step="any"
            value={lpRemove}
            onChange={(e) => setLpRemove(e.target.value)}
            placeholder="LP amount"
            className="w-full border rounded px-3 py-2 bg-transparent"
          />
          <button
            disabled={busy}
            onClick={remove}
            className="px-3 py-2 rounded border disabled:opacity-50"
          >
            Remove
          </button>
        </div>
      </div>
      <p className="text-sm opacity-80">k = {k}</p>
      {error && <p className="text-sm text-red-500">{error}</p>}
    </section>
  );
}


