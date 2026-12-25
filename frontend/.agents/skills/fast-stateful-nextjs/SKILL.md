---
name: fast-stateful-nextjs
description: Frontend architecture and rules for this Next.js (App Router) project: folder structure, hooks, TanStack Query options and keys, forms (React Hook Form + Zod), auth, loading, empty and error handling, HTTP client, naming, and strict TypeScript. Use when creating, extending, or reviewing any page, component, hook, query, mutation, form, or client state.
---

# Fast Stateful Next.js (Frontend)

Main guide for this project. The backend is already built and out of scope:
this project is the **frontend and state management layer** that consumes it.
Every feature must follow these rules.

## Goals

1. Fast first paint and fast navigation.
2. Maintainable: predictable folders, small components, logic in hooks.
3. State lives in one correct place, never duplicated.
4. Minimal client JavaScript.

## Stack

> All choices below are confirmed. Do not install a library that is not listed
> here; ask first if a new one seems needed.

| Concern | Choice |
|---|---|
| Framework | Next.js (App Router), TypeScript (strict, no `any`) |
| Server-state (queries + mutations) | TanStack Query |
| Styling | Tailwind CSS |
| UI components | shadcn/ui (including `Alert`, `Skeleton`, `Button`) |
| Toasts | Sonner (shadcn `Sonner` component) |
| Dev tooling | TanStack Query Devtools (development only) |
| Client UI state | Local state first; Zustand only for cross-component UI state |
| URL state | nuqs (typed search params) |
| Forms | React Hook Form (7.x stable; not TanStack Form, not the 8.x alpha/beta) |
| Validation / schemas | Zod, connected with `@hookform/resolvers` |
| HTTP client | Native `fetch` wrapped in `lib/api/client.ts` (no extra library) |
| Testing | Vitest + React Testing Library + MSW (unit/hook/component); Playwright (end to end) |

Versions: always check the current stable version with `npm view <package>
version` before installing, and pin to the stable line (no alpha/beta).

## Type safety rules (mandatory)

**Be as strictly typed as possible. Never use dynamic typing.**

- **Banned:** `any` (explicit or implicit), `as any`, `<any>`, `Function`,
  `Object`, `{}` as a "anything" type, `@ts-ignore`, and `@ts-nocheck`.
  `@ts-expect-error` is allowed only with a comment explaining why, and never
  to silence a real type problem.
- `tsconfig.json` must have `"strict": true` plus `noImplicitAny`,
  `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, and
  `noImplicitReturns`. Do not loosen them to make code compile.
- Lint must enforce it: `@typescript-eslint/no-explicit-any`,
  `no-unsafe-assignment`, `no-unsafe-member-access`, `no-unsafe-call`,
  `no-unsafe-return` set to `error`.
- **Unknown data uses `unknown`, then narrow.** Narrow with type guards, `in`
  checks, discriminated unions, or schema validation. Never cast to silence it.
- **Avoid type assertions (`as`).** Allowed only when the type is provably
  correct and cannot be expressed otherwise; prefer `satisfies`, generics, or
  narrowing. Never use double assertions (`as unknown as T`).
- **No non-null assertions (`!`).** Handle `null`/`undefined` explicitly.
- Type every function: explicit parameter types and explicit return types on
  exported functions and hooks.
- Model state with **discriminated unions** (e.g. `{ status: 'idle' } | { status: 'error'; error: ApiError }`),
  not loose optional fields and booleans.
- Use `readonly`, `as const`, and literal unions instead of `string` / `number`
  where the values are known. Prefer `Record<Union, T>` over `{ [key: string]: T }`.
- Use generics with constraints (`<T extends Foo>`) instead of widening to a
  general type.
- Props, hook arguments, hook return values, query keys, API request and
  response shapes, and form values are all fully typed. No untyped props
  objects, no `React.FC<any>`, no `Record<string, any>`.
- **Backend contract types live in `types/`.** Every API function in `lib/api`
  returns a concrete type. Responses are validated or type-guarded at the API
  boundary, so the rest of the app only sees trusted types.
- Type TanStack Query fully: pass explicit generics or let them infer from a
  typed `queryFn`; type the error (`ApiError`), mutation variables, and
  `onMutate` context. Query key factories use `as const`.
- Catch clauses use `unknown` (`useUnknownInCatchVariables`), narrowed before use.
- Import shared types with `import type`.
- No `enum`; use `as const` objects or string literal unions.

## Hooks rule (mandatory)

**Use hooks as much as possible. All hooks live in the `hooks/` folder.**

- Components render; hooks hold logic. A component should contain JSX and
  almost nothing else. Move state, effects, derived values, event handlers with
  logic, data fetching, and mutations into hooks.
- Every TanStack Query `useQuery` / `useMutation` / `useInfiniteQuery` call is
  wrapped in a custom hook. Components never call TanStack Query directly.
- Never define a hook inline inside a component file or a route folder. Create
  it in `hooks/`, then import it.
- One hook per file, file named after the hook (`useOrders.ts`). Export it as a
  named export.
- Group hooks by feature inside `hooks/` (see layout). Hooks used by several
  features go in `hooks/shared/`.
- Hooks stay small and composable. If a hook grows past one responsibility,
  split it and compose.
- Hooks return a stable, documented shape (typed). Do not leak raw query
  objects when a narrower shape is clearer.

## Project layout

```
src/
  app/                    routes, layouts, loading.tsx, error.tsx (thin: compose only)
  components/
    ui/                   generic presentational pieces (button, modal, input)
    <feature>/            feature components (presentational, hook-driven)
  hooks/
    shared/               cross-feature hooks (useDebounce, useMediaQuery, ...)
    <feature>/            e.g. orders/useOrders.ts, orders/useUpdateOrder.ts
  lib/
    api/
      client.ts           the single HTTP client (request wrapper, error normalization, 401 refresh)
      <feature>.ts        typed API functions calling the existing backend
    schemas/              Zod schemas (form + validation), types via z.infer
    env.ts                typed, validated environment variables
    query/
      client.ts           QueryClient factory, defaults, global error handlers
      keys.ts             query key factories
      <feature>.queries.ts     queryOptions() / infiniteQueryOptions() per feature
      <feature>.mutations.ts   mutationOptions() per feature
  types/                  shared TypeScript types (mirror the backend contracts)
  utils/                  pure helper functions (no React)
```

Rules:
- `app/` files stay thin: fetch/prefetch, compose components, nothing else.
- `components/` never import from `lib/api` or `lib/query` directly; they go
  through hooks.
- Dependency direction: `components` -> `hooks` -> `lib/query` -> `lib/api`.
  Never skip a layer or import upward.
- `lib/api` and `lib/query` have no React hooks (they hold plain functions and
  option objects).
- `utils/` is pure and framework-free.
- Co-locate a component's styles and tests with it.

## Naming conventions (mandatory, strict)

**Follow the conventional naming for folders, files, functions, hooks and
components strictly. No exceptions, no personal style, no mixing.** When
touching existing code that breaks these rules, follow the rules in anything you
add or rename, and flag the old names rather than copying them.

Consistent names let the agent (and people) find everything by guessing.

**Page routes are always lowercase.** Every folder under `app/` that becomes a
URL segment is lowercase `kebab-case`: no capital letters, no `camelCase`, no
`PascalCase`, no underscores, no spaces, no special characters. Route groups
and private folders are lowercase `kebab-case` as well. A capital letter in a
route folder makes URLs case-sensitive and inconsistent across servers, so it is
never allowed. URLs users see are lowercase, readable, noun-based and plural for
collections.

The single exception is the parameter name inside a dynamic segment's brackets:
it is a JavaScript identifier, so it is written in `camelCase` starting with a
lowercase letter and named after the entity (for example the order ID
parameter), never `PascalCase`. The folder around it follows the normal lowercase
route rule, and the value that appears in the URL is lowercase wherever the
backend's identifier allows it.

| Thing | Convention | Example |
|---|---|---|
| Route folders (`app/`) | lowercase `kebab-case` only, never capitals | `app/orders/`, `app/order-items/` |
| Folders | `kebab-case`, feature name singular or plural as the domain says it | `orders/`, `order-items/` |
| Component files | `kebab-case.tsx`; component is `PascalCase` named export | `order-card.tsx` -> `OrderCard` |
| Skeleton components | `<Component>Skeleton`, same folder as the component | `OrderCardSkeleton` |
| Empty state components | `<Feature>EmptyState` | `OrderListEmptyState` |
| Hook files | `camelCase`, starts with `use`, one hook per file, named export | `useOrders.ts` -> `useOrders` |
| Query hooks | `use<Thing>` / `use<Things>` | `useOrder`, `useOrders` |
| Mutation hooks | `use<Verb><Thing>` | `useCreateOrder`, `useUpdateOrder` |
| Form hooks | `use<Thing>Form` | `useOrderForm` |
| API functions | `<verb><Thing>` in `lib/api/<feature>.ts` | `getOrder`, `listOrders`, `updateOrder` |
| Query options | `<feature>Queries.<name>` in `<feature>.queries.ts` | `orderQueries.detail(id)` |
| Mutation options | `<feature>Mutations.<name>` in `<feature>.mutations.ts` | `orderMutations.update(id)` |
| Query keys | `<feature>Keys`; mutation keys `<feature>MutationKeys` | `orderKeys.detail(id)` |
| Zod schemas | `<thing>Schema` (camelCase), form schemas `<thing>FormSchema` | `orderFormSchema` |
| Types from schemas | `PascalCase`, `z.infer` | `OrderFormValues` |
| Types | `PascalCase`; no `I` prefix; no `Type` suffix; props `<Component>Props` | `Order`, `OrderCardProps` |
| Branded IDs | `<Thing>Id` | `OrderId` |
| Constants | `SCREAMING_SNAKE_CASE` for true constants; `as const` objects in `PascalCase` or `camelCase` for groups | `STALE_TIME` |
| Booleans | `is`, `has`, `can`, `should` prefix | `isPending`, `canEdit` |
| Event handlers | `handle<Event>` in components, `on<Event>` for props | `handleSubmit`, `onSelect` |
| Env vars | `NEXT_PUBLIC_` only for public values | `NEXT_PUBLIC_APP_ENV` |

- **Next.js special files are always lowercase and exactly as the framework
  names them:** `page`, `layout`, `loading`, `error`, `global-error`,
  `not-found`, `template`, `route`, `default`. Never rename or capitalise them.
- **Components:** `PascalCase` names, `kebab-case` files, named exports, one per
  file. Never name a component with a lowercase first letter, and never use a
  function that returns JSX with a verb name.
- **Hooks:** must start with `use` followed by a capital letter (`useOrders`),
  `camelCase`, one per file in `hooks/`, file name identical to the hook name.
  Anything that starts with `use` must actually be a hook; anything that is not
  a hook must not start with `use`.
- **Functions:** `camelCase`, verb first, describing what they do (`getOrder`,
  `formatPrice`, `toOrderFormValues`). Pure helpers live in `utils/` or
  `lib/`, never inside component files. Name by purpose, not by implementation
  (no `handleStuff`, `doIt`, `data2`, `temp`).
- **Names are descriptive and in full words.** No cryptic abbreviations,
  single-letter names (except conventional loop indexes and generics), or
  numbered suffixes. Use one term per concept across the whole project (do not
  mix order, purchase and transaction for the same thing).
- **Consistent spelling and plurals:** collections plural (`orders`), single
  records singular (`order`), matching the route, hook, key and API names.
- One exported component or hook per file. A file's name matches its main export.
- No default exports except where Next.js requires them (`page.tsx`,
  `layout.tsx`, `error.tsx`, `loading.tsx`, `not-found.tsx`).
- No barrel files (`index.ts` re-export) in `hooks/` or `components/`; import
  from the exact file to keep bundles and refactors predictable.
- Imports use the `@/` alias for `src/`; no deep relative paths (`../../..`).

## TanStack Query rules

**Separate three things: API functions, query/mutation options, and hooks.**
Each lives in its own layer and file. The hook file only *calls* the options
and functions; it does not define them.

- **API functions** live in `lib/api/<feature>.ts`: plain typed async functions,
  no React, no query logic.
- **Query and mutation keys** come from constants in `lib/query/keys.ts`
  (e.g. `orderKeys.list(filters)`, `orderKeys.detail(id)`), built with
  `as const`. Never hand-write key arrays or key strings in options, hooks or
  components. See "Key constants" below.
- **Query options** live in `lib/query/<feature>.queries.ts`, built with
  `queryOptions()` / `infiniteQueryOptions()`. Each export is a typed factory
  that sets `queryKey` (from the key factory), `queryFn` (calling an API
  function), `staleTime`, and other static config. Example shape:
  `orderQueries.detail(id)` returns `queryOptions({ queryKey, queryFn, staleTime })`.
- **Mutation options** live in `lib/query/<feature>.mutations.ts`, built with
  `mutationOptions()`. Each sets `mutationKey` and `mutationFn` (calling an API
  function). Static config only.
- **Query hooks** (`hooks/<feature>/useX.ts`) import the query options and call
  `useQuery(orderQueries.detail(id))` (or `useInfiniteQuery`, `useSuspenseQuery`).
  Hooks may add per-use overrides (`enabled`, `select`) and shape the returned
  value. They never define `queryKey` or `queryFn` themselves.
- **Mutation hooks** (`hooks/<feature>/useUpdateX.ts`) import the mutation
  options, spread them into `useMutation({ ...orderMutations.update(), ... })`,
  and add the runtime behavior that needs `useQueryClient()`: optimistic
  updates, cache writes, and invalidation. Hooks own the side effects; options
  own the static definition.
- **One source of truth for reuse.** Server prefetch, `ensureQueryData`,
  `prefetchQuery`, `setQueryData`, and `invalidateQueries` all reuse the same
  query options and keys, so the server and client can never drift.
- Mutations use optimistic updates where the UX benefits (`onMutate` snapshot,
  `onError` rollback, `onSettled` invalidate).
- Invalidate narrowly by key; never invalidate everything.

### Key constants (query and mutation keys)

All keys are constants defined in `lib/query/keys.ts` (one object per feature).
There are two kinds:

- **Static keys** are `as const` constants with no inputs. Use them for a whole
  feature scope, a fixed list, or a mutation key.
- **Dynamic keys** are small typed functions that take inputs (id, filters,
  page) and return an `as const` array. Each dynamic key is built on top of a
  static key so keys are hierarchical.

Shape: each feature has one query keys object and one mutation keys object,
both read-only and typed. In the query keys object, the static entries are the
feature root and the list scope (both without inputs); the dynamic entries are
the filtered list key (takes the filters) and the detail key (takes the ID),
each built by extending a static key. In the mutation keys object, the static
entry is the create key and the dynamic entry is the update key (takes the ID).
Every key is a read-only tuple, starting with the feature root.

Rules:
- Keys are hierarchical, from broad to specific (`all` -> `lists` -> `list(filters)`),
  so you can invalidate a whole scope or exactly one entry.
- Put the feature root (`all`) first in every key, then the scope, then the
  variables. Variables are typed (no `any`, no `unknown[]`) and serializable.
- Use a static key when nothing varies; use a dynamic key only when inputs
  change the data. Do not make a function for a key that never changes.
- Query keys and mutation keys live in separate objects (`xKeys` and
  `xMutationKeys`) and are never mixed.
- Options files, hooks, `setQueryData`, `invalidateQueries`, and prefetch calls
  all import these constants. No inline arrays or string keys anywhere else.
- One key object per feature, named `<feature>Keys` and `<feature>MutationKeys`.
- Never put unstable values (functions, class instances, timestamps) in a key.

### Using TanStack Query correctly (speed rules)

TanStack Query is only fast when configured and used properly. Follow all of these:

- **Set cache defaults once** in `lib/query/client.ts`. The library default
  `staleTime` is 0, which refetches on every mount and window focus and looks
  like constant loading. Set a sensible default `staleTime` (30-60s) and
  `gcTime`, and override per query in the options file: longer for rarely
  changing data, shorter for volatile data. Never scatter magic numbers in hooks.
- **Server state only.** TanStack Query holds backend data and nothing else.
  Do not put modal state, drafts or UI toggles in it, and do not copy its data
  into `useState`, a store, or context.
- **Prefer cache writes over refetches.** When a mutation returns the updated
  entity, write it with `setQueryData` (detail and affected list entries)
  instead of invalidating. Use `invalidateQueries` only when the result cannot
  be computed locally, and always on the narrowest key with `exact` where
  possible. Broad invalidation causes refetch storms.
- **Subscribe narrowly.** Use `select` in the hook to return only the fields or
  derived values a component needs, so it re-renders only when those change.
  Keep `select` functions stable (defined outside the component or memoized).
- **No waterfalls.** Run independent queries in parallel (`useQueries` or
  separate hooks, prefetched together). Use `enabled` only for true
  dependencies, and prefetch the dependent data as early as possible.
- **Big data needs structure.** Paginate or use `useInfiniteQuery`, and virtualise
  long lists. Caching a huge payload does not make it fast.
- **Prefetch intent.** Prefetch on hover/focus of links and on the server for
  first-paint routes (`prefetchQuery` + `HydrationBoundary`) using the shared
  query options.
- **Optimistic updates only where safe.** Use them for frequent, low-risk,
  easily reversible actions (toggle, like, reorder, rename). Do NOT use them
  for payments, destructive actions or anything that must be confirmed first;
  show a pending state instead. Always snapshot in `onMutate`, roll back in
  `onError`, and resync in `onSettled`.
- **Control background refetching.** Disable `refetchOnWindowFocus` /
  `refetchOnReconnect` per query where fresh data is not important; use
  `refetchInterval` only for data that truly needs polling, and pause it when
  the tab is hidden.
- **Structural sharing stays on** (default), and query data stays serializable.
- **Deduplicate by key.** If two components need the same data they must call
  the same hook (same options and key), never fetch separately.
- **Measure before tuning.** Check the TanStack Query devtools (dev only) for
  excess refetches, over-broad invalidations and cache misses before adding
  complexity.
- Prefetch on the server in Server Components and hydrate
  (`HydrationBoundary`) for routes where first paint matters.
- Set a global `QueryClient` once in a client provider; do not create clients
  per component.
- Always handle `isPending`, `isError`, and empty states in the UI.

## Auth rules (frontend)

The backend already handles authentication. The frontend must make auth fast,
flicker-free and safe. Follow the same layering as everything else
(`lib/api/auth.ts`, `lib/query/auth.queries.ts`, `auth.mutations.ts`,
`authKeys`, hooks in `hooks/auth/`).

- **Gate routes at the edge, with no network call.** Use Next.js
  middleware/proxy to verify the session cookie locally (signature/expiry only)
  and redirect unauthenticated users before any page renders. Never call the
  API on every navigation just to check a session.
- **Cookie-based auth only, never `localStorage`.** The session is a cookie
  set by the backend: `httpOnly`, `Secure`, with a `SameSite` setting. The
  browser sends it automatically (requests use credentials), and the proxy and
  Server Components read it on the server. Never store a token, session value
  or user secret in `localStorage`, `sessionStorage`, IndexedDB, the query
  cache, a store, or any other client-readable place. Never read, write or copy
  the token from client code, and never build an `Authorization` header by hand
  from stored values. Non-sensitive display preferences (theme, language) may use
  a normal cookie or local storage, but never anything that proves identity.
- **Read the session on the server and hydrate.** Fetch the current user once
  in the root layout (Server Component), prefetch it into TanStack Query with
  the shared query options, and hydrate. The user is in the cache on first
  paint: no "loading user" skeleton, no flash of logged-out UI.
- **One hook for the user.** Expose `useCurrentUser()` (and
  `usePermission()` / `useRole()`) from `hooks/auth/`. All components read auth
  state through these hooks. Give the user query a long `staleTime`.
- **No auth waterfalls.** Do not wait for the user before starting page data
  fetches; run them in parallel. Page data that does not depend on the user
  must not be blocked by auth.
- **Never check auth in a client `useEffect`.** That causes a flash of
  protected content or a spinner. Use the edge gate and the server-hydrated user.
- **Permission checks read cached state.** `usePermission()` derives from the
  cached user (via `select`). Never refetch to decide whether to show a UI
  element. Client checks are UX only: the backend remains the authority.
- **Silent refresh, once.** On a 401, the API layer refreshes the session a
  single time and retries; concurrent failed requests wait on one shared
  refresh promise (never one refresh per request). If refresh fails, clear
  state and redirect to login.
- **Login and logout are state updates, not reloads.**
  - Login mutation: write the user with `setQueryData(authKeys.me, user)`,
    then `router.replace` to the destination. Prefetch the destination's data
    on submit for an instant landing.
  - Logout mutation: call the backend, then `queryClient.clear()` so no data
    leaks to the next user, then redirect. No `window.location.reload()`.
- **Invalidate on role change.** When roles or permissions change, invalidate
  `authKeys.me` narrowly.
- **Loading state follows the loading rules.** Login button shows an inline
  spinner and is disabled while `isPending`; auth-dependent areas use
  skeletons, never a full-page loader.
- **Auth errors are typed.** Model auth failures as a typed `AuthError`
  discriminated union (e.g. invalid credentials, expired session, forbidden)
  and handle each case explicitly. Never show raw backend errors, tokens or
  stack traces.
- **Security basics.** Never log tokens, credentials or full user PII. Open
  redirects are forbidden: validate any `redirectTo`/`next` param against an
  allow-list of internal paths. Never put tokens or user data in URLs.

### Proxy and private routes (fast route protection)

The proxy (the Next.js request-interception file, named `proxy` in current
versions and `middleware` in older ones) is the fast first gate. It decides in
microseconds, with no network call, so protected pages feel instant. It is a
speed and experience gate, never the real security.

**Route structure**
- Split the app into exactly two route groups, named **`(public)`** and
  **`(private)`** (lowercase, in parentheses so they do not appear in the URL):
  `(public)` holds login, sign-up, password reset and public info pages;
  `(private)` holds everything that needs a signed-in user. Every page lives in
  one of the two groups, and each group has its own layout. Do not invent other
  names for these groups, and do not put a page outside them.
- The private group layout owns the app shell and the server-side current-user
  prefetch and hydration. The public group layout stays light and does not read
  cookies, so public pages can stay static and fast.
- **One typed route config** (`lib/auth/routes.ts`) lists public paths,
  "signed-out only" paths (login, sign-up) and private prefixes. The proxy, the
  navigation components and the tests all read this single config. **Default
  deny:** any path not listed as public is private.
- Names follow the naming rules: lowercase kebab-case, no capitals.

**What the proxy does (and only this)**
- Read the session cookie, decide, and redirect or continue. Nothing else.
- Unauthenticated user on a private path: one redirect to the login page, with
  the original destination in a validated `redirectTo` value (internal paths
  only, allow-listed, encoded; see the open-redirect rule).
- Authenticated user on a signed-out-only path (login, sign-up): one redirect to
  the default landing page.
- Everything else continues untouched. No redirect chains, no loops; always
  exclude the login page and the refresh path from the protected check.
- **Keep it tiny:** no API calls, no database, no user fetch, no heavy libraries,
  no logging of cookies or tokens. It must stay within a few milliseconds.
- **Match only what is needed.** Use the matcher to skip static assets, images,
  fonts, the framework's internal paths, the favicon and any route that never
  needs a decision, so the proxy does not run for every asset request.
- **How it checks the session:** with a cookie-based session from another
  backend, the proxy can usually only check that the cookie exists and (if the
  value is readable, for example a signed token with an expiry claim) that it is
  not expired. It verifies a token signature locally only if the backend
  publishes a public key; the secret or any private key never lives in the
  frontend, and never in a public environment variable. If it cannot verify,
  treat presence as "probably signed in" and let the server layer and the
  backend decide.
- **Expired access, valid refresh:** do not bounce the user to login from the
  proxy; let the request through and let the API layer do the single silent
  refresh. Redirect to login only when the session is clearly gone.

**What the private layer does (the authoritative check)**
- The private layout fetches the current user on the server once per request
  (request-level cached, shared with the hydrated query), through the shared
  query options. If the backend answers 401, redirect to login; this is the
  authoritative check for page rendering.
- Do not block the whole page on it: render the shell and use Suspense and
  skeletons for the rest, and run page data fetches in parallel with the user
  fetch.
- **Role and permission access:** coarse rules go in the proxy only if the role
  is readable from the cookie claims; otherwise enforce them in the private
  layout or segment layout from the cached user. A user without access gets the
  same not-found page as a missing record (do not reveal existence).
- **The backend still authorizes every request.** The proxy and layouts only
  decide what to show; they never replace backend authorization. Private data is
  never rendered unless the server layer confirmed the session.

**Caching and speed**
- Private pages are rendered dynamically and their data is not cached publicly:
  no static generation or shared caching for authenticated content, and no CDN
  caching of private responses (use private, no-store cache headers). Public
  pages may be static.
- Reading cookies makes a route dynamic, so read them only in the private group
  and the proxy, never in public layouts.
- Prefetch private routes only for signed-in users, and do not prefetch private
  links from public pages (it only produces wasted redirects).
- The login page is static, light and fast; after login, write the user into the
  cache, prefetch the destination, and replace the route (no reload).

**Logout and session end**
- On logout and on a failed refresh: clear the query cache, replace the route to
  login, and make sure private pages are not shown from the browser back/forward
  cache afterwards.
- When several tabs are open, propagate logout to the other tabs (a broadcast
  message or storage event) so each clears its cache and redirects.
- Cookie-based sessions need the CSRF protection the backend requires (same-site
  cookies plus any token header it expects); confirm the exact mechanism with the
  backend owner and send it only through the HTTP client.

**Tests**
- Keep the proxy decision a pure function (route config plus cookie state in,
  decision out) so it is unit tested for every case: public, private,
  signed-out-only, expired, malformed cookie, and loop prevention.
- End-to-end tests cover the redirects, the preserved destination, logout in the
  back button, and role-denied access.

## HTTP client rules (`lib/api/client.ts`)

There is exactly one HTTP client. Every API function in `lib/api/<feature>.ts`
goes through it. No component, hook, or option file calls `fetch` or `axios`
directly.

- **Single typed entry point.** One generic `request` function (plus thin
  helpers) taking `{ method, path, query?, body?, schema, signal? }` and
  returning `Promise<z.infer<typeof schema>>`. The response is parsed with the
  Zod schema at this boundary, so callers only ever see trusted types. No
  `any`; the raw body is `unknown` until parsed.
- **Config from the typed env.** The base URL comes from `lib/env.ts`. Never
  hardcode hosts, and never build URLs by string concatenation of user input
  (encode path segments and serialize query params with a helper that sorts
  keys so the same inputs give the same URL and cache key).
- **Credentials and headers.** Send cookies (`credentials: 'include'`), JSON
  `Accept`/`Content-Type`, and any CSRF header the backend requires (confirm
  with the backend owner). Never attach tokens manually from client code.
- **Cancellation and timeout.** Accept an `AbortSignal` and pass TanStack Query's
  `signal` from every `queryFn`. Combine it with a default timeout
  (`AbortSignal.timeout`). Aborted requests are not errors to show (see error
  rules).
- **Error normalization lives here.** Network failure, timeout, abort, invalid
  JSON, schema parse failure and non-2xx all become a typed `ApiError` (see
  Error handling rules). Read error bodies defensively as `unknown` and narrow
  them. Keep `requestId` when the backend returns one.
- **Special responses.** Handle 204/empty bodies and non-JSON responses
  explicitly (typed). File upload/download use dedicated typed helpers.
- **401 handling: refresh once.** On a 401 (except from login/refresh endpoints)
  run one shared refresh promise, retry the original request once, and if it
  fails clear state and redirect to login. Never loop, never refresh per request.
- **No retry logic in the client.** TanStack Query owns retries (queries) and
  mutations do not auto-retry. The only retry here is the single post-refresh one.
- **Server and client usage.** Server Components that prefetch must forward the
  incoming request cookies to the backend (via `cookies()`), through a server
  variant of the same client with identical function signatures. API functions
  take the client context implicitly, so the same `lib/api` functions work on
  both sides. Use `cache: 'no-store'` for authenticated data; opt into Next
  caching only for public data and with explicit tags.
- **Never log** request or response bodies, tokens, cookies or full URLs with
  personal data. Log only method, path template, status and `requestId` in dev.
- **One mock point for tests.** Because everything goes through the client,
  tests mock at the network boundary, not by mocking individual hooks.

## DEV environment and TanStack Query Devtools

- **Typed app environment.** Define the environment once in a validated env
  module (`lib/env.ts`): `NEXT_PUBLIC_APP_ENV` is a literal union
  (`'development' | 'qa' | 'uat' | 'production'`) and `NEXT_PUBLIC_API_BASE_URL`
  is required. Components and hooks never read `process.env` directly; they
  import the typed module. Fail fast at startup if a variable is missing.
- **DEV points at the dev backend only.** Local and dev builds use the dev/QA
  API. Never point a development build at production. Keep `.env.example`
  committed with placeholders, `.env.local` git-ignored, and never commit real
  values. Secrets never go in `NEXT_PUBLIC_*` variables.
- **Enable TanStack Query Devtools in DEV, and only in DEV.**
  - Install `@tanstack/react-query-devtools` as a dev-facing dependency and
    mount `<ReactQueryDevtools />` inside the single `QueryClientProvider`
    (`app/providers.tsx`).
  - Render it only when `env.APP_ENV === 'development'`, and load it with a
    lazy/dynamic import so it is never included in a production bundle.
  - Config: `initialIsOpen={false}`, a fixed corner `buttonPosition`, and do not
    let it cover app UI by default.
  - Use it to check: excess refetches, wrong `staleTime`, over-broad
    invalidation, duplicate keys, cache misses, and mutation lifecycles.
- **Dev-only helpers stay out of prod.** Verbose logging goes through a small
  `logger` util that is a no-op in production. Keep React Strict Mode on. Never
  log tokens, credentials or full personal data, even in dev.
- **Dev data is synthetic.** Fixtures, seeds and examples use fake data, never
  real customer, order, cost or margin data.

## Forms and validation rules (mandatory)

**Use React Hook Form + Zod + `@hookform/resolvers`. Do not use TanStack Form,
Formik, or hand-rolled form state.** One form library keeps every form
consistent. Pin the stable 7.x line of React Hook Form; do not adopt the 8.x
alpha/beta. Check current versions with `npm view <package> version` before
installing.

### Schema is the single source of truth

- Every form has a Zod schema in `lib/schemas/<feature>.ts` (shared with any
  other validation of the same data). Types come from the schema:
  `type OrderFormValues = z.infer<typeof orderFormSchema>`. Never write the
  form type by hand beside the schema.
- Connect it with `zodResolver(schema)` from `@hookform/resolvers/zod`. Pass the
  type to `useForm<OrderFormValues>`. No `any`, no untyped `register` names.
- Use `z.input` / `z.output` when the schema transforms values (e.g. string
  to number or date), and type `useForm` and the submit handler accordingly.
- Schemas do not replace backend validation: the backend stays the authority
  for security and data integrity. This project is frontend-focused, so the
  frontend validates as much as it can: Zod catches every problem it can
  detect early and gives instant, specific feedback, so the user rarely sees a
  server rejection.

### Zod error messages (mandatory)

**Put the error message inside the Zod schema, for every rule, as much as
possible.** The schema is the only place validation copy is written.

- Every validation rule carries its own message: required, minimum and maximum
  length, format (email, phone, URL, postal code), number range, allowed
  values, date rules, matching fields, file type and size. Never rely on Zod's
  default English messages; they are technical and inconsistent.
- Be specific, not generic: each rule gets its own message that says what is
  wrong and what to do ("Enter an email address like name@example.com", "Use at
  least 8 characters"), instead of a single "Invalid value". Messages are short,
  plain, friendly, and never blame the user.
- Required fields have a specific required message (and the type-mismatch
  message for empty input), so an empty field never shows "Expected string,
  received undefined".
- Cross-field rules (password match, end date after start date, at least one
  option chosen) are written as schema-level refinements with a message and the
  field path they belong to, so the error appears under the right input.
- Reuse messages through one shared messages file (`lib/schemas/messages.ts`) for
  common wording (required, invalid email, too short, too long), so the same
  rule says the same thing in every form. Feature-specific rules keep their
  message in the feature schema.
- If the product needs translations, messages come from the same shared file or
  a message key there, still defined at the schema, never in components.
- Components and hooks never write validation text, never use inline `if`
  validation, and never build error strings. They only display the message the
  schema produced.
- Server-side field errors (after submit) are the exception: they are mapped
  onto fields through the error mapper, because they come from the backend, but
  anything the frontend could have caught must be in the schema first.
- Test the messages: for each schema, assert that each invalid case produces its
  specific message.
- Backend responses can also be parsed with Zod at the `lib/api` boundary. Reuse
  schemas where the shapes match, but keep request-form schemas and response
  schemas separate.

### Form hooks (hooks rule applies)

- Each form's logic lives in a hook in `hooks/<feature>/useXForm.ts`. It owns
  `useForm`, the resolver, default values, the submit handler, and the wiring to
  the mutation hook. The component only renders fields.
- The form hook returns a typed shape: the `form` object, an `onSubmit`
  handler, and the loading/error state the UI needs.
- Submit handlers call the mutation hook's `mutateAsync` inside `handleSubmit`,
  so RHF tracks `isSubmitting` and validation runs first. Never call the API
  directly from the component or the form hook.
- Always provide complete `defaultValues` (never `undefined` for controlled
  inputs). Edit forms load data through a query hook and call `reset(values)`
  when it arrives, behind a skeleton.
- Use `useWatch` / `watch` for narrow subscriptions and `formState` selectively
  so the form does not re-render on every keystroke.

### UI components

- Build fields with the shadcn form components (`Form`, `FormField`,
  `FormItem`, `FormLabel`, `FormControl`, `FormMessage`) or the shadcn `Field`
  primitives, bound to RHF through `Controller`/`FormField` for controlled
  inputs. Use `register` for plain native inputs.
- Create reusable typed field components (text, select, checkbox, textarea,
  date) in `components/forms/` so label, input, hint and error text are
  identical everywhere.
- Every field has a visible label, `aria-invalid`, and `aria-describedby` linked
  to its error text (this is wired by the shadcn form components).

### Error handling with forms (ties into Error handling rules)

- **Client validation errors** come from Zod through the resolver and show as
  error text under the field. Mode: `onSubmit` first, then `reValidateMode:
  'onChange'` so errors clear as the user fixes them. Use `mode: 'onBlur'` for
  long forms where it helps.
- **Server field errors:** on a failed submit, map `ApiError.fieldErrors` to the
  form with `setError(name, { type: 'server', message })`. Use the typed field
  names from the schema (no string casts). Unknown field names fall back to a
  root error.
- **Form-level errors:** use `setError('root.server', { message })` (or
  `root.serverError`) and display it in a shadcn `Alert` above the form. This
  covers 4xx/5xx and anything not tied to a field.
- **Focus:** keep `shouldFocusError: true` so the first invalid field gets
  focus; after setting server errors, call `setFocus` on the first errored field.
- **Server errors clear on edit.** Clear a field's server error when the user
  changes that field, and clear `root.server` on the next submit.
- **Submit button:** disabled and spinner while `isSubmitting` (or the mutation
  `isPending`), enabled again on failure. It does not show the error message;
  the error appears once: field errors under the input, other errors in the
  form Alert. No Sonner toast for a failed form submit. Never leave it stuck.
  Prevent double submit.
- **Success:** a Sonner toast for non-navigating forms; navigate or close the
  dialog for create/edit flows, then update the TanStack cache
  (`setQueryData` / narrow invalidate). No page reload.
- **Do not use `resetField`/`reset` after a failed submit** (it wipes what the
  user typed). Reset only on success when the form stays on screen.
- **Unsaved changes:** warn on leaving a dirty form (`formState.isDirty`) when
  losing data would hurt.

### Do not

- Do not use Next.js Server Actions for form submit: the backend already
  exists, so forms submit through mutation hooks that call `lib/api`.
- Do not duplicate form values in `useState` or a store; RHF owns form state.
- Do not validate in `onChange` handlers by hand, or parse form data with
  untyped `FormData` casts.
- Do not show raw backend error text; all copy goes through the error mapper
  and the schema messages.

### Should we use TanStack Form?

No, not for this project. Keep React Hook Form as the single form library:
it is stable, the shadcn form components are built around it, `@hookform/resolvers`
gives first-class Zod support, and it has the largest ecosystem of examples. TanStack Form
has excellent type inference, but it is newer with a smaller ecosystem and an
API that is still moving, and mixing two form libraries would hurt consistency.
Revisit only if React Hook Form proves unable to meet a concrete typing need.

## Error handling rules (mandatory)

Every failure is classified once, mapped to a safe user message, and shown in
the right channel. Never show raw backend text, stack traces, tokens or IDs.

### 1. Normalize errors once (in `lib/api`)

All thrown errors are an `ApiError`, a discriminated union tagged by a `kind`
field, with all fields read-only. Define one variant for each of: network
failure, timeout, validation (status 400 or 422, carrying a per-field list of
messages and a list of form-level messages), unauthenticated (401), forbidden
(403), not found (404), conflict (409), rate limited (429, with an optional
retry-after in seconds), server error (5xx, with an optional request ID), and
unknown. The network, timeout, rate limited and server variants are flagged
retryable.

- The shape is illustrative: match the real backend responses. Keep it
  fully typed, no `any`; narrow `unknown` caught values at the API boundary.
- The fetch wrapper converts every failure (network, timeout, abort, bad JSON,
  non-2xx) into an `ApiError`. Components and hooks only ever see `ApiError`.
- An aborted request (cancelled by navigation/unmount) is not an error to the
  user: never show it.
- Keep `requestId` (if the backend returns one) for support, never other internals.

### 2. One message mapper

- `utils/errors.ts` exports `getErrorMessage(error: ApiError): string` (and
  `getErrorTitle`), an exhaustive `switch` on `kind` (the compiler errors if a
  new kind is added and not handled). All user-facing error copy lives here.
- Messages are short, plain, actionable, and say what the user can do next
  ("Check your connection and try again", "You don't have access to this").
  Never blame the user, never show status codes or technical terms.
- Backend `message` text is never rendered directly. Only field-level
  validation messages the backend explicitly intends for users may be shown,
  and still through the mapper.

### 3. Pick the right channel

| Situation | Channel | Component |
|---|---|---|
| A form field is invalid (422/validation) | **Error text** under the field | Field error text |
| A form-level failure (not tied to a field) | **Alert** above the form | shadcn `Alert` (destructive) |
| A data section failed to load (query error) | **Alert** in place of the section, with Retry | shadcn `Alert` + Retry button |
| A small inline value failed (price, count) | **Error text** inline | Small muted/destructive text |
| A mutation from a button failed with a **field-level** error (validation) | **Error text under the input + red input only** (no button error state, no Alert, no toast) | Field error text |
| A mutation from a button failed with a **non-field** error (network, 5xx, conflict, forbidden) | **One** channel: an Alert above the form for form submits, or a Sonner toast for button actions with no form. The button just becomes enabled again. | Alert or Sonner |
| Background or non-blocking action finished or failed (like, save draft, delete row) | **Sonner toast** | Sonner |
| A whole route failed or crashed | **Route error boundary** | `error.tsx` |
| Page/resource does not exist | **Not found page** | `not-found.tsx` |
| Session expired or unauthenticated | **Redirect to login** (auth layer) | No toast spam |
| Offline | Persistent banner | `Alert` |

Rule of thumb: errors tied to something on screen appear next to it (error
text/alert); transient feedback goes to a toast; unrecoverable ones go to a
boundary. Never rely on a toast alone for an error the user must act on.

**One error, one channel (no duplicates).** Each error is shown in exactly one
place. Never repeat the same error in the button, an Alert and a Sonner toast.
- A field validation error lives only under its input (red input + message).
  It is not repeated in an Alert, a toast, or the button.
- A form-level or non-field error lives only in the form's Alert. No toast, and
  the button does not restate it.
- A button-only action (no form) failure lives only in a Sonner toast.
- The button never carries error copy. It only shows the pending state and
  returns to normal (enabled) so the user can retry; it may show a small error
  icon, but the message is in the one channel above.
- A short summary line like "Please fix the highlighted fields" is allowed only
  when the form is long and the invalid fields may be off-screen; it must not
  repeat each field's message.

### 4. Error text (field and inline)

- **The error message always sits directly under the input** it belongs to
  (never above it, beside it, or only in a toast), in `text-destructive`, with
  an icon or prefix so it is not communicated by color alone.
- **The input itself shows the error state.** When a field has an error
  (client or server), the input must turn red: destructive border and focus
  ring (`border-destructive`, `focus-visible:ring-destructive`, or
  `aria-invalid:border-destructive` with `aria-invalid:ring-destructive/20`).
  Drive this from `aria-invalid`, not from ad-hoc classes, so the style is
  defined once in the shared input component in `components/ui/` and every
  input type (text, textarea, select, checkbox, radio, date, combobox, OTP)
  gets it automatically.
- **The label can also reflect the error** (`text-destructive`) and an error
  icon may appear inside the input's end slot. This is optional but must be
  consistent across all fields.
- The red state and the message appear together and clear together: when the
  error is fixed or the server error is cleared, the border returns to normal.
- Color is never the only indicator: the message text, the icon and
  `aria-invalid` carry the meaning for users who cannot see the red.
- Keep contrast accessible (red border and text meet contrast against the
  background in light and dark themes, using the theme's destructive token).
- Link it to the input: `aria-invalid="true"` on the input and
  `aria-describedby` pointing at the error element's `id`.
- Map `fieldErrors[name]` from the `ApiError` onto the matching field. Show the
  first message per field; unmapped field errors fall back to a form-level Alert.
- Client-side validation errors appear on blur and on submit; once a field is
  invalid, re-validate on change so the error clears immediately.
- On submit with errors, move focus to the first invalid field.
- Keep the layout stable: reserve space or animate in so the form does not jump.

### 5. Button error state

- A button that triggers a mutation reads `isPending` and `isError` from its
  mutation hook.
- While `isPending`: disabled, inline spinner, same width, no double submit.
- On `isError`: the button is enabled again so the user can retry and returns
  to its normal label (or "Try again" for retryable non-field failures). It does
  **not** display the error message and is not the error channel: the message
  appears once, in the single channel chosen in "One error, one channel"
  (field text under the input, the form Alert, or a toast). Never leave a
  button stuck disabled, and never repeat the message on the button.
- The error state resets on the next click (`mutation.reset()`), on input change,
  or after a timeout. It does not persist forever.
- Destructive or irreversible actions show the error in an Alert or dialog,
  not only a button state.

### 6. Alert (persistent, in-page)

- Use the shadcn `Alert` for errors that stay visible until fixed or dismissed:
  failed section loads, form-level errors, offline state, permission problems.
- Variant `destructive` for errors. Include a title, a one-line message from the
  mapper, and an action when one exists (Retry, Sign in, Contact support).
- `role="alert"` for errors that appear after an action; keep it in the DOM
  near the content it describes.
- A failed query alert replaces only that section, not the page. Use
  `refetch()` for Retry, and keep any stale data visible beneath it when
  `data` exists (show the alert as a banner instead of replacing content).

### 7. Sonner (toast)

- Mount one `<Toaster />` in the root provider. Call toasts only from hooks or
  the global handlers, never scattered across components.
- Use for transient feedback: mutation success ("Saved"), non-critical
  failures, and background actions. Keep text to one short line.
- Error toasts use `toast.error(message, { id })` with a stable `id` so
  repeated failures replace instead of stacking. Add a Retry action when the
  failure is retryable.
- Do not toast on every query error. Query failures show an Alert or error
  text in place. A global toast for queries is opt-in only (see TanStack
  integration).
- Do not use a toast for field validation errors or for failed form submits
  (those use field text and the form Alert), and never as the only notice for
  an error that needs action. Never show the same error in a toast and
  another channel.
- Success toasts are brief and optional; do not toast on trivial actions.
- Toasts must be accessible: Sonner's live region stays enabled; do not put
  essential actions only inside a toast that auto-dismisses.

### 8. Error boundaries

- `app/error.tsx` and a `error.tsx` per important segment: show a friendly
  message, a Retry button calling `reset()`, and a way home. Never render
  `error.message` or the stack. Log it through the `logger`/reporting util.
- `app/global-error.tsx` for root layout failures. `not-found.tsx` for 404s.
- Wrap independent widgets in their own boundary so one failing widget does
  not take down the page (`useQueryErrorResetBoundary` + boundary for
  Suspense queries, so Retry refetches).

### 9. TanStack Query integration

- **Global handlers** in `lib/query/client.ts`: a `QueryCache` and
  `MutationCache` `onError` that (a) hands `unauthenticated` to the auth layer,
  (b) ignores aborted requests, and (c) shows a Sonner toast only when the query
  or mutation opts in through typed `meta` (e.g. `meta: { errorToast: true }`,
  `meta: { successMessage: '...' }`). Type `meta` via the `Register`
  interface so it is not `Record<string, unknown>`.
- **Retries.** Queries: retry at most 2 times, only for `retryable` errors
  (network, timeout, 5xx, 429 respecting `retryAfterSeconds`), with exponential
  backoff; never retry 4xx. Mutations: no automatic retry by default (retrying a
  non-idempotent write can duplicate it).
- **Typed error.** Register `ApiError` as the default error type
  (`Register['defaultError']`) so `error` is typed everywhere. Never use
  `unknown`/`any` for it in hooks.
- **Hooks expose errors.** Feature hooks return a typed `error`, `isError`,
  `refetch`/`retry` and `reset`, not raw query objects. Components never parse
  errors; they pass `error` to the mapper.
- **Suspense/boundary errors.** Use `throwOnError` only for errors that should
  hit a boundary (e.g. `kind === 'server'` on page-critical data); keep
  recoverable errors as local state.
- **Rollbacks.** An optimistic mutation that fails must roll back the cache
  (`onError`) and tell the user it was undone ("Couldn't save. Changes
  reverted.").
- **Stale data plus error.** A failed refetch keeps showing the last good data
  with a small Alert/indicator; only first-load failures replace content.

### 10. Always the trio

Every data-driven UI has all three: **loading** (skeleton), **error** (alert or
error text with Retry), and **empty** (empty state). Build and test all three.

### 11. Security and quality

- Never display or log: stack traces, tokens, cookies, raw response bodies, SQL
  or server paths, or full personal data. Show a `requestId` only as a support
  reference.
- Errors are logged once at the boundary (the global handler or the
  `error.tsx`), not at every layer, to avoid noise.
- Tests cover the error paths: field errors mapped, button error and retry,
  alert Retry refetches, toast shown once, rollback after failed optimistic update.

## Empty state rules (mandatory)

Empty is a real, designed state, distinct from loading and error.

- **Decide emptiness only after a successful load.** Show an empty state only
  when the query succeeded and has no items (`isSuccess` and
  `data.length === 0`). Never while `isPending` (skeleton) or `isError`
  (error), and not while a refetch is replacing previous data.
- **Two kinds, different copy and actions.**
  - *First-use / nothing yet:* explain what belongs here and give the primary
    action ("Create your first order").
  - *No results for the current filters/search:* say so, show the active
    filters, and offer "Clear filters". Never show the first-use message here.
  - Also support *no access* (permission) and *unavailable* where relevant.
- **Shared component.** Use one `EmptyState` in `components/ui/` (use shadcn's
  `Empty` component if available) with props for icon, title, description and
  an optional action. Each list feature composes it into its own
  `<Feature>EmptyState` with its own copy.
- **Copy** is short, friendly, and from the feature, not generic ("No data").
- **Layout.** The empty state occupies the same area as the list/table so the
  page does not jump; headers, filters and toolbars stay visible.
- **Accessible.** Real heading and text, icon decorative (`aria-hidden`),
  action reachable by keyboard.
- Pagination and counts reflect the empty state (no "Page 1 of 0").
- Every list, table, grid and search result has a skeleton, an error state
  and an empty state, all tested.

## Loading state rules (mandatory)

**Prefer skeletons. Fall back to a loader/spinner. Avoid page reloads: update state instead.**

- **Skeleton first.** Any content that has a known shape (lists, cards, tables,
  detail pages, forms, charts) shows a skeleton while loading, not a spinner
  or blank space. Use the shadcn `Skeleton` component.
- Skeletons must match the final layout (same dimensions, rows, and spacing) so
  there is no layout shift when data arrives. Build one skeleton component per
  content component, colocated with it (e.g. `OrderListSkeleton`).
- **Spinner/loader only when a skeleton does not fit:** buttons (pending
  submit), small inline actions, background refetch indicators, and
  indeterminate waits. Use one shared `Spinner` component from `components/ui/`;
  do not hand-roll new ones.
- Buttons that trigger a mutation: disable while `isPending`, show an inline
  spinner, keep the label width stable, and prevent double submits.
- **Initial load vs refetch.** Show the skeleton only on first load
  (`isPending` with no data). On refetch, keep the existing data on screen
  (`placeholderData: keepPreviousData` for changing keys, stale data otherwise)
  and show a subtle indicator based on `isFetching`. Never blank the UI to
  refetch.
- **No full-page loaders** or blocking overlays unless the whole app genuinely
  cannot render. Prefer local, per-section loading so the rest of the page
  stays usable.
- Use route-level `loading.tsx` and `<Suspense fallback={<XSkeleton />}>` for
  server-streamed sections, with the same skeleton components.
- Every loading state has its companion error state and empty state. Never leave
  a skeleton or spinner without a failure path.
- Loading state comes from TanStack Query (`isPending`, `isFetching`,
  `isFetchingNextPage`, mutation `isPending`). Never mirror it into
  `useState`. Expose it from the feature hook with a typed shape.
- Respect reduced motion: skeleton pulse and spinners must honor
  `prefers-reduced-motion`.

## No page reloads (mandatory)

**If the page does not need a reload, do not reload it. Manage it with state.**

- Never use `window.location.reload()`, `location.href = ...` for in-app
  navigation, `router.refresh()` as a data-update tool, or `<a href>` for
  internal links. Use `next/link` and `useRouter().push/replace`.
- After a mutation, update the UI through TanStack Query: update the cache
  directly with `setQueryData` for known results, use optimistic updates for
  instant feedback, and `invalidateQueries` on the narrowest key to resync.
- Forms submit through mutation hooks and update state in place. No
  full-page form posts and no redirect just to show new data.
- Pagination, filters, sorting, tabs and search change URL search params and
  query keys, so they swap data in place with no reload and a shareable URL.
- Modals, drawers, inline edit and toasts handle success and error in place;
  navigate only when the user actually moves to a different page.
- A hard reload is allowed only when state truly cannot be recovered (e.g. auth
  context swap, app version change), and must be a deliberate, commented
  exception.

## State placement

| Kind of state | Home |
|---|---|
| Data from the backend | TanStack Query (never copy into other state) |
| Shareable UI state (filters, tabs, pagination) | URL search params |
| Ephemeral UI state (modal open, draft input) | Local state inside a hook |
| Cross-component client UI state | Client UI state lib (slot empty) |
| Derived values | Compute in the hook (`useMemo`), never store |

Rule: do not mirror server data into `useState` or a global store.

## Routing rules (dynamic pages)

**If a page shows one record (one entity by one ID or slug), use one dynamic
route for all records. Never create a separate page file per record or per
near-identical view.**

- **One page per entity type.** A list route and one dynamic detail route per
  entity (for example the orders list and the order detail route), with the
  dynamic folder named after the entity (an order ID segment, not a bare
  generic one) so nested routes never collide.
- **Identity in the path, view state in the query string.** Dynamic segments
  carry what the record is (ID or slug). Filters, sort, page, tabs and search
  stay in search params (see URL state rules), never in dynamic segments.
- **Create and edit reuse, not duplicate.** The create route (a static "new"
  segment) and the edit route (under the dynamic segment) render the same form
  component with different defaults. A static segment wins over the dynamic one.
- **Type and validate route params.** Parse every route param with a Zod schema
  into the branded ID type at the page boundary. An invalid or unknown ID
  renders the not-found page, not an error or a blank screen. Route params are
  provided asynchronously in current Next.js versions; await them in Server
  Components and read them through a hook in Client Components.
- **The param drives the query.** The page reads the ID, prefetches the detail
  with the shared query options on the server, hydrates, and the client
  component reads the same data through the feature hook. A backend "not found"
  response becomes the not-found page; other errors go to the segment error
  boundary.
- **Per-segment boundaries.** Each dynamic segment has its own loading file (the
  same skeleton as the detail component, matching its layout), error boundary
  and not-found page.
- **Related data nests.** Sub-resources of a record live under its dynamic
  segment (the record's items, history, settings), sharing one layout for the
  common header and tabs. Use route groups to share layouts without changing
  URLs.
- **Keep list context when helpful.** When users should stay on the list while
  viewing a record, use an intercepting route with a modal, and keep the full
  page route for direct links and refresh.
- **Static generation is the exception.** Pre-generate params only for small,
  public, rarely changing sets. Authenticated and frequently changing pages are
  rendered dynamically with cached, tagged data.
- **Metadata from the same data.** Generate page titles and metadata for a
  dynamic route from the same shared query options, so the request is deduped
  with the page's own fetch.
- **Links and prefetch.** Use the framework link for every internal link, and
  prefetch the record's query data on hover or focus with the shared options.
- **Never use a sensitive identifier in a URL.** This covers path segments,
  search params and hashes. Route identifiers must be opaque, non-sensitive
  public identifiers (a random UUID or public slug from the backend), never:
  - personal data (email, phone, name, address, national or tax ID, date of birth)
  - financial data (card, bank or account numbers, amounts, margins, costs)
  - secrets (tokens, session or reset codes, API keys, signed links)
  - internal database keys or guessable sequential numbers, when the backend
    offers a safer public identifier
- **Frontend-only limits.** This project cannot change what the backend exposes.
  Use the safest public identifier the backend already provides. If the backend
  only exposes sequential or sensitive identifiers for a page, do not invent a
  workaround in the URL (no encoding or hashing of sensitive values, which is
  not security): record it as a backend gap for the backend owner and flag it in
  the PR.
- **The URL is not access control.** A hidden or hard-to-guess ID is never the
  protection. The backend must authorize every request for every record. The
  frontend never assumes that having a valid ID means the user may see it.
- **Do not reveal existence.** Treat "not found" and "forbidden" for a record
  the same way in the UI (the not-found page) unless the product explicitly
  needs to tell them apart, so IDs cannot be probed.
- **No leakage through the URL.** Sensitive values never go in page titles,
  metadata, analytics, error reports, logs or breadcrumbs. Use a strict referrer
  policy so record URLs are not sent to third parties, and never pass a record
  URL to an external service.
- **One-time and sensitive flows** (password reset, invitations, magic links) do
  not put their token in a dynamic path that gets logged or stored; follow the
  backend's flow, remove the token from the address bar after reading it, and
  never keep it in state longer than needed.
- Use the backend's chosen public ID or slug consistently across routes, links,
  query keys and metadata, with the same format everywhere.
- Page files stay thin (read params, prefetch, compose); all logic is in hooks.

## State and render optimization rules (memoization and callbacks)

**Fix the structure first, memoize last. Memoization is a measured tool, not a
default habit.** Manual memoization adds cost and complexity, so it must earn its
place.

### Order of optimization (follow in this order)

1. **Colocate state** as close as possible to the component that uses it, so a
   change re-renders the smallest part of the tree.
2. **Split components** so frequently changing state sits in a small leaf, not a
   large parent. Pass slow-changing content down as children so it is not
   re-created when the state above changes.
3. **Derive, don't store.** Compute values during render from existing state, and
   never keep derived values in state or sync them with an effect.
4. **Subscribe narrowly** (see below) so a component re-renders only for the data
   it uses.
5. **Reduce the work:** virtualise long lists, lazy-load heavy widgets, paginate.
6. **Only then memoize**, and only where measured (see below).

### React Compiler first

- If the project runs a React version supported by the React Compiler, enable it
  and let it handle memoization automatically. With the compiler on, do not add
  `useMemo`, `useCallback` or `React.memo` by default.
- Keep components and hooks pure (no mutation of props, state or shared values
  during render, no side effects in render, hooks only at the top level) so the
  compiler can optimise them. Fix lint findings from the compiler rules; never
  silence them.
- Manual memoization remains allowed only for cases the compiler cannot decide:
  a measured expensive computation, or a stable identity required by an
  external library.

### When manual memoization is allowed

- **`useMemo`:** only for (a) a measured expensive calculation, or (b) a value
  whose identity must stay stable because it is a dependency of an effect, a
  memoized child, a context value, or a key/option passed to a library. Never for
  cheap work (simple math, string formatting, filtering or mapping a small
  list). A `useMemo` is an optimization only, and code must remain correct if
  the cache is dropped.
- **`useCallback`:** only when the function is passed to a memoized child, is a
  dependency of an effect or another hook, or is returned from a custom hook that
  consumers use in dependency arrays. Never wrap every handler: handlers passed
  to native elements or to non-memoized children gain nothing.
- **`React.memo`:** only for components that are expensive and re-render often
  with the same props (list rows, chart items, large widgets). Its props must be
  stable (primitives or stable references); a memoized component that receives a
  new object, array, function or inline children each render is memoized in
  name only. No custom comparison function unless measured and commented.
- **Every manual `useMemo`, `useCallback` and `React.memo` has a one-line comment
  saying why** (what was measured, or which identity it protects). If the reason
  is gone or unmeasured, remove it.
- Never disable the exhaustive-dependencies lint rule and never leave a
  dependency out on purpose. Fix stale or unstable dependencies by restructuring
  (move values inside the effect, hoist constants, split the hook), not by
  suppressing.

### Keep references stable

- Hoist constants, static arrays, static objects and pure helper functions out of
  components to module scope, so they are created once.
- Do not create inline objects, arrays or functions as props for memoized
  children or as dependencies.
- Query options, key factories and `select` functions are defined at module
  scope or built from stable inputs, so their references do not change per
  render.
- Functions returned from custom hooks that consumers may put in dependency
  arrays must be stable.
- Use functional state updates (updater functions) so callbacks do not depend on
  the current state value, and use a ref for values that must be read in a
  callback without causing re-renders.
- List items use a stable, unique key from the data (the ID), never the array
  index for dynamic lists.

### Narrow subscriptions (the main optimization here)

- **TanStack Query:** use `select` to return only what a component needs, with a
  stable function. Do not spread or return the whole query result from a hook;
  return only the fields the UI uses, so tracked-property re-render optimization
  stays effective. Do not read fields you do not display.
- **Zustand:** always subscribe with a selector that returns a primitive or a
  stable slice (or use shallow comparison for small grouped picks). Never
  subscribe to the whole store. Keep actions in the store separate from
  frequently changing data.
- **URL state (nuqs):** read each search param through its own hook or parser so
  a component re-renders only when the param it uses changes.
- **React Hook Form:** never call the whole-form `watch` at the root. Use the
  field-level `useWatch` in the leaf that needs the value, subscribe to only the
  needed pieces of the form state, and isolate controlled inputs so typing in one
  field does not re-render the form.
- **Context:** only for stable or rarely changing values. Split contexts by how
  often they change, keep provider values stable, and never put fast-changing
  state in context (use a store with selectors instead).

### State handling rules

- Use `useState` for simple independent values and `useReducer` for state with
  several related fields or transitions. Keep state minimal and serializable.
- Use lazy initial state for expensive initial values.
- Do not use an effect to derive state, copy props into state, or fetch data. Use
  render-time derivation and TanStack Query.
- Effects are for synchronizing with external systems only, always with cleanup
  and a complete dependency list.
- For expensive UI updates triggered by typing or filtering, prefer transitions
  or deferred values over manual throttling, and debounce only network or URL
  writes (see URL state rules).
- Refs hold values that must not trigger renders (timers, previous values, DOM
  nodes).

### Measure before and after

- Use the React DevTools Profiler (and the dev-only Query Devtools) to find
  real re-render and refetch problems before optimizing; do not optimize from
  guesses.
- A memoization change in a PR states what was measured and the before and after
  result. No measured benefit means remove it.
- Never trade correctness for speed: no stale closures, no skipped dependencies,
  no memoized values that hide bugs.

## Rendering and performance

- Server Components by default; `"use client"` only on the smallest interactive
  leaf that needs hooks or browser APIs.
- Stream with `<Suspense>` and meaningful fallbacks.
- No fetch waterfalls: parallelise queries, prefetch likely next routes.
- Lazy-load heavy or below-the-fold client widgets (`next/dynamic`).
- Memoize only when measured. Keep context and store selectors narrow to avoid
  re-render storms.
- Use the framework image and font components.
- Run the bundle analyzer before adding dependencies.

## Styling and UI rules (Tailwind CSS + shadcn/ui)

- Style only with Tailwind utility classes. No inline `style`, no ad-hoc CSS
  files; global CSS is limited to Tailwind layers and theme tokens.
- Use theme tokens (CSS variables / Tailwind theme) for colors, radius, spacing
  and fonts. Never hardcode hex values in components.
- Use shadcn/ui components first. Before building a new primitive, check if
  shadcn has one; add it with the shadcn CLI, do not hand-copy.
- shadcn components live in `components/ui/`. Edit them there if the design
  needs it, but keep them generic (no business logic, no data fetching).
- Feature components compose shadcn primitives; they do not restyle them with
  one-off overrides. If a variant is needed repeatedly, add it to the
  component's variants (`cva`) in `components/ui/`.
- Merge conditional classes with the `cn()` helper (in `lib/utils.ts`).
- Mobile-first responsive classes; support dark mode via theme tokens.
- Keep class lists readable: extract repeated patterns into a component, not
  an `@apply` block.

### Client UI state and URL state rules

- **Order of preference:** derive it, then URL, then local state, then a store.
  Derived values are computed, never stored.
- **URL state (nuqs):** anything a user may want to share, bookmark or restore
  with the back button lives in search params: filters, search text, sort, page,
  active tab, selected item. Define each param once in a typed parser (type,
  default, allowed values) in a shared file per feature, and read it only
  through a feature hook (for example the order filters hook). Query keys take
  their inputs from these hooks, so changing a param swaps data in place with no
  reload. Reset page to the first page whenever a filter changes. Debounce text
  input before writing it to the URL. Never put secrets or personal data in the
  URL.
- **Local state:** modal open, draft text, hover and focus, and anything used by
  one component or its children stays in local state inside a hook.
- **Zustand store:** only for UI state that several distant components share and
  that is not server data, not URL-worthy and not form data (for example sidebar
  collapsed, command palette open, multi-step wizard progress). One small store
  per concern in `stores/`, never one global store. Components subscribe with
  narrow selectors, stores hold serializable data only, and every store is fully
  typed. Never copy server data, form values or auth state into a store.
- **Context:** only for stable, rarely changing values (theme, providers).
  Never for frequently changing state.
- Store access goes through hooks in `hooks/`, like everything else.

## Lists, tables and pagination rules

- **Choose by use.** Paged navigation (numbered or next/previous) for tables and
  records people look up, compare or share by link; infinite scroll only for
  feeds and browse-style lists. Follow what the backend supports (offset or
  cursor) as the backend actually works.
- **Page and filters live in the URL** (see URL state rules) and in the query
  key. Use the previous-data placeholder so the old page stays visible while the
  next loads, with a subtle fetching indicator, never a blank table.
- **Prefetch the next page** on idle or hover, using the shared query options.
- **Infinite lists** use the infinite query option with a typed page param and a
  clear "no more results" end state; never fetch unbounded lists.
- **Virtualise** long lists and tables (more than roughly 100 rendered rows) so
  the DOM stays small. Keep row heights predictable and skeleton rows the same
  height as real rows.
- **Search** is debounced, cancels the previous request through the abort
  signal, shows the no-results empty state (with Clear filters), and never
  fires on empty or one-character input unless the backend needs it.
- **Selection and bulk actions** keep selected IDs in local state or a store,
  never in the query cache; bulk mutations show one aggregated result, not one
  toast per item.
- Sorting and filter controls are keyboard accessible and announce result
  count changes to assistive technology.
- Every list has skeleton, error, empty (first-use vs no-results) and the
  pagination state tested.

## Accessibility rules

- Use semantic HTML first (button, link, list, table, heading levels in order);
  add ARIA only where semantics are missing. Links navigate, buttons act.
- Every interactive element is reachable and operable by keyboard with a
  visible focus style; no keyboard traps; logical tab order.
- Every input has a visible label; errors are linked with the described-by
  relationship and the invalid attribute (see error rules); required state is
  conveyed in text, not only with an asterisk or color.
- Dialogs, drawers and menus (use the shadcn primitives) trap and restore focus
  and close on Escape. After a route change or a submit, move focus somewhere
  sensible (page heading or first invalid field).
- Announce dynamic changes with live regions: polite for loading, results count
  and saved messages; assertive only for errors that block progress. Skeletons
  are marked busy for assistive technology.
- Color is never the only signal, and text and controls meet WCAG AA contrast
  in light and dark themes.
- Respect reduced motion for skeleton pulses, spinners and transitions.
- Images have meaningful alternative text, or empty alt text when decorative.
- Touch targets are comfortably large, and layouts work zoomed to 200 percent
  and on small screens.
- Run an automated accessibility check (for example axe) in component and end to
  end tests, and fix every serious or critical finding.

## Performance budget rules

- **Targets (field and lab):** Largest Contentful Paint within 2.5 s, Interaction
  to Next Paint within 200 ms, Cumulative Layout Shift under 0.1, on a mid-range
  phone profile. A regression against these blocks the change.
- **Bundle:** keep first-load JavaScript per route small and justify any
  increase in the change description; run the bundle analyzer before adding any
  dependency and prefer no new dependency over a large one.
- **Client boundary:** every `"use client"` file is justified; keep it at the
  leaf. Heavy widgets (charts, editors, maps) are lazy-loaded.
- **Layout shift:** skeletons match final dimensions; images and embeds have
  reserved sizes; fonts use the framework loader.
- **Network:** no waterfalls, parallel queries, prefetch on intent, sensible
  stale times, no refetch storms (check the dev-only Query Devtools).
- **Rendering:** narrow selectors and `select` subscriptions, virtualised long
  lists, memoise only after measuring.
- Check performance on every feature using the framework build and the browser
  performance tools, not only the dev server.

## Testing rules

- **Tools:** Vitest with React Testing Library for unit,
  hook and component tests, MSW to mock the network, and Playwright for the few
  critical end-to-end flows.
- **Mock at the network boundary** with MSW, never by mocking hooks, query
  options or the HTTP client. Handlers use synthetic data only and are typed from
  the same types as the API layer. Never use real customer, order or cost data.
- **Hooks:** test query and mutation hooks with a fresh test query client per
  test (retries off, zero stale time), covering success, cache writes,
  invalidation, optimistic update and rollback.
- **Forms:** test client validation messages, server field error mapping (under
  the input with the red state), the form-level Alert, the recovering submit
  button, and that no error is shown in two channels.
- **Components:** test that every data component renders skeleton, error with a
  working Retry, empty (both kinds) and data states, and respond to user
  actions the way a user would (roles and labels, not test IDs or internals).
- **Utilities and schemas:** unit test the error mapper (every error kind), key
  factories, and Zod schemas including edge cases.
- **Auth:** test redirects for unauthenticated users, login and logout cache
  behavior, and the single shared refresh on a 401.
- **End to end:** a small set of critical journeys (login, create and edit a
  main record, a failing request) against the dev/QA backend or a mock, never
  production.
- Tests are deterministic: no real timers or network, no shared state between
  tests, no snapshot tests of large markup.
- New hooks, schemas and error paths require tests in the same change.

## Workflow and change rules

- **Ticket first.** Before writing or changing any code, there must be a Jira
  ticket key and an estimate (use the dev-task-intake process). If there is no
  ticket, stop and ask; do not defer it. Put the ticket key in the branch name,
  commits and PR title.
- Work on a branch, never directly on the shared branches; changes reach shared
  environments only through reviewed merges, never by editing anything on a
  server.
- Small, focused changes: one feature or fix per branch and PR. Commit messages
  say what and why.
- A PR description states what changed, how it was verified (tests, accessibility
  and performance checks), screenshots for UI changes (synthetic data only), and
  any contract assumptions or backend gaps found.
- Before asking for review: type check, lint, tests and build all pass, and the
  definition of done is satisfied.
- Never commit secrets, real data, or environment files with real values. If a
  secret is spotted, flag where without echoing it and treat it as leaked.

## Component rules

- Small, single-purpose, typed props. Prefer composition over config props.
- No data fetching or business logic inside components: use hooks.
- Shared presentational pieces go in `components/ui/` (shadcn lives here).
- Accessible by default: semantic elements, labels, keyboard support.

## Security

- Never hardcode secrets or tokens in frontend code; only public env vars.
- Never log secrets or personal data. Do not render raw error stack traces.
- Treat all backend responses as untrusted: validate or type-guard at the API layer.

## Worked example: one feature end to end (orders)

Copy this pattern for every feature. Layers, in build order (illustrative names;
match the real backend contract):

```
types/order.ts                    Order, OrderId, UpdateOrderRequest (observed shapes)
lib/schemas/order.ts              orderSchema (response), orderFormSchema (form)
lib/api/orders.ts                 getOrder, listOrders, updateOrder (use client.ts)
lib/query/keys.ts                 orderKeys, orderMutationKeys
lib/query/orders.queries.ts       orderQueries.detail / list
lib/query/orders.mutations.ts     orderMutations.update
hooks/orders/useOrder.ts          query hook
hooks/orders/useUpdateOrder.ts    mutation hook (cache writes + invalidation)
hooks/orders/useOrderForm.ts      form hook (RHF + Zod + error mapping)
components/orders/order-detail.tsx            renders: skeleton | error | data
components/orders/order-detail-skeleton.tsx   matches the final layout
components/orders/order-form.tsx              fields only, no logic
```

Rules for each layer of the example (rules only, no code is kept in this skill):

- **Types (`types/order.ts`):** exact observed shapes for the order, a branded
  order ID, and the update request. Nullable and optional fields are marked
  exactly as observed.
- **Schemas (`lib/schemas/order.ts`):** one Zod schema for the backend response
  and a separate Zod schema for the edit form. Form types come from the form
  schema, never written by hand.
- **API function (`lib/api/orders.ts`):** one function per endpoint, no React.
  Each takes typed inputs and an optional request-options object carrying the
  abort signal, encodes path segments, and calls the single HTTP client with the
  response schema. It returns the parsed, typed result.
- **Keys (`lib/query/keys.ts`):** the orders key object has a static root and
  list scope, plus dynamic list (by filters) and detail (by ID) keys built on
  them; the mutation key object has a static create key and a dynamic update
  key by ID.
- **Query options (`orders.queries.ts`):** the detail option sets the key from
  the key object, a query function that calls the API function and forwards the
  signal, and a deliberate stale time from the shared stale-time constants.
- **Mutation options (`orders.mutations.ts`):** the update option sets the
  mutation key and a mutation function that calls the API function. Static
  configuration only.
- **Query hook (`useOrder`):** only calls the query hook with the shared option.
  It defines no key and no query function.
- **Mutation hook (`useUpdateOrder`):** spreads the shared mutation option and
  adds the side effects: on success it writes the returned order into the
  detail cache entry and invalidates only the list scope key.
- **Form hook (`useOrderForm`):** owns the form (Zod resolver, complete default
  values converted from the loaded order), submits through the mutation hook's
  async call inside the form's submit handler, and shows a success toast on
  success. On failure it hands the caught unknown error to one shared helper
  that narrows it to `ApiError`: field errors are set on the matching fields
  (shown under the red input), and everything else is set as the root server
  error (shown once in the form Alert). It returns the form and the submit
  handler.
- **Detail and list components:** JSX only. In order: pending shows the
  matching skeleton; error shows the shared query error Alert with a Retry that
  refetches; an empty successful result shows the feature empty state (first-use
  vs no-results chosen from the active filters); otherwise render the data.
  Filters come from a URL-state hook.
- **Form component:** fields only. The submit button reads the form's
  submitting state for its pending look and carries no error message.
- Components never touch the HTTP client, query keys, or mutation primitives
  directly, and every file holds exactly one export.

## Definition of done

- [ ] No `any`, no `@ts-ignore`, no `as any`, no `!`; `unknown` narrowed properly
- [ ] All props, hook params and returns, API shapes fully typed
- [ ] Logic is in hooks under `hooks/`; component is mostly JSX
- [ ] API function, query/mutation options, and hook are in separate files
- [ ] Hooks call shared query options; no `queryKey`/`queryFn` defined in hooks
- [ ] Query and mutation keys come from `lib/query/keys.ts` (static and dynamic constants, no inline keys)
- [ ] `staleTime` set deliberately; `select` used for narrow subscriptions
- [ ] Mutations prefer `setQueryData`; invalidation is narrow; optimistic only where safe
- [ ] Queries and mutations wrapped in custom hooks using key factories
- [ ] No server data copied into local or global state
- [ ] Tailwind only, theme tokens used, shadcn primitives reused
- [ ] Auth: edge route gate, cookie-based session, user hydrated from server, no client-effect auth checks
- [ ] Login/logout update state in place (`setQueryData` / `queryClient.clear()`), no reload
- [ ] Every Zod rule has its own specific message in the schema (shared messages file); no validation copy in components
- [ ] Forms use React Hook Form + Zod schema (`z.infer` types) via `zodResolver`; form logic in a hook
- [ ] Field error text sits under the input and the input turns red (`aria-invalid` styling)
- [ ] Server field errors mapped with `setError`; root error shown in an Alert; submit button recovers
- [ ] Jira ticket key and estimate exist before code; branch/commit/PR carry the key
- [ ] One dynamic route per entity (no per-record pages); route param validated; invalid ID shows not-found; segment loading/error/not-found present; no sensitive identifier in any URL (backend gaps flagged)
- [ ] Shareable UI state is in URL params (typed parsers); stores only for shared non-server UI state
- [ ] Lists: paged or infinite as appropriate, previous data kept, virtualised when long, search debounced
- [ ] Accessible: keyboard, labels, focus, live regions, contrast, reduced motion; axe check clean
- [ ] State colocated and subscriptions narrow; no manual memo unless measured, each with a reason comment; exhaustive deps never suppressed
- [ ] Performance budget met (LCP, INP, CLS, bundle), checked on a production build
- [ ] Tests added: hooks, forms, component states, error paths; network mocked with MSW
- [ ] All requests go through `lib/api/client.ts` (typed, schema-parsed, signal passed, no direct `fetch`)
- [ ] Lists have skeleton, error and empty states (first-use vs no-results handled)
- [ ] Names follow the strict naming conventions; route folders are lowercase kebab-case (no capitals); one export per file; no barrels; `@/` imports
- [ ] Env read from the typed `lib/env.ts`; DEV points at the dev backend; Query Devtools dev-only
- [ ] Errors normalized to `ApiError`, messages from the mapper, right channel used (field text / button / Alert / Sonner / boundary)
- [ ] Each error shown in exactly one channel (no repeat in button + Alert + toast)
- [ ] Button recovers from failure (enabled, retry possible) without carrying the message; no raw backend text or stack shown
- [ ] Skeleton for shaped content, spinner only where a skeleton doesn't fit
- [ ] Refetch keeps data visible; no full-page loader, no layout shift
- [ ] No page reloads; updates done via TanStack cache and state
- [ ] Loading, error, and empty states handled
- [ ] No new waterfalls; client JS impact checked
- [ ] Types pass, lint passes, tests for new hooks and logic

## Open decisions

- Observability (error reporting and web-vitals tracking) and its tool
- Backend API contract source for `types/` (hand-written or generated)
- Backend session mechanism (cookie session, JWT, or OAuth/SSO) and refresh flow