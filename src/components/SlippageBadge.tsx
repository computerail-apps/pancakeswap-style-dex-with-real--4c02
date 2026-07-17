import { useState } from 'react';
import { Settings } from 'lucide-react';
import { Badge } from '@/lib/ui/Badge';
import { Button } from '@/lib/ui/Button';
import { Input } from '@/lib/ui/Input';

interface SlippageBadgeProps {
  slippageBps: number;
  onChange: (bps: number) => void;
}

const PRESETS = [10, 50, 100];

export function SlippageBadge({ slippageBps, onChange }: SlippageBadgeProps) {
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState('');

  return (
    <div className="relative">
      <Button variant="ghost" size="sm" onClick={() => setOpen((o) => !o)}>
        <Settings size={14} />
        <Badge variant="outline">{(slippageBps / 100).toFixed(2)}% slippage</Badge>
      </Button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-64 rounded-xl border border-border bg-surface-elevated p-4 shadow-elev-3 animate-in">
          <div className="mb-3 text-small text-muted-foreground">Slippage tolerance</div>
          <div className="flex gap-2">
            {PRESETS.map((p) => (
              <Button
                key={p}
                size="sm"
                variant={slippageBps === p ? 'default' : 'secondary'}
                onClick={() => { onChange(p); setCustom(''); }}
              >
                {(p / 100).toFixed(1)}%
              </Button>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <Input
              placeholder="Custom %"
              value={custom}
              onChange={(e) => {
                const v = e.target.value;
                setCustom(v);
                const n = parseFloat(v);
                if (!isNaN(n) && n > 0 && n <= 50) onChange(Math.round(n * 100));
              }}
              className="text-small"
            />
          </div>
        </div>
      )}
    </div>
  );
}
