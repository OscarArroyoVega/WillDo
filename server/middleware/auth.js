// JWT verification middleware.
// Reads "Authorization: Bearer <token>", checks the token against the
// Supabase project's public signing keys (JWKS), and attaches the user.

const jwt = require("jsonwebtoken");
const jwksClient = require("jwks-rsa");
const { supabaseForUser } = require("../supabase");

const supabaseUrl = process.env.SUPABASE_URL.replace(/\/+$/, "");

const keys = jwksClient({
  jwksUri: `${supabaseUrl}/auth/v1/.well-known/jwks.json`,
  cache: true,
  cacheMaxAge: 10 * 60 * 1000,
});

function getSigningKey(header, callback) {
  keys.getSigningKey(header.kid, (err, key) => {
    if (err) return callback(err);
    callback(null, key.getPublicKey());
  });
}

function unauthorized(res) {
  res.status(401).json({ error: "unauthorized", message: "Invalid or expired token." });
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) return unauthorized(res);

  // New Supabase projects sign with ES256. Older ones use RS256.
  jwt.verify(token, getSigningKey, { algorithms: ["RS256", "ES256"] }, (err, decoded) => {
    if (err || !decoded || !decoded.sub) return unauthorized(res);

    req.user = { id: decoded.sub };
    // A Supabase client that acts as this user for the rest of the request.
    req.supabase = supabaseForUser(token);
    next();
  });
}

module.exports = requireAuth;
