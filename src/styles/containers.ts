import { ViewStyle } from 'react-native'

import Colors from './colors'
import Radius from './radius'
import Spacing from './spacing'

export default {
  box: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    borderWidth: 1,
    marginRight: Spacing.small,
    marginTop: Spacing.small,
    paddingHorizontal: Spacing.base - 2,
    paddingVertical: Spacing.tiny + 2,
  },
  boxActive: {
    backgroundColor: Colors.accentSoft,
    borderColor: Colors.accent,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.card,
    paddingHorizontal: Spacing.large - 2,
    paddingVertical: Spacing.large - 2,
    shadowColor: Colors.ink,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 2,
  },
  centerItems: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  pageContainer: {
    backgroundColor: Colors.background,
    flex: 1,
  },
  rowContainer: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  // 并排两枚动作按钮（取消 / 确认这类）：宽度按文字撑开时
  // 「取消」和「确认继续」一窄一宽，和弹窗里等分的按钮也不是一套
  buttonRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  buttonRowItem: {
    alignSelf: 'stretch',
    flex: 1,
  },
  selectGroupContainer: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginVertical: Spacing.small,
  },
  segmentContainer: {
    marginBottom: Spacing.base,
    marginHorizontal: Spacing.base,
  },
} satisfies Record<string, ViewStyle>
