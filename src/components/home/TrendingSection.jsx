import { Container } from '@/components/layout/Container';
import { Section } from '@/components/layout/Section';
import { SectionHeading } from '@/components/common/SectionHeading';
import { TrendingVehicleCard } from '@/components/vehicles/TrendingVehicleCard';
import { TRENDING_VEHICLES } from '@/data/homeVehicles';

export function TrendingSection() {
  return (
    <Section className="border-b border-[var(--av-border-subtle)] bg-[var(--av-bg-void)]">
      <Container>
        <SectionHeading
          eyebrow="Market Momentum · Sample Ranking"
          title="WHAT'S MOVING THE MARKET"
          description="High-interest cars and motorcycles shaping Indian buyer demand across EVs, tourers, and performance icons."
          tone="violet"
          className="mb-10 lg:mb-12"
        />

        {/* Horizontal snap track on mobile, clean 2/3-column grid on tablet & desktop */}
        <div className="av-no-scrollbar flex md:grid md:grid-cols-2 lg:grid-cols-3 gap-5 overflow-x-auto md:overflow-visible pb-3 md:pb-0 snap-x snap-mandatory">
          {TRENDING_VEHICLES.map((vehicle, index) => (
            <div
              key={`${vehicle.id}-${vehicle.rank}`}
              className="w-[82%] sm:w-[60%] md:w-auto shrink-0 snap-start"
            >
              <TrendingVehicleCard vehicle={vehicle} index={index} />
            </div>
          ))}
        </div>
      </Container>
    </Section>
  );
}
