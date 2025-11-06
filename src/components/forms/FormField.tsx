import { ReactNode } from "react";
import { Label } from "@/components/ui/label";
import { SPACING, TYPOGRAPHY, cn } from "@/lib/design-system";

interface FormFieldProps {
  label: string;
  error?: string;
  children: ReactNode;
  required?: boolean;
  className?: string;
  description?: string;
}

export const FormField = ({ 
  label, 
  error, 
  children, 
  required = false,
  className,
  description 
}: FormFieldProps) => {
  return (
    <div className={cn(SPACING.formField, className)}>
      <Label htmlFor={label.toLowerCase().replace(/\s+/g, '-')}>
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </Label>
      {description && (
        <p className={TYPOGRAPHY.mutedSmall}>{description}</p>
      )}
      {children}
      {error && (
        <p className={TYPOGRAPHY.error}>{error}</p>
      )}
    </div>
  );
};

interface FormRowProps {
  children: ReactNode;
  className?: string;
}

export const FormRow = ({ children, className }: FormRowProps) => {
  return (
    <div className={cn("grid gap-4 sm:grid-cols-2", className)}>
      {children}
    </div>
  );
};

interface FormSectionProps {
  children: ReactNode;
  title?: string;
  description?: string;
  className?: string;
}

export const FormSection = ({ children, title, description, className }: FormSectionProps) => {
  return (
    <div className={cn(SPACING.form, className)}>
      {(title || description) && (
        <div className="space-y-1">
          {title && <h3 className="text-lg font-medium">{title}</h3>}
          {description && <p className={TYPOGRAPHY.mutedSmall}>{description}</p>}
        </div>
      )}
      {children}
    </div>
  );
};

interface ButtonGroupProps {
  children: ReactNode;
  align?: 'left' | 'center' | 'right';
  className?: string;
}

export const ButtonGroup = ({ children, align = 'right', className }: ButtonGroupProps) => {
  const alignmentClasses = {
    left: 'justify-start',
    center: 'justify-center', 
    right: 'justify-end'
  };

  return (
    <div className={cn('flex gap-2', alignmentClasses[align], className)}>
      {children}
    </div>
  );
};
