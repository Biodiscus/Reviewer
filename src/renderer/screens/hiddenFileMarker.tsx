import { h } from "../vendor/preact.js";
import { Icon } from "../ui/iconButton.js";

export function HiddenFileMarker() {
  return (
    <span class="hidden-file-marker" title="Hidden file" aria-label="Hidden file">
      <Icon name="eyeOff" />
    </span>
  );
}
