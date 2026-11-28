# 0001 - Database-Backed Portfolio with a Next.js Admin

## Status

Accepted - 2026-11-28

## Context

The new portfolio must remain editable after deployment. The previous portfolio already established an admin-managed content model, and the Portfolio Owner explicitly requires MongoDB to be the source of truth for every mutable field rather than local static content files.

The new product will be built as a full-stack Next.js application, use Resend for contact notifications, include Google Analytics and store images and documents outside MongoDB.

## Decision

- MongoDB is the canonical source for all mutable portfolio content.
- Next.js provides both the public frontend and the authenticated backend/admin experience.
- The Admin Panel must support creating, editing, deleting, ordering and publishing portfolio content.
- Contact messages are stored in MongoDB and also sent by email through Resend.
- Components must not contain editable portfolio facts or content.
- Public pages may be cached or statically rendered for performance, but cached output must be refreshed when an Admin changes the underlying database content.

## Consequences

- Every public content surface needs a database-backed read path and a corresponding admin mutation path.
- The data model must distinguish published, draft and archived content where public visibility matters.
- Admin mutations need explicit cache revalidation or equivalent freshness handling.
- Media, authentication and analytics remain separate decisions.
- The existing portfolio is not modified during this rebuild.

## Alternatives Considered

- **Typed local content files:** Rejected because the Portfolio Owner requires database-backed administration.
- **Reuse the previous Express backend unchanged:** Rejected in favour of a single Next.js full-stack application.
- **No caching and a database query on every request:** Allowed only if necessary; it would trade performance for freshness and should not be assumed.
