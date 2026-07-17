import { SwapCard } from '@/components/SwapCard';

export function SwapPage() {
  return (
    <div className="py-10">
      <div className="mx-auto mb-8 max-w-lg text-center">
        <h1 className="text-display">Trade tokens on BNB Chain</h1>
        <p className="mt-2 text-body text-muted-foreground">
          Live on-chain quotes from the PancakeSwap V2 Router. Connect your wallet to swap.
        </p>
      </div>
      <SwapCard />
    </div>
  );
}
