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
import buildQuery from './plugin-format/buildQuery';
import controlPanel from './plugin-format/controlPanel';
import transformProps from './plugin-format/transformProps';
import { IndicatorFormatFormData } from './formatTypes';

const metadata = new ChartMetadata({
  name: t('指标多维汇总（Format）'),
  description: t(
    '从 DataSetList 取指标名称、IndicatorFactorDayFormat 取数；查看时选择时间维度和全院/科室/病区，列顺序按勾选顺序，最后合计。',
  ),
  thumbnail,
  behaviors: [Behavior.InteractiveChart],
  tags: [t('Table'), t('Business')],
});

export default class IndicatorFormatChartPlugin extends ChartPlugin<IndicatorFormatFormData> {
  constructor() {
    super({
      loadChart: () => import('./IndicatorFormatTable'),
      metadata,
      transformProps,
      controlPanel,
      buildQuery,
    });
  }
}
