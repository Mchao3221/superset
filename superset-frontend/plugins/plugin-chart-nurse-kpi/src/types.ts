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

import { QueryFormData } from '@superset-ui/core';

export interface CubeRow {
  grain_key: string;
  grain_label?: string;
  time_level: number;
  org_level: number;
  period_end_date: string;
  stat_year: number;
  stat_quarter: number;
  stat_month: number;
  stat_day: number;
  hospital_scope: string;
  ward_name: string;
  dept_name: string;
  indicator_id: number;
  indicator_name: string;
  category: string;
  value: number | string;
}

export type NurseKpiFormData = QueryFormData & {
  row_limit?: number;
};

export type NurseKpiProps = {
  data: CubeRow[];
  width: number;
  height: number;
  formData: NurseKpiFormData;
};
