// [config] The only module in this service allowed to read process.env.
// Every other layer (routes/services/models) must go through the getters
// exported here instead of touching process.env directly.
import { NEURALDEEP_DEFAULT_BASE_URL } from "./constants";

/** Thrown when required configuration is missing or invalid. Never retried. */
export class ConfigError extends Error {}

export function getNeuraldeepApiKey(): string {
  const value = process.env["NEURALDEEP_API_KEY"];
  if (!value || value.trim().length === 0) {
    throw new ConfigError(
      "[config] Ключ NEURALDEEP_API_KEY не настроен на сервере. Обратитесь к администратору сервиса, чтобы подключить ИИ-провайдера.",
    );
  }
  return value;
}

export function getNeuraldeepBaseUrl(): string {
  const override = process.env["NEURALDEEP_BASE_URL"];
  return override && override.trim().length > 0
    ? override.replace(/\/+$/, "")
    : NEURALDEEP_DEFAULT_BASE_URL;
}
