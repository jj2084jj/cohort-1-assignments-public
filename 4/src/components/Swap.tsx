"use client";
import { useEffect, useMemo, useState } from "react";
import { parseUnits, formatUnits, JsonRpcProvider } from "ethers";
import { useContracts } from "@/hooks/useContracts";
import { getContractAddresses } from "@/lib/contracts";
import { MiniAMM__factory, MockERC20__factory } from "types/ethers-contracts/factories";
import { localOrCustomChain } from "@/lib/wallet";

export default function Swap() {
  const { amm, erc20_0, erc20_1, address, miniAmm } = useContracts();
  const [sellToken, setSellToken] = useState<0 | 1>(0);
  const [amountIn, setAmountIn] = useState<string>("");
  const [dec0, setDec0] = useState(18);
  const [dec1, setDec1] = useState(18);
  const [rx, setRx] = useState<bigint>(0n);
  const [ry, setRy] = useState<bigint>(0n);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tokenXAddr, setTokenXAddr] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      if (amm && erc20_0 && erc20_1) {
        const [dx, dy, x, y] = await Promise.all([
          erc20_0.decimals(),
          erc20_1.decimals(),
          amm.xReserve(),
          amm.yReserve(),
        ]);
        setDec0(Number(dx));
        setDec1(Number(dy));
        setRx(x);
        setRy(y);
        try {
          const [txa] = await Promise.all([amm.tokenX()]);
          setTokenXAddr(txa.toLowerCase());
        } catch {}
        return;
      }
      // Fallback: read-only provider for preview without wallet connection
      const { token0, token1, miniAmm } = getContractAddresses();
      const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL || "https://coston2-api.flare.network/ext/C/rpc";
      const provider = new JsonRpcProvider(rpcUrl, localOrCustomChain.id);
      const erc0 = MockERC20__factory.connect(token0, provider);
      const erc1 = MockERC20__factory.connect(token1, provider);
      const ammRead = MiniAMM__factory.connect(miniAmm, provider);
      const [dx, dy, x, y, txa] = await Promise.all([
        erc0.decimals(),
        erc1.decimals(),
        ammRead.xReserve(),
        ammRead.yReserve(),
        ammRead.tokenX(),
      ]);
      setDec0(Number(dx));
      setDec1(Number(dy));
      setRx(x);
      setRy(y);
      setTokenXAddr(txa.toLowerCase());
    }
    load();
  }, [amm, erc20_0, erc20_1]);

  useEffect(() => {
    const handler = () => {
      // refresh reserves after any tx
      if (!amm) return;
      Promise.all([amm.xReserve(), amm.yReserve()])
        .then(([x, y]) => {
          setRx(x);
          setRy(y);
        })
        .catch(() => {});
    };
    window.addEventListener("tx:updated", handler);
    return () => window.removeEventListener("tx:updated", handler);
  }, [amm]);

  const amountOut = useMemo(() => {
    try {
      const input = parseUnits(amountIn || "0", sellToken === 0 ? dec0 : dec1);
      if (input <= 0) return "0";
      // Map UI token to AMM X/Y order
      const { token0 } = getContractAddresses();
      const isToken0X = tokenXAddr && tokenXAddr === token0.toLowerCase();
      const sellingX = sellToken === 0 ? !!isToken0X : !(!!isToken0X);
      const reserveIn = sellingX ? rx : ry;
      const reserveOut = sellingX ? ry : rx;
      const out = (input * reserveOut) / (reserveIn + input);
      const decOut = sellToken === 0 ? (isToken0X ? dec1 : dec0) : (isToken0X ? dec0 : dec1);
      return Number(formatUnits(out, decOut)).toLocaleString(undefined, {
        maximumFractionDigits: 6,
      });
    } catch {
      return "0";
    }
  }, [amountIn, sellToken, dec0, dec1, rx, ry, tokenXAddr]);

  async function onSwap() {
    try {
      setBusy(true);
      setError(null);
      if (!amm || !erc20_0 || !erc20_1 || !address || !miniAmm) {
        throw new Error("지갑 연결이 필요합니다.");
      }

      if ((rx === 0n) || (ry === 0n)) {
        throw new Error("풀에 유동성이 없습니다. 먼저 유동성을 추가하세요.");
      }

      const { token0 } = getContractAddresses();
      const isToken0X = tokenXAddr && tokenXAddr === token0.toLowerCase();
      const decIn = sellToken === 0 ? dec0 : dec1;
      const amountInBig = parseUnits((amountIn || "0"), decIn);
      if (amountInBig <= 0n) throw new Error("양수를 입력하세요.");

      // 잔액/허용량 확인 및 자동 승인
      const token = sellToken === 0 ? erc20_0 : erc20_1;
      const bal = await token.balanceOf(address);
      if (bal < amountInBig) throw new Error("잔액이 부족합니다.");
      const allowance = await token.allowance(address, miniAmm);
      if (allowance < amountInBig) {
        const ax = await token.approve(miniAmm, amountInBig);
        await ax.wait();
      }

      const xInStr = (sellToken === 0 ? (isToken0X ? amountIn : "0") : (isToken0X ? "0" : amountIn));
      const yInStr = (sellToken === 0 ? (isToken0X ? "0" : amountIn) : (isToken0X ? amountIn : "0"));
      const tx = await amm.swap(
        parseUnits(xInStr || "0", dec0),
        parseUnits(yInStr || "0", dec1)
      );
      await tx.wait();
      window.dispatchEvent(new Event("tx:updated"));
    } catch (e: unknown) {
      const message =
        typeof e === "object" && e !== null && "shortMessage" in e
          ? (e as { shortMessage?: string }).shortMessage || "스왑 실패"
          : e instanceof Error
          ? e.message
          : "스왑 실패";
      setError(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="w-full border rounded-md p-4 space-y-3">
      <h2 className="text-base font-semibold">Swap</h2>
      <div className="flex gap-2 items-center">
        <select
          className="border rounded px-2 py-2 bg-transparent"
          value={sellToken}
          onChange={(e) => setSellToken(Number(e.target.value) as 0 | 1)}
        >
          <option value={0}>Sell Token0</option>
          <option value={1}>Sell Token1</option>
        </select>
        <input
          type="number"
          min="0"
          step="any"
          value={amountIn}
          onChange={(e) => setAmountIn(e.target.value)}
          placeholder="Amount to sell"
          className="w-full border rounded px-3 py-2 bg-transparent"
        />
        <button
          disabled={busy}
          onClick={onSwap}
          className="px-3 py-2 rounded border disabled:opacity-50"
        >
          Swap
        </button>
      </div>
      <p className="text-sm opacity-80">You receive ≈ {amountOut}</p>
      {error && <p className="text-sm text-red-500">{error}</p>}
    </section>
  );
}


