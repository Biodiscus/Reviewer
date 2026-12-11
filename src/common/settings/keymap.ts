import type { Keymap, KeymapAction } from "../reviewerApi";

export interface KeyInput {
  key: string;
  code: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
}

export const DEFAULT_KEYMAP: Keymap = {
  openFile: "CommandOrControl+O",
  openFolder: "CommandOrControl+Shift+O",
  showSettings: "CommandOrControl+,",
  nextFile: "Alt+Down",
  previousFile: "Alt+Up",
  closeSettings: "Esc",
  undo: "CommandOrControl+Z",
  redo: "CommandOrControl+Shift+Z",
  sendReview: "CommandOrControl+Return",
  applySuggestion: "CommandOrControl+Shift+A",
  rejectSuggestion: "CommandOrControl+Shift+X",
  zoomIn: "CommandOrControl+=",
  zoomOut: "CommandOrControl+-",
  resetZoom: "CommandOrControl+0",
  find: "CommandOrControl+F",
};

export const KEYMAP_ACTIONS = Object.keys(DEFAULT_KEYMAP) as KeymapAction[];

const MODIFIERS = ["CommandOrControl", "Alt", "Shift"];
const PUNCTUATION_KEYS = "`-=[];',./\\".split("");
const NAMED_KEYS: Record<string, string> = {
  ArrowUp: "Up",
  ArrowDown: "Down",
  ArrowLeft: "Left",
  ArrowRight: "Right",
  " ": "Space",
  Escape: "Esc",
  Enter: "Return",
  "+": "Plus",
  Backspace: "Backspace",
  Delete: "Delete",
  Home: "Home",
  End: "End",
  PageUp: "PageUp",
  PageDown: "PageDown",
};
const LETTER_AND_DIGIT_KEYS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789".split("");
const FUNCTION_KEYS = Array.from({ length: 24 }, (_, index) => `F${index + 1}`);
const KEY_NAMES = new Set([
  ...LETTER_AND_DIGIT_KEYS,
  ...FUNCTION_KEYS,
  ...PUNCTUATION_KEYS,
  ...Object.values(NAMED_KEYS),
]);

// shortcut: Ctrl and Cmd count as the same modifier, upgrade if they ever need separate bindings
export function toAccelerator(input: KeyInput): string | undefined {
  const keyName = toKeyName(input);
  if (!keyName) {
    return undefined;
  }
  const modifiers = [];
  if (input.ctrlKey || input.metaKey) {
    modifiers.push("CommandOrControl");
  }
  if (input.altKey) {
    modifiers.push("Alt");
  }
  if (input.shiftKey) {
    modifiers.push("Shift");
  }
  return [...modifiers, keyName].join("+");
}

export function describeAccelerator(accelerator: string, isMac: boolean): string {
  return accelerator.replace("CommandOrControl", isMac ? "Command" : "Control");
}

export function validateKeymap(value: unknown): Keymap {
  const candidate = value as Partial<Record<KeymapAction, unknown>>;
  const keymap = {} as Keymap;
  for (const action of KEYMAP_ACTIONS) {
    const accelerator = candidate[action];
    if (typeof accelerator !== "string" || !isValidAccelerator(accelerator)) {
      throw new Error(`Invalid shortcut for ${action}: ${accelerator}`);
    }
    keymap[action] = accelerator;
  }
  const accelerators = Object.values(keymap);
  if (new Set(accelerators).size !== accelerators.length) {
    throw new Error("Two actions share the same shortcut");
  }
  return keymap;
}

function toKeyName(input: KeyInput): string | undefined {
  // The physical key code keeps Shift and Alt from changing the letter.
  const keyName = /^(Key|Digit)(.)$/.exec(input.code)?.[2] ?? NAMED_KEYS[input.key] ?? input.key;
  return KEY_NAMES.has(keyName) ? keyName : undefined;
}

function isValidAccelerator(accelerator: string): boolean {
  const parts = accelerator.split("+");
  const keyName = parts.pop() ?? "";
  const modifiersInOrder = MODIFIERS.filter((modifier) => parts.includes(modifier));
  const hasOnlyOrderedModifiers = modifiersInOrder.join("+") === parts.join("+");
  return KEY_NAMES.has(keyName) && hasOnlyOrderedModifiers;
}
