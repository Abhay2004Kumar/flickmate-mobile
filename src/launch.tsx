import { useEffect, useRef, useState } from 'react'
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import Svg, { Defs, LinearGradient as SvgGradient, Path, RadialGradient, Stop } from 'react-native-svg'
import { Button, bg, red, styles as s } from './ui'

const useNative = Platform.OS !== 'web'
const MIN_INTRO_MS = 1200
const SOFT_HOME_WAIT_MS = 2600

const statusSteps = ['Connecting to FlickMate', 'Restoring your session', "Curating tonight's picks"]

function BrandRibbon({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 1024 1024">
      <Defs>
        <SvgGradient id="fmSpine" x1=".1" y1="0" x2=".32" y2="1">
          <Stop stopColor="#FF214E" />
          <Stop offset=".58" stopColor="#EE003A" />
          <Stop offset="1" stopColor="#B5004B" />
        </SvgGradient>
        <SvgGradient id="fmTop" x1="0" y1=".25" x2=".95" y2=".1">
          <Stop stopColor="#FF1147" />
          <Stop offset=".55" stopColor="#FF3C42" />
          <Stop offset="1" stopColor="#FF9152" />
        </SvgGradient>
        <SvgGradient id="fmFold" x1=".2" y1=".4" x2=".8" y2=".7">
          <Stop stopColor="#830030" />
          <Stop offset="1" stopColor="#F4124A" />
        </SvgGradient>
        <SvgGradient id="fmWing" x1=".05" y1=".8" x2=".98" y2=".2">
          <Stop stopColor="#FF084A" />
          <Stop offset=".63" stopColor="#FF3647" />
          <Stop offset="1" stopColor="#FF8259" />
        </SvgGradient>
        <RadialGradient id="fmTile" cx=".28" cy=".16" r=".98">
          <Stop stopColor="#312034" />
          <Stop offset=".64" stopColor="#100E1B" />
          <Stop offset="1" stopColor="#070610" />
        </RadialGradient>
      </Defs>
      <Path fill="url(#fmTile)" d="M0 0H1024V1024H0Z" />
      <Path
        fill="url(#fmSpine)"
        d="M205 221Q205 167 261 167H407V736Q407 763 382 778L225 873Q205 885 205 861Z"
      />
      <Path fill="url(#fmFold)" d="M205 346L407 346V464Z" />
      <Path
        fill="url(#fmTop)"
        d="M205 346V221Q205 167 261 167H872Q889 167 878 182L761 330Q748 346 724 346Z"
      />
      <Path
        fill="#ffb39b"
        opacity=".5"
        d="M207 219Q210 167 261 167H870L862 174H264Q221 174 207 219Z"
      />
      <Path fill="url(#fmFold)" d="M205 604L407 512V733Z" />
      <Path
        fill="url(#fmWing)"
        d="M205 602L596 383Q614 373 632 383L774 465Q792 476 773 487L205 811Z"
      />
      <Path
        fill="#ffb1a1"
        opacity=".55"
        d="M205 602L596 383Q614 373 632 383L768 462L629 390Q614 382 597 391L205 607Z"
      />
    </Svg>
  )
}

function BrandSparkle({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 1024 1024">
      <Path
        fill="#FFF1DA"
        d="M757 629C775 695 791 711 856 728Q859 730 856 732C791 749 775 765 757 831Q755 835 753 831C736 765 720 749 655 732Q651 730 655 728C720 711 736 695 753 629Q755 624 757 629Z"
      />
    </Svg>
  )
}

export function LaunchScreen({
  ready,
  homeReady,
  error,
  onRetry,
  onGuest,
  onDone,
}: {
  ready: boolean
  homeReady: boolean
  error: string
  onRetry: () => void
  onGuest: () => void
  onDone: () => void
}) {
  const [reduceMotion, setReduceMotion] = useState(false)
  const [minElapsed, setMinElapsed] = useState(false)
  const [softTimedOut, setSoftTimedOut] = useState(false)
  const [exiting, setExiting] = useState(false)
  const [statusIndex, setStatusIndex] = useState(0)

  const exitOpacity = useRef(new Animated.Value(1)).current
  const exitScale = useRef(new Animated.Value(1)).current
  const logoScale = useRef(new Animated.Value(0.72)).current
  const logoOpacity = useRef(new Animated.Value(0)).current
  const glowPulse = useRef(new Animated.Value(0.55)).current
  const starScale = useRef(new Animated.Value(0)).current
  const starTwist = useRef(new Animated.Value(0)).current
  const wordmarkY = useRef(new Animated.Value(18)).current
  const wordmarkOpacity = useRef(new Animated.Value(0)).current
  const taglineOpacity = useRef(new Animated.Value(0)).current
  const barTranslate = useRef(new Animated.Value(-1)).current

  const startedExit = useRef(false)
  const { width } = useWindowDimensions()
  const badgeSize = Math.min(126, Math.max(96, Math.round(width * 0.28)))
  const trackWidth = 176
  const pillWidth = 76

  useEffect(() => {
    let active = true
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (active) setReduceMotion(enabled)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  // Minimum intro timer so fast local loads still feel polished and deliberate.
  useEffect(() => {
    const timer = setTimeout(() => setMinElapsed(true), reduceMotion ? 450 : MIN_INTRO_MS)
    return () => clearTimeout(timer)
  }, [reduceMotion])

  // Soft cap waiting on the home shelf after session restore so slow servers never trap the user.
  useEffect(() => {
    if (!ready || homeReady) return
    const timer = setTimeout(() => setSoftTimedOut(true), SOFT_HOME_WAIT_MS)
    return () => clearTimeout(timer)
  }, [ready, homeReady])

  // Gentle status progression while initial data arrives.
  useEffect(() => {
    if (error || exiting) return
    if (ready) {
      setStatusIndex(2)
      return
    }
    const timer = setTimeout(() => setStatusIndex(1), 650)
    return () => clearTimeout(timer)
  }, [ready, error, exiting])

  // Main entrance and ambient loops.
  useEffect(() => {
    if (reduceMotion) {
      logoScale.setValue(1)
      logoOpacity.setValue(1)
      starScale.setValue(1)
      wordmarkY.setValue(0)
      wordmarkOpacity.setValue(1)
      taglineOpacity.setValue(1)
      glowPulse.setValue(0.65)
      return
    }

    const entrance = Animated.parallel([
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: useNative,
      }),
      Animated.spring(logoScale, {
        toValue: 1,
        tension: 64,
        friction: 8,
        useNativeDriver: useNative,
      }),
      Animated.sequence([
        Animated.delay(240),
        Animated.spring(starScale, {
          toValue: 1,
          tension: 90,
          friction: 7,
          useNativeDriver: useNative,
        }),
      ]),
      Animated.sequence([
        Animated.delay(220),
        Animated.parallel([
          Animated.timing(wordmarkOpacity, {
            toValue: 1,
            duration: 420,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: useNative,
          }),
          Animated.timing(wordmarkY, {
            toValue: 0,
            duration: 460,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: useNative,
          }),
        ]),
      ]),
      Animated.sequence([
        Animated.delay(460),
        Animated.timing(taglineOpacity, {
          toValue: 1,
          duration: 380,
          easing: Easing.out(Easing.quad),
          useNativeDriver: useNative,
        }),
      ]),
    ])
    entrance.start()

    const glowLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(glowPulse, {
          toValue: 1,
          duration: 1300,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: useNative,
        }),
        Animated.timing(glowPulse, {
          toValue: 0.5,
          duration: 1300,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: useNative,
        }),
      ]),
    )
    glowLoop.start()

    const starLoop = Animated.loop(
      Animated.sequence([
        Animated.delay(520),
        Animated.timing(starTwist, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: useNative,
        }),
        Animated.timing(starTwist, {
          toValue: 0,
          duration: 1100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: useNative,
        }),
      ]),
    )
    starLoop.start()

    const barLoop = Animated.loop(
      Animated.timing(barTranslate, {
        toValue: 1,
        duration: 1150,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: useNative,
      }),
    )
    barLoop.start()

    return () => {
      entrance.stop()
      glowLoop.stop()
      starLoop.stop()
      barLoop.stop()
    }
  }, [reduceMotion, logoOpacity, logoScale, starScale, wordmarkOpacity, wordmarkY, taglineOpacity, glowPulse, starTwist, barTranslate])

  // Smoothly reveal the loaded app once ready.
  useEffect(() => {
    if (error || startedExit.current) return
    if (!minElapsed || !ready || (!homeReady && !softTimedOut)) return
    startedExit.current = true
    setExiting(true)
    const duration = reduceMotion ? 220 : 420
    Animated.parallel([
      Animated.timing(exitOpacity, {
        toValue: 0,
        duration,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: useNative,
      }),
      ...(reduceMotion
        ? []
        : [
            Animated.timing(exitScale, {
              toValue: 1.045,
              duration,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: useNative,
            }),
          ]),
    ]).start(({ finished }) => {
      if (finished) onDone()
      else onDone()
    })
  }, [error, minElapsed, ready, homeReady, softTimedOut, reduceMotion, exitOpacity, exitScale, onDone])

  const starRotate = starTwist.interpolate({ inputRange: [0, 1], outputRange: ['-10deg', '12deg'] })
  const pillOffset = barTranslate.interpolate({
    inputRange: [-1, 1],
    outputRange: [-pillWidth, trackWidth],
  })

  return (
    <Animated.View
      pointerEvents={exiting ? 'none' : 'auto'}
      accessibilityViewIsModal
      style={[
        StyleSheet.absoluteFill,
        styles.overlay,
        { opacity: exitOpacity, transform: [{ scale: exitScale }] },
      ]}
    >
      <LinearGradient
        colors={['#1f1024', '#0e0b16', bg]}
        locations={[0, 0.48, 1]}
        start={{ x: 0.25, y: 0 }}
        end={{ x: 0.75, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Ambient cinema glow behind emblem */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.glowWrap,
          {
            opacity: glowPulse,
            transform: [
              { translateY: -40 },
              { scale: glowPulse.interpolate({ inputRange: [0.5, 1], outputRange: [0.92, 1.08] }) },
            ],
          },
        ]}
      >
        <LinearGradient
          colors={['#ff254655', '#b5004b28', 'transparent']}
          style={styles.glow}
          start={{ x: 0.5, y: 0.1 }}
          end={{ x: 0.5, y: 1 }}
        />
      </Animated.View>

      <View style={styles.content}>
        <Animated.View
          style={[
            styles.badgeShadow,
            {
              width: badgeSize,
              height: badgeSize,
              borderRadius: Math.round(badgeSize * 0.26),
              opacity: logoOpacity,
              transform: [{ scale: logoScale }],
            },
          ]}
        >
          <View
            style={[
              styles.badge,
              {
                width: badgeSize,
                height: badgeSize,
                borderRadius: Math.round(badgeSize * 0.26),
              },
            ]}
          >
            <BrandRibbon size={badgeSize} />
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                { transform: [{ scale: starScale }, { rotate: starRotate }] },
              ]}
            >
              <BrandSparkle size={badgeSize} />
            </Animated.View>
          </View>
        </Animated.View>

        <Animated.View
          style={{
            marginTop: 26,
            opacity: wordmarkOpacity,
            transform: [{ translateY: wordmarkY }],
          }}
        >
          <Text style={styles.wordmark}>
            Flick<Text style={{ color: red }}>Mate</Text>
          </Text>
        </Animated.View>

        <Animated.Text style={[styles.tagline, { opacity: taglineOpacity }]}>
          MOVIES · SERIES · ANIME
        </Animated.Text>

        {error ? (
          <View style={styles.errorBox}>
            <Text style={[s.body, { textAlign: 'center' }]}>{error}</Text>
            <View style={[s.row, { flexWrap: 'wrap', justifyContent: 'center' }]}>
              <Button hot label="Retry" icon="refresh-cw" press={onRetry} />
              <Button label="Continue as guest" press={onGuest} />
            </View>
          </View>
        ) : (
          <Animated.View style={[styles.loaderWrap, { opacity: taglineOpacity }]}>
            <View style={[styles.track, { width: trackWidth }]}>
              <Animated.View
                style={{
                  width: pillWidth,
                  height: '100%',
                  transform: [{ translateX: reduceMotion ? 50 : pillOffset }],
                }}
              >
                <LinearGradient
                  colors={['#ff254620', red, '#ff8259', '#ff254620']}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={{ flex: 1, borderRadius: 999 }}
                />
              </Animated.View>
            </View>
            <Text style={styles.status}>{statusSteps[statusIndex]}</Text>
          </Animated.View>
        )}
      </View>
    </Animated.View>
  )
}

function useShimmerPulse() {
  const pulse = useRef(new Animated.Value(0.45)).current
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.9,
          duration: 850,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: useNative,
        }),
        Animated.timing(pulse, {
          toValue: 0.45,
          duration: 850,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: useNative,
        }),
      ]),
    )
    loop.start()
    return () => loop.stop()
  }, [pulse])
  return pulse
}

export function ShelfSkeleton() {
  const { width } = useWindowDimensions()
  const cardWidth = Math.min(168, Math.round(width * 0.36))
  const pulse = useShimmerPulse()
  return (
    <Animated.View style={{ flexDirection: 'row', gap: 14, opacity: pulse }}>
      {[0, 1, 2, 3].map((i) => (
        <View key={i} style={{ width: cardWidth, gap: 9 }}>
          <View style={styles.posterBone} />
          <View style={[styles.lineBone, { width: '78%', height: 12 }]} />
          <View style={[styles.lineBone, { width: '48%', height: 10 }]} />
        </View>
      ))}
    </Animated.View>
  )
}

export function HomeSkeleton() {
  const pulse = useShimmerPulse()
  return (
    <View>
      <View style={styles.heroBone}>
        <LinearGradient
          colors={['#201526', '#15141f', bg]}
          locations={[0, 0.65, 1]}
          style={StyleSheet.absoluteFill}
        />
        <Animated.View style={{ gap: 12, padding: 20, paddingTop: 180, opacity: pulse }}>
          <View style={[styles.lineBone, { width: 120, height: 10, backgroundColor: '#5c2231' }]} />
          <View style={[styles.lineBone, { width: '72%', height: 28, borderRadius: 8 }]} />
          <View style={[styles.lineBone, { width: '45%', height: 13 }]} />
          <View style={[styles.lineBone, { width: '92%', height: 12 }]} />
          <View style={[styles.lineBone, { width: '80%', height: 12 }]} />
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
            <View style={[styles.buttonBone, { width: 132 }]} />
            <View style={[styles.buttonBone, { width: 112 }]} />
          </View>
        </Animated.View>
      </View>
      <View style={[s.content, { gap: 22 }]}>
        <Animated.View style={[styles.lineBone, { width: 180, height: 20, opacity: pulse }]} />
        <ShelfSkeleton />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  overlay: {
    backgroundColor: bg,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 50,
  },
  glowWrap: {
    position: 'absolute',
    width: 340,
    height: 340,
    borderRadius: 170,
    overflow: 'hidden',
    transform: [{ translateY: -40 }],
  },
  glow: {
    flex: 1,
    borderRadius: 170,
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  badgeShadow: {
    shadowColor: red,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.35,
    shadowRadius: 28,
    elevation: 18,
  },
  badge: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#ffffff1e',
    backgroundColor: '#100E1B',
  },
  wordmark: {
    fontSize: 40,
    fontWeight: '900',
    letterSpacing: -1.8,
    color: '#ffffff',
  },
  tagline: {
    marginTop: 8,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 3.4,
    color: '#a8a8ba',
  },
  loaderWrap: {
    marginTop: 34,
    alignItems: 'center',
    gap: 12,
  },
  track: {
    height: 3,
    borderRadius: 999,
    backgroundColor: '#ffffff18',
    overflow: 'hidden',
  },
  status: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.3,
    color: '#9596a8',
  },
  errorBox: {
    marginTop: 28,
    alignItems: 'center',
    gap: 14,
    maxWidth: 320,
  },
  heroBone: {
    minHeight: 360,
    justifyContent: 'flex-end',
    backgroundColor: '#14131d',
  },
  posterBone: {
    width: '100%',
    aspectRatio: 2 / 3,
    borderRadius: 12,
    backgroundColor: '#1f202b',
  },
  lineBone: {
    borderRadius: 6,
    backgroundColor: '#232430',
  },
  buttonBone: {
    height: 44,
    borderRadius: 12,
    backgroundColor: '#252633',
  },
})
