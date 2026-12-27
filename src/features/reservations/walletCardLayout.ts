import type { Reservation } from "../../domain/types";
import { RESERVATION_CARDS, type ThemeColors } from "../../theme";
import { stableIndex } from "../../utils/hash";

export const WALLET_CARD_HEIGHT = 220;
export const WALLET_CARD_PEEK = 66;

export const reservationColor = (id: string) =>
  RESERVATION_CARDS[stableIndex(id, RESERVATION_CARDS.length)];

export const walletColor = (item: Reservation, colors: ThemeColors) =>
  item.delivered ? colors.cardDelivered : reservationColor(item.id);
