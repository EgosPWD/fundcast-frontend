import { useWindowDimensions } from 'react-native';

/** Window widths (px) where the history shows the table, and the side detail next to it. */
export const TABLE_MIN_WIDTH = 1000;
export const SIDE_DETAIL_MIN_WIDTH = 1400;

export function useLayoutMode() {
  const { width } = useWindowDimensions();
  return { table: width >= TABLE_MIN_WIDTH, sideDetail: width >= SIDE_DETAIL_MIN_WIDTH };
}
