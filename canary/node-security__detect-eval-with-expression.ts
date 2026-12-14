// ringosec canary: must trigger node-security/detect-eval-with-expression. Never runs.
export const run = (input: string): unknown => eval(input);
