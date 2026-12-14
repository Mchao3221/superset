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
import {
  ControlPanelConfig,
  sharedControls,
} from '@superset-ui/chart-controls';
import { QueryMode } from '@superset-ui/core';
import { FORMAT_COLUMNS } from './buildQuery';

const config: ControlPanelConfig = {
  controlPanelSections: [
    {
      label: t('Query'),
      expanded: true,
      controlSetRows: [
        [
          {
            name: 'granularity_sqla',
            config: {
              ...sharedControls.granularity_sqla,
              default: 'stat_date',
            },
          },
          'time_range',
        ],
        ['adhoc_filters'],
        [
          {
            name: 'row_limit',
            config: {
              ...sharedControls.row_limit,
              default: 100000,
            },
          },
        ],
      ],
    },
  ],
  formDataOverrides: formData =>
    ({
      ...formData,
      query_mode: QueryMode.Raw,
      all_columns: [...FORMAT_COLUMNS],
      granularity_sqla: 'stat_date',
      time_range: formData.time_range || 'Last year',
      row_limit: formData.row_limit || 100000,
    }) as unknown as typeof formData,
};

export default config;
