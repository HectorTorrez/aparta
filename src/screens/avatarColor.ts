import { WALLET_COLORS } from "../theme";
import { stableIndex } from "../utils/hash";

export const avatarColor = (key: string) =>
  WALLET_COLORS[stableIndex(key, WALLET_COLORS.length)];
