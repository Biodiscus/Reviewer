import { GlobalRegistrator } from "@happy-dom/global-registrator";

GlobalRegistrator.register({ url: "file:///reviewer/index.html" });

// happy-dom has no canvas, so text measuring (used to find monospace fonts) gets a fixed width per character.
const CHARACTER_WIDTH = 10;
HTMLCanvasElement.prototype.getContext = (() => ({
  font: "",
  measureText: (text: string) => ({ width: text.length * CHARACTER_WIDTH }),
})) as unknown as HTMLCanvasElement["getContext"];

// happy-dom does not provide the Option constructor.
function createOption(text = "", value = text, isDefaultSelected = false, isSelected = isDefaultSelected): HTMLOptionElement {
  const option = document.createElement("option");
  option.textContent = text;
  option.value = value;
  option.defaultSelected = isDefaultSelected;
  option.selected = isSelected;
  return option;
}
Object.assign(globalThis, { Option: createOption });

// happy-dom has no CSS Custom Highlight API, so a highlight is a set of ranges kept in a map by name.
class FakeHighlight extends Set<Range> {
  constructor(...ranges: Range[]) {
    super(ranges);
  }
}
Object.assign(globalThis, { Highlight: FakeHighlight });
Object.defineProperty(globalThis, "CSS", { value: { ...CSS, highlights: new Map<string, FakeHighlight>() }, configurable: true });
