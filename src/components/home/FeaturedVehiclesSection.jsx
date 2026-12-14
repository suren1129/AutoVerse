import { ArrowRight } from 'lucide-react';
import { Container } from '@/components/layout/Container';
import { Section } from '@/components/layout/Section';
import { SectionHeading } from '@/components/common/SectionHeading';
import { Button } from '@/components/ui/Button';
import { VehicleCard } from '@/components/vehicles/VehicleCard';
import { VehicleGrid } from '@/components/vehicles/VehicleGrid';
import { FEATURED_VEHICLES } from '@/data/homeVehicles';
import { ROUTES } from '@/constants/navigation';

export function FeaturedVehiclesSection() {
  return (
    <Section className="border-b border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)]">
      <Container>
        <SectionHeading
          eyebrow="Curated Showcase · Sample Data"
          title="MACHINES WORTH KNOWING"
          description="Illustrative Indian-market cars and motorcycles across electric, petrol, performance, and adventure segments."
          action={
            <div className="flex flex-wrap gap-2.5">
              <Button to={ROUTES.CARS} variant="secondary" size="sm">
                All Cars
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
              <Button to={ROUTES.BIKES} variant="secondary" size="sm">
                All Bikes
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          }
          className="mb-10 lg:mb-12"
        />

        <VehicleGrid columns={3}>
          {FEATURED_VEHICLES.map((vehicle, index) => (
            <VehicleCard key={vehicle.id} vehicle={vehicle} index={index} />
          ))}
        </VehicleGrid>

        <p className="mt-6 font-mono text-[11px] text-[var(--av-text-muted)]">
          Note: Pricing and specification highlights shown above are demonstration samples for Phase 2 UI prototyping.
        </p>
      </Container>
    </Section>
  );
}
