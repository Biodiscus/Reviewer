import type { MessageAuthor } from "../../common/review/reviewComments.js";
import { h, useState } from "../vendor/preact.js";
import { Icon } from "./iconButton.js";
import type { IconName } from "./icon.js";

const AUTHOR_ICONS: Record<MessageAuthor, IconName> = { user: "user", claude: "sparkles" };

interface AvatarProps {
  author: MessageAuthor;
  userAvatarUrl: string | undefined;
}

export function Avatar({ author, userAvatarUrl }: AvatarProps) {
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const hasImage = author === "user" && userAvatarUrl !== undefined;
  return (
    <span class="avatar" data-author={author}>
      {!isImageLoaded && <Icon name={AUTHOR_ICONS[author]} />}
      {/* The icon stays when the email has no Gravatar, because the image then never loads */}
      {hasImage && <img alt="" src={userAvatarUrl} hidden={!isImageLoaded} onLoad={() => setIsImageLoaded(true)} />}
    </span>
  );
}
