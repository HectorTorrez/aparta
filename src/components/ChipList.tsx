import { useCallback } from "react";
import {
  FlatList,
  type ListRenderItemInfo,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { selectionFeedback } from "../services/feedback";
import { Chip } from "./ui";

const keyExtractor = (option: string) => option;

export function ChipList<T extends string>({
  options,
  selected,
  onSelect,
  labelFor,
  contentContainerStyle,
}: {
  options: readonly T[];
  selected: T;
  onSelect: (option: T) => void;
  labelFor?: (option: T) => string;
  contentContainerStyle?: StyleProp<ViewStyle>;
}) {
  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<T>) => (
      <Chip
        label={labelFor ? labelFor(item) : item}
        selected={item === selected}
        onPress={() => {
          if (item === selected) return;
          selectionFeedback();
          onSelect(item);
        }}
      />
    ),
    [labelFor, selected, onSelect],
  );

  return (
    <FlatList
      horizontal
      data={options}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      extraData={selected}
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={contentContainerStyle}
    />
  );
}
