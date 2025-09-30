export type ContractAddresses = {
  token0: `0x${string}`;
  token1: `0x${string}`;
  miniAmm: `0x${string}`;
};

export const getContractAddresses = (): ContractAddresses => {
  const token0 = (process.env.NEXT_PUBLIC_TOKEN0_ADDRESS || "0xa9871d177dae8bad122f6211a06234d1b187e242") as `0x${string}`;
  const token1 = (process.env.NEXT_PUBLIC_TOKEN1_ADDRESS || "0x8b45dcfdeb6b5cea5205220803c5cba6bdb2d8b4") as `0x${string}`;
  const miniAmm = (process.env.NEXT_PUBLIC_MINI_AMM_ADDRESS || "0xb3465523ef1a48b0af0aa7c92722b01a07b0e30e") as `0x${string}`;

  return { token0, token1, miniAmm };
};



