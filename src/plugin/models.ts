import { MODEL_MAPPING, SUPPORTED_MODELS, isLongContextModel } from '../constants'

export function resolveKiroModel(model: string): string {
  const resolved = MODEL_MAPPING[model]
  if (!resolved) {
    throw new Error(`Unsupported model: ${model}. Supported models: ${SUPPORTED_MODELS.join(', ')}`)
  }
  return resolved
}

export function getContextWindowSize(model: string): number {
  if (model === 'gpt-5.6-sol' || model === 'gpt-5.6-terra') return 986000
  if (
    model === 'claude-opus-5-5' ||
    model === 'claude-opus-5.5' ||
    model === 'claude-sonnet-5-5' ||
    model === 'claude-sonnet-5.5'
  ) {
    return 1000000
  }
  return isLongContextModel(model) ? 1000000 : 200000
}
