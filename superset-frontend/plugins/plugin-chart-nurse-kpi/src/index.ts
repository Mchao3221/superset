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

import { t } from '@apache-superset/core/translation';
import { Behavior, ChartMetadata, ChartPlugin } from '@superset-ui/core';
import thumbnail from './images/thumbnail.png';
import buildQuery from './plugin/buildQuery';
import controlPanel from './plugin/controlPanel';
import transformProps from './plugin/transformProps';
import { NurseKpiFormData } from './types';

const metadata = new ChartMetadata({
  name: t('护士指标透视表'),
  description: t(
    '一个图表服务全部护士指标：查看时选择时间维度（年/季度/月/日）和组织维度（全院/病区/科室），自动命中预聚合立方体粒度，展示维度列 + 合计列。',
  ),
  thumbnail,
  behaviors: [Behavior.InteractiveChart],
  tags: [t('Table'), t('Business')],
});

export { default as IndicatorFormatChartPlugin } from './IndicatorFormatChartPlugin';

export default class NurseKpiTableChartPlugin extends ChartPlugin<NurseKpiFormData> {
  constructor() {
    super({
      loadChart: () => import('./NurseKpiTable'),
      metadata,
      transformProps,
      controlPanel,
      buildQuery,
    });
  }
}
