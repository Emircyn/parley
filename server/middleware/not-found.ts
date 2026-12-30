/**
 * The app is a SPA with two pages. Any other address still gets the app shell, which shows the
 * "Page not found" screen, but with a real 404 status so crawlers don't index it as a page.
 */
export default defineEventHandler((event) => {
  // Nuxt renders its error page through an internal request; a 404 here would replace the real error status.
  if (getRequestHeader(event, 'x-nuxt-error')) return

  const { pathname } = getRequestURL(event)
  if (pathname === '/' || pathname.startsWith('/api/') || /^\/chat\/[^/]+\/?$/.test(pathname)) return
  setResponseStatus(event, 404)
})
