/**
 * The cookie that holds a candidate's session key for the hiring test.
 * The page's scripts cannot read it, and no other site is sent it.
 *
 * Over HTTPS (every deployment; not `next dev`) it has the `__Host-`
 * name: a browser takes that name only from this very host, over HTTPS,
 * for the whole host and with no Domain, so the page never holds two
 * cookies of the name. Without HTTPS a browser would refuse that name, so
 * there it has the plain one, for the test's route only.
 */

/** Longer than any test the CMS allows; the cookie is useless once the test ends. */
export const SESSION_SECONDS = 12 * 60 * 60;

export function sessionCookie(secure: boolean) {
  return {
    name: secure ? "__Host-ps_test_session" : "ps_test_session",
    httpOnly: true,
    secure,
    sameSite: "strict",
    path: secure ? "/" : "/api/hiring-test",
    maxAge: SESSION_SECONDS,
  } as const;
}
