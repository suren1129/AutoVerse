import { useMemo, useState } from 'react';
import { useCompare } from '@/hooks/useCompare';
import {
  buildComparisonMatrix,
  computePriceSummary,
  hydrateComparisonVehicles,
} from '@/utils/comparisonUtils';
import { generateComparisonInsights } from '@/utils/comparisonInsights';

/**
 * Coordinates comparison state, dataset hydration, matrix computation,
 * difference filtering, pricing analytics, and data-driven insights.
 */
export function useVehicleComparison() {
  const compare = useCompare();
  const [highlightDifferences, setHighlightDifferences] = useState(true);
  const [showOnlyDifferences, setShowOnlyDifferences] = useState(false);

  const hydratedVehicles = useMemo(
    () => hydrateComparisonVehicles(compare.compareItems),
    [compare.compareItems]
  );

  const vehicleType = compare.compareType ?? 'car';

  const matrixCategories = useMemo(
    () => buildComparisonMatrix(hydratedVehicles, vehicleType),
    [hydratedVehicles, vehicleType]
  );

  const visibleCategories = useMemo(() => {
    if (!showOnlyDifferences) return matrixCategories;
    return matrixCategories
      .map((cat) => ({
        ...cat,
        rows: cat.rows.filter((row) => row.isDifferent),
      }))
      .filter((cat) => cat.rows.length > 0);
  }, [matrixCategories, showOnlyDifferences]);

  const totalSpecRows = useMemo(
    () => matrixCategories.reduce((acc, cat) => acc + cat.rows.length, 0),
    [matrixCategories]
  );

  const differentSpecRows = useMemo(
    () =>
      matrixCategories.reduce(
        (acc, cat) => acc + cat.rows.filter((r) => r.isDifferent).length,
        0
      ),
    [matrixCategories]
  );

  const priceSummary = useMemo(
    () => computePriceSummary(hydratedVehicles),
    [hydratedVehicles]
  );

  const insights = useMemo(
    () => generateComparisonInsights(hydratedVehicles),
    [hydratedVehicles]
  );

  return {
    ...compare,
    hydratedVehicles,
    vehicleType,
    matrixCategories,
    visibleCategories,
    totalSpecRows,
    differentSpecRows,
    priceSummary,
    insights,
    highlightDifferences,
    setHighlightDifferences,
    showOnlyDifferences,
    setShowOnlyDifferences,
  };
}
