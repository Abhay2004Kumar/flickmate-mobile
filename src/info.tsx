import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from './api'
import { readResponse } from './http'
import { View, Text } from 'react-native'
import { Button, styles as s } from './ui'
import { useApp, useTask, Card, Field, Link, Page } from './core'

import { helpCategories, privacySections, termsSections } from './content'
import { contactProgress, savedMessage } from './models/contact'

function ContactReceipt({ receipt }: { receipt: string }) {
  const status = useQuery({
    queryKey: ['contact-receipt', receipt],
    queryFn: async ({ signal, client, queryKey }) => {
      const controller = new AbortController()
      const cancel = () => controller.abort()
      const timer = setTimeout(cancel, 8000)
      signal.addEventListener('abort', cancel)
      try {
        const response = await fetch(api + '/api/contact/status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ receipt }),
          signal: controller.signal,
        })
        const result = await readResponse(response)
        const checks = (client.getQueryState(queryKey)?.dataUpdateCount ?? 0) + 1
        return contactProgress(result.status, checks)
      } finally {
        clearTimeout(timer)
        signal.removeEventListener('abort', cancel)
      }
    },
    refetchInterval: ({ state }) => state.status === 'success' && state.data?.poll ? 2500 : false,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
    networkMode: 'always',
    gcTime: 0,
  })
  const message = status.isError ? savedMessage : status.data?.message ?? contactProgress('queued', 0).message
  return (
    <Text accessibilityLiveRegion="polite" style={s.body}>
      {message}
    </Text>
  )
}

export function Info({ name }: { name: string }) {
  const { user, go, notify } = useApp(),
    { send, busy } = useTask()
  const [email, E] = useState(user?.email || ''),
    [who, W] = useState(user?.name || ''),
    [subject, S] = useState(''),
    [message, M] = useState(''),
    [query, Q] = useState(''),
    [active, T] = useState('')
  const [receipt, setReceipt] = useState('')
  const sections: any[] =
    name === 'Help' ? helpCategories : name === 'Privacy' ? privacySections : termsSections
  async function submit() {
    setReceipt('')
    const result = await send('contact', { name: who, email, subject, message })
    if (result?.queued) {
      if (result.receipt) setReceipt(result.receipt)
      else notify(savedMessage)
      M('')
      S('')
    }
  }
  return (
    <Page title={name}>
      {name === 'Contact' ? (
        <Card>
          <Field label="Name" value={who} change={W} />
          <Field label="Email" value={email} change={E} autoCapitalize="none" keyboardType="email-address" />
          <Field label="Subject" value={subject} change={S} />
          <Field label="Message" multi value={message} change={M} />
          <Button label="Send message" icon="send" hot disabled={busy} press={submit} />
          {!!receipt && <ContactReceipt receipt={receipt} />}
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
