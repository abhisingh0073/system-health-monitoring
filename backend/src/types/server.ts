export type ServerEnvironment =
  | "Production"
  | "Staging"
  | "Development";

export interface UpdateServerGeneralSettingsInput {
  display_name: string | null;
  description: string | null;
  environment: ServerEnvironment | null;
  tags: string[];
}



