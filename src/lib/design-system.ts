// Design System Constants
// Centralized styling for easy UI changes

export const COLORS = {
  // Brand colors
  primary: {
    50: 'blue-50',
    100: 'blue-100',
    500: 'blue-500',
    600: 'blue-600',
    700: 'blue-700',
    900: 'blue-900',
  },
  secondary: {
    50: 'gray-50',
    100: 'gray-100',
    500: 'gray-500',
    600: 'gray-600',
    700: 'gray-700',
    900: 'gray-900',
  },
  success: {
    50: 'green-50',
    500: 'green-500',
    600: 'green-600',
  },
  error: {
    50: 'red-50',
    500: 'red-500',
    600: 'red-600',
  },
  warning: {
    50: 'yellow-50',
    500: 'yellow-500',
    600: 'yellow-600',
  },
} as const;

export const SPACING = {
  // Page-level spacing
  page: 'space-y-6',
  section: 'space-y-4',
  card: 'space-y-4',
  
  // Component spacing
  form: 'space-y-4',
  formField: 'space-y-2',
  buttonGroup: 'space-x-2',
  
  // Padding
  cardPadding: 'p-6',
  sectionPadding: 'p-4',
  buttonPadding: 'px-4 py-2',
} as const;

export const COMPONENTS = {
  // Card styles
  card: 'bg-white border border-gray-200 shadow-sm rounded-lg',
  cardHover: 'hover:shadow-md transition-shadow duration-200',
  
  // Button styles
  buttonPrimary: 'bg-blue-600 hover:bg-blue-700 text-white',
  buttonSecondary: 'bg-gray-100 hover:bg-gray-200 text-gray-900',
  buttonDanger: 'bg-red-600 hover:bg-red-700 text-white',
  
  // Input styles
  input: 'border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500',
  inputError: 'border-red-500 focus:ring-red-500 focus:border-red-500',
  inputDisabled: 'bg-gray-50 text-gray-500 cursor-not-allowed',
  
  // Layout styles
  pageContainer: 'min-h-screen bg-gray-50',
  contentContainer: 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8',
  
  // Animation
  fadeIn: 'animate-fade-in',
  slideIn: 'animate-slide-in',
} as const;

export const TYPOGRAPHY = {
  // Headings
  h1: 'text-3xl font-bold tracking-tight',
  h2: 'text-2xl font-semibold tracking-tight',
  h3: 'text-xl font-semibold',
  h4: 'text-lg font-medium',
  
  // Body text
  body: 'text-base',
  bodyLarge: 'text-lg',
  bodySmall: 'text-sm',
  
  // Muted text
  muted: 'text-gray-600',
  mutedSmall: 'text-sm text-gray-500',
  
  // Error text
  error: 'text-sm text-red-600',
} as const;

// Utility function to combine classes
export const cn = (...classes: (string | undefined | null | false)[]): string => {
  return classes.filter(Boolean).join(' ');
};

// Common layout patterns
export const LAYOUTS = {
  // Two-column grid
  twoColumn: 'grid gap-4 sm:grid-cols-2',
  
  // Three-column grid
  threeColumn: 'grid gap-4 sm:grid-cols-3',
  
  // Form layout
  formLayout: 'space-y-4',
  formRow: 'grid gap-4 sm:grid-cols-2',
  
  // Button layout
  buttonRow: 'flex justify-end',
  buttonGroup: 'flex gap-2',
} as const;
