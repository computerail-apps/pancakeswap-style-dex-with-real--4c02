import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Coins } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/lib/ui/Card';
import { Input } from '@/lib/ui/Input';
import { CenteredSpinner } from '@/lib/ui/Spinner';
import { Alert, AlertTitle, AlertDescription } from '@/lib/ui/Alert';
import { EmptyState } from '@/lib/ui/EmptyState';
import { Button } from '@/lib/ui/Button';
import { fetchTokenList, type Token } from '@/lib/tokens';
import { fetchUsdPrices } from '@/lib/prices';
import { useSwapStore } from '@/lib/store';

interface TokensPageProps {
  onNavigateToSwap: () => void;
}

export function TokensPage({ onNavigateToSwap }: TokensPageProps) {
  const [query, setQuery] = useState('');
  const { setToToken } = useSwapStore();

  const listQuery = useQuery({
    queryKey: ['token-list'],
    queryFn: fetchTokenList,
    staleTime: 1000 * 60 * 10,
  });

  const visibleTokens = useMemo(() => {
    if (!listQuery.data) return [];
    const q = query.trim().toLowerCase();
    return listQuery.data
      .filter((t) => !q || t.symbol.toLowerCase().includes(q) || t.name.toLowerCase().includes(q))
      .slice(0, 60);
  }, [listQuery.data, query]);

  const priceQuery = useQuery({
    queryKey: ['tokens-page-prices', visibleTokens.map((t) => t.address).join(',')],
    queryFn: async () => fetchUsdPrices(visibleTokens.map((t) => t.address)),
    enabled: visibleTokens.length > 0,
    staleTime: 60000,
  });

  function handleSelect(token: Token) {
    setToToken(token);
    onNavigateToSwap();
  }

  return (
    <div className="py-10">
      <div className="mb-6">
        <h1 className="text-h1">Tokens</h1>
        <p className="mt-1 text-body text-muted-foreground">
          Browse the PancakeSwap token list on BNB Smart Chain with live USD reference prices.
        </p>
      </div>

      <div className="relative mb-4 max-w-sm">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search tokens"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-9"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All tokens</CardTitle>
          <CardDescription>Click a token to open the swap card pre-filled as the destination asset.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {listQuery.isLoading ? (
            <div className="py-12"><CenteredSpinner label="Loading token list" /></div>
          ) : listQuery.error ? (
            <div className="px-6 pb-6">
              <Alert variant="destructive">
                <AlertTitle>Couldn't load token list</AlertTitle>
                <AlertDescription>{(listQuery.error as Error).message}</AlertDescription>
              </Alert>
              <Button size="sm" variant="secondary" className="mt-3" onClick={() => listQuery.refetch()}>Retry</Button>
            </div>
          ) : visibleTokens.length === 0 ? (
            <div className="px-6 pb-6">
              <EmptyState icon={<Coins size={20} />} title="No tokens found" description="Try a different search term." />
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {visibleTokens.map((t) => {
                const usd = priceQuery.data?.[t.address.toLowerCase()];
                return (
                  <li key={t.address}>
                    <button
                      type="button"
                      onClick={() => handleSelect(t)}
                      className="flex w-full items-center gap-4 px-6 py-3 text-left transition-colors duration-150 ease-out hover:bg-muted focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary"
                    >
                      <img
                        src={t.logoURI}
                        alt={t.symbol}
                        className="h-8 w-8 rounded-full"
                        onError={(e) => ((e.target as HTMLImageElement).style.visibility = 'hidden')}
                      />
                      <div className="flex-1">
                        <div className="text-body">{t.symbol}</div>
                        <div className="text-small text-muted-foreground">{t.name}</div>
                      </div>
                      <code className="hidden font-mono text-micro text-muted-foreground sm:inline">
                        {t.address.slice(0, 6)}...{t.address.slice(-4)}
                      </code>
                      <span className="w-20 text-right text-small tabular-nums text-muted-foreground">
                        {usd != null ? `$${usd < 1 ? usd.toPrecision(4) : usd.toLocaleString(undefined, { maximumFractionDigits: 2 })}` : '—'}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
