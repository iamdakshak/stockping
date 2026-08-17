require('dotenv').config()

module.exports = {
  port: parseInt(process.env.PORT) || 3000,
  priceCheckInterval: (parseInt(process.env.PRICE_CHECK_INTERVAL) || 30) * 1000,
  whatsapp: {
    provider: process.env.WHATSAPP_PROVIDER || 'callmebot',
    callmebot: {
      phone: process.env.CALLMEBOT_PHONE,
      apiKey: process.env.CALLMEBOT_API_KEY,
    },
    twilio: {
      accountSid: process.env.TWILIO_ACCOUNT_SID,
      authToken: process.env.TWILIO_AUTH_TOKEN,
      from: process.env.TWILIO_WHATSAPP_FROM,
      to: process.env.TWILIO_WHATSAPP_TO,
    },
  },
}
