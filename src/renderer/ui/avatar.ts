import type { MessageAuthor } from "../../common/review/reviewComments.js";
import { createSpan } from "./dom.js";
import { createIcon, type IconName } from "./icon.js";

const AUTHOR_ICONS: Record<MessageAuthor, IconName> = { user: "user", claude: "sparkles" };

export function createAvatar(author: MessageAuthor, userAvatarUrl: string | undefined): HTMLElement {
  const avatar = createSpan("avatar", "");
  avatar.dataset.author = author;
  avatar.append(createIcon(AUTHOR_ICONS[author]));

  if (author === "user" && userAvatarUrl) {
    // The icon stays when the email has no Gravatar, because the image then never loads
    const image = document.createElement("img");
    image.alt = "";
    image.addEventListener("load", () => avatar.replaceChildren(image));
    image.src = userAvatarUrl;
  }
  return avatar;
}
