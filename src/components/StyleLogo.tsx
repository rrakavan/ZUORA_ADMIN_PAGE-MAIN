import { useStyle } from '@/contexts/StyleContext';
import { useMemo } from 'react';

interface StyleLogoProps {
  usage?: 'header' | 'footer' | 'favicon' | 'general';
  className?: string;
  alt?: string;
}

/**
 * Component that displays logos from the extracted style
 */
export function StyleLogo({ usage = 'header', className = '', alt = 'Logo' }: StyleLogoProps) {
  const { styleMode, styleConfig } = useStyle();

  const logo = useMemo(() => {
    if (styleMode === 'new' && styleConfig?.newStyleData?.logos) {
      // Find logo matching the usage
      const matchingLogo = styleConfig.newStyleData.logos.find(
        l => l.usage === usage || (usage === 'header' && !l.usage)
      );
      return matchingLogo || styleConfig.newStyleData.logos[0];
    }
    return null;
  }, [styleMode, styleConfig, usage]);

  if (!logo || (!logo.base64 && !logo.url?.startsWith('data:'))) {
    return null;
  }

  return (
    <img
      src={logo.base64 || logo.url}
      alt={alt}
      className={className}
    />
  );
}

