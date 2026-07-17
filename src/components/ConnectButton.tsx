import { useAccount, useConnect, useDisconnect, useBalance } from 'wagmi';
import { Button } from '@/lib/ui/Button';
import { Wallet, LogOut } from 'lucide-react';

function shortAddr(addr: string): string {
  return addr.slice(0, 6) + '…' + addr.slice(-4);
}

export function ConnectButton() {
  const { address, isConnected } = useAccount();
  const { connectors, connect, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const { data: balance } = useBalance({ address, query: { enabled: !!address } });

  if (isConnected && address) {
    return (
      <div className="flex items-center gap-2">
        <span className="hidden sm:inline text-small tabular-nums text-muted-foreground">
          {balance ? `${Number(balance.formatted).toFixed(4)} ${balance.symbol}` : ''}
        </span>
        <Button variant="secondary" size="sm" onClick={() => disconnect()}>
          <span className="tabular-nums">{shortAddr(address)}</span>
          <LogOut size={14} />
        </Button>
      </div>
    );
  }

  return (
    <Button size="sm" onClick={() => connect({ connector: connectors[0] })} disabled={isPending}>
      <Wallet size={16} />
      {isPending ? 'Connecting…' : 'Connect Wallet'}
    </Button>
  );
}
