import { withAuth } from "next-auth/middleware"

export default withAuth({
  pages: {
    signIn: "/auth/signin",
  },
})

// Explicitly export middleware to satisfy Next.js named export requirements
export const middleware = withAuth({
  pages: {
    signIn: "/auth/signin",
  },
})

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|auth/signin).*)",
  ],
}
