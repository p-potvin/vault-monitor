// ── PeakHistogram — the theme's histogram, with its highest bar in coral ──────

import { Histogram, type HistogramProps } from '@vaultwares-themes/vaultsqware/react/charts'

/** Styled from outside (`.peak-histogram`): the bars are the last groups of the drawing. */
export default function PeakHistogram(props: Omit<HistogramProps, 'mark'>) {
  const peak = props.buckets.reduce((best, b, i, all) => (b.count > all[best].count ? i : best), 0)
  return <div className="peak-histogram" data-from-end={props.buckets.length - peak}><Histogram {...props} /></div>
}
