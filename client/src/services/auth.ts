import { Observable } from 'tapestry-core-client/src/lib/events/observable'
import { CanceledError, GenericAbortSignal } from 'axios'
import { SessionCreateDto } from 'tapestry-shared/src/data-transfer/resources/dtos/session'
import { UserDto } from 'tapestry-shared/src/data-transfer/resources/dtos/user'
import { APIError } from '../errors'
import { resource } from '../services/rest-resources'
import { AUTH_PROVIDERS } from '../auth/providers-registry'
import { RegistrationSuggestions } from 'tapestry-shared/src/data-transfer/resources/dtos/errors'
import { trackEvent } from './analytics'

// Refresh the access token this long before it expires.
const TOKEN_REFRESH_MARGIN = 10_000

interface Token {
  token: string
  expiresAt: number
}

export interface RegisterData {
  username: string
  firstName?: string
  lastName?: string
}

export interface AuthServiceState {
  user: UserDto | null
  isInitialized: boolean
  pendingRegistration: RegistrationSuggestions | undefined
}

interface Deferred<T> {
  promise: Promise<T>
  resolve: (value: T) => void
  reject: (error: Error) => void
  state: 'pending' | 'resolved' | 'rejected'
}

function defer<T = void>(): Deferred<T> {
  const deferred = {} as Deferred<T>
  deferred.state = 'pending'

  deferred.promise = new Promise<T>((res, rej) => {
    deferred.resolve = (value: T) => {
      res(value)
      deferred.state = 'resolved'
    }
    deferred.reject = (error: Error) => {
      rej(error)
      deferred.state = 'rejected'
    }
  })

  return deferred
}

export class AuthService extends Observable<AuthServiceState> {
  private autoRefreshTimeout: number | undefined
  private preparing = defer()
  private _accessToken: Token | null = null
  private refreshing: Promise<void> | null = null

  get accessToken() {
    return structuredClone(this._accessToken)
  }

  constructor() {
    super({
      user: null,
      isInitialized: false,
      pendingRegistration: undefined,
    })

    // Timeouts are throttled or paused while the tab is hidden or the device sleeps,
    // so the auto refresh may not have fired by the time the user comes back.
    document.addEventListener('visibilitychange', () => {
      if (
        document.visibilityState === 'visible' &&
        this._accessToken &&
        this._accessToken.expiresAt - Date.now() < TOKEN_REFRESH_MARGIN
      ) {
        void this.refresh(false)
      }
    })
  }

  private doPrepare() {
    for (const provider of AUTH_PROVIDERS) {
      provider.prepare?.()
    }
  }

  prepare() {
    if (this.preparing.state === 'pending') {
      this.doPrepare()
      this.preparing.resolve()
    }
  }

  private async doLogin(params: SessionCreateDto, loadUser: boolean, signal?: GenericAbortSignal) {
    await this.preparing.promise

    try {
      // We don't want to send the old access token (if any) when refreshing the session
      // because if it is invalid, it would cause an InvalidAccessTokenError. We keep it in place
      // (instead of clearing it) so that concurrent requests don't go out unauthenticated.
      const { accessToken, user, expiresAt } = await resource('sessions').create(
        params,
        { include: loadUser ? ['user'] : undefined },
        { signal, headers: { Authorization: undefined } },
      )

      const renewAfter = expiresAt - Date.now() - TOKEN_REFRESH_MARGIN
      if (renewAfter > 0) {
        clearTimeout(this.autoRefreshTimeout)
        this.autoRefreshTimeout = window.setTimeout(this.refresh.bind(this, false), renewAfter)
      }
      this._accessToken = { token: accessToken, expiresAt }
      this.update((state) => {
        state.user = user ?? state.user ?? null
        state.isInitialized = true
        state.pendingRegistration = undefined
      })
    } catch (error) {
      this._accessToken = null
      if (error instanceof CanceledError) {
        throw error
      }
      this.update((state) => {
        state.isInitialized = true
        if (error instanceof APIError) {
          const errorName = error.data.name
          if (errorName === 'SessionExpiredError') {
            state.user = null
          } else if (errorName === 'UserDoesNotExistError') {
            state.pendingRegistration = {
              usernameSuggestion: error.data.usernameSuggestion,
              firstNameSuggestion: error.data.firstNameSuggestion,
              lastNameSuggestion: error.data.lastNameSuggestion,
            }
          }
        }
      })
      throw error
    }
  }

  async refresh(loadUser: boolean, signal?: GenericAbortSignal) {
    if (loadUser) {
      return this.doLogin({ authType: 'refreshToken' }, true, signal)
    }
    // Concurrent token refreshes share a single request. It is not bound to the caller's signal,
    // since aborting one request must not cancel the refresh other requests are waiting for.
    this.refreshing ??= this.doLogin({ authType: 'refreshToken' }, false).finally(() => {
      this.refreshing = null
    })
    return this.refreshing
  }

  async tryOauthLogin(): Promise<boolean> {
    for (const provider of AUTH_PROVIDERS) {
      if (await provider.tryCompleteLogin?.()) return true
    }
    return false
  }

  login(credentials: SessionCreateDto, signal?: GenericAbortSignal): Promise<void> {
    return this.doLogin(credentials, true, signal)
  }

  async logout(signal?: GenericAbortSignal) {
    if (!this.value.user) return

    await resource('sessions').destroy({ id: this.value.user.id }, { signal })
    this._accessToken = null
    clearTimeout(this.autoRefreshTimeout)
    this.update((state) => {
      state.user = null
    })
  }

  async register(data: RegisterData, signal?: GenericAbortSignal) {
    await this.doLogin(
      {
        authType: 'registerUser',
        ...data,
      },
      true,
      signal,
    )
    trackEvent('Sign up completed')
  }

  cancelRegistration() {
    trackEvent('Sign up cancelled')
    this.update((state) => {
      state.pendingRegistration = undefined
    })
  }
}
