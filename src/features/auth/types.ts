export type RegisterField = "email" | "username" | "password";

export type RegisterFieldErrors = Partial<Record<RegisterField, string>>;

export type RegisterValues = {
  email: string;
  username: string;
};

export type RegisterState = {
  ok: boolean;
  fieldErrors: RegisterFieldErrors;
  formError?: string;
  values: RegisterValues;
};

export const initialRegisterState: RegisterState = {
  ok: false,
  fieldErrors: {},
  values: {
    email: "",
    username: "",
  },
};

export type ResendState = {
  ok: boolean;
  message: string;
  cooldown: number;
  formError?: string;
};

export const initialResendState: ResendState = {
  ok: false,
  message: "",
  cooldown: 0,
};
