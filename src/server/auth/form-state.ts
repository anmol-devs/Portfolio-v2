export type AuthSetupData = {
  totpUri: string;
  backupCodes: string[];
};

export type AuthFormState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldError?: string;
  setup?: AuthSetupData;
  backupCodes?: string[];
};

export const INITIAL_AUTH_FORM_STATE: AuthFormState = { status: "idle" };
