// The same semantic surfaces as theme.css; distinguish series by hue as well as value.
export function getAdminChartTheme(dark) {
  return dark ? {
    color: '#E4E8E0', background: '#262B26', borderColor: '#262B26',
    axisColor: '#B0B9AC', scaleLineColor: '#465248', crossColor: '#A9B4A5',
    splitLineColor: '#465248', gaugeSplitLine: '#B0B9AC', containerBackground: '#465248',
    primary: '#A2B7A2', secondary: '#C8A480',
    areaStart: 'rgba(162,183,162,.36)', areaEnd: 'rgba(162,183,162,.04)',
    palette: ['#A2B7A2', '#C8A480', '#93A9BC', '#D0BC79', '#B6A0B9', '#C9948C']
  } : {
    color: '#25282C', background: '#FFFFFF', borderColor: '#FFFFFF',
    axisColor: '#626860', scaleLineColor: '#D8DAD2', crossColor: '#748277',
    splitLineColor: '#E7E5E0', gaugeSplitLine: '#626860', containerBackground: '#E1E7DF',
    primary: '#587763', secondary: '#B18159',
    areaStart: 'rgba(88,119,99,.27)', areaEnd: 'rgba(88,119,99,.03)',
    palette: ['#587763', '#B18159', '#66869F', '#A28B46', '#937D9B', '#BA7771']
  }
}
