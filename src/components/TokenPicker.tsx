import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X, Search, ChevronDown } from 'lucide-react';
import { Button } from '@/lib/ui/Button';
import { Input } from '@/lib/ui/Input';
import { CenteredSpinner } from '@/lib/ui/Spinner';
import { Alert, AlertTitle, AlertDescription } from '@/lib/ui/Alert';
import { EmptyState } from '@/lib/ui/EmptyState';
import { fetchTokenList, type Token } from '@/lib/tokens';

interface TokenPickerProps {
  selected: Token | null;
  onSelect: (t: Token) => void;
  exclude?: Token | null;
  label: string;
}

export function TokenPicker({ selected, onSelect, exclude, label }: TokenPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['token-list'],
    queryFn: fetchTokenList,
    staleTime: 1000 * 60 * 10,
  });

  const filtered = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return data
      .filter((t) => t.address.toLowerCase() !== exclude?.address.toLowerCase())
      .filter((t) => !q || t.symbol.toLowerCase().includes(q) || t.name.toLowerCase().includes(q) || t.address.toLowerCase() === q)
      .slice(0, 200);
  }, [data, query, exclude]);

  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => setOpen(true)}
        className="min-w-[128px] justify-between"
      >
        {selected ? (
          <span className="flex items-center gap-2">
            <img src={selected.logoURI} alt={selected.symbol} className="h-5 w-5 rounded-full" onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')} />
            <span>{selected.symbol}</span>
          </span>
        ) : (
          <span className="text-muted-foreground">{label}</span>
        )}
        <ChevronDown size={14} />
      </Button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4" onClick={() => setOpen(false)}>
          <div
            className="w-full max-w-md rounded-2xl border border-border bg-surface-elevated shadow-elev-4 animate-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border p-4">
              <h3 className="text-h3">Select a token</h3>
              <Button variant="ghost" size="sm" onClick={() => setOpen(false)} aria-label="Close">
                <X size={16} />
              </Button>
            </div>
            <div className="p-4">
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search name, symbol, or address"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="pl-9"
                  autoFocus
                />
              </div>
            </div>
            <div className="max-h-96 overflow-y-auto px-2 pb-4">
              {isLoading ? (
                <div className="py-8"><CenteredSpinner label="Loading token list" /></div>
              ) : error ? (
                <div className="px-4">
                  <Alert variant="destructive">
                    <AlertTitle>Couldn't load tokens</AlertTitle>
                    <AlertDescription>{(error as Error).message}</AlertDescription>
                  </Alert>
                  <Button size="sm" variant="secondary" className="mt-3" onClick={() => refetch()}>Retry</Button>
                </div>
              ) : filtered.length === 0 ? (
                <EmptyState icon={<Search size={20} />} title="No tokens found" description="Try a different search term." />
              ) : (
                <ul className="space-y-1">
                  {filtered.map((t) => (
                    <li key={t.address}>
                      <button
                        type="button"
                        onClick={() => { onSelect(t); setOpen(false); setQuery(''); }}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors duration-150 ease-out hover:bg-muted focus:outline-none focus:ring-2 focus:ring-primary"
                      >
                        <img src={t.logoURI} alt={t.symbol} className="h-8 w-8 rounded-full" onError={(e) => ((e.target as HTMLImageElement).style.visibility = 'hidden')} />
                        <div className="flex-1">
                          <div className="text-body">{t.symbol}</div>
                          <div className="text-small text-muted-foreground">{t.name}</div>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
