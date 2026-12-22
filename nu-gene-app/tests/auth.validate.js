/* Unit checks for server-side builder auth (api/_auth.js, PRD B1). */
process.env.BUILDER_PASSWORD = "test-password-123";
process.env.BUILDER_SESSION_SECRET = "test-session-secret";

const { checkPassword, issueToken, verifyToken, authOk } = await import("../api/_auth.js");

let failures = 0;
function check(cond, label) {
  if (cond) console.log("PASS:", label);
  else { failures++; console.log("FAIL:", label); }
}

check(checkPassword("test-password-123") === true, "correct password accepted");
check(checkPassword("wrong") === false, "wrong password rejected");
check(checkPassword("") === false, "empty password rejected");
check(checkPassword(undefined) === false, "undefined password rejected");
check(checkPassword("test-password-1234") === false, "longer password rejected");

const token = issueToken();
check(typeof token === "string" && token.split(".").length === 2, "token issued with payload.signature");
check(verifyToken(token) === true, "issued token verifies");

const [payload, sig] = token.split(".");
const tamperedPayload = Buffer.from(
  JSON.stringify({ sub: "builder", iat: Date.now(), exp: Date.now() + 999999999 })
).toString("base64url");
check(verifyToken(`${tamperedPayload}.${sig}`) === false, "tampered payload rejected");
check(verifyToken(`${payload}.tampered`) === false, "tampered signature rejected");
check(verifyToken("") === false, "empty token rejected");
check(verifyToken("garbage") === false, "garbage token rejected");
check(verifyToken(null) === false, "null token rejected");
check(verifyToken("builder-session") === false, "old static placeholder token rejected");

check(
  authOk({ headers: { authorization: `Bearer ${token}` } }) === true,
  "authOk accepts valid bearer token"
);
check(
  authOk({ headers: { authorization: "Bearer builder-session" } }) === false,
  "authOk rejects old static token"
);
check(authOk({ headers: {} }) === false, "authOk rejects missing header");
check(authOk({ headers: { authorization: token } }) === false, "authOk requires Bearer scheme");

console.log(failures === 0 ? "\nALL AUTH CHECKS PASSED" : `\n${failures} AUTH CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
