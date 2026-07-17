import { useEffect, useMemo, useState } from 'react';
import { useAccount } from 'wagmi';
import { useQuery } from '@tanstack/react-query';
import { ArrowDown, ArrowRight, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/lib/ui/Card';
import { Button } from '@/lib/ui/Button';
import { Input } from '@/lib/ui/Input';
import { Alert, AlertTitle, AlertDescription } from '@/lib/ui/Alert';
import { TokenPicker } from './TokenPicker';
import { SlippageBadge } from './SlippageBadge';
import { ConnectButton } from './ConnectButton';
import { useSwapStore } from '@/lib/store';
import { useDebounce } from '@/hooks/useDebounce';
import { fetchUsdPrices } from '@/lib/prices';
import {
  getAmountsOut,
  getAllowance,
  getBalance,
  approveToken,
  executeSwap,
  parseUnits,
  formatUnits,
} from '@/lib/pancakeswap';
import { NATIVE_BNB } from '@/lib/tokens';

const NATIVE = '0x0000000000000000000000000000000000000000';
const MAX_UINT = (BigInt(2) ** BigInt(256)) - BigInt(1);

type TxState = 'idle' | 'approving' | 'swapping' | 'success' | 'error';

export function SwapCard() {
  const { address, isConnected } = useAccount();
  const { fromToken, toToken, setFromToken, setToToken, swapDirection } = useSwapStore();
  const [amountIn, setAmountIn] = useState('');
  const [slippageBps, setSlippageBps] = useState(50);
  const [txState, setTxState] = useState<TxState>('idle');
  const [txError, setTxError] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [allowance, setAllowance] = useState<bigint>(BigInt(0));

  useEffect(() => {
    if (!fromToken) setFromToken(NATIVE_BNB);
  }, [fromToken, setFromToken]);

  const debouncedAmount = useDebounce(amountIn, 400);

  const parsedAmountIn = useMemo(() => {
    if (!fromToken || !debouncedAmount) return null;
    try {
      const n = parseFloat(debouncedAmount);
      if (isNaN(n) || n <= 0) return null;
      return parseUnits(debouncedAmount, fromToken.decimals);
    } catch {
      return null;
    }
  }, [debouncedAmount, fromToken]);

  const quoteQuery = useQuery({
    queryKey: ['quote', fromToken?.address, toToken?.address, parsedAmountIn?.toString()],
    queryFn: async () => {
      if (!fromToken || !toToken || !parsedAmountIn) return null;
      const amounts = await getAmountsOut(fromToken.address, toToken.address, parsedAmountIn);
      return amounts[amounts.length - 1];
    },
    enabled: !!fromToken && !!toToken && !!parsedAmountIn,
    refetchInterval: 15000,
  });

  const priceQuery = useQuery({
    queryKey: ['usd-prices', fromToken?.address, toToken?.address],
    queryFn: async () => {
      const addrs = [fromToken?.address, toToken?.address].filter(Boolean) as string[];
      return fetchUsdPrices(addrs);
    },
    enabled: !!fromToken && !!toToken,
    staleTime: 60000,
  });

  const balanceQuery = useQuery({
    queryKey: ['balance', fromToken?.address, address],
    queryFn: async () => {
      if (!fromToken || !address) return BigInt(0);
      return getBalance(fromToken.address, address);
    },
    enabled: !!fromToken && !!address,
    refetchInterval: 15000,
  });

  useEffect(() => {
    let cancelled = false;
    async function checkAllowance() {
      if (!fromToken || !address || fromToken.address === NATIVE) {
        setAllowance(MAX_UINT);
        return;
      }
      try {
        const a = await getAllowance(fromToken.address, address);
        if (!cancelled) setAllowance(a);
      } catch {
        if (!cancelled) setAllowance(BigInt(0));
      }
    }
    checkAllowance();
    return () => { cancelled = true; };
  }, [fromToken, address, txState]);

  const amountOut = quoteQuery.data ?? null;
  const amountOutFormatted = amountOut && toToken ? formatUnits(amountOut, toToken.decimals) : '';

  const minReceived = useMemo(() => {
    if (!amountOut) return null;
    return (amountOut * BigInt(10000 - slippageBps)) / BigInt(10000);
  }, [amountOut, slippageBps]);

  const rate = useMemo(() => {
    if (!amountOut || !parsedAmountIn || !fromToken || !toToken) return null;
    const inNum = parseFloat(formatUnits(parsedAmountIn, fromToken.decimals));
    const outNum = parseFloat(formatUnits(amountOut, toToken.decimals));
    if (inNum === 0) return null;
    return outNum / inNum;
  }, [amountOut, parsedAmountIn, fromToken, toToken]);

  const needsApproval = useMemo(() => {
    if (!fromToken || fromToken.address === NATIVE || !parsedAmountIn) return false;
    return allowance < parsedAmountIn;
  }, [fromToken, parsedAmountIn, allowance]);

  const insufficientBalance = useMemo(() => {
    if (!parsedAmountIn || !balanceQuery.data) return false;
    return parsedAmountIn > balanceQuery.data;
  }, [parsedAmountIn, balanceQuery.data]);

  async function handleApprove() {
    if (!fromToken) return;
    setTxError(null);
    setTxState('approving');
    try {
      await approveToken(fromToken.address, MAX_UINT);
      const a = address ? await getAllowance(fromToken.address, address) : BigInt(0);
      setAllowance(a);
      setTxState('idle');
    } catch (e) {
      setTxError((e as Error).message);
      setTxState('error');
    }
  }

  async function handleSwap() {
    if (!fromToken || !toToken || !parsedAmountIn || !minReceived || !address) return;
    setTxError(null);
    setTxState('swapping');
    setTxHash(null);
    try {
      const hash = await executeSwap({
        fromAddr: fromToken.address,
        toAddr: toToken.address,
        amountIn: parsedAmountIn,
        amountOutMin: minReceived,
        to: address,
      });
      setTxHash(hash);
      setTxState('success');
      setAmountIn('');
    } catch (e) {
      setTxError((e as Error).message);
      setTxState('error');
    }
  }

  const fromUsd = fromToken && priceQuery.data ? priceQuery.data[fromToken.address.toLowerCase()] : undefined;
  const toUsd = toToken && priceQuery.data ? priceQuery.data[toToken.address.toLowerCase()] : undefined;

  const canSwap = isConnected && !!parsedAmountIn && !!minReceived && !insufficientBalance && !needsApproval && txState !== 'swapping' && txState !== 'approving';

  return (
    <Card className="mx-auto w-full max-w-lg shadow-elev-2">
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>Swap</CardTitle>
        <SlippageBadge slippageBps={slippageBps} onChange={setSlippageBps} />
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="mb-2 flex items-center justify-between text-small text-muted-foreground">
            <span>You pay</span>
            {balanceQuery.data != null && fromToken && (
              <button
                type="button"
                className="tabular-nums transition-colors duration-150 hover:text-foreground"
                onClick={() => setAmountIn(formatUnits(balanceQuery.data as bigint, fromToken.decimals))}
              >
                Balance: {parseFloat(formatUnits(balanceQuery.data as bigint, fromToken.decimals)).toFixed(6)}
              </button>
            )}
          </div>
          <div className="flex items-center gap-3">
            <Input
              type="text"
              inputMode="decimal"
              placeholder="0.0"
              value={amountIn}
              onChange={(e) => {
                const v = e.target.value;
                if (/^\d*\.?\d*$/.test(v)) setAmountIn(v);
              }}
              className="border-none bg-transparent text-h2 tabular-nums shadow-none focus-visible:ring-0"
            />
            <TokenPicker label="Select" selected={fromToken} onSelect={setFromToken} exclude={toToken} />
          </div>
          {fromUsd && amountIn && (
            <div className="mt-1 text-small tabular-nums text-muted-foreground">
              ~ ${(parseFloat(amountIn || '0') * fromUsd).toLocaleString(undefined, { maximumFractionDigits: 2 })}
            </div>
          )}
        </div>

        <div className="flex justify-center">
          <Button
            variant="secondary"
            size="sm"
            className="h-9 w-9 rounded-full p-0"
            onClick={swapDirection}
            aria-label="Reverse direction"
          >
            <ArrowDown size={16} />
          </Button>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="mb-2 flex items-center justify-between text-small text-muted-foreground">
            <span>You receive</span>
            {toUsd && amountOutFormatted && (
              <span className="tabular-nums">
                ~ ${(parseFloat(amountOutFormatted) * toUsd).toLocaleString(undefined, { maximumFractionDigits: 2 })}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <div className="flex-1 text-h2 tabular-nums text-foreground">
              {quoteQuery.isFetching ? (
                <Loader2 size={20} className="animate-spin text-muted-foreground" />
              ) : (
                amountOutFormatted ? parseFloat(amountOutFormatted).toFixed(6) : '0.0'
              )}
            </div>
            <TokenPicker label="Select" selected={toToken} onSelect={setToToken} exclude={fromToken} />
          </div>
        </div>

        {rate && fromToken && toToken && (
          <div className="flex items-center justify-between px-1 text-small text-muted-foreground">
            <span className="flex items-center gap-1">
              1 {fromToken.symbol} <ArrowRight size={12} /> {rate.toFixed(6)} {toToken.symbol}
            </span>
            {minReceived && (
              <span className="tabular-nums">Min received: {formatUnits(minReceived, toToken.decimals).slice(0, 10)}</span>
            )}
          </div>
        )}

        {quoteQuery.error && (
          <Alert variant="destructive">
            <AlertTitle>No route found</AlertTitle>
            <AlertDescription>{(quoteQuery.error as Error).message}</AlertDescription>
          </Alert>
        )}

        {txError && (
          <Alert variant="destructive">
            <AlertTitle>Transaction failed</AlertTitle>
            <AlertDescription>{txError}</AlertDescription>
          </Alert>
        )}

        {txState === 'success' && txHash && (
          <Alert variant="success">
            <AlertTitle>Swap confirmed</AlertTitle>
            <AlertDescription className="break-all font-mono text-micro">{txHash}</AlertDescription>
          </Alert>
        )}

        {insufficientBalance && (
          <Alert variant="destructive">
            <AlertTitle>Insufficient balance</AlertTitle>
            <AlertDescription>You don't have enough {fromToken?.symbol} for this swap.</AlertDescription>
          </Alert>
        )}

        <div className="pt-2">
          {!isConnected ? (
            <div className="flex justify-center"><ConnectButton /></div>
          ) : needsApproval ? (
            <Button className="w-full" onClick={handleApprove} disabled={txState === 'approving'}>
              {txState === 'approving' ? (<><Loader2 size={16} className="animate-spin" />Approving...</>) : `Approve ${fromToken?.symbol}`}
            </Button>
          ) : (
            <Button className="w-full" onClick={handleSwap} disabled={!canSwap}>
              {txState === 'swapping' ? (<><Loader2 size={16} className="animate-spin" />Swapping...</>) : 'Swap'}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
