import { useEffect, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, TrendingUp } from 'lucide-react'
import type { LocaleCode } from '@/config/locales'
import { cn } from '@/lib/utils'

interface Quote {
  label: string
  value: string
  change?: number
}

// Local currencies that matter for each edition of the dashboard.
const CURRENCIES: Record<LocaleCode, Array<[string, string]>> = {
  ar: [['AED', 'USD/AED'], ['SAR', 'USD/SAR'], ['EGP', 'USD/EGP'], ['TRY', 'USD/TRY']],
  en: [['GBP', 'USD/GBP'], ['JPY', 'USD/JPY'], ['CAD', 'USD/CAD'], ['AUD', 'USD/AUD']],
  fr: [['EUR', 'USD/EUR'], ['CHF', 'USD/CHF'], ['MAD', 'USD/MAD']],
  zh: [['CNY', 'USD/CNY'], ['HKD', 'USD/HKD'], ['JPY', 'USD/JPY']],
  es: [
    ['EUR', 'USD/EUR'], ['MXN', 'USD/MXN'], ['ARS', 'USD/ARS'], ['COP', 'USD/COP'],
    ['CLP', 'USD/CLP'], ['PEN', 'USD/PEN'], ['BRL', 'USD/BRL'],
  ],
}

async function safeJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  }
}

export function MarketsTicker({
  title,
  liveLabel,
  locale,
}: {
  title: string
  liveLabel: string
  locale: LocaleCode
}) {
  const [quotes, setQuotes] = useState<Quote[]>([])

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      const [fiat, crypto] = await Promise.all([
        safeJson<{ result: string; rates: Record<string, number> }>('https://open.er-api.com/v6/latest/USD'),
        safeJson<Record<string, { usd: number; usd_24h_change?: number }>>(
          'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,tether&vs_currencies=usd&include_24hr_change=true',
        ),
      ])

      if (cancelled) return
      const result: Quote[] = []

      if (crypto?.bitcoin) {
        result.push({
          label: 'BTC',
          value: `$${Math.round(crypto.bitcoin.usd).toLocaleString('en-US')}`,
          change: crypto.bitcoin.usd_24h_change,
        })
      }
      if (crypto?.ethereum) {
        result.push({
          label: 'ETH',
          value: `$${crypto.ethereum.usd.toFixed(0)}`,
          change: crypto.ethereum.usd_24h_change,
        })
      }
      if (crypto?.tether) {
        result.push({ label: 'USDT', value: `$${crypto.tether.usd.toFixed(3)}` })
      }
      if (fiat?.result === 'success') {
        for (const [code, label] of CURRENCIES[locale]) {
          const value = fiat.rates[code]
          if (!value) continue
          result.push({
            label,
            value: value >= 1000 ? Math.round(value).toLocaleString('en-US') : value.toFixed(value >= 10 ? 2 : 4),
          })
        }
      }
      setQuotes(result)
    }
    load()
    const timer = window.setInterval(load, 5 * 60 * 1000)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [locale])

  if (!quotes.length) return null

  return (
    <div className="flex items-center gap-3 overflow-x-auto rounded-xl border border-border/60 bg-card/50 px-3 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="flex shrink-0 items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-teal">
        <TrendingUp className="h-3.5 w-3.5" /> {title}
      </div>
      <div className="h-4 w-px shrink-0 bg-border" />
      {quotes.map((quote) => (
        <div key={quote.label} className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[11px]">
          <span className="font-semibold text-muted-foreground">{quote.label}</span>
          <span className="font-mono font-bold tabular-nums text-foreground" dir="ltr">{quote.value}</span>
          {typeof quote.change === 'number' && (
            <span
              className={cn(
                'flex items-center font-mono text-[10px]',
                quote.change >= 0 ? 'text-teal' : 'text-red-400',
              )}
            >
              {quote.change >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
              {Math.abs(quote.change).toFixed(1)}%
            </span>
          )}
        </div>
      ))}
      <span className="ms-auto shrink-0 text-[9px] text-muted-foreground/60">{liveLabel}</span>
    </div>
  )
}
