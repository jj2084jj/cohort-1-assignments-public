import { createConfig, http } from "wagmi";
import { injected } from "wagmi/connectors";
import { defineChain } from "viem";

// Flare Coston2 defaults
const DEFAULT_COSTON2_CHAIN_ID = 114;
const DEFAULT_COSTON2_RPC = "https://coston2-api.flare.network/ext/C/rpc";

const chainId = Number(process.env.NEXT_PUBLIC_CHAIN_ID || DEFAULT_COSTON2_CHAIN_ID);
const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL || DEFAULT_COSTON2_RPC;

export const localOrCustomChain = defineChain({
  id: chainId,
  name: chainId === DEFAULT_COSTON2_CHAIN_ID ? "Flare Coston2" : `Chain-${chainId}`,
  nativeCurrency: { name: "C2FLR", symbol: "C2FLR", decimals: 18 },
  rpcUrls: {
    default: { http: [rpcUrl] },
    public: { http: [rpcUrl] },
  },
});

export const wagmiConfig = createConfig({
  chains: [localOrCustomChain],
  transports: {
    [localOrCustomChain.id]: http(rpcUrl),
  },
  connectors: [injected()],
  ssr: true,
});


