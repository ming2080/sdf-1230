import {
  AlarmConditionOperator,
  AlarmRule,
  AlarmRuleVersionRecord,
  AlarmTriggerCondition,
} from '../types/deer';

export type RuleConditionSource = Pick<
  AlarmRule | AlarmRuleVersionRecord['snapshot'],
  'conditionField' | 'operator' | 'threshold' | 'unit' | 'conditions'
>;

/**
 * 获取策略的全部判定条件（兼容旧版单条件字段与新版多条件数组，逻辑关系恒为「且」）
 */
export function getRuleConditions(rule: RuleConditionSource): AlarmTriggerCondition[] {
  if (rule.conditions && rule.conditions.length > 0) {
    return rule.conditions.map((c, idx) => ({
      id: c.id || `cond-${idx + 1}`,
      conditionField: c.conditionField,
      operator: c.operator,
      threshold: c.threshold,
      unit: c.unit,
    }));
  }
  if (!rule.conditionField) return [];
  return [
    {
      id: 'cond-1',
      conditionField: rule.conditionField,
      operator: rule.operator,
      threshold: rule.threshold,
      unit: rule.unit,
    },
  ];
}

export function formatSingleCondition(cond: {
  conditionField: string;
  operator: AlarmConditionOperator | string;
  threshold: number | string;
  unit: string;
}): string {
  return `${cond.conditionField} ${cond.operator} ${cond.threshold}${cond.unit}`;
}

/**
 * 格式化策略条件文本：多个并行条件以「 且 」连接
 */
export function formatRuleConditionsText(rule: RuleConditionSource): string {
  const list = getRuleConditions(rule);
  if (list.length === 0) return '-';
  return list.map((c) => formatSingleCondition(c)).join(' 且 ');
}

/**
 * 格式化策略规则值文本（供导出等场景使用）
 */
export function formatRuleValuesText(rule: RuleConditionSource): string {
  const list = getRuleConditions(rule);
  if (list.length === 0) return '-';
  if (list.length === 1) {
    const c = list[0];
    return `${c.operator} ${c.threshold}${c.unit}`;
  }
  return list.map((c) => `${c.conditionField} ${c.operator} ${c.threshold}${c.unit}`).join(' 且 ');
}

export function serializeConditionsForDiff(rule: RuleConditionSource): string {
  return getRuleConditions(rule)
    .map((c) => `${c.conditionField}|${c.operator}|${c.threshold}|${c.unit}`)
    .join('&&');
}
