import "server-only"
import { isSecureAdminCheck } from "../security-auth"

export function isAdminUser(user: any): boolean {
  if (!user) return false
  const adminEmails = process.env.ADMIN_EMAILS || ""
  return isSecureAdminCheck(user, adminEmails)
}
