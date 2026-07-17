import { useState } from 'react';
import { WagmiProvider } from 'wagmi';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Nav, NavLink } from '@/lib/ui/Nav';
import { Container } from '@/lib/ui/Container';
import { ArrowRightLeft, Coins } from 'lucide-react';
import { wagmiConfig } from '@/lib/wagmi';
import { ConnectButton } from '@/components/ConnectButton';
import { SwapPage } from '@/pages/SwapPage';
import { TokensPage } from '@/pages/TokensPage';

const queryClient = new QueryClient();

type Route = 'swap' | 'tokens';

function Shell() {
  const [route, setRoute] = useState<Route>('swap');

  return (
    <div className="min-h-screen">
      <Nav
        brand={<span>CaneSwap</span>}
        actions={<ConnectButton />}
      >
        <NavLink href="#" active={route === 'swap'} onClick={() => setRoute('swap')}>
          <ArrowRightLeft size={14} className="mr-2" />Swap
        </NavLink>
        <NavLink href="#" active={route === 'tokens'} onClick={() => setRoute('tokens')}>
          <Coins size={14} className="mr-2" />Tokens
        </NavLink>
      </Nav>
      <main>
        <Container>
          {route === 'swap' ? <SwapPage /> : <TokensPage onNavigateToSwap={() => setRoute('swap')} />}
        </Container>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <Shell />
      </QueryClientProvider>
    </WagmiProvider>
  );
}
