import { ROUTES } from '@/constants/navigation';

export const TOOL_ROUTES = {
  EMI: `${ROUTES.TOOLS}/emi-calculator`,
  ON_ROAD: `${ROUTES.TOOLS}/on-road-price`,
  FUEL: `${ROUTES.TOOLS}/fuel-expense`,
  OWNERSHIP: `${ROUTES.TOOLS}/ownership-cost`,
  AFFORDABILITY: `${ROUTES.TOOLS}/affordability`,
};

export const TOOLS_CATALOG = [
  {
    id: 'emi-calculator',
    title: 'Vehicle EMI Calculator',
    shortTitle: 'EMI Calculator',
    category: 'Financing',
    iconName: 'Calculator',
    path: TOOL_ROUTES.EMI,
    featured: true,
    description:
      'Compute monthly EMI, total interest, and principal-to-interest split for cars and motorcycles using the reducing-balance formula.',
    highlights: ['Car & Motorcycle presets', 'Zero-interest & full-down-payment safe', 'Donut chart breakdown'],
  },
  {
    id: 'on-road-price',
    title: 'Car & Bike On-Road Price Estimator',
    shortTitle: 'On-Road Price',
    category: 'Purchase Planning',
    iconName: 'ReceiptIndianRupee',
    path: TOOL_ROUTES.ON_ROAD,
    featured: false,
    description:
      'Combine ex-showroom price, manual or user-estimated registration charges, insurance, and accessories to estimate total purchase outlay.',
    highlights: ['Manual or editable % road tax', 'Component contribution share', 'Breakdown visualization'],
  },
  {
    id: 'fuel-expense',
    title: 'Fuel Expense Calculator',
    shortTitle: 'Fuel Expense',
    category: 'Running Cost',
    iconName: 'Fuel',
    path: TOOL_ROUTES.FUEL,
    featured: false,
    description:
      'Estimate daily, monthly, and annual fuel expenditure plus per-kilometre running cost across Petrol, Diesel, and CNG vehicles.',
    highlights: ['Petrol, Diesel & CNG units', 'Daily/Monthly/Annual bar chart', 'Editable local fuel price'],
  },
  {
    id: 'ownership-cost',
    title: 'Vehicle Ownership Cost Calculator',
    shortTitle: 'Ownership Cost',
    category: 'Total Cost (TCO)',
    iconName: 'Gauge',
    path: TOOL_ROUTES.OWNERSHIP,
    featured: false,
    description:
      'Project net multi-year ownership cost including depreciation, optional loan interest, fuel, insurance, servicing, and resale deduction.',
    highlights: ['Cash or financed modes', 'No principal double-counting', 'Net cost per km'],
  },
  {
    id: 'affordability',
    title: 'Vehicle Affordability & Budget Planner',
    shortTitle: 'Affordability',
    category: 'Budgeting',
    iconName: 'Wallet',
    path: TOOL_ROUTES.AFFORDABILITY,
    featured: false,
    description:
      'Evaluate monthly cashflow surplus, EMI-to-income ratio, and maximum estimated vehicle budget using an adjustable EMI target percentage.',
    highlights: ['Configurable EMI % cap', 'Cashflow surplus check', 'Clear budget readiness state'],
  },
];
