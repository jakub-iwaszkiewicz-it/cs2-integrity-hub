// CS2 Normalization Layer
// Canonical metrics preserve units. Values are only merged when they have the same semantic meaning.

import { CanonicalMetricId, RawMetricValue } from '@/lib/types/player';

export class MetricNormalizer {
  public static readonly CANONICAL_SPECS: Record<
    CanonicalMetricId,
    {
      label: string;
      category: 'mechanics' | 'combat' | 'round_impact' | 'utility' | 'positioning';
      unit: string;
      canonical_min: number;
      canonical_max: number;
      standard_good: number;
      formatter: (val: number) => string;
    }
  > = {
    aim_score: {
      label: 'Aim Score', category: 'mechanics', unit: 'score (0-100)', canonical_min: 0, canonical_max: 100, standard_good: 75,
      formatter: (v) => v.toFixed(1),
    },
    positioning_score: {
      label: 'Positioning Score', category: 'positioning', unit: 'score (0-100)', canonical_min: 0, canonical_max: 100, standard_good: 70,
      formatter: (v) => v.toFixed(1),
    },
    utility_score: {
      label: 'Utility Score', category: 'utility', unit: 'score (0-100)', canonical_min: 0, canonical_max: 100, standard_good: 70,
      formatter: (v) => v.toFixed(1),
    },
    leetify_rating: {
      label: 'Leetify Rating', category: 'round_impact', unit: 'rating', canonical_min: -20, canonical_max: 20, standard_good: 0,
      formatter: (v) => `${v > 0 ? '+' : ''}${v.toFixed(1)}`,
    },
    opening_rating: {
      label: 'Opening Rating', category: 'round_impact', unit: 'rating', canonical_min: -20, canonical_max: 20, standard_good: 0,
      formatter: (v) => `${v > 0 ? '+' : ''}${v.toFixed(1)}`,
    },
    clutch_rating: {
      label: 'Clutch Rating', category: 'round_impact', unit: 'rating', canonical_min: -20, canonical_max: 20, standard_good: 0,
      formatter: (v) => `${v > 0 ? '+' : ''}${v.toFixed(1)}`,
    },
    win_rate: {
      label: 'Win Rate', category: 'round_impact', unit: '%', canonical_min: 0, canonical_max: 100, standard_good: 52,
      formatter: (v) => `${v.toFixed(1)}%`,
    },
    accuracy_percentage: {
      label: 'Accuracy', category: 'mechanics', unit: '%', canonical_min: 0, canonical_max: 100, standard_good: 32,
      formatter: (v) => `${v.toFixed(1)}%`,
    },
    head_accuracy_percentage: {
      label: 'Head Accuracy', category: 'mechanics', unit: '%', canonical_min: 0, canonical_max: 100, standard_good: 18,
      formatter: (v) => `${v.toFixed(1)}%`,
    },
    adr: {
      label: 'Average Damage / Round', category: 'combat', unit: 'hp/rnd', canonical_min: 0, canonical_max: 200, standard_good: 82,
      formatter: (v) => v.toFixed(1),
    },
    kd_ratio: {
      label: 'Kill / Death Ratio', category: 'combat', unit: 'ratio', canonical_min: 0, canonical_max: 4, standard_good: 1.15,
      formatter: (v) => v.toFixed(2),
    },
    kast_percentage: {
      label: 'KAST Contribution', category: 'round_impact', unit: '%', canonical_min: 0, canonical_max: 100, standard_good: 72.5,
      formatter: (v) => `${v.toFixed(1)}%`,
    },
    headshot_percentage: {
      label: 'Headshot Percentage', category: 'combat', unit: '%', canonical_min: 0, canonical_max: 100, standard_good: 48,
      formatter: (v) => `${v.toFixed(1)}%`,
    },
    rating: {
      label: 'Overall Rating', category: 'combat', unit: 'rating', canonical_min: 0, canonical_max: 3, standard_good: 1.12,
      formatter: (v) => v.toFixed(2),
    },
    reaction_time_ms: {
      label: 'Reaction Time', category: 'mechanics', unit: 'ms', canonical_min: 80, canonical_max: 1000, standard_good: 250,
      formatter: (v) => `${Math.round(v)}ms`,
    },
    time_to_damage_ms: {
      label: 'Time to Damage (TTD)', category: 'mechanics', unit: 'ms', canonical_min: 100, canonical_max: 1200, standard_good: 550,
      formatter: (v) => `${Math.round(v)}ms`,
    },
    crosshair_placement: {
      // Leetify and several CS analytics sites expose Preaim as an angular offset. Lower is better.
      label: 'Crosshair Placement / Preaim', category: 'mechanics', unit: '°', canonical_min: 0, canonical_max: 30, standard_good: 8,
      formatter: (v) => `${v.toFixed(2)}°`,
    },
    opening_kill_rate: {
      label: 'Opening Kill Rate', category: 'round_impact', unit: '%', canonical_min: 0, canonical_max: 50, standard_good: 16,
      formatter: (v) => `${v.toFixed(1)}%`,
    },
    opening_duel_win_rate: {
      label: 'Opening Duel Win Rate', category: 'round_impact', unit: '%', canonical_min: 0, canonical_max: 100, standard_good: 52,
      formatter: (v) => `${v.toFixed(1)}%`,
    },
    clutch_rate: {
      label: 'Clutch Win Rate', category: 'round_impact', unit: '%', canonical_min: 0, canonical_max: 100, standard_good: 22,
      formatter: (v) => `${v.toFixed(1)}%`,
    },
    utility_damage_per_round: {
      label: 'Utility Damage / Round', category: 'utility', unit: 'hp/rnd', canonical_min: 0, canonical_max: 50, standard_good: 18.5,
      formatter: (v) => v.toFixed(1),
    },
    he_damage_per_grenade: {
      label: 'Average HE Damage', category: 'utility', unit: 'hp/HE', canonical_min: 0, canonical_max: 60, standard_good: 10,
      formatter: (v) => v.toFixed(1),
    },
    flash_assists: {
      label: 'Flash Assists / Match', category: 'utility', unit: 'assists/match', canonical_min: 0, canonical_max: 15, standard_good: 3.2,
      formatter: (v) => v.toFixed(2),
    },
    enemies_flashed_per_round: {
      label: 'Enemies Flashed / Round', category: 'utility', unit: 'flashed/rnd', canonical_min: 0, canonical_max: 4, standard_good: 1.4,
      formatter: (v) => v.toFixed(2),
    },
    enemies_flashed_per_flashbang: {
      label: 'Enemies Flashed / Flashbang', category: 'utility', unit: 'flashed/flash', canonical_min: 0, canonical_max: 5, standard_good: 1.1,
      formatter: (v) => v.toFixed(2),
    },
    counter_strafing: {
      label: 'Counter-Strafing Accuracy', category: 'mechanics', unit: '%', canonical_min: 0, canonical_max: 100, standard_good: 82,
      formatter: (v) => `${v.toFixed(1)}%`,
    },
    spray_control: {
      label: 'Spray Accuracy', category: 'mechanics', unit: '%', canonical_min: 0, canonical_max: 100, standard_good: 45,
      formatter: (v) => `${v.toFixed(1)}%`,
    },
    impact_rating: {
      label: 'Round Impact Rating', category: 'round_impact', unit: 'rating', canonical_min: 0, canonical_max: 3, standard_good: 1.15,
      formatter: (v) => v.toFixed(2),
    },
    first_bullet_accuracy: {
      label: 'First Bullet Accuracy', category: 'mechanics', unit: '%', canonical_min: 0, canonical_max: 100, standard_good: 62,
      formatter: (v) => `${v.toFixed(1)}%`,
    },
    trade_kill_rate: {
      label: 'Trade Kill Success Rate', category: 'combat', unit: '%', canonical_min: 0, canonical_max: 100, standard_good: 55,
      formatter: (v) => `${v.toFixed(1)}%`,
    },
    survival_rate: {
      label: 'Survival Rate', category: 'combat', unit: '%', canonical_min: 0, canonical_max: 100, standard_good: 34,
      formatter: (v) => `${v.toFixed(1)}%`,
    },
    multi_kill_rate: {
      label: 'Multi-Kill Round Rate', category: 'combat', unit: '%', canonical_min: 0, canonical_max: 100, standard_good: 18,
      formatter: (v) => `${v.toFixed(1)}%`,
    },
    damage_difference_per_round: {
      label: 'Net Damage Differential', category: 'combat', unit: 'hp/rnd', canonical_min: -80, canonical_max: 80, standard_good: 12,
      formatter: (v) => `${v > 0 ? '+' : ''}${v.toFixed(1)}`,
    },
  };

  public static normalizeRawValue(raw: RawMetricValue): RawMetricValue {
    const spec = this.CANONICAL_SPECS[raw.metric_id];
    if (!spec) return raw;

    let normalized = raw.normalized_value;
    if (!Number.isFinite(normalized)) normalized = raw.raw_value;

    if (raw.raw_scale.max === 10 && spec.canonical_max === 100) {
      normalized = (raw.raw_value / 10) * 100;
    } else if (raw.raw_scale.max === 1 && spec.canonical_max === 100) {
      normalized = raw.raw_value * 100;
    }

    // Chart scales are not physical bounds (e.g. K/D can exceed 4).
    const bounded = spec.unit === '%' || spec.unit === 'score (0-100)';
    if (!Number.isFinite(normalized) || (bounded && (normalized < 0 || normalized > 100))) {
      return { ...raw, normalized_value: NaN };
    }
    if (['ratio', 'ms', '°'].includes(spec.unit) && normalized < 0) {
      return { ...raw, normalized_value: NaN };
    }
    return { ...raw, normalized_value: Number(normalized.toFixed(3)) };
  }
}
