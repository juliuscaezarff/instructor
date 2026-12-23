export function describeCodexError(message: string, selectedModel?: string): string {
  if (/model_not_in_accessible_catalog|model_not_found|model is not supported/i.test(message)) {
    const rejectedModel = message.match(/(?:The\s+)?['"]([^'"]+)['"]\s+model is not supported/i)?.[1]
    const model = rejectedModel || selectedModel
    return `${model ? `Model ${model}` : "This model"} is not available for the connected Codex account. Select another model and send your message again.`
  }

  return message
}
