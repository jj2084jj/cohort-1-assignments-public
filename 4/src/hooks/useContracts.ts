import { useEffect, useMemo, useState } from "react";
import { useAccount } from "wagmi";
import { BrowserProvider, type Signer } from "ethers";
type Eip1193Provider = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
};
import { getContractAddresses } from "@/lib/contracts";
import { MiniAMM__factory, MockERC20__factory } from "types/ethers-contracts/factories";
import { localOrCustomChain } from "@/lib/wallet";

export function useContracts() {
  const { address, isConnected } = useAccount();
  const [signer, setSigner] = useState<Signer | undefined>(undefined);

  const { token0, token1, miniAmm } = useMemo(() => getContractAddresses(), []);

  useEffect(() => {
    let mounted = true;
    async function loadSigner() {
      if (typeof window === "undefined" || !isConnected) {
        if (mounted) setSigner(undefined);
        return;
      }
      try {
        const anyWindow = window as unknown as { ethereum?: Eip1193Provider };
        if (!anyWindow.ethereum) {
          setSigner(undefined);
          return;
        }
        const provider = new BrowserProvider(
          anyWindow.ethereum as unknown as Eip1193Provider,
          localOrCustomChain.id
        );
        const s = await provider.getSigner();
        if (mounted) setSigner(s);
      } catch {
        if (mounted) setSigner(undefined);
      }
    }
    loadSigner();
    return () => {
      mounted = false;
    };
  }, [isConnected]);

  const amm = useMemo(() => {
    if (!signer) return undefined;
    return MiniAMM__factory.connect(miniAmm, signer);
  }, [miniAmm, signer]);

  const erc20_0 = useMemo(() => {
    if (!signer) return undefined;
    return MockERC20__factory.connect(token0, signer);
  }, [token0, signer]);

  const erc20_1 = useMemo(() => {
    if (!signer) return undefined;
    return MockERC20__factory.connect(token1, signer);
  }, [token1, signer]);

  return { address, amm, erc20_0, erc20_1, token0, token1, miniAmm };
}


