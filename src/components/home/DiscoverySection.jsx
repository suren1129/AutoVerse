import { Container } from '@/components/layout/Container';
import { Section } from '@/components/layout/Section';
import { SectionHeading } from '@/components/common/SectionHeading';
import { CategoryFeature } from '@/components/vehicles/CategoryFeature';
import { DISCOVERY_PANELS } from '@/data/homeVehicles';

export function DiscoverySection() {
  return (
    <Section
      id="discovery"
      className="border-b border-[var(--av-border-subtle)] bg-[var(--av-bg-void)]"
    >
      <Container>
        <SectionHeading
          eyebrow="Category Discovery"
          title="THE WORLD OF AUTOMOTIVE"
          description="Two distinct portals engineered for four-wheelers and two-wheelers across India—from urban electric commuters to flagship performance machines."
          className="mb-10 lg:mb-12"
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {DISCOVERY_PANELS.map((panel, index) => (
            <CategoryFeature
              key={panel.id}
              eyebrow={panel.eyebrow}
              title={panel.title}
              description={panel.description}
              image={panel.image}
              imageAlt={panel.imageAlt}
              to={panel.to}
              ctaLabel={panel.ctaLabel}
              accent={panel.accent}
              index={index}
            />
          ))}
        </div>
      </Container>
    </Section>
  );
}
