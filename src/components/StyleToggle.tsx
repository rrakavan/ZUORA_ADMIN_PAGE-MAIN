import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useStyle } from "@/contexts/StyleContext";
import { Palette } from "lucide-react";

export function StyleToggle() {
  const { styleMode, toggleStyle } = useStyle();

  return (
    <div className="flex items-center gap-2">
      <Palette className="h-4 w-4 text-muted-foreground" />
      <div className="flex items-center gap-2">
        <Label 
          htmlFor="style-toggle" 
          className="text-sm text-muted-foreground cursor-pointer whitespace-nowrap"
        >
          {styleMode === 'default' ? 'Default' : 'New Style'}
        </Label>
        <Switch
          id="style-toggle"
          checked={styleMode === 'new'}
          onCheckedChange={toggleStyle}
        />
      </div>
    </div>
  );
}

