import { h, useRef } from "../vendor/preact.js";
import { IconButton } from "../ui/iconButton.js";
import { FileSection } from "./fileSection.js";
import type { ProjectModel } from "./projectModel.js";

interface ChangesOverviewProps {
  model: ProjectModel;
  isHidden: boolean;
}

export function ChangesOverview({ model, isHidden }: ChangesOverviewProps) {
  const overviewRef = useRef<HTMLElement>(null);
  const fileChanges = model.fileChanges.value;
  return (
    <section class="changes-overview" hidden={isHidden} ref={overviewRef}>
      {fileChanges.map((fileChange) => (
        <FileSection key={fileChange.changedFile.path} model={model} fileChange={fileChange} />
      ))}
      {fileChanges.length === 0 && <p class="empty-state">No changes.</p>}
      <IconButton
        name="arrowUp"
        label="Scroll to top"
        class="scroll-to-top"
        onClick={() => overviewRef.current!.scrollTo({ top: 0, behavior: "smooth" })}
      />
    </section>
  );
}
