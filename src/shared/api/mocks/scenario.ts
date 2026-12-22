export const SCENARIOS = ["success", "empty", "seat-conflict", "payment-declined", "slow"] as const;

export type Scenario = (typeof SCENARIOS)[number];

/**
 * success: всё работает; empty: пустая выдача мероприятий; seat-conflict: заказ всегда получает 409;
 * payment-declined: оплата всегда отклоняется (402); slow: каждый ответ задерживается.
 */
function initialScenario(): Scenario {
  const value = process.env.NEXT_PUBLIC_API_SCENARIO;
  return SCENARIOS.find((s) => s === value) ?? "success";
}

let current: Scenario = initialScenario();

export const getScenario = () => current;

export function setScenario(scenario: Scenario) {
  current = scenario;
}

export const SLOW_DELAY_MS = 2500;
