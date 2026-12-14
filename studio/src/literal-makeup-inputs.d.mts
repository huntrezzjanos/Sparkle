export function literalMakeupInputs(
  components: readonly unknown[],
  materialIds: readonly string[],
  blockFor?: (hostIdentifier:string)=>unknown,
): Map<string, unknown> | undefined;
