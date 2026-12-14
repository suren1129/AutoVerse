import { cn } from '@/utils/cn';

/**
 * Responsive multi-column grid container for vehicle showcases.
 */
export function VehicleGrid({ children, columns = 3, className }) {
  const columnClasses =
    columns === 4
      ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4'
      : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3';

  return (
    <div className={cn('grid gap-5 lg:gap-6', columnClasses, className)}>
      {children}
    </div>
  );
}
