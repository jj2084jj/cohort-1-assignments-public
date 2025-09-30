"use client";
import { useRef, useState } from "react";
import { useAccount, useChainId, useConnect, useDisconnect, useSwitchChain } from "wagmi";
import { localOrCustomChain } from "@/lib/wallet";

export default function Header() {
  const { isConnected, address } = useAccount();
  const currentChainId = useChainId();
  const { connectAsync, connectors, isPending, error } = useConnect();
  const { switchChain, isPending: isSwitching, error: switchError } = useSwitchChain();
  const [friendlyError, setFriendlyError] = useState<string | null>(null);
  const connectingRef = useRef(false);

  async function handleConnect() {
    if (connectingRef.current) return;
    connectingRef.current = true;
    setFriendlyError(null);
    try {
      const connector = connectors[0];
      if (!connector) {
        setFriendlyError("지갑 커넥터를 찾을 수 없습니다.");
        return;
      }
      await connectAsync({ connector });
    } catch (e: unknown) {
      const err = e as { code?: number; message?: string };
      if (err?.code === -32002 || (err?.message || "").toLowerCase().includes("already pending")) {
        setFriendlyError("지갑 팝업이 이미 열려 있습니다. MetaMask 창에서 승인을 완료하세요.");
      } else {
        setFriendlyError(err?.message || "연결에 실패했습니다.");
      }
    } finally {
      connectingRef.current = false;
    }
  }
  const { disconnect } = useDisconnect();
  return (
    <header className="w-full flex items-center justify-between py-4">
      <h1 className="text-lg font-semibold">MiniAMM</h1>
      {isConnected ? (
        <div className="flex items-center gap-2">
          <span className="text-sm opacity-80">
            {address?.slice(0, 6)}...{address?.slice(-4)}
          </span>
          {currentChainId !== localOrCustomChain.id ? (
            <button
              onClick={() => switchChain({ chainId: localOrCustomChain.id })}
              disabled={isSwitching}
              className="px-3 py-1 rounded border text-amber-600 border-amber-600 disabled:opacity-50"
            >
              {isSwitching ? "Switching..." : `Switch to ${localOrCustomChain.name}`}
            </button>
          ) : null}
          <button
            onClick={() => disconnect()}
            className="px-3 py-1 rounded border"
          >
            Disconnect
          </button>
        </div>
      ) : (
        connectors && connectors.length > 0 ? (
          <button
            onClick={handleConnect}
            disabled={isPending || connectingRef.current}
            className="px-3 py-1 rounded border disabled:opacity-50"
          >
            {isPending || connectingRef.current ? "Connecting..." : "Connect Wallet"}
          </button>
        ) : (
          <a
            href="https://metamask.io/download/"
            target="_blank"
            rel="noreferrer"
            className="px-3 py-1 rounded border"
          >
            Install MetaMask
          </a>
        )
      )}
      {!isConnected && (friendlyError || error) ? (
        <span className="ml-3 text-xs text-red-500">{friendlyError || error?.message}</span>
      ) : null}
      {switchError ? (
        <span className="ml-3 text-xs text-red-500">{switchError.message}</span>
      ) : null}
    </header>
  );
}


