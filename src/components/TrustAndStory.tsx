import { Globe, PackageCheck, RotateCcw, ShieldCheck } from 'lucide-react';
import { SHIPPING_REGION_LIST, TESTIMONIALS } from '../data/catalog';
import { useStore } from '../context/StoreContext';

const COMMITMENTS = [
  {
    icon: Globe,
    title: 'Tracked Worldwide Dispatch',
    text: 'Shipped from vetted partner hubs to 45+ countries with live door-to-door tracking.',
  },
  {
    icon: PackageCheck,
    title: 'Protected Packaging',
    text: 'Ceramics and glass travel in custom recycled-pulp cradles to minimize breakage and plastic.',
  },
  {
    icon: RotateCcw,
    title: '30-Day Calm Returns',
    text: 'Changed your mind? Return unused pieces within 30 days or claim instant transit replacements.',
  },
  {
    icon: ShieldCheck,
    title: 'Transparent Landed Pricing',
    text: 'Switch between 6 global currencies and preview regional delivery windows before checkout.',
  },
];

export function TrustAndStory() {
  const { region, formatPrice, openInfoModal } = useStore();

  return (
    <section className="border-t border-line bg-surface py-16 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Editorial Commitments Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-4 space-y-4">
            <p className="text-xs font-medium text-teal-brand">Our Promise</p>
            <h2 className="font-display text-3xl sm:text-4xl font-medium text-espresso tracking-tight leading-tight">
              Global reach without the crowded store feel.
            </h2>
            <p className="text-sm text-espresso-muted leading-relaxed">
              We partner directly with small workshops across East Asia, Europe, and North America—checking finish quality, packing carefully, and keeping delivery expectations honest.
            </p>
            <button
              type="button"
              onClick={() => openInfoModal('shipping')}
              className="text-sm font-medium text-teal-brand underline underline-offset-4 hover:text-teal-hover transition-colors cursor-pointer"
            >
              View full shipping &amp; duties guide
            </button>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-8">
            {COMMITMENTS.map(({ icon: Icon, title, text }) => (
              <div key={title} className="pt-5 border-t border-line">
                <Icon className="w-5 h-5 text-teal-brand mb-3" strokeWidth={1.5} aria-hidden="true" />
                <h3 className="text-base font-semibold text-espresso mb-1.5">{title}</h3>
                <p className="text-sm text-espresso-muted leading-relaxed">{text}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Regional Delivery Reference Table */}
        <div className="bg-pearl border border-line rounded-lg p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-5">
            <h3 className="font-display text-xl font-medium text-espresso">
              International Delivery Overview
            </h3>
            <p className="text-xs text-espresso-muted">
              Rates shown in your active currency · Click any row inside Bag to apply
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse min-w-[540px]">
              <thead>
                <tr className="border-b border-line text-xs text-espresso-muted">
                  <th className="py-2.5 pr-4 font-medium">Region</th>
                  <th className="py-2.5 px-4 font-medium">Standard Window</th>
                  <th className="py-2.5 px-4 font-medium">Standard Rate</th>
                  <th className="py-2.5 px-4 font-medium">Express Air</th>
                  <th className="py-2.5 pl-4 font-medium text-right">Free Over</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/80">
                {SHIPPING_REGION_LIST.map((r) => {
                  const isSelected = r.code === region;
                  return (
                    <tr
                      key={r.code}
                      className={isSelected ? 'bg-teal-wash/45' : ''}
                    >
                      <td className="py-3 pr-4">
                        <span className={`font-medium ${isSelected ? 'text-teal-brand' : 'text-espresso'}`}>
                          {r.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-espresso-muted">{r.standardDays}</td>
                      <td className="py-3 px-4 tabular-nums text-espresso">{formatPrice(r.standardUsd)}</td>
                      <td className="py-3 px-4 tabular-nums text-espresso">{formatPrice(r.expressUsd)}</td>
                      <td className="py-3 pl-4 tabular-nums text-right text-espresso font-medium">
                        {formatPrice(r.freeThresholdUsd)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Customer Testimonials */}
        <div className="space-y-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-teal-brand mb-1">From International Homes</p>
              <h2 className="font-display text-2xl sm:text-3xl font-medium text-espresso">
                Notes from recent orders
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {TESTIMONIALS.map((item) => (
              <figure key={item.author} className="flex flex-col justify-between pt-6 border-t border-line">
                <blockquote className="text-sm sm:text-[15px] leading-relaxed text-espresso mb-5">
                  &ldquo;{item.quote}&rdquo;
                </blockquote>
                <figcaption className="text-xs">
                  <div className="font-semibold text-espresso">{item.author}</div>
                  <div className="text-espresso-muted mt-0.5">{item.detail}</div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
