import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { AttachmentList } from "../../../src/renderer/review/attachmentList.js";
import { h } from "../../../src/renderer/vendor/preact.js";
import { mount } from "../support/dom.js";

const ATTACHMENTS = [
  { name: "log.txt", path: "/attachments/log.txt" },
  { name: "screenshot.png", path: "/attachments/screenshot.png" },
];

test("nothing is shown without attachments", () => {
  const container = mount(<AttachmentList attachments={[]} />);

  assert.equal(container.querySelector(".attachment-list"), null);
});

test("every attachment shows its name and has its path as title", () => {
  const container = mount(<AttachmentList attachments={ATTACHMENTS} />);

  const items = [...container.querySelectorAll<HTMLElement>(".attachment")];
  assert.deepEqual(
    items.map((item) => item.querySelector(".attachment-name")!.textContent),
    ["log.txt", "screenshot.png"],
  );
  assert.deepEqual(
    items.map((item) => item.title),
    ["/attachments/log.txt", "/attachments/screenshot.png"],
  );
});

test("attachments cannot be removed without a remove handler", () => {
  const container = mount(<AttachmentList attachments={ATTACHMENTS} />);

  assert.equal(container.querySelector("button"), null);
});

test("the remove button hands back the attachment it belongs to", () => {
  const onRemove = mock.fn();
  const container = mount(<AttachmentList attachments={ATTACHMENTS} onRemove={onRemove} />);

  container.querySelector<HTMLButtonElement>('[aria-label="Remove screenshot.png"]')!.click();

  assert.deepEqual(onRemove.mock.calls[0].arguments, [ATTACHMENTS[1]]);
});
