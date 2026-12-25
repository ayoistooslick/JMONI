import createRelay from "./relay.js";

// Cloudflare Worker entrypoint. Secrets come from Worker environment variables:
// JMONI_APP_SECRET, TEXTBEE_API_KEY, TEXTBEE_DEVICE_ID,
// PAYSTACK_SECRET_KEY or FLUTTERWAVE_SECRET_KEY (account name verification).
export default {
  async fetch(request, env) {
    return createRelay(env).fetch(request);
  }
};
