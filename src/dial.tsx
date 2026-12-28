import Svg, { Path } from 'react-native-svg'
import Feather from '@expo/vector-icons/Feather'
import { Text, View } from 'react-native'
import { summarize, choices, type Counts, type Choice } from '../web/lib/verdict'
import { styles as s } from './ui'
export const tones: Record<Choice, string> = {
  Masterpiece: '#c0a0ff',
  'Worth Watching': '#54d9ab',
  'Casual Watch': '#ffc361',
  Skip: '#ff687a',
}
const order = [...choices].reverse()
// Map cumulative vote shares to the upper half of a circle.
function point(fraction: number) {
  const x = 110 - 100 * Math.cos(Math.PI * fraction)
  const y = 110 - 100 * Math.sin(Math.PI * fraction)
  return x + ' ' + y
}
export function Dial({ counts }: { counts: Counts }) {
  const { total, leader } = summarize(counts)
  const color = leader ? tones[leader] : '#ccd0de'
  return (
    <View style={{ alignItems: 'center', gap: 6 }}>
      <View style={{ width: 220, height: 117, maxWidth: '100%' }}>
        <Svg width="100%" height="100%" viewBox="0 0 220 117">
          <Path d="M 10 110 A 100 100 0 0 1 210 110" stroke="#33353f" strokeWidth={13} fill="none" />
          {order.map((choice, index) => {
            const votes = counts[choice] || 0
            if (!votes) return null
            const before = order.slice(0, index).reduce((n, c) => n + (counts[c] || 0), 0)
            return (
              <Path
                key={choice}
                d={'M ' + point(before / total) + ' A 100 100 0 0 1 ' + point((before + votes) / total)}
                stroke={tones[choice]}
                strokeWidth={13}
                fill="none"
              />
            )
          })}
        </Svg>
        <View style={{ position: 'absolute', bottom: 0, left: 18, right: 18, alignItems: 'center', gap: 4 }}>
          <Feather name={total ? 'bar-chart-2' : 'activity'} size={22} color={color} />
          <Text numberOfLines={1} adjustsFontSizeToFit style={[s.label, { fontSize: 17, color }]}>
            {leader || (total ? 'Mixed' : 'No votes yet')}
          </Text>
          <Text style={s.note}>
            {total.toLocaleString()} {total === 1 ? 'vote' : 'votes'}
          </Text>
        </View>
      </View>
      <Text style={s.note}>{total ? 'Choose your verdict' : 'Cast the first vote'}</Text>
    </View>
  )
}
