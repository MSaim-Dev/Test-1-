import { ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Niche } from '../types/store';
import { StoreImage } from './StoreImage';

const HERO_TILES: Array<{
  niche: Niche;
  caption: string;
  image: string;
  alt: string;
}> = [
  {
    niche: 'Home Decor',
    caption: 'Home Decor',
    image: '/src/assets/images/decor_ceramic_vase_set_1798134693008.jpg',
    alt: 'Matte botanical teal and pearl ceramic vase set on pale travertine',
  },
  {
    niche: 'Lighting',
    caption: 'Lighting',
    image: '/src/assets/images/lighting_opal_pendant_lamp_1798184330440.jpg',
    alt: 'Frosted opal glass dome pendant lamp against smooth plaster wall',
  },
  {
    niche: 'Bath & Linen',
    caption: 'Bath & Linen',
    image: '/src/assets/images/bath_waffle_linen_towels_1798184332322.jpg',
    alt: 'Folded stack of organic waffle-weave bath towels in botanical teal, stone, and pearl gray',
  },
];

export function Hero() {
  const { setNicheFilter, openTrackOrderDrawer } = useStore();

  const jumpToCollection = (niche: 'All' | Niche = 'All') => {
    setNicheFilter(niche);
    const el = document.getElementById('collection');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section id="top" className="border-b border-line bg-pearl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Editorial Copy Column */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-8">
            <div className="space-y-6 my-auto">
              <p className="text-xs font-medium tracking-wide text-teal-brand">
                Curated International Goods · Ships to 45+ Countries
              </p>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.35rem] leading-[1.08] tracking-tight text-espresso font-medium">
                Calm objects for home, kitchen, and daily rituals.
              </h1>

              <p className="text-base sm:text-[17px] leading-relaxed text-espresso-muted max-w-md">
                Thoughtful small-batch pieces chosen across home decor, tactile kitchenware, and minimalist workspace essentials—priced in your local currency with tracked doorstep delivery.
              </p>

              <div className="flex flex-wrap items-center gap-5 pt-2">
                <button
                  type="button"
                  onClick={() => jumpToCollection('All')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-teal-brand text-white text-sm font-medium hover:bg-teal-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Shop Collection
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => openTrackOrderDrawer()}
                  className="text-sm font-medium text-espresso underline underline-offset-4 decoration-line hover:decoration-teal-brand hover:text-teal-brand transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Track an Order
                </button>
              </div>
            </div>

            <div className="pt-6 border-t border-line flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-espresso-muted">
              <span>6 display currencies</span>
              <span aria-hidden="true">·</span>
              <span>48-hour dispatch</span>
              <span aria-hidden="true">·</span>
              <span>30-day calm returns</span>
            </div>
          </div>

          {/* 3-Niche Editorial Photo Grid */}
          <div className="lg:col-span-7 grid grid-cols-2 gap-4 items-stretch min-h-[340px] sm:min-h-[430px]">
            <button
              type="button"
              onClick={() => jumpToCollection(HERO_TILES[0].niche)}
              className="group relative row-span-2 overflow-hidden rounded-lg bg-pearl-deep text-left cursor-pointer"
            >
              <StoreImage
                src={HERO_TILES[0].image}
                alt={HERO_TILES[0].alt}
                label={HERO_TILES[0].caption}
                loading="eager"
                fetchPriority="high"
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1E1714]/75 via-[#1E1714]/30 to-transparent p-4 sm:p-5">
                <span className="text-sm font-medium text-white flex items-center justify-between">
                  <span>{HERO_TILES[0].caption}</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => jumpToCollection(HERO_TILES[1].niche)}
              className="group relative overflow-hidden rounded-lg bg-pearl-deep text-left cursor-pointer"
            >
              <StoreImage
                src={HERO_TILES[1].image}
                alt={HERO_TILES[1].alt}
                label={HERO_TILES[1].caption}
                loading="eager"
                fetchPriority="high"
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1E1714]/75 via-[#1E1714]/25 to-transparent p-3.5 sm:p-4">
                <span className="text-sm font-medium text-white flex items-center justify-between">
                  <span>{HERO_TILES[1].caption}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => jumpToCollection(HERO_TILES[2].niche)}
              className="group relative overflow-hidden rounded-lg bg-pearl-deep text-left cursor-pointer"
            >
              <StoreImage
                src={HERO_TILES[2].image}
                alt={HERO_TILES[2].alt}
                label={HERO_TILES[2].caption}
                loading="eager"
                fetchPriority="high"
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1E1714]/75 via-[#1E1714]/25 to-transparent p-3.5 sm:p-4">
                <span className="text-sm font-medium text-white flex items-center justify-between">
                  <span>{HERO_TILES[2].caption}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                </span>
              </div>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
