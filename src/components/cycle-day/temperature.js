import React, { useState } from 'react'
import { Platform, StyleSheet, TouchableOpacity, View } from 'react-native'
import PropTypes from 'prop-types'
import { Keyboard } from 'react-native'
import DateTimePicker from 'react-native-modal-datetime-picker'
import moment from 'moment'

import { AppText } from '../common/app-text'
import AppTextInput from '../common/app-text-input'
import { Segment } from '../common/segment'

import {
  getTemperatureOutOfRangeMessage,
  getPreviousTemperature,
  formatTemperature,
} from '../helpers/cycle-day'

import { Colors, Containers, Radius, Sizes, Spacing } from '../../styles'
import { pickerDateFromTime } from '../../lib/picker-date-from-time'
import { useTranslation } from 'react-i18next'

const Temperature = ({ data, date, save }) => {
  const { t } = useTranslation()
  const [isTimePickerVisible, setIsTimePickerVisible] = useState(false)
  const [temperature, setTemperature] = useState(
    formatTemperature(data.value) || getPreviousTemperature(date)
  )
  // 用户是否真的动过这个输入框。注意：预填值只用于显示，不再写库。
  // 挂载时不写库是第 15 轮修的；但「点一下输入框再点别处」同样会走
  // onEndEditing，把预填的「上次体温」原样写进当天，等于凭空造出一条读数，
  // 会把 3 over 6 的覆盖线拉偏。所以失焦保存必须先看有没有编辑过。
  const [hasEdited, setHasEdited] = useState(false)

  function onChangeTemperature(value) {
    const formattedValue = value.replace(',', '.').trim()
    // 只挡「根本不像温度的数字」（字母、两个小数点）：
    // 以前写的是 !Number(formattedValue)，连 "0" 和 ".5" 这种中间态都挡，
    // 手打小数点开头时那个点会被静默吞掉
    if (!/^\d*\.?\d*$/.test(formattedValue)) return false
    setTemperature(formattedValue)
    // 清空也算编辑：空值等于删除当天体温
    setHasEdited(true)
    // 每敲一下就交给上层（这里只更新表单状态、不写库）：
    // 保存按钮和输入框在同一个 keyboardShouldPersistTaps="handled" 的
    // ScrollView 里，点「保存」不会让输入框失焦，onEndEditing 也就不会触发。
    // 只挂失焦保存时，打完数字直接点保存 → 上层拿到的还是旧值 →
    // 判定「没改过」→ 关窗、不写库也不提示，刚量的体温就这么没了
    save(formattedValue, 'value')
  }

  // 失焦仍然再交一次：外接键盘回车、点旁边空白处都走这条路，
  // 两次交的是同一个值，上层按普通对象比较，不会重复写库
  function onEndEditingTemperature() {
    if (!hasEdited) return
    save(temperature, 'value')
  }

  function onShowTimePicker() {
    Keyboard.dismiss()
    setIsTimePickerVisible(true)
  }

  function setTime(jsDate) {
    const time = moment(jsDate).format('HH:mm')

    save(time, 'time')
    setIsTimePickerVisible(false)
  }

  const { time } = data
  // 选择器用「这天已记下的时间」预填：不传 date 时原生选择器永远从当前时刻
  // 开始，想把 07:10 改成 07:00 得自己往回拨
  const pickerDate = pickerDateFromTime(time)
  // 时间这一格只是个入口，不能直接输入：以前用可编辑的输入框接 onFocus，
  // 点下去会先弹键盘（输入法还是数字键盘），可打什么都存不进去
  const timeText = time || t('cycleDay.temperature.noTime')
  const timeAccessibilityLabel = t('cycleDay.temperature.timeAccessibility', {
    time: timeText,
  })

  const inputStyle = { color: Colors.ink }
  const outOfRangeWarning = getTemperatureOutOfRangeMessage(temperature)

  return (
    <React.Fragment>
      <Segment>
        <AppText style={styles.title}>
          {t('cycleDay.temperature.description')}
        </AppText>
        <View style={styles.container}>
          <AppTextInput
            value={temperature}
            onChangeText={onChangeTemperature}
            onEndEditing={onEndEditingTemperature}
            keyboardType="numeric"
            maxLength={5}
            style={inputStyle}
            testID="temperatureInput"
            underlineColorAndroid="transparent"
          />
          <AppText>°C</AppText>
        </View>
        {!!outOfRangeWarning && (
          <View style={styles.hintContainer}>
            <AppText style={styles.hint}>{outOfRangeWarning}</AppText>
          </View>
        )}
      </Segment>
      <Segment>
        <AppText style={styles.title}>{t('cycleDay.temperature.time')}</AppText>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={timeAccessibilityLabel}
          onPress={onShowTimePicker}
          style={styles.timeRow}
          testID="timeInput"
        >
          <AppText style={time ? styles.timeValue : styles.timePlaceholder}>
            {timeText}
          </AppText>
        </TouchableOpacity>
        <DateTimePicker
          isVisible={isTimePickerVisible}
          mode="time"
          date={pickerDate}
          onConfirm={setTime}
          onCancel={() => setIsTimePickerVisible(false)}
          confirmText={t('shared.ok')}
          cancelText={t('shared.cancel')}
          is24Hour
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
        />
      </Segment>
    </React.Fragment>
  )
}

const styles = StyleSheet.create({
  container: {
    ...Containers.rowContainer,
  },
  hint: {
    fontStyle: 'italic',
    fontSize: Sizes.small,
    color: Colors.orangeText,
  },
  hintContainer: {
    marginVertical: Spacing.tiny,
  },
  timePlaceholder: {
    color: Colors.inkSoft,
    fontSize: Sizes.base,
  },
  timeRow: {
    borderColor: Colors.inkSoft,
    borderRadius: Radius.md,
    borderStyle: 'solid',
    borderWidth: 1,
    marginTop: Spacing.base,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.small + 2,
  },
  timeValue: {
    color: Colors.ink,
    fontSize: Sizes.base,
  },
  title: {
    fontSize: Sizes.subtitle,
  },
})

Temperature.propTypes = {
  data: PropTypes.object.isRequired,
  date: PropTypes.string.isRequired,
  save: PropTypes.func.isRequired,
}

export default Temperature
