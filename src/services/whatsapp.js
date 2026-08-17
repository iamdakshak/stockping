const fetch = require('node-fetch')
const config = require('../config')

async function sendCallMeBot(message) {
  const { phone, apiKey } = config.whatsapp.callmebot
  if (!phone || !apiKey) {
    throw new Error(
      'CallMeBot not configured. Set CALLMEBOT_PHONE and CALLMEBOT_API_KEY in .env',
    )
  }
  const encoded = encodeURIComponent(message)
  const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(phone)}&text=${encoded}&apikey=${encodeURIComponent(apiKey)}`
  const res = await fetch(url)
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`CallMeBot API error: ${res.status} - ${text}`)
  }
  return { success: true, provider: 'callmebot' }
}

async function sendTwilio(message) {
  const { accountSid, authToken, from, to } = config.whatsapp.twilio
  if (!accountSid || !authToken || !from || !to) {
    throw new Error('Twilio not configured. Set TWILIO_* variables in .env')
  }
  const url = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(accountSid)}/Messages.json`
  const params = new URLSearchParams({ From: from, To: to, Body: message })
  const credentials = Buffer.from(`${accountSid}:${authToken}`).toString(
    'base64',
  )
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Twilio API error: ${res.status} - ${text}`)
  }
  return { success: true, provider: 'twilio' }
}

async function sendWhatsApp(message) {
  console.log(`[WhatsApp] Sending: ${message.substring(0, 80)}...`)
  const provider = config.whatsapp.provider
  if (provider === 'twilio') {
    return sendTwilio(message)
  }
  return sendCallMeBot(message)
}

module.exports = { sendWhatsApp }
