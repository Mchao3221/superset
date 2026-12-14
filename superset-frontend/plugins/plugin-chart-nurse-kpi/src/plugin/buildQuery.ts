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
import { CUBE_COLUMNS } from '../constants';

/**
 * 以 raw 模式拉取立方体行，不在 SQL 层做聚合。
 * 立方体已经按 15 种粒度预聚合，插件只需要按 grain_key 取对应粒度的行。
 * 指标切换：图表内“指标”下拉，或仪表盘原生单选筛选器（indicator_name）。
 * 这样一份查询/一个图表即可服务全部 8 个指标。
 */
export default function buildQuery(formData: QueryFormData) {
  const formDataCopy = {
    ...formData,
    query_mode: QueryMode.Raw,
    all_columns: CUBE_COLUMNS,
    include_time: false,
    time_range: formData.time_range || 'Last year',
    granularity: 'period_end_date',
    granularity_sqla: 'period_end_date',
  };

  return buildQueryContext(formDataCopy as QueryFormData, baseQueryObject => [
    {
      ...baseQueryObject,
      columns: CUBE_COLUMNS,
      // raw 模式必须保持 metrics 为空，否则后端会走聚合分支
      metrics: undefined,
      is_timeseries: false,
      orderby: [],
      row_limit: Number(formData.row_limit) || 100000,
      granularity: 'period_end_date',
    },
  ]);
}
