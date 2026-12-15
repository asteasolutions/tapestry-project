import { OptionalInt } from 'tapestry-core/src/data-format/schemas/common'
import { deepFreeze } from 'tapestry-core/src/utils'
import { treeifyError, z } from 'zod'

// vite.config.ts looks for a 'bluesky' substring in VITE_AUTH_PROVIDERS in order to generate
// the Bluesky OAuth client metadata file, so keep that in mind when renaming this value.
export const AuthProviderEnum = z.enum(['google', 'ia', 'orcid', 'wikimedia', 'bluesky'])
const AuthProvidersSchema = z
  .string()
  .default('google')
  .transform((val) => (val.trim() === '' ? 'google' : val)) // default to Google if no providers are specified
  .transform((val) =>
    val
      .split(',')
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean),
  )
  .pipe(z.array(AuthProviderEnum))

const parsedConfig = deepFreeze(
  z
    .object({
      VITE_API_URL: z.string(),
      VITE_GOOGLE_CLIENT_ID: z.string().default(''),
      // Optional override for the OAuth callback URL. Must match a redirect URI registered
      // with ORCID. Defaults to the app's own origin at runtime when left blank.
      VITE_OAUTH_REDIRECT_URI: z.string().default(''),
      VITE_AUTH_PROVIDERS: AuthProvidersSchema,
      VITE_ORCID_CLIENT_ID: z.string().default(''),
      VITE_ORCID_BASE_URL: z.string().default('https://orcid.org'),
      VITE_WIKIMEDIA_CLIENT_ID: z.string().default(''),
      VITE_WIKIMEDIA_BASE_URL: z.string().default('https://meta.wikimedia.org'),
      VITE_BUG_REPORT_FORM_URL: z.string(),
      VITE_AI_CHAT_EXPIRES_IN: OptionalInt(3600), // default: one hour
      VITE_WEBPAGE_LOADER_TIMEOUT: OptionalInt(3, (schema) => schema.nonnegative()),
      VITE_WBM_SNAPSHOT_POLLING_PERIOD: OptionalInt(600), // default: ten minutes
      VITE_STUN_SERVER: z.string(),
      VITE_SENTRY_DSN: z.string().default(''),
      VITE_ATPROTO_CLIENT_ID: z.string().default(''),
      VITE_PLAUSIBLE_DOMAIN: z.string().default(''),
      VITE_HOW_TO_TAPESTRY_ID: z.string().default(''),
    })
    .transform((input) => ({
      apiUrl: input.VITE_API_URL,
      googleClientId: input.VITE_GOOGLE_CLIENT_ID,
      redirectUri: input.VITE_OAUTH_REDIRECT_URI,
      authProviders: input.VITE_AUTH_PROVIDERS,
      orcid: {
        clientId: input.VITE_ORCID_CLIENT_ID,
        baseUrl: input.VITE_ORCID_BASE_URL,
      },
      wikimedia: {
        clientId: input.VITE_WIKIMEDIA_CLIENT_ID,
        baseUrl: input.VITE_WIKIMEDIA_BASE_URL,
      },
      atProtoClientId: input.VITE_ATPROTO_CLIENT_ID,
      bugReportFormUrl: input.VITE_BUG_REPORT_FORM_URL,
      aiChatExpiresIn: input.VITE_AI_CHAT_EXPIRES_IN,
      webpageLoaderTimeout: input.VITE_WEBPAGE_LOADER_TIMEOUT,
      wbmSnapshotPollingPeriod: input.VITE_WBM_SNAPSHOT_POLLING_PERIOD,
      stunServer: input.VITE_STUN_SERVER,
      sentryDsn: input.VITE_SENTRY_DSN,
      plausibleDomain: input.VITE_PLAUSIBLE_DOMAIN,
      howToTapestryId: input.VITE_HOW_TO_TAPESTRY_ID,
    }))
    .safeParse(import.meta.env),
)

if (parsedConfig.error) {
  console.error('Error in config', treeifyError(parsedConfig.error))
  throw parsedConfig.error
}

export const config = parsedConfig.data
