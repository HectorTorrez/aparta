import type { ThemeColors } from "../theme";
import { stableIndex } from "../utils/hash";

export const avatarColor = (key: string, colors: ThemeColors) =>
  colors.avatars[stableIndex(key, colors.avatars.length)];
