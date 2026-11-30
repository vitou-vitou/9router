import { JETBRAINS_AI_CONFIG } from "../constants/oauth.js";
import { extractEmailFromAccessToken } from "../providerHelpers.js";

// Junie CLI public client. Token exchange is form-encoded, matching
// oauth.account.jetbrains.com/oauth2/token (see scripts/test-grazie-oauth.mjs).
const jetbrainsAi = {
  config: JETBRAINS_AI_CONFIG,
  flowType: "authorization_code_pkce",
  fixedPort: JETBRAINS_AI_CONFIG.fixedPort,
  callbackPath: JETBRAINS_AI_CONFIG.callbackPath,
  buildAuthUrl: (config, redirectUri, state, codeChallenge) => {
    // Junie CLI omits response_type and code_challenge_method, and encodes
    // the scope with %20. Hub compares redirect_uri to the registered list.
    const query = [
      ["client_id", config.clientId],
      ["scope", config.scope],
      ["state", state],
      ["code_challenge", codeChallenge],
      ["redirect_uri", redirectUri],
    ].map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join("&");
    return `${config.authorizeUrl}?${query}`;
  },
  exchangeToken: async (config, code, redirectUri, codeVerifier) => {
    const response = await fetch(config.tokenUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        client_id: config.clientId,
        code,
        redirect_uri: redirectUri,
        code_verifier: codeVerifier,
      }),
    });
    if (!response.ok) {
      const error = await response.text();
      throw new Error(`JetBrains token exchange failed: ${error}`);
    }
    return await response.json();
  },
  mapTokens: (tokens) => {
    const email = extractEmailFromAccessToken(tokens.id_token)
      || extractEmailFromAccessToken(tokens.access_token);
    return {
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      idToken: tokens.id_token,
      expiresIn: tokens.expires_in,
      ...(email ? { email } : {}),
    };
  },
};

export default jetbrainsAi;
