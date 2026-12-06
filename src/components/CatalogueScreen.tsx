import React, { useMemo, useState } from 'react';
import { EquipmentCategory, EquipmentItem, EquipmentUnit, Lang } from '../types';
import { copy } from '../i18n/translations';
import { EquipmentImage } from './EquipmentImage';

interface CatalogueScreenProps {
  lang: Lang;
  equipment: EquipmentItem[];
  dateRangeLabel: string;
  onUpdateDateRange: (label: string) => void;
  onSelectEquipment: (item: EquipmentItem) => void;
  onAddToCart: (item: EquipmentItem) => void;
}

const DATE_PRESETS = [
  { id: 'dec12', labelBM: '12–13 Dis 2026', labelEN: '12–13 Dec 2026' },
  { id: 'dec14', labelBM: '14–16 Dis 2026', labelEN: '14–16 Dec 2026' },
  { id: 'dec19', labelBM: '19–20 Dis 2026', labelEN: '19–20 Dec 2026' },
  { id: 'dec26', labelBM: '26–28 Dis 2026', labelEN: '26–28 Dec 2026' },
];

export const CatalogueScreen: React.FC<CatalogueScreenProps> = ({
  lang,
  equipment,
  dateRangeLabel,
  onUpdateDateRange,
  onSelectEquipment,
  onAddToCart,
}) => {
  const t = copy[lang];
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUnit, setSelectedUnit] = useState<'ALL' | EquipmentUnit>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | EquipmentCategory>('ALL');
  const [showDatePicker, setShowDatePicker] = useState(false);

  const units: Array<'ALL' | EquipmentUnit> = ['ALL', 'PTAR', 'HEP', 'Pusat Sukan'];
  const categories: Array<'ALL' | EquipmentCategory> = ['ALL', 'AV', 'IT', 'Sukan', 'Luar & Acara'];

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return equipment.filter((item) => {
      const matchesUnit = selectedUnit === 'ALL' || item.unit === selectedUnit;
      const matchesCategory = selectedCategory === 'ALL' || item.category === selectedCategory;
      const matchesSearch =
        !q ||
        item.nameBM.toLowerCase().includes(q) ||
        item.nameEN.toLowerCase().includes(q) ||
        item.unit.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesUnit && matchesCategory && matchesSearch;
    });
  }, [equipment, searchQuery, selectedUnit, selectedCategory]);

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-28 lg:pb-12 space-y-5">
      {/* Page Title & Count */}
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-on-surface">
            {t.catalogueTitle}
          </h1>
          <p className="text-sm text-text-secondary mt-0.5">{t.catalogueSubtitle}</p>
        </div>
        <span className="text-xs font-semibold text-primary tabular-nums whitespace-nowrap">
          {filteredItems.length} / {equipment.length} {t.itemsCountSuffix}
        </span>
      </div>

      {/* Search & Date Picker Bar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="relative md:col-span-7">
          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">
            search
          </span>
          <input
            aria-label={t.searchPlaceholder}
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full min-h-[44px] pl-11 pr-4 py-2.5 rounded-xl bg-surface-container-lowest/85 backdrop-blur-md border border-outline-variant/60 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary-container focus:border-primary-container shadow-sm transition-all"
          />
        </div>

        {/* Date Availability Picker */}
        <div className="relative md:col-span-5">
          <button
            type="button"
            onClick={() => setShowDatePicker((prev) => !prev)}
            className="w-full flex items-center justify-between px-3.5 min-h-[44px] rounded-xl bg-surface-container-lowest/80 backdrop-blur-md border border-surface-container-lowest/70 glass-card hover:bg-surface-container-lowest active:scale-[0.99] transition-all"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="material-symbols-outlined text-primary-container text-[20px] shrink-0">
                calendar_month
              </span>
              <span className="text-sm font-medium text-on-surface truncate">
                {t.datePrefix}: {dateRangeLabel}
              </span>
            </div>
            <span className="text-xs font-semibold text-primary-container flex items-center gap-0.5 shrink-0 ml-2">
              {t.change}
              <span className="material-symbols-outlined text-[16px]">expand_more</span>
            </span>
          </button>

          {showDatePicker && (
            <div className="absolute right-0 mt-2 w-full sm:w-72 z-30 glass-card rounded-xl p-2 shadow-xl border border-outline-variant/40 space-y-1">
              {DATE_PRESETS.map((preset) => {
                const label = lang === 'BM' ? preset.labelBM : preset.labelEN;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      onUpdateDateRange(label);
                      setShowDatePicker(false);
                    }}
                    className={`w-full min-h-[40px] px-3 py-2 rounded-lg text-left text-sm font-medium flex items-center justify-between transition-colors ${
                      dateRangeLabel === label
                        ? 'bg-primary-fixed text-primary font-semibold'
                        : 'hover:bg-surface-container text-on-surface'
                    }`}
                  >
                    <span>{label}</span>
                    {dateRangeLabel === label && (
                      <span className="material-symbols-outlined text-[18px] text-primary">check</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Interactive Filter Chips */}
      <div className="space-y-2">
        <div
          aria-label={lang === 'BM' ? 'Tapis mengikut Unit' : 'Filter by Unit'}
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
          role="group"
        >
          <span className="text-xs font-semibold text-text-secondary shrink-0">{t.unitLabel}</span>
          {units.map((unit) => {
            const active = selectedUnit === unit;
            const label = unit === 'ALL' ? t.all : unit;
            return (
              <button
                key={unit}
                type="button"
                onClick={() => setSelectedUnit(unit)}
                className={`shrink-0 min-h-[36px] px-3.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
                  active
                    ? 'bg-primary-container text-on-primary shadow-sm'
                    : 'bg-surface-container-lowest/80 backdrop-blur-md border border-outline-variant/50 text-on-surface-variant hover:text-primary'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div
          aria-label={lang === 'BM' ? 'Tapis mengikut Kategori' : 'Filter by Category'}
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
          role="group"
        >
          <span className="text-xs font-semibold text-text-secondary shrink-0">{t.categoryLabel}</span>
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            const label = cat === 'ALL' ? t.all : cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`shrink-0 min-h-[36px] px-3.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
                  active
                    ? 'bg-primary-container text-on-primary shadow-sm'
                    : 'bg-surface-container-lowest/80 backdrop-blur-md border border-outline-variant/50 text-on-surface-variant hover:text-primary'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Equipment Cards Grid (1-col mobile, 2/3-col desktop) */}
      {filteredItems.length === 0 ? (
        <div className="glass-card rounded-xl p-8 text-center space-y-3">
          <span className="material-symbols-outlined text-[40px] text-text-secondary">inventory_2</span>
          <p className="font-display text-base font-semibold text-on-surface">
            {lang === 'BM' ? 'Tiada peralatan sepadan ditemui' : 'No matching equipment found'}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedUnit('ALL');
              setSelectedCategory('ALL');
            }}
            className="min-h-[44px] px-4 py-2 rounded-lg bg-primary-container text-on-primary text-sm font-medium hover:bg-primary-hover transition-colors"
          >
            {lang === 'BM' ? 'Set Semula Tapisan' : 'Reset Filters'}
          </button>
        </div>
      ) : (
        <section
          aria-label={lang === 'BM' ? 'Senarai Peralatan' : 'Equipment List'}
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
        >
          {filteredItems.map((item) => {
            const isLowStock = item.available / item.total <= 0.6;
            const name = lang === 'BM' ? item.nameBM : item.nameEN;

            return (
              <article
                key={item.id}
                className="rounded-xl bg-surface-container-lowest/80 backdrop-blur-md border border-surface-container-lowest/70 glass-card p-4 flex flex-col justify-between gap-3.5 hover:shadow-lg transition-shadow"
              >
                <div className="space-y-3">
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelectEquipment(item)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectEquipment(item);
                      }
                    }}
                    className="flex gap-3.5 cursor-pointer group focus:outline-none"
                  >
                    <EquipmentImage
                      src={item.imageUrl}
                      alt={item.imageAlt}
                      icon={item.icon}
                      className="w-20 h-20 rounded-xl group-hover:scale-[1.02] transition-transform"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-primary-container">
                        {item.unit} · {item.category}
                      </p>
                      <h2 className="font-display text-base sm:text-lg font-semibold text-on-surface truncate mt-0.5 group-hover:text-primary transition-colors">
                        {name}
                      </h2>
                      <p
                        className={`text-sm font-medium mt-1 tabular-nums ${
                          isLowStock ? 'text-warning' : 'text-success'
                        }`}
                      >
                        {t.availableLabel}: {item.available} / {item.total}
                      </p>
                    </div>
                  </div>

                  {/* Clean inline rule metadata (no pill clutter) */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-text-secondary">
                    <span className="text-primary font-semibold tabular-nums">
                      {t.maxPrefix} {item.rules.maxPerBooking}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={item.rules.requiresAdvisor ? 'text-warning font-semibold' : 'text-success font-semibold'}>
                      {item.rules.requiresAdvisor ? t.needsAdvisor : t.noEndorsement}
                    </span>
                    {isLowStock && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-danger font-semibold">{t.lowStock}</span>
                      </>
                    )}
                    {item.rules.requiresSpecialApproval && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-on-secondary-fixed-variant font-semibold">
                          {t.specialApproval}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onSelectEquipment(item)}
                    className="min-h-[44px] px-3 rounded-lg bg-surface-container/80 hover:bg-surface-container-high text-primary text-sm font-medium transition-colors whitespace-nowrap"
                  >
                    {lang === 'BM' ? 'Kalendar' : 'Calendar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddToCart(item)}
                    className="flex-1 min-h-[44px] rounded-lg bg-primary-container hover:bg-primary-hover text-on-primary text-sm font-medium flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all whitespace-nowrap"
                  >
                    {t.addToList}
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
};
