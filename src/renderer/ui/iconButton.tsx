import { h, type ComponentChildren } from "../vendor/preact.js";
import { LUCIDE_ICONS, type IconName } from "../icons/lucide.js";
import { ICON_VIEW_BOX } from "./icon.js";
import { joinClasses } from "./classNames.js";

export function Icon({ name, class: className }: { name: IconName; class?: string }) {
  return (
    <svg
      class={joinClasses("icon", className)}
      viewBox={ICON_VIEW_BOX}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: LUCIDE_ICONS[name] }}
    />
  );
}

interface IconButtonProps {
  name: IconName;
  label: string;
  class?: string;
  children?: ComponentChildren;
  onClick: (event: MouseEvent) => void;
}

export function IconButton({ name, label, class: className, children, onClick }: IconButtonProps) {
  return (
    <button class={className} title={label} aria-label={label} onClick={onClick}>
      <Icon name={name} />
      {children}
    </button>
  );
}
