import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  cookiesMock,
  headersMock,
  redirectMock,
  createClientMock,
  signInWithPasswordMock,
  signOutMock,
  loggerWarnMock,
  loggerErrorMock,
} = vi.hoisted(() => {
  const redirect = vi.fn((destination: string) => {
    throw new Error(`redirect:${destination}`);
  });

  return {
    cookiesMock: vi.fn(),
    headersMock: vi.fn(),
    redirectMock: redirect,
    createClientMock: vi.fn(),
    signInWithPasswordMock: vi.fn(),
    signOutMock: vi.fn(),
    loggerWarnMock: vi.fn(),
    loggerErrorMock: vi.fn(),
  };
});

vi.mock("next/headers", () => ({
  cookies: cookiesMock,
  headers: headersMock,
}));

vi.mock("next/navigation", () => ({ redirect: redirectMock }));

vi.mock("@/lib/supabase/server", () => ({ createClient: createClientMock }));

vi.mock("@/lib/logger", () => ({
  logger: {
    warn: loggerWarnMock,
    error: loggerErrorMock,
  },
}));

// `registerAction` importa `getDb`, pero estos casos solo ejercitan login y
// logout. El mock evita abrir una conexión a Postgres al importar el módulo.
vi.mock("@/lib/db", () => ({ getDb: vi.fn() }));

import {
  PENDING_EMAIL_COOKIE,
  PENDING_EMAIL_MAX_AGE,
  RESEND_AT_COOKIE,
} from "./cookies";
import {
  EMAIL_NOT_CONFIRMED_MESSAGE,
  INVALID_CREDENTIALS_MESSAGE,
  RATE_LIMIT_MESSAGE,
} from "./errors";
import { loginAction, logoutAction } from "./actions";
import { initialLoginState } from "./types";

const EMAIL = "player@example.com";
const PASSWORD = "correct-horse-battery";

const RATE_LIMIT_ERRORS = [
  {
    code: "over_request_rate_limit",
    message: "Request rate limit reached",
    status: 429,
  },
  {
    code: "too_many_requests",
    message: "Too many requests",
    status: 429,
  },
];

function createCookieStore(entries: Record<string, string> = {}) {
  const values = new Map(Object.entries(entries));

  const get = vi.fn((name: string) => {
    const value = values.get(name);

    return value === undefined ? undefined : { name, value };
  });

  const getAll = vi.fn(() =>
    Array.from(values, ([name, value]) => ({ name, value })),
  );

  const set = vi.fn((name: string, value: string) => {
    values.set(name, value);
  });

  return { get, getAll, set };
}

type CookieStoreMock = ReturnType<typeof createCookieStore>;

function createLoginForm({
  email = EMAIL,
  password = PASSWORD,
  next,
}: {
  email?: string;
  password?: string;
  next?: string;
} = {}): FormData {
  const formData = new FormData();

  formData.set("email", email);
  formData.set("password", password);

  if (next !== undefined) {
    formData.set("next", next);
  }

  return formData;
}

function mockSignInError(error: unknown) {
  signInWithPasswordMock.mockResolvedValue({
    data: { user: null, session: null },
    error,
  });
}

function mockSignInSuccess() {
  signInWithPasswordMock.mockResolvedValue({
    data: { user: { id: "user-1" }, session: { access_token: "token" } },
    error: null,
  });
}

function clearedCookieNames(store: CookieStoreMock): string[] {
  return store.set.mock.calls
    .filter(([, value]) => value === "")
    .map(([name]) => name);
}

function expectNoPiiInLogger() {
  const serialized = JSON.stringify([
    ...loggerWarnMock.mock.calls,
    ...loggerErrorMock.mock.calls,
  ]);

  expect(serialized).not.toContain(EMAIL);
  expect(serialized).not.toContain(PASSWORD);
}

let cookieStore: CookieStoreMock;

beforeEach(() => {
  vi.resetAllMocks();
  redirectMock.mockImplementation((destination: string) => {
    throw new Error(`redirect:${destination}`);
  });
  headersMock.mockResolvedValue(new Headers());

  cookieStore = createCookieStore();
  cookiesMock.mockResolvedValue(cookieStore);

  createClientMock.mockResolvedValue({
    auth: {
      signInWithPassword: signInWithPasswordMock,
      signOut: signOutMock,
    },
  });
});

describe("loginAction", () => {
  it("devuelve el mensaje genérico y registra un aviso con credenciales inválidas", async () => {
    mockSignInError({
      code: "invalid_credentials",
      message: "Invalid login credentials",
      status: 400,
    });

    const state = await loginAction(initialLoginState, createLoginForm());

    expect(state).toEqual({
      ok: false,
      fieldErrors: {},
      formError: INVALID_CREDENTIALS_MESSAGE,
      values: { email: EMAIL },
    });
    expect(state.emailNotConfirmed).toBeUndefined();
    expect(redirectMock).not.toHaveBeenCalled();
    expect(loggerWarnMock).toHaveBeenCalledTimes(1);
    expect(loggerWarnMock).toHaveBeenCalledWith(
      "Intento de inicio de sesión rechazado",
      { stage: "sign-in", reason: "invalid-credentials" },
    );
    expect(loggerErrorMock).not.toHaveBeenCalled();
    expectNoPiiInLogger();
    expect(cookieStore.set).not.toHaveBeenCalled();
  });

  it("trata un usuario bloqueado como credenciales inválidas", async () => {
    mockSignInError({
      code: "user_banned",
      message: "User is banned",
      status: 400,
    });

    const state = await loginAction(initialLoginState, createLoginForm());

    expect(state.formError).toBe(INVALID_CREDENTIALS_MESSAGE);
    expect(state.emailNotConfirmed).toBeUndefined();
  });

  it("marca el correo pendiente y guarda el email normalizado", async () => {
    mockSignInError({
      code: "email_not_confirmed",
      message: "Email not confirmed",
      status: 400,
    });

    const state = await loginAction(
      initialLoginState,
      createLoginForm({ email: "  Player@Example.COM " }),
    );

    expect(state).toEqual({
      ok: false,
      fieldErrors: {},
      formError: EMAIL_NOT_CONFIRMED_MESSAGE,
      values: { email: "  Player@Example.COM " },
      emailNotConfirmed: true,
    });
    expect(cookieStore.set).toHaveBeenCalledWith(
      PENDING_EMAIL_COOKIE,
      EMAIL,
      expect.objectContaining({
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: PENDING_EMAIL_MAX_AGE,
      }),
    );
    expect(loggerWarnMock).not.toHaveBeenCalled();
    expect(loggerErrorMock).not.toHaveBeenCalled();
  });

  it("mantiene el mensaje específico si no se puede guardar la cookie", async () => {
    mockSignInError({
      code: "email_not_confirmed",
      message: "Email not confirmed",
      status: 400,
    });
    cookieStore.set.mockImplementation(() => {
      throw new Error("no se pueden escribir cookies");
    });

    const state = await loginAction(initialLoginState, createLoginForm());

    expect(state.emailNotConfirmed).toBe(true);
    expect(state.formError).toBe(EMAIL_NOT_CONFIRMED_MESSAGE);
    expect(loggerWarnMock).toHaveBeenCalledWith(
      "No se pudo guardar el correo pendiente de verificación",
      { stage: "sign-in" },
    );
    expect(loggerErrorMock).not.toHaveBeenCalled();
    expectNoPiiInLogger();
  });

  it.each(RATE_LIMIT_ERRORS)(
    "devuelve el mensaje de límite para $code",
    async (error) => {
      mockSignInError(error);

      const state = await loginAction(initialLoginState, createLoginForm());

      expect(state.formError).toBe(RATE_LIMIT_MESSAGE);
      expect(redirectMock).not.toHaveBeenCalled();
      expect(loggerWarnMock).toHaveBeenCalledWith(
        "Límite de intentos de inicio de sesión alcanzado",
        { stage: "sign-in", reason: "rate-limit" },
      );
    },
  );

  it("redirige al destino interno y limpia las cookies de verificación", async () => {
    mockSignInSuccess();

    await expect(
      loginAction(
        initialLoginState,
        createLoginForm({ next: "/stats?year=2026" }),
      ),
    ).rejects.toThrow("redirect:/stats?year=2026");

    expect(redirectMock).toHaveBeenCalledWith("/stats?year=2026");
    expect(cookieStore.set).toHaveBeenCalledWith(
      PENDING_EMAIL_COOKIE,
      "",
      expect.objectContaining({ maxAge: 0, path: "/" }),
    );
    expect(cookieStore.set).toHaveBeenCalledWith(
      RESEND_AT_COOKIE,
      "",
      expect.objectContaining({ maxAge: 0, path: "/" }),
    );
  });

  it("cae al diario cuando el destino no es seguro", async () => {
    mockSignInSuccess();

    await expect(
      loginAction(
        initialLoginState,
        createLoginForm({ next: "//evil.example" }),
      ),
    ).rejects.toThrow("redirect:/diary");

    expect(redirectMock).toHaveBeenCalledWith("/diary");
  });
});

describe("logoutAction", () => {
  it("cierra la sesión local, limpia solo sus cookies y redirige al login", async () => {
    signOutMock.mockResolvedValue({ error: null });
    cookieStore = createCookieStore({
      "sb-abc-auth-token": "token",
      "sb-abc-auth-token-code-verifier": "verifier",
      "sb-other": "otra",
      theme: "dark",
      [PENDING_EMAIL_COOKIE]: EMAIL,
      [RESEND_AT_COOKIE]: "1700000000000",
    });
    cookiesMock.mockResolvedValue(cookieStore);

    await expect(logoutAction()).rejects.toThrow("redirect:/login");

    expect(signOutMock).toHaveBeenCalledWith({ scope: "local" });
    expect(redirectMock).toHaveBeenCalledWith("/login");

    const cleared = clearedCookieNames(cookieStore);

    expect(cleared).toEqual(
      expect.arrayContaining([
        "sb-abc-auth-token",
        "sb-abc-auth-token-code-verifier",
        PENDING_EMAIL_COOKIE,
        RESEND_AT_COOKIE,
      ]),
    );
    expect(cleared).not.toContain("theme");
    expect(cleared).not.toContain("sb-other");
    expect(cookieStore.set).toHaveBeenCalledWith(
      "sb-abc-auth-token",
      "",
      expect.objectContaining({ maxAge: 0, path: "/" }),
    );
  });

  it("limpia igualmente si signOut devuelve error", async () => {
    signOutMock.mockResolvedValue({
      error: { message: "fallo al revocar" },
    });
    cookieStore = createCookieStore({
      "sb-abc-auth-token": "token",
      [PENDING_EMAIL_COOKIE]: EMAIL,
    });
    cookiesMock.mockResolvedValue(cookieStore);

    await expect(logoutAction()).rejects.toThrow("redirect:/login");

    expect(loggerWarnMock).toHaveBeenCalledWith(
      "No se pudo revocar la sesión de Supabase",
      { stage: "sign-out" },
    );
    expect(clearedCookieNames(cookieStore)).toEqual(
      expect.arrayContaining(["sb-abc-auth-token", PENDING_EMAIL_COOKIE]),
    );
    expect(redirectMock).toHaveBeenCalledWith("/login");
  });

  it("limpia igualmente si signOut lanza una excepción", async () => {
    signOutMock.mockRejectedValue(new Error("fallo de red"));
    cookieStore = createCookieStore({
      "sb-abc-auth-token": "token",
      [PENDING_EMAIL_COOKIE]: EMAIL,
    });
    cookiesMock.mockResolvedValue(cookieStore);

    await expect(logoutAction()).rejects.toThrow("redirect:/login");

    expect(loggerWarnMock).toHaveBeenCalledWith(
      "No se pudo revocar la sesión de Supabase",
      { stage: "sign-out" },
    );
    expect(clearedCookieNames(cookieStore)).toEqual(
      expect.arrayContaining(["sb-abc-auth-token", PENDING_EMAIL_COOKIE]),
    );
    expect(redirectMock).toHaveBeenCalledWith("/login");
  });
});
