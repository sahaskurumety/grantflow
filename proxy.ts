import { type NextRequest } from "next/server"
import { updateSession } from "@/lib/supabase/middleware"

export async function proxy(request: NextRequest) {
  return updateSession(request)
}

export const config = {
  matcher: [
    /*
     * Match all paths EXCEPT:
     *   - _next/* (static, image, data, webpack — all internal Next.js paths)
     *   - favicon.ico
     *   - Any file with a static-asset extension
     */
    "/((?!_next/|favicon\\.ico$|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|woff|woff2|ttf|otf|map)$).*)",
  ],
}
