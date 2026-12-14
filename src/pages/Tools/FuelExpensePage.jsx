import { useCallback } from 'react';
import {
  CalculatorBreakdown,
  CalculatorChart,
  CalculatorInput,
  CalculatorLayout,
  CalculatorResult,
  CalculatorSummaryCard,
} from '@/components/tools';
import { useCalculator } from '@/hooks/useCalculator';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import {
  calculateFuelExpense,
  formatCurrencyINR,
  formatNumberIN,
} from '@/utils/calculators';
import { cn } from '@/utils/cn';

const STORAGE_KEY = 'autoverse_calc_fuel_v1';

const PRESETS = {
  car: {
    vehicleType: 'car',
    fuelType: 'Petrol',
    distancePerDay: 35,
    mileage: 15.5,
    fuelPrice: 102,
    drivingDaysPerMonth: 26,
  },
  bike: {
    vehicleType: 'bike',
    fuelType: 'Petrol',
    distancePerDay: 30,
    mileage: 42,
    fuelPrice: 102,
    drivingDaysPerMonth: 26,
  },
};

export function FuelExpensePage() {
  useDocumentTitle('Fuel Expense Calculator');

  const computeFn = useCallback((vals) => calculateFuelExpense(vals), []);

  const { inputs, updateInput, patchInputs, resetInputs, results } = useCalculator({
    toolId: 'fuel-expense',
    storageKey: STORAGE_KEY,
    defaultValues: PRESETS.car,
    computeFn,
  });

  const handleVehicleTypeChange = (type) => {
    patchInputs({
      ...PRESETS[type],
      fuelType: type === 'bike' ? 'Petrol' : inputs.fuelType,
    });
  };

  const handleFuelTypeChange = (fuelType) => {
    const nextMileage =
      fuelType === 'CNG'
        ? 24
        : inputs.vehicleType === 'bike'
          ? 42
          : fuelType === 'Diesel'
            ? 19
            : 15.5;
    patchInputs({ fuelType, mileage: nextMileage });
  };

  const chartData = [
    { name: 'Daily', value: Math.round(results.dailyCost), color: '#38bdf8' },
    { name: 'Monthly', value: Math.round(results.monthlyCost), color: '#2563eb' },
    { name: 'Annual', value: Math.round(results.annualCost), color: '#7c3aed' },
  ];

  const breakdownItems = [
    {
      id: 'daily-fuel',
      label: `Daily Fuel Used (${formatNumberIN(results.distancePerDay, 1)} km)`,
      formattedValue: `${formatNumberIN(results.dailyConsumption, 2)} ${results.unitLabel}`,
    },
    {
      id: 'monthly-fuel',
      label: `Monthly Fuel Used (${formatNumberIN(results.monthlyDistance, 0)} km)`,
      formattedValue: `${formatNumberIN(results.monthlyConsumption, 1)} ${results.unitLabel}`,
    },
    {
      id: 'annual-fuel',
      label: `Annual Fuel Used (${formatNumberIN(results.annualDistance, 0)} km)`,
      formattedValue: `${formatNumberIN(results.annualConsumption, 1)} ${results.unitLabel}`,
    },
    {
      id: 'cost-per-km',
      label: 'Running Fuel Cost per km',
      formattedValue: `₹${results.costPerKm.toFixed(2)} / km`,
    },
  ];

  const availableFuels =
    inputs.vehicleType === 'bike' ? ['Petrol'] : ['Petrol', 'Diesel', 'CNG'];

  return (
    <CalculatorLayout
      toolId="fuel-expense"
      eyebrow="Running Cost · Fuel Telemetry"
      title="Fuel Expense Calculator"
      description="Calculate daily, monthly, and annual fuel expenses plus running cost per kilometre using editable local fuel prices and real-world mileage."
      onReset={resetInputs}
      disclaimer="Fuel prices vary daily by city and fuel station, and real-world mileage depends on traffic, load, and riding/driving style. Enter your actual city fuel rate and observed fuel efficiency."
      inputsPanel={
        <>
          <div className="space-y-2">
            <span className="block text-xs font-medium text-[var(--av-text-primary)]">
              Vehicle Type
            </span>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'car', label: 'Car' },
                { id: 'bike', label: 'Motorcycle' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleVehicleTypeChange(opt.id)}
                  aria-pressed={inputs.vehicleType === opt.id}
                  className={cn(
                    'h-10 rounded-[var(--av-radius-sm)] border text-xs font-medium transition-colors cursor-pointer',
                    inputs.vehicleType === opt.id
                      ? 'bg-[var(--av-accent-blue-soft)] border-[var(--av-border-accent)] text-[var(--av-accent-ice)]'
                      : 'bg-[var(--av-bg-primary)] border-[var(--av-border-subtle)] text-[var(--av-text-secondary)] hover:text-white'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-[var(--av-text-primary)]">
              Fuel Type
            </span>
            <div className="flex flex-wrap gap-2">
              {availableFuels.map((fuel) => (
                <button
                  key={fuel}
                  type="button"
                  onClick={() => handleFuelTypeChange(fuel)}
                  aria-pressed={inputs.fuelType === fuel}
                  className={cn(
                    'px-4 h-9 rounded-[var(--av-radius-sm)] border text-xs font-medium transition-colors cursor-pointer',
                    inputs.fuelType === fuel
                      ? 'bg-[var(--av-accent-violet-soft)] border-[rgba(139,92,246,0.5)] text-[#ddd6fe]'
                      : 'bg-[var(--av-bg-primary)] border-[var(--av-border-subtle)] text-[var(--av-text-secondary)] hover:text-white'
                  )}
                >
                  {fuel}
                </button>
              ))}
            </div>
          </div>

          <CalculatorInput
            label="Distance Travelled per Day"
            value={inputs.distancePerDay}
            onChange={(val) => updateInput('distancePerDay', val)}
            suffix="km / day"
            min={0}
            step={1}
            showSlider
            sliderMin={0}
            sliderMax={200}
            sliderStep={1}
            error={results.errors.distancePerDay}
          />

          <CalculatorInput
            label={`Mileage / Fuel Efficiency (${results.unitLabel === 'kg' ? 'km/kg' : 'km/L'})`}
            value={inputs.mileage}
            onChange={(val) => updateInput('mileage', val)}
            suffix={results.unitLabel === 'kg' ? 'km/kg' : 'km/L'}
            min={0.1}
            step={0.5}
            showSlider
            sliderMin={5}
            sliderMax={85}
            sliderStep={0.5}
            error={results.errors.mileage}
          />

          <CalculatorInput
            label={`Local ${inputs.fuelType} Price (User Editable)`}
            value={inputs.fuelPrice}
            onChange={(val) => updateInput('fuelPrice', val)}
            prefix="₹"
            suffix={`/ ${results.unitLabel}`}
            min={0}
            step={0.5}
            helperText="Enter local pump rate"
            error={results.errors.fuelPrice}
          />

          <CalculatorInput
            label="Driving Days per Month"
            value={inputs.drivingDaysPerMonth}
            onChange={(val) => updateInput('drivingDaysPerMonth', val)}
            suffix="days"
            min={0}
            max={31}
            step={1}
            showSlider
            sliderMin={1}
            sliderMax={31}
            sliderStep={1}
            error={results.errors.drivingDaysPerMonth}
          />
        </>
      }
      resultsPanel={
        <>
          <CalculatorResult
            eyebrow="Estimated Monthly Fuel Expense"
            value={formatCurrencyINR(results.monthlyCost, 0)}
            sublabel={`Based on ${formatNumberIN(results.monthlyDistance, 0)} km/month (${formatNumberIN(results.monthlyConsumption, 1)} ${results.unitLabel} at ₹${results.fuelPrice}/${results.unitLabel})`}
            statusLabel={inputs.fuelType}
            statusTone="violet"
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <CalculatorSummaryCard
              label="Annual Fuel Expense"
              value={formatCurrencyINR(results.annualCost, 0)}
              hint={`${formatNumberIN(results.annualDistance, 0)} km/year`}
              accent
            />
            <CalculatorSummaryCard
              label="Daily Fuel Cost"
              value={formatCurrencyINR(results.dailyCost, 0)}
              hint={`${formatNumberIN(results.dailyConsumption, 2)} ${results.unitLabel}/day`}
            />
            <CalculatorSummaryCard
              label="Cost per Kilometre"
              value={`₹${results.costPerKm.toFixed(2)}`}
              hint="Fuel component only"
            />
          </div>

          <CalculatorChart
            title="Daily, Monthly & Annual Fuel Expenditure"
            subtitle="Comparison of projected fuel outlays in Indian Rupees"
            type="bar"
            data={chartData}
          />

          <CalculatorBreakdown
            title="Consumption & Distance Telemetry"
            items={breakdownItems}
          />
        </>
      }
    />
  );
}

export default FuelExpensePage;
