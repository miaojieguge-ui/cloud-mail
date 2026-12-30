<template>
  <div v-if="analysisLoading" class="analysis-loading">
    <loading/>
  </div>
  <div v-else-if="analysisError" class="analysis-loading">
    <el-empty :description="$t('analysisLoadFailed')"><el-button type="primary" @click="loadAnalysis">{{ $t('refresh') }}</el-button></el-empty>
  </div>
  <el-scrollbar v-else class="analysis-scroll" style="height: 100%;">
    <div ref="analysisRef" class="analysis">
      <header class="analysis-page-heading"><h1>{{ $t('analytics') }}</h1></header>
      <div class="number">
        <div class="number-item">
          <div class="top">
            <div class="left">
              <div>{{ $t('totalReceived') }}</div>
              <div>
                <el-statistic :formatter="value => Math.round(value)" :value="receiveData"/>
              </div>
            </div>
            <div class="right">
              <div class="count-icon">
                <Icon icon="lucide:inbox" width="25" height="25"></Icon>
              </div>
            </div>
          </div>
          <div class="delete-ratio">
            <div>{{ $t('active') }} <span class="normal">{{ numberCount.normalReceiveTotal }}</span></div>
            <div>{{ $t('deleted') }} <span class="deleted">{{ numberCount.delReceiveTotal }}</span></div>
          </div>
        </div>
        <div class="number-item">
          <div class="top">
            <div class="left">
              <div>{{ $t('totalSent') }}</div>
              <div>
                <el-statistic :formatter="value => Math.round(value)" :value="sendData"/>
              </div>
            </div>
            <div class="right">
              <div class="count-icon">
                <Icon icon="lucide:send" width="25" height="25"></Icon>
              </div>
            </div>
          </div>
          <div class="delete-ratio">
            <div>{{ $t('active') }} <span class="normal">{{ numberCount.normalSendTotal }}</span></div>
            <div>{{ $t('deleted') }} <span class="deleted">{{ numberCount.delSendTotal }}</span></div>
          </div>
        </div>
        <div class="number-item">
          <div class="top">
            <div class="left">
              <div>{{ $t('totalMailboxes') }}</div>
              <div>
                <el-statistic :formatter="value => Math.round(value)" :value="accountData"/>
              </div>
            </div>
            <div class="right">
              <div class="count-icon">
                <Icon icon="lucide:mail" width="23" height="23"></Icon>
              </div>
            </div>
          </div>
          <div class="delete-ratio">
            <div>{{ $t('active') }} <span class="normal">{{ numberCount.normalAccountTotal }}</span></div>
            <div>{{ $t('deleted') }} <span class="deleted">{{ numberCount.delAccountTotal }}</span></div>
          </div>
        </div>
        <div class="number-item">
          <div class="top">
            <div class="left">
              <div>{{ $t('totalUsers') }}</div>
              <div>
                <el-statistic :formatter="value => Math.round(value)" :value="userData"/>
              </div>
            </div>
            <div class="right">
              <div class="count-icon">
                <Icon icon="lucide:users" width="25" height="25"></Icon>
              </div>
            </div>
          </div>
          <div class="delete-ratio">
            <div>{{ $t('active') }} <span class="normal">{{ numberCount.normalUserTotal }}</span></div>
            <div>{{ $t('deleted') }} <span class="deleted">{{ numberCount.delUserTotal }}</span></div>
          </div>
        </div>
      </div>
      <div class="picture">
        <div class="picture-item">
          <div class="title" style="display: flex;justify-content: space-between;">
            <span>{{ $t('emailSource') }}</span>
            <span class="source-button" v-if="false">
              <el-radio-group v-model="checkedSourceType">
                <el-radio-button label="发件人" value="sender"/>
                <el-radio-button label="邮箱" value="email"/>
              </el-radio-group>
            </span>
          </div>
          <div ref="senderPieRef" class="sender-pie">

          </div>
        </div>
        <div class="picture-item">
          <div class="title">{{ $t('userGrowth') }}</div>
          <div ref="increaseLineRef" class="increase-line">

          </div>
        </div>
      </div>
      <div class="picture-cs">
        <div class="picture-cs-item">
          <div class="title">{{ $t('emailGrowth') }}</div>
          <div ref="emailColumnRef" class="email-column"></div>
        </div>
        <div class="picture-cs-item">
          <div class="title">{{ $t('sentToday') }}</div>
          <div ref="sendGaugeRef" class="send-count"></div>
        </div>
      </div>
    </div>
  </el-scrollbar>
</template>

<script setup>
import {Icon} from "@iconify/vue";
import {useTransition} from "@vueuse/core";
import {defineOptions, onActivated, onDeactivated, onMounted, onBeforeUnmount, nextTick, reactive, ref, watch, computed} from "vue";
import echarts from "@/echarts/index.js";
import dayjs from "dayjs";
import {analysisEcharts} from "@/request/analysis.js";
import {useUiStore} from "@/store/ui.js";
import {debounce} from "lodash-es";
import loading from "@/components/loading/index.vue";
import {getAdminChartTheme} from "@/utils/admin-chart-theme.js";
import {useI18n} from 'vue-i18n';

defineOptions({
  name: 'analysis'
})

const {t, locale} = useI18n();
const uiStore = useUiStore()
const checkedSourceType = ref('sender')
const receiveTotal = ref(0)
const sendTotal = ref(0)
const accountTotal = ref(0)
const userTotal = ref(0)
const analysisLoading = ref(true)

const numberCount = reactive({
  normalReceiveTotal: 0,
  normalSendTotal: 0,
  normalAccountTotal: 0,
  normalUserTotal: 0,
  delReceiveTotal: 0,
  delSendTotal: 0,
  delAccountTotal: 0,
  delUserTotal: 0
})


const receiveData = useTransition(receiveTotal, {
  duration: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1500,
})

const sendData = useTransition(sendTotal, {
  duration: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1500,
})

const accountData = useTransition(accountTotal, {
  duration: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1500,
})

const userData = useTransition(userTotal, {
  duration: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1500,
})

const senderData = ref(null)
const userLineData = reactive({
  xdata: [],
  sdata: []
})

const emailColumnData = {
  receiveData: [],
  sendData: [],
  daysData: []
}

const topic = computed(() => getAdminChartTheme(uiStore.dark))
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const analysisRef = ref(null)
const senderPieRef = ref(null)
const increaseLineRef = ref(null)
const emailColumnRef = ref(null)
const sendGaugeRef = ref(null)
const analysisError = ref(false)
let daySendTotal = 0
let senderPie = null
let increaseLine = null
let emailColumn = null
let sendGauge = null
let observer = null
let lastWidth = 0
let pieNarrow = null
let active = false
let mounted = true
let requestPending = false

async function loadAnalysis() {
  if (requestPending) return
  requestPending = true
  analysisLoading.value = true
  analysisError.value = false
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  await analysisEcharts(timeZone).then(data => {
    if (!mounted) return
    receiveTotal.value = data.numberCount.receiveTotal
    sendTotal.value = data.numberCount.sendTotal
    accountTotal.value = data.numberCount.accountTotal
    userTotal.value = data.numberCount.userTotal
    numberCount.normalReceiveTotal = data.numberCount.normalReceiveTotal
    numberCount.normalSendTotal = data.numberCount.normalSendTotal
    numberCount.normalAccountTotal = data.numberCount.normalAccountTotal
    numberCount.normalUserTotal = data.numberCount.normalUserTotal
    numberCount.delReceiveTotal = data.numberCount.delReceiveTotal
    numberCount.delSendTotal = data.numberCount.delSendTotal
    numberCount.delAccountTotal = data.numberCount.delAccountTotal
    numberCount.delUserTotal = data.numberCount.delUserTotal
    senderData.value = data.receiveRatio.nameRatio.map(item => {
      return {
        name: item.name || ' ',
        value: item.total
      }
    })

    userLineData.xdata = data.userDayCount.map(item => dayjs(item.date).format("M.D"));
    userLineData.sdata = data.userDayCount.map(item => item.total)

    emailColumnData.daysData = data.emailDayCount.receiveDayCount.map(item => dayjs(item.date).format("M.D"))
    emailColumnData.receiveData = data.emailDayCount.receiveDayCount.map(item => item.total)
    emailColumnData.sendData = data.emailDayCount.sendDayCount.map(item => item.total)
    daySendTotal = data.daySendTotal
    analysisLoading.value = false
  }).catch(() => {
    if (mounted) { analysisError.value = true; analysisLoading.value = false }
  }).finally(() => { requestPending = false })
  await nextTick()
  if (mounted && active && !analysisError.value) connectCharts()
}

const widthChange = debounce(() => {
  if (!active || !analysisRef.value) return
  const width = analysisRef.value.clientWidth
  if (width === lastWidth || !width) return
  if (!senderPie || !increaseLine || !emailColumn || !sendGauge) {
    initPicture()
    return
  }
  lastWidth = width
  const narrow = senderPieRef.value.clientWidth < 460
  if (narrow !== pieNarrow) createSenderPie()
  for (const chart of [senderPie, increaseLine, emailColumn, sendGauge]) chart.resize()
}, 150)

function disconnectCharts() {
  observer?.disconnect()
  observer = null
  widthChange.cancel()
  for (const chart of [senderPie, increaseLine, emailColumn, sendGauge]) chart?.dispose()
  senderPie = increaseLine = emailColumn = sendGauge = null
  lastWidth = 0
  pieNarrow = null
}
function connectCharts() {
  if (!active || analysisLoading.value || analysisError.value || !analysisRef.value) return
  observer?.disconnect()
  observer = new ResizeObserver(widthChange)
  observer.observe(analysisRef.value)
  initPicture()
}
onMounted(() => { active = true; loadAnalysis() })
onActivated(async () => {
  active = true
  await nextTick()
  if (active && !senderPie) connectCharts()
})
onDeactivated(() => { active = false; disconnectCharts() })
onBeforeUnmount(() => { mounted = false; active = false; disconnectCharts() })
watch([() => uiStore.dark, locale], () => { if (active) initPicture() })

function initPicture() {
  if (!active || !analysisRef.value || !senderPieRef.value || !increaseLineRef.value || !emailColumnRef.value || !sendGaugeRef.value) return
  lastWidth = analysisRef.value.clientWidth
  if (!lastWidth) return
  createSenderPie()
  createIncreaseLine()
  createEmailColumnChart()
  createSendGauge()
}

const measureCtx = document.createElement('canvas').getContext('2d');
measureCtx.font = '12px sans-serif';

function truncateTextByWidth(text, maxWidth = 140) {

  let width = measureCtx.measureText(text).width;
  if (width <= maxWidth) return text;

  let result = '';
  for (let i = 0; i < text.length; i++) {
    result += text[i];
    if (measureCtx.measureText(result + '…').width > maxWidth) {
      return result.slice(0, -1) + '…';
    }
  }
  return text;
}

function createSenderPie() {

  if (senderPie) {
    senderPie.dispose()
  }
  senderPie = echarts.init(senderPieRef.value)
  const narrow = senderPieRef.value.clientWidth < 460
  pieNarrow = narrow
  let option = {
    tooltip: {
      trigger: 'item',
      textStyle: {
        color: topic.value.color
      },
      backgroundColor: topic.value.background,
      formatter: params => {
        return `${params.marker} ${params.name}： ${params.value} (${params.percent}%)`;
      }
    },
    legend: {
      type: 'scroll',
      orient: narrow ? 'horizontal' : 'vertical',
      left: narrow ? 'center' : 10,
      top: narrow ? 'auto' : 20,
      bottom: narrow ? 8 : 'auto',
      textStyle: {
        color: topic.value.color
      },
      formatter: function (name) {
        return truncateTextByWidth(name)
      }
    },
    series: [
      {
        data: senderData.value,
        name: '',
        type: 'pie',
        radius: narrow ? ['35%', '60%'] : ['40%', '65%'],
        center: narrow ? ['50%', '43%'] : ['72%', '48%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 4,
          borderColor: topic.value.borderColor,
          borderWidth: 2
        },
        label: {
          show: false,
          position: 'outside', // 标签显示在外部
          formatter: '{d}%',  // 显示名称和占比
          color: topic.value.color,
          fontSize: 14  // 设置字体大小
        },
        emphasis: {
          label: {
            show: false,
            fontSize: 40,
            fontWeight: 'bold'
          }
        },
        labelLine: {
          show: true
        },
        color: topic.value.palette // 添加符合主题的配色
      }
    ]
  }
  senderPie.setOption({ animation: !reducedMotion, textStyle: { color: topic.value.color }, ...option })
}

function createIncreaseLine() {

  if (increaseLine) {
    increaseLine.dispose()
  }

  increaseLine = echarts.init(increaseLineRef.value)

  let option = {
    tooltip: {
      trigger: 'axis', // 设置触发方式为 'axis'，在坐标轴上显示信息
      axisPointer: {
        type: 'cross', // 指示器的类型为交叉型，适用于折线图等
        crossStyle: {
          color: topic.value.crossColor// 设置指示器线的颜色
        },
        lineStyle: {
          color: topic.value.crossColor         // ← 竖线颜色
        },
        axis: 'x',
      },
      formatter: function (params) {
        let result = ''
        params.forEach(item => {
          result = `${item.marker} ${t('growthTotalUsers')} ${item.value}`;
        });
        return result;
      },
      backgroundColor: topic.value.background,  // 设置背景颜色
      borderColor: topic.value.splitLineColor,      // 设置边框颜色
      borderWidth: 1,           // 设置边框宽度
      padding: 10,              // 设置内边距
      textStyle: {
        color: topic.value.color,          // 设置文字颜色
      }
    },
    grid: {
      top: '8%',
      right: '20',
      left: '35',
      bottom: '35'
    },
    xAxis: {
      type: 'category',
      data: userLineData.xdata,
      axisTick: {
        show: false,
        alignWithLabel: false,  // 刻度线与标签对齐,
        lineStyle: {
          color: topic.value.axisColor,
        }
      },
      axisPointer: {
        label: {
          show: false
        }
      },
      axisLine: {
        lineStyle: {
          color: topic.value.axisColor,
          width: 1,
          type: 'solid'
        }
      },
      axisLabel: {
        color: topic.value.axisColor,
        formatter: function (value, index) {
          if (index === 0) {
            return '      ' + value;
          }
          if (index === userLineData.xdata.length - 1) {
            return value + '   '
          }
          return value;
        },

      },
      boundaryGap: false,
    },
    yAxis: {
      type: 'value',
      axisLabel: {
        color: topic.value.axisColor,
        margin: 5, // 增加y轴刻度数字与网格线之间的间距
      },
      boundaryGap: [0, 0.1],
      max: (params) => {
        if (params.max < 8) {
          return 10
        }
      },
      axisLine: {
        show: true,
        lineStyle: {
          color: topic.value.axisColor,
          width: 1,
        }
      },
      axisPointer: {
        label: {
          show: true,
          formatter: (e) => {
            return Math.round(e.value)
          }
        }
      },
      splitLine: {
        show: true, // 显示网格线
        lineStyle: {
          type: 'dashed', // 设置网格线为虚线
          color: topic.value.scaleLineColor   // 设置虚线的颜色
        }
      }
    },
    series: [
      {

        data: userLineData.sdata,
        type: 'line',
        smooth: 0.1,
        symbol: 'none',
        lineStyle: {
          color: topic.value.primary,
          width: 2.5
        },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            {
              offset: 0,
              color: topic.value.areaStart
            },
            {
              offset: 1,
              color: topic.value.areaEnd
            }
          ])
        },
        color: [topic.value.primary],
      }
    ]
  };
  increaseLine.setOption({ animation: !reducedMotion, textStyle: { color: topic.value.color }, ...option });

  let max = increaseLine.getModel().getComponent('yAxis', 0).axis.scale.getExtent()[1];

  let left = 35

  if (max > 99) left = 42
  if (max > 999) left = 51
  if (max > 9999) left = 58
  if (max > 99999) left = 66

  increaseLine.setOption({
    grid: {
      left: left
    }
  });
}

function createEmailColumnChart() {

  if (emailColumn) {
    emailColumn.dispose()
  }

  emailColumn = echarts.init(emailColumnRef.value);

  const option = {
    tooltip: {
      textStyle: {
        color: topic.value.color
      },
      backgroundColor: topic.value.background,
      formatter: function (params) {
        params.marker
        return `${params.marker} ${params.seriesName}: ${params.value}`
      }
    },
    legend: {
      data: [t('emailReceived'), t('emailSent')],
      top: '0',
      textStyle: {
        color: topic.value.color,  // 图例文字颜色
      }
    },
    grid: {
      left: '18',
      right: '18',
      bottom: '15',
      top: '50',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: emailColumnData.daysData,
      axisLabel: {color: topic.value.axisColor},
      axisTick: {
        show: false,
      },
      axisLine: {
        show: true,
        lineStyle: {
          color: topic.value.axisColor,
          width: 1,
        }
      },
    },
    yAxis: {
      axisLabel: {color: topic.value.axisColor},
      max: (params) => {
        if (params.max < 8) {
          return 10
        }
      },
      splitLine: {
        show: true,
        lineStyle: {
          color: topic.value.splitLineColor,  // ← 横线颜色
          type: 'solid',    // dashed=虚线，solid=实线
          width: 1
        }
      },
      axisLine: {
        show: true,
        lineStyle: {
          color: topic.value.axisColor,
          width: 0,
        }
      },
      type: 'value',
      boundaryGap: [0, 0.1],
    },
    series: [
      {
        name: t('emailReceived'),
        type: 'bar',
        stack: 'total', // 堆叠组标识（必须相同）
        barWidth: '60%',
        barMaxWidth: 30,
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowColor: 'rgba(0,0,0,0.3)',
          }
        },
        data: emailColumnData.receiveData,
        itemStyle: {
          color: topic.value.primary,
        }
      },
      {
        name: t('emailSent'),
        type: 'bar',
        stack: 'total', // 堆叠组标识（必须相同）
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowColor: 'rgba(0,0,0,0.3)'
          }
        },
        data: emailColumnData.sendData,
        itemStyle: {
          color: topic.value.secondary,
        }
      }
    ]
  };

  emailColumn.setOption({ animation: !reducedMotion, textStyle: { color: topic.value.color }, ...option });
}

function createSendGauge() {
  if (sendGauge) {
    sendGauge.dispose()
  }
  sendGauge = echarts.init(sendGaugeRef.value);
  let option = {
    tooltip: {
      textStyle: {
        color: topic.value.color
      },
      backgroundColor: topic.value.background
    },
    series: [{
      name: t('sentToday'),
      type: 'gauge',
      max: daySendTotal >= 1000 ? 10000 : daySendTotal >= 100 ? 1000 : 100,
      // 进度条颜色（新增）
      progress: {
        show: true,
        roundCap: true,
        itemStyle: {
          color: topic.value.primary
        }
      },
      // 指针颜色（新增）
      pointer: {
        itemStyle: {
          color: topic.value.primary
        }
      },
      axisLabel: {
        color: topic.value.gaugeSplitLine,
      },
      // 轴线背景色（新增）
      axisLine: {
        roundCap: true,
        lineStyle: {
          color: [[1, topic.value.containerBackground]]
        }
      },
      splitLine: {
        lineStyle: {
          color: topic.value.gaugeSplitLine, // 大刻度线颜色
        }
      },
      // 刻度颜色（新增）
      axisTick: {
        lineStyle: {
          color: topic.value.axisColor
        }
      },
      // 中心文字颜色（新增）
      detail: {
        valueAnimation: true,
        formatter: '{value}',
        color: topic.value.color // 黑色文字
      },
      data: [{
        value: daySendTotal,
        name: t('total'),
        // 名称标签颜色（新增）
        title: {
          color: topic.value.color  // 灰色标签
        }
      }]
    }],
    color: [topic.value.primary]
  };
  sendGauge.setOption({ animation: !reducedMotion, textStyle: { color: topic.value.color }, ...option });
}


</script>
<style>
.percentage-value {
  display: block;
  margin-top: 10px;
  font-size: 28px;
}

.percentage-label {
  display: block;
  margin-top: 10px;
  font-size: 12px;
}
</style>
<style scoped>
.analysis-loading, .analysis-scroll { height: 100%; background: var(--cm-canvas); }
.analysis-loading { display: grid; place-items: center; width: 100%; }
.analysis { min-height: 100%; min-width: 0; padding: 12px 12px 24px 0; display: grid; grid-auto-rows: min-content; gap: 14px; }
.analysis-page-heading { padding: 8px 12px 2px; }
.analysis-page-heading h1 { font-size: 24px; font-weight: 650; letter-spacing: -.4px; margin: 0; color: var(--cm-text); }
.number { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(210px, 100%), 1fr)); gap: 14px; }
.number-item, .picture-item, .picture-cs-item { background: var(--cm-surface); border: 1px solid var(--cm-divider); border-radius: var(--cm-radius-lg); min-width: 0; overflow: hidden; }
.number-item { padding: 19px; }
.top { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
.top .left { min-width: 0; color: var(--cm-text-muted); display: grid; gap: 7px; font-size: 13px; }
.top :deep(.el-statistic__number) { font-size: 30px; font-weight: 650; color: var(--cm-text); letter-spacing: -.5px; overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
.count-icon { display: grid; place-items: center; width: 41px; height: 41px; border-radius: 11px; background: var(--cm-selected); color: var(--cm-text); }
.delete-ratio { display: flex; flex-wrap: wrap; gap: 12px; padding-top: 11px; font-size: 12px; color: var(--cm-text-muted); }
.delete-ratio span { font-weight: 650; padding-left: 2px; }
.normal { color: var(--el-color-success); }
.deleted { color: var(--el-color-danger); }
.picture, .picture-cs { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(400px, 100%), 1fr)); gap: 14px; }
.title { font-size: 16px; font-weight: 650; color: var(--cm-text); padding: 16px 18px 10px; }
.sender-pie, .increase-line, .email-column, .send-count { width: 100%; height: 305px; }
@media (max-width: 767px) {
  .analysis { padding: 10px; gap: 10px; }
  .analysis-page-heading { padding: 4px; }
  .analysis-page-heading h1 { font-size: 20px; }
  .number { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .number-item { padding: 12px; }
  .count-icon { width: 30px; height: 30px; }
  .count-icon svg { width: 18px; height: 18px; }
  .top :deep(.el-statistic__number) { font-size: 22px; }
  .delete-ratio { gap: 6px; font-size: 11px; }
  .sender-pie, .increase-line, .email-column, .send-count { height: 260px; }
}
</style>
