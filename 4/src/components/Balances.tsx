"use client";
import { useEffect, useMemo, useState } from "react";
import { formatUnits } from "ethers";
import { useAccount } from "wagmi";
import { useContracts } from "@/hooks/useContracts";

function formatAmount(value?: bigint, decimals = 18) {
  if (value === undefined) return "-";
  try {
    return Number(formatUnits(value, decimals)).toLocaleString(undefined, {
      maximumFractionDigits: 6,
    });
  } catch {
    return "-";
  }
}

export default function Balances() {
  const { isConnected } = useAccount();
  const { amm, erc20_0, erc20_1, address } = useContracts();
  const [dec0, setDec0] = useState(18);
  const [dec1, setDec1] = useState(18);
  const [w0, setW0] = useState<bigint>();
  const [w1, setW1] = useState<bigint>();
  const [rX, setRX] = useState<bigint>();
  const [rY, setRY] = useState<bigint>();

  const canRead = isConnected && amm && erc20_0 && erc20_1 && address;

  const refresh = useMemo(
    () => async () => {
      if (!canRead) return;
      const [dx, dy, bx, by, rx, ry] = await Promise.all([
        erc20_0!.decimals(),
        erc20_1!.decimals(),
        erc20_0!.balanceOf(address!),
        erc20_1!.balanceOf(address!),
        amm!.xReserve(),
        amm!.yReserve(),
      ]);
      setDec0(Number(dx));
      setDec1(Number(dy));
      setW0(bx);
      setW1(by);
      setRX(rx);
      setRY(ry);
    },
    [canRead, amm, erc20_0, erc20_1, address]
  );

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const handler = () => refresh();
    window.addEventListener("tx:updated", handler);
    return () => window.removeEventListener("tx:updated", handler);
  }, [refresh]);

  return (
    <section className="w-full border rounded-md p-4 space-y-2">
      <h2 className="text-base font-semibold">Balances & Reserves</h2>
      <div className="grid grid-cols-2 gap-2 text-sm">
        <div className="opacity-70">Wallet Token0</div>
        <div className="text-right">{formatAmount(w0, dec0)}</div>
        <div className="opacity-70">Wallet Token1</div>
        <div className="text-right">{formatAmount(w1, dec1)}</div>
        <div className="opacity-70">AMM xReserve</div>
        <div className="text-right">{formatAmount(rX, dec0)}</div>
        <div className="opacity-70">AMM yReserve</div>
        <div className="text-right">{formatAmount(rY, dec1)}</div>
      </div>
      <div className="flex justify-end">
        <button
          onClick={() => refresh()}
          className="text-sm px-3 py-1 rounded border hover:bg-black/5 dark:hover:bg-white/10"
        >
          Refresh
        </button>
      </div>
    </section>
  );
}


