import { useState } from 'react'
import { View, Text } from 'react-native'
import { Button, Chips, styles as s } from './ui'
import { useApp, useData, useTask, Card, Field, Link, Page, Load } from './core'

import { helpCategories, privacySections, termsSections } from './content'
import * as WebBrowser from 'expo-web-browser'
export function Info({ name }: { name: string }) {
  const { user, go, notify } = useApp(),
    { send, busy } = useTask()
  const [email, E] = useState(user?.email || ''),
    [who, W] = useState(user?.name || ''),
    [amount, A] = useState('100'),
    [subject, S] = useState(''),
    [message, M] = useState(''),
    [query, Q] = useState(''),
    [active, T] = useState('')
  const support = name === 'Support us',
    config = useData(support ? 'payments/config' : null)
  const sections: any[] =
    name === 'Help' ? helpCategories : name === 'Privacy' ? privacySections : termsSections
  async function submit() {
    if (!support) {
      if (
        await send('contact', { name: who, email, subject, message }, 'POST', 'Message sent to FlickMate.')
      ) {
        M('')
        S('')
      }
      return
    }
    const checkout = await send('payments/checkout', {
      amount: Number(amount) * 100,
      donorEmail: email,
      donorName: who,
    })
    if (checkout?.url && checkout.url.startsWith('https://checkout.stripe.com/'))
      try {
        await WebBrowser.openBrowserAsync(checkout.url)
      } catch {
        notify('Could not open Stripe Checkout.')
      }
  }
  return (
    <Page title={name}>
      {support || name === 'Contact' ? (
        <Card>
          {support && (
            <>
              <Text style={s.section}>Support FlickMate</Text>
              <Text style={s.body}>
                Help cover hosting and keep the community running. Choose a one-time contribution.
              </Text>
              <Chips options={['50', '100', '250', '500', '1000']} selected={[amount]} pick={A} />
              <Field label="Amount in ₹" keyboardType="number-pad" value={amount} change={A} />
              {config.data?.test && <Text style={s.eyebrow}>STRIPE TEST MODE</Text>}
              {config.data && !config.data.enabled && (
                <Text style={s.body}>Donations are currently unavailable.</Text>
              )}
            </>
          )}
          <Field label="Name" value={who} change={W} />
          <Field label="Email" value={email} change={E} autoCapitalize="none" keyboardType="email-address" />
          {!support && (
            <>
              <Field label="Subject" value={subject} change={S} />
              <Field label="Message" multi value={message} change={M} />
            </>
          )}
          <Button
            label={support ? 'Donate' : 'Send message'}
            icon={support ? 'heart' : 'send'}
            hot
            disabled={busy || (support && !config.data?.enabled)}
            press={submit}
          />
          {support && config.error && <Load q={config} />}
        </Card>
      ) : (
        <>
          {name === 'Help' && <Field label="Search help articles" value={query} change={Q} />}
          {sections
            .filter((c) => JSON.stringify(c).toLowerCase().includes(query.toLowerCase()))
            .map((c) => (
              <Card key={c.id}>
                <Link
                  label={c.title + (active === c.id ? '  −' : '  +')}
                  press={() => T(active === c.id ? '' : c.id)}
                />
                {(active === c.id || !!query) &&
                  (c.articles || c.content).map((a: any, i: number) => (
                    <View key={i}>
                      {(a.subtitle || a.title) && <Text style={s.label}>{a.subtitle || a.title}</Text>}
                      <Text style={s.body}>{typeof a === 'string' ? a : a.text || a.content}</Text>
                    </View>
                  ))}
              </Card>
            ))}
        </>
      )}
      {name !== 'Contact' && <Button label="Contact us" press={() => go('Contact')} />}
    </Page>
  )
}
