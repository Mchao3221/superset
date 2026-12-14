/**
 * Licensed to the Apache Software Foundation (ASF) under one
 * or more contributor license agreements.  See the NOTICE file
 * distributed with this work for additional information
 * regarding copyright ownership.  The ASF licenses this file
 * to you under the Apache License, Version 2.0 (the
 * "License"); you may not use this file except in compliance
 * with the License.  You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing,
 * software distributed under the License is distributed on an
 * "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
 * KIND, either express or implied.  See the License for the
 * specific language governing permissions and limitations
 * under the License.
 */

/**
 * 查询列白名单：只取立方体需要的列，避免把整表都拉回来。
 * 注意：indicator_name / period_end_date 必须保留，
 * 仪表盘的原生筛选器会用到它们。
 */
export const CUBE_COLUMNS = [
  'grain_key',
  'grain_label',
  'time_level',
  'org_level',
  'period_end_date',
  'stat_year',
  'stat_quarter',
  'stat_month',
  'stat_day',
  'hospital_scope',
  'ward_name',
  'dept_name',
  'indicator_id',
  'indicator_name',
  'category',
  'value',
];

/**
 * 分布类指标的完整分类列表。
 * 某分类当日人数为 0 时，立方体里通常没有行，
 * 插件会为缺失分类补 0，保证分布报表完整。
 */
export const INDICATOR_CATEGORIES: Record<number, string[]> = {
  20018: ['中专', '大专', '本科', '硕士', '博士'],
  20019: ['无', '学士', '硕士', '博士'],
};

export const INDICATOR_NAMES: Record<number, string> = {
  20018: '护士最高学历',
  20019: '护士最高学位',
  20020: '中专护士人数',
  20021: '大专护士人数',
  20022: '本科护士人数',
  20023: '硕士护士人数',
  20024: '博士护士人数',
  20025: '护士工作年限',
};
