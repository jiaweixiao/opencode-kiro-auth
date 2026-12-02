import { describe, expect, test } from 'bun:test'
import { SUPPORTED_MODELS } from '../constants.js'
import type { Effort } from '../plugin/config/schema.js'
import { budgetToEffort, THINKING_BUDGETS } from '../plugin/effort.js'
import { buildModelRegistry } from '../plugin/model-registry.js'
import { getContextWindowSize, resolveKiroModel } from '../plugin/models.js'

const registry = buildModelRegistry() as Record<string, any>
const REASONING_MODELS = ['claude-opus-5-5', 'claude-sonnet-5-5', 'gpt-5.6-sol', 'gpt-5.6-terra']
const GPT_MODELS = ['gpt-5.6-sol', 'gpt-5.6-terra']

describe('model registry', () => {
  test('advertises only the requested Claude and GPT reasoning models', () => {
    expect(Object.keys(registry).sort()).toEqual(
      [
        'auto',
        ...REASONING_MODELS,
        'deepseek-3.2',
        'glm-5',
        'minimax-m2.5',
        'minimax-m2.1',
        'qwen3-coder-next'
      ].sort()
    )
    expect(Object.keys(registry).filter((id) => id.startsWith('claude-'))).toEqual([
      'claude-sonnet-5-5',
      'claude-opus-5-5'
    ])
    expect(Object.keys(registry).filter((id) => id.endsWith('-thinking'))).toEqual([])
  })

  test('every advertised model is resolvable to a Kiro model ID', () => {
    for (const modelID of Object.keys(registry)) {
      expect(SUPPORTED_MODELS).toContain(modelID)
    }
  })

  test('marks all requested models as native reasoning models', () => {
    for (const id of REASONING_MODELS) {
      expect(registry[id].reasoning).toBe(true)
      expect(registry[id].interleaved).toEqual({ field: 'reasoning_content' })
    }
  })

  test('advertises current Kiro CLI metadata for GPT-5.6', () => {
    expect(registry['gpt-5.6-sol']).toMatchObject({
      name: 'GPT-5.6 Sol (4.4x)',
      limit: { context: 986000, output: 64000 },
      modalities: { input: ['text'], output: ['text'] }
    })
    expect(registry['gpt-5.6-terra']).toMatchObject({
      name: 'GPT-5.6 Terra (2.2x)',
      limit: { context: 986000, output: 64000 }
    })
  })

  test('keeps registry and streamed-usage context windows aligned', () => {
    for (const id of REASONING_MODELS) {
      expect(getContextWindowSize(id)).toBe(registry[id].limit.context)
      expect(getContextWindowSize(resolveKiroModel(id))).toBe(registry[id].limit.context)
    }
  })

  test('offers max for Claude and low through xhigh for GPT', () => {
    for (const id of REASONING_MODELS) {
      const expected = GPT_MODELS.includes(id)
        ? ['low', 'medium', 'high', 'xhigh']
        : ['low', 'medium', 'high', 'xhigh', 'max']
      expect(Object.keys(registry[id].variants)).toEqual(expected)
    }
  })

  test('variant budgets map back to their named Kiro effort level', () => {
    for (const id of REASONING_MODELS) {
      const kiroModel = resolveKiroModel(id)
      for (const [name, variant] of Object.entries<any>(registry[id].variants)) {
        const level = name as Effort
        const budget = variant.thinkingConfig.thinkingBudget
        expect(budget).toBe(THINKING_BUDGETS[level])
        expect(budgetToEffort(budget, kiroModel)).toBe(level)
      }
    }
  })
})
