import { ReactNode } from "react";
import { COMPONENTS, SPACING, TYPOGRAPHY, cn } from "@/lib/design-system";

interface PageLayoutProps {
  children: ReactNode;
  title: string;
  description?: string;
  className?: string;
}

export const PageLayout = ({ 
  children, 
  title, 
  description, 
  className 
}: PageLayoutProps) => {
  return (
    <div className={cn(SPACING.page, COMPONENTS.fadeIn, className)}>
      <div className="space-y-1">
        <h1 className={TYPOGRAPHY.h1}>{title}</h1>
        {description && (
          <p className={TYPOGRAPHY.muted}>{description}</p>
        )}
      </div>
      {children}
    </div>
  );
};

interface PageHeaderProps {
  title: string;
  description?: string;
  className?: string;
}

export const PageHeader = ({ title, description, className }: PageHeaderProps) => {
  return (
    <div className={cn("space-y-1", className)}>
      <h1 className={TYPOGRAPHY.h1}>{title}</h1>
      {description && (
        <p className={TYPOGRAPHY.muted}>{description}</p>
      )}
    </div>
  );
};

interface SectionProps {
  children: ReactNode;
  title?: string;
  description?: string;
  className?: string;
}

export const Section = ({ children, title, description, className }: SectionProps) => {
  return (
    <section className={cn(SPACING.section, className)}>
      {(title || description) && (
        <div className="space-y-1">
          {title && <h2 className={TYPOGRAPHY.h2}>{title}</h2>}
          {description && <p className={TYPOGRAPHY.mutedSmall}>{description}</p>}
        </div>
      )}
      {children}
    </section>
  );
};
