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

import { buildQueryContext, QueryFormData, QueryMode } from '@superset-ui/core';

export const FORMAT_COLUMNS = [
  'indicator_id',
  'indicator_name',
  'hospital_id',
  'hospital_name',
  'stat_date',
  'stat_year',
  'stat_quarter',
  'stat_month',
  'stat_day',
  'dimension_type',
  'dimension_name',
  'value',
];

/**
 * 以 raw 模式读取 IndicatorFactorDayFormat 视图。
 * 指标由仪表盘原生筛选器（indicator_name）过滤，一次只取一个指标。
 * 时间/组织维度由插件在查看时选择，列顺序按勾选顺序。
 */
export default function buildQuery(formData: QueryFormData) {
  const formDataCopy = {
    ...formData,
    query_mode: QueryMode.Raw,
    all_columns: FORMAT_COLUMNS,
    include_time: false,
    time_range: formData.time_range || 'Last year',
    granularity: 'stat_date',
    granularity_sqla: 'stat_date',
  };

  return buildQueryContext(formDataCopy as QueryFormData, baseQueryObject => [
    {
      ...baseQueryObject,
      columns: FORMAT_COLUMNS,
      metrics: undefined,
      is_timeseries: false,
      orderby: [],
      row_limit: Number(formData.row_limit) || 100000,
      granularity: 'stat_date',
    },
  ]);
}
