import type { Reservation } from "../../domain/types";
import { C, WALLET_COLORS } from "../../theme";
import { stableIndex } from "../../utils/hash";

export const WALLET_CARD_HEIGHT = 220;
export const WALLET_CARD_PEEK = 66;

export const reservationColor = (id: string) =>
  WALLET_COLORS[stableIndex(id, WALLET_COLORS.length)];

export const walletColor = (item: Reservation) =>
  item.delivered ? C.muted : reservationColor(item.id);
