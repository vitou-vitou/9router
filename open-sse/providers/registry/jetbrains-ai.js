import { CLAUDE_API_HEADERS } from "../shared.js";

// JetBrains AI — IDE license gateway (api.jetbrains.ai).
// PhpStorm Air bills a personal license on /user/v5/llm with Grazie-Authenticate-JWT.
// The Junie CLI route (/v1 on ingrazzio, Bearer + junie:cli) returns NO_LICENSE
// when the account has IDE AI but no Junie subscription.
// ⚠️ TOS: JetBrains gates this service to IDE use. Proxy use may violate terms.
const BASE = "https://api.jetbrains.ai";
const GRAZIE_HEADERS = {
  "Grazie-Agent": '{"name":"junie:cli","version":"3013.7"}',
  "X-Keep-Path": "true",
  "X-Accept-EAP-License": "false",
  "Accept-Encoding": "identity",
};

export default {
  id: "jetbrains-ai",
  alias: "jbai",
  uiAlias: "jbai",
  category: "oauth",
  authModes: ["oauth", "apikey"],
  hasOAuth: true,
  display: {
    name: "JetBrains AI",
    icon: "code",
    color: "#6B57FF",
    textIcon: "JB",
    website: "https://www.jetbrains.com/ai/",
    notice: {
      signupUrl: "https://www.jetbrains.com/ai/",
    },
  },
  transport: {
    baseUrl: `${BASE}/user/v5/llm/openai/v1/chat/completions`,
    headers: { ...GRAZIE_HEADERS, "X-LLM-Model": "openai" },
    auth: { combined: true, licenseJwt: true, header: "Grazie-Authenticate-JWT", scheme: "raw" },
    // PhpStorm AirJcpGateway: workspace GET /quota/api/quota/get, license POST /user/v5/quota/get.
    usage: {
      url: "https://api.jetbrains.ai/quota/api/quota/get",
      legacyUrl: "https://api.jetbrains.ai/user/v5/quota/get",
      refillUrl: "https://api.jetbrains.ai/quota/api/quota/refill",
      legacyRefillUrl: "https://api.jetbrains.ai/user/v5/quota/metadata/refill",
    },
  },
  // IDE license routes. OpenAI on /user/v5/llm/openai/v1/chat/completions,
  // Claude on /user/v5/llm/anthropic/v1/messages. Auth is the JetBrains JWT.
  transports: [
    {
      format: "openai",
      baseUrl: `${BASE}/user/v5/llm/openai/v1/chat/completions`,
      headers: { ...GRAZIE_HEADERS, "X-LLM-Model": "openai" },
      auth: { combined: true, licenseJwt: true, header: "Grazie-Authenticate-JWT", scheme: "raw", hooks: ["grazieHeaders"] },
    },
    {
      format: "claude",
      baseUrl: `${BASE}/user/v5/llm/anthropic/v1/messages`,
      headers: { ...CLAUDE_API_HEADERS, ...GRAZIE_HEADERS, "X-LLM-Model": "anthropic" },
      auth: { combined: true, licenseJwt: true, header: "Grazie-Authenticate-JWT", scheme: "raw", hooks: ["grazieHeaders"] },
    },
  ],
  oauth: {
    clientId: "junie-cli",
    authorizeUrl: "https://junie.jetbrains.com/cli-auth",
    tokenUrl: "https://oauth.account.jetbrains.com/oauth2/token",
    refreshUrl: "https://oauth.account.jetbrains.com/oauth2/token",
    scope: "offline_access openid jb-authn-service",
    codeChallengeMethod: "S256",
    // Hub allowlist is http://localhost:<port> with no path, ports 62345-62364.
    redirectUri: "http://localhost:62345",
    fixedPort: 62345,
    callbackPath: "/",
    refresh: { encoding: "form" },
  },
  // Grazie profile ids. Newer Air menu names follow the same rule as the ids
  // already here and in PhpStorm's GoogleProfileIDs/OpenAIProfileIDs:
  // vendor prefix, dots written as hyphens (GPT-6.1 Sol → openai-gpt-6-1-sol).
  // The account catalog (profiles/v9) replaces this list when the login can read it.
  // Lite has no static id; it only appears in that live catalog.
  models: [
    // Claude — /user/v5/llm/anthropic/v1/messages
    { id: "claude-fable-5-2", name: "Claude Fable 5.2" },
    { id: "claude-fable-5-1", name: "Claude Fable 5.1" },
    { id: "claude-fable-5", name: "Claude Fable 5" },
    { id: "claude-opus-5-5", name: "Claude Opus 5.5" },
    { id: "claude-opus-5", name: "Claude Opus 5" },
    { id: "claude-opus-4-8", name: "Claude Opus 4.8" },
    { id: "claude-opus-4-7", name: "Claude Opus 4.7" },
    { id: "claude-opus-4-6", name: "Claude Opus 4.6" },
    { id: "claude-sonnet-5-5", name: "Claude Sonnet 5.5" },
    { id: "claude-sonnet-5", name: "Claude Sonnet 5" },
    { id: "claude-sonnet-4-6", name: "Claude Sonnet 4.6" },
    { id: "claude-haiku-5-5", name: "Claude Haiku 5.5" },
    { id: "claude-haiku-4-5", name: "Claude Haiku 4.5" },
    // OpenAI — /user/v5/llm/openai/v1/chat/completions
    { id: "openai-gpt-6-astra", name: "GPT-6 Astra" },
    { id: "openai-gpt-6-1-sol", name: "GPT-6.1 Sol" },
    { id: "openai-gpt-6-sol", name: "GPT-6 Sol" },
    { id: "openai-gpt-5-6-sol", name: "GPT-5.6 Sol" },
    { id: "openai-gpt-6-1-terra", name: "GPT-6.1 Terra" },
    { id: "openai-gpt-5-6-terra", name: "GPT-5.6 Terra" },
    { id: "openai-gpt-6-luna", name: "GPT-6 Luna" },
    { id: "openai-gpt-5-6-luna", name: "GPT-5.6 Luna" },
    { id: "openai-gpt-5-5", name: "GPT-5.5" },
    { id: "openai-gpt-5-4", name: "GPT-5.4" },
    { id: "openai-gpt-5-4-mini", name: "GPT-5.4 Mini" },
    { id: "openai-gpt-5-4-nano", name: "GPT-5.4 Nano" },
    { id: "openai-gpt-5-3-codex", name: "GPT-5.3 Codex" },
    { id: "openai-gpt-5-2", name: "GPT-5.2" },
    // Google — same id shape as google-gemini-3-5-flash in the IDE profile class.
    // Chat still uses the OpenAI or Anthropic transport selected by the client.
    { id: "google-gemini-4-argon", name: "Gemini 4 Argon" },
    { id: "google-gemini-3-8-flash", name: "Gemini 3.8 Flash" },
    { id: "google-gemini-3-7-flash", name: "Gemini 3.7 Flash" },
    // Grok — /v1/chat/completions. Reasoning plus tools needs /v1/responses.
    { id: "grok-4.6", name: "Grok 4.6" },
    { id: "grok-4.5", name: "Grok 4.5" },
    { id: "grok-4.3", name: "Grok 4.3" },
  ],
  features: {
    usage: true,
    usageApikey: true,
  },
};
