import { h, useState, type RefObject } from "../vendor/preact.js";
import { joinClasses } from "./classNames.js";

const RESIZING_CLASS = "resizing";

type MeasureWidth = (event: PointerEvent, body: HTMLElement) => number;

interface SplitterProps {
  bodyRef: RefObject<HTMLElement | null>;
}

export function SidebarSplitter({ bodyRef }: SplitterProps) {
  return (
    <Splitter
      bodyRef={bodyRef}
      widthVariable="--sidebar-width"
      measureWidth={(event, body) => event.clientX - body.getBoundingClientRect().left}
    />
  );
}

export function ReviewPaneSplitter({ bodyRef }: SplitterProps) {
  return (
    <Splitter
      bodyRef={bodyRef}
      className="review-pane-splitter"
      widthVariable="--review-pane-width"
      measureWidth={(event, body) => body.getBoundingClientRect().right - event.clientX}
    />
  );
}

interface SplitterElementProps extends SplitterProps {
  widthVariable: string;
  measureWidth: MeasureWidth;
  className?: string;
}

function Splitter({ bodyRef, widthVariable, measureWidth, className }: SplitterElementProps) {
  const [isDragging, setIsDragging] = useState(false);
  return (
    <div
      class={joinClasses("splitter", className, isDragging && "dragging")}
      role="separator"
      aria-orientation="vertical"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        bodyRef.current!.classList.add(RESIZING_CLASS);
        setIsDragging(true);
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          const body = bodyRef.current!;
          body.style.setProperty(widthVariable, `${measureWidth(event, body)}px`);
        }
      }}
      onLostPointerCapture={() => {
        bodyRef.current!.classList.remove(RESIZING_CLASS);
        setIsDragging(false);
      }}
      onDblClick={() => bodyRef.current!.style.removeProperty(widthVariable)}
    />
  );
}
