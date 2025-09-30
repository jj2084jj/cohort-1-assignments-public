import Balances from "@/components/Balances";
import Mint from "@/components/Mint";
import Approve from "@/components/Approve";
import Swap from "@/components/Swap";
import Liquidity from "@/components/Liquidity";

export default function Home() {
  return (
    <main className="flex flex-col gap-6 py-8">
      <Balances />
      <Mint />
      <Approve />
      <Swap />
      <Liquidity />
    </main>
  );
}
