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

import React, { useMemo, useState } from 'react';
import { Button, Checkbox, Select, Space, Table, Tag, Typography } from 'antd';
import { INDICATOR_CATEGORIES, INDICATOR_NAMES } from './constants';
import { CubeRow, NurseKpiProps } from './types';

const TIME_ORDER = ['year', 'quarter', 'month', 'day'];
const ORG_ORDER = ['all', 'dept', 'ward'];
const TIME_LABEL: Record<string, string> = {
  year: '年',
  quarter: '季度',
  month: '月',
  day: '日',
};
const ORG_LABEL: Record<string, string> = {
  all: '全院',
  dept: '科室',
  ward: '病区',
};
const TIME_LEVEL: Record<string, number> = {
  year: 1,
  quarter: 2,
  month: 3,
  day: 4,
};

const numberFormatter = new Intl.NumberFormat('zh-CN', {
  maximumFractionDigits: 2,
});

function timeKey(row: CubeRow): string {
  return [row.stat_year, row.stat_quarter, row.stat_month, row.stat_day].join(
    '|',
  );
}

function categoryWidth(category: string): number {
  return category.length > 3 ? 110 : 90;
}

function csvCell(value: string): string {
  return `"${String(value).replace(/"/g, '""')}"`;
}

const NurseKpiTable: React.FC<NurseKpiProps> = ({ data, height }) => {
  const [selectedDims, setSelectedDims] = useState<string[]>([
    'year',
    'quarter',
    'all',
    'dept',
    'ward',
    'education',
  ]);
  const [selectedIndicatorId, setSelectedIndicatorId] = useState<number>(20018);

  const indicatorIds = useMemo(
    () =>
      Array.from(new Set(data.map(row => Number(row.indicator_id)))).filter(
        id => Number.isFinite(id),
      ),
    [data],
  );
  const singleIndicatorId =
    indicatorIds.length === 1 ? indicatorIds[0] : undefined;
  const indicatorId = singleIndicatorId ?? selectedIndicatorId;
  const indicatorName =
    data.find(row => Number(row.indicator_id) === indicatorId)
      ?.indicator_name ??
    INDICATOR_NAMES[indicatorId] ??
    '';

  const categories = useMemo(
    () => INDICATOR_CATEGORIES[indicatorId] ?? [],
    [indicatorId],
  );
  const isDistribution = categories.length > 0;
  const categoryLabel =
    indicatorId === 20018 ? '学历' : indicatorId === 20019 ? '学位' : '';

  const selectedTimes = selectedDims.filter(dim => TIME_ORDER.includes(dim));
  const timeLevel = selectedTimes.length
    ? Math.max(...selectedTimes.map(dim => TIME_LEVEL[dim]))
    : 0;
  const orgGrainLevel = selectedDims.includes('ward')
    ? 1
    : selectedDims.includes('dept')
      ? 2
      : 0;
  const grainKey = `${timeLevel}_${orgGrainLevel}`;
  const educationSelected =
    isDistribution && selectedDims.includes('education');

  const rows = useMemo(() => {
    const source = data.filter(row => Number(row.indicator_id) === indicatorId);
    const base = source
      .filter(row => row.grain_key === grainKey)
      .map(row => ({
        ...row,
        stat_year: Number(row.stat_year),
        stat_quarter: Number(row.stat_quarter),
        stat_month: Number(row.stat_month),
        stat_day: Number(row.stat_day),
        value: Number(row.value),
        hospital_scope: '全院',
      }));

    const groups = new Map<string, typeof base>();
    base.forEach(row => {
      const orgPart =
        orgGrainLevel === 1
          ? `${row.dept_name}|${row.ward_name}`
          : orgGrainLevel === 2
            ? row.dept_name
            : '';
      const key = `${timeKey(row)}|${orgPart}`;
      const list = groups.get(key) ?? [];
      list.push(row);
      groups.set(key, list);
    });

    const result: CubeRow[] = [];
    groups.forEach(list => {
      const first = list[0];
      if (educationSelected) {
        const values = new Map<string, number>();
        list.forEach(row => {
          values.set(
            row.category,
            (values.get(row.category) ?? 0) + Number(row.value),
          );
        });
        categories.forEach(category => {
          result.push({
            ...first,
            category,
            value: values.get(category) ?? 0,
          });
        });
      } else {
        const total = isDistribution
          ? list.reduce((sum, row) => sum + Number(row.value), 0)
          : Number(first.value);
        result.push({ ...first, category: '全部', value: total });
      }
    });

    return result.sort((a, b) => {
      const timeCompare =
        a.stat_year - b.stat_year ||
        a.stat_quarter - b.stat_quarter ||
        a.stat_month - b.stat_month ||
        a.stat_day - b.stat_day;
      if (timeCompare !== 0) return timeCompare;

      if (orgGrainLevel === 1) {
        const wardCompare = a.ward_name.localeCompare(b.ward_name, 'zh-CN');
        if (wardCompare !== 0) return wardCompare;
        return a.dept_name.localeCompare(b.dept_name, 'zh-CN');
      }
      if (orgGrainLevel === 2) {
        return a.dept_name.localeCompare(b.dept_name, 'zh-CN');
      }
      if (educationSelected) {
        return categories.indexOf(a.category) - categories.indexOf(b.category);
      }
      return 0;
    });
  }, [
    data,
    indicatorId,
    grainKey,
    orgGrainLevel,
    educationSelected,
    categories,
    isDistribution,
  ]);

  const toggleDim = (dim: string, checked: boolean) => {
    setSelectedDims(previous => {
      if (checked) {
        return previous.includes(dim) ? previous : [...previous, dim];
      }
      return previous.filter(item => item !== dim);
    });
  };

  const changeIndicator = (value: number) => {
    setSelectedIndicatorId(value);
    const hasCategory = Boolean(INDICATOR_CATEGORIES[value]);
    setSelectedDims(previous => {
      if (hasCategory) {
        return previous.includes('education')
          ? previous
          : [...previous, 'education'];
      }
      return previous.filter(dim => dim !== 'education');
    });
  };

  const columns: any[] = [];
  selectedDims.forEach(dim => {
    if (dim === 'education') {
      if (isDistribution) {
        columns.push({
          title: categoryLabel,
          dataIndex: 'category',
          width: categoryWidth(categoryLabel),
        });
      }
      return;
    }

    if (dim === 'all') {
      columns.push({
        title: '全院',
        dataIndex: 'hospital_scope',
        width: 90,
      });
    } else if (dim === 'dept') {
      columns.push({
        title: '科室',
        dataIndex: 'dept_name',
        width: 170,
        sorter: (a: CubeRow, b: CubeRow) =>
          a.dept_name.localeCompare(b.dept_name, 'zh-CN'),
      });
    } else if (dim === 'ward') {
      columns.push({
        title: '病区',
        dataIndex: 'ward_name',
        width: 150,
        sorter: (a: CubeRow, b: CubeRow) =>
          a.ward_name.localeCompare(b.ward_name, 'zh-CN'),
      });
    } else if (TIME_ORDER.includes(dim)) {
      const dataIndex = `stat_${dim}` as keyof CubeRow;
      columns.push({
        title: TIME_LABEL[dim],
        dataIndex,
        width: dim === 'year' || dim === 'quarter' ? 84 : 72,
        sorter: (a: CubeRow, b: CubeRow) =>
          Number(a[dataIndex]) - Number(b[dataIndex]),
        render:
          dim === 'quarter'
            ? (value: number) => (Number(value) ? `Q${value}` : '-')
            : undefined,
      });
    }
  });

  columns.push({
    title: '合计',
    dataIndex: 'value',
    width: 120,
    align: 'right',
    sorter: (a: CubeRow, b: CubeRow) => Number(a.value) - Number(b.value),
    render: (value: number) => numberFormatter.format(Number(value) || 0),
  });

  const exportCsv = () => {
    const headers: string[] = [];
    const getters: ((row: CubeRow) => string)[] = [];

    selectedDims.forEach(dim => {
      if (dim === 'education') {
        if (isDistribution) {
          headers.push(categoryLabel);
          getters.push(row => row.category);
        }
        return;
      }
      if (dim === 'all') {
        headers.push('全院');
        getters.push(() => '全院');
      } else if (dim === 'dept') {
        headers.push('科室');
        getters.push(row => row.dept_name);
      } else if (dim === 'ward') {
        headers.push('病区');
        getters.push(row => row.ward_name);
      } else if (TIME_ORDER.includes(dim)) {
        headers.push(TIME_LABEL[dim]);
        getters.push(row => {
          const value = row[`stat_${dim}` as keyof CubeRow];
          return dim === 'quarter' ? `Q${value}` : String(value);
        });
      }
    });

    headers.push('合计');
    getters.push(row => String(row.value));

    const lines = [headers.map(csvCell).join(',')];
    rows.forEach(row => {
      lines.push(getters.map(getter => csvCell(getter(row))).join(','));
    });

    const blob = new Blob([`\uFEFF${lines.join('\n')}`], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${indicatorName || '护士指标'}_${grainKey}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const tableHeight = Math.max(140, (height || 400) - 142);
  const emptyText =
    data.length === 0
      ? '当前时间范围无数据'
      : rows.length === 0
        ? '当前粒度无数据；日粒度请缩小时间范围后再看'
        : '无数据';

  const renderDim = (dim: string, label: string) => (
    <Checkbox
      checked={selectedDims.includes(dim)}
      onChange={event => toggleDim(dim, event.target.checked)}
    >
      {label}
    </Checkbox>
  );

  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        paddingTop: 30,
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          flex: '0 0 auto',
          padding: '2px 8px 8px',
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
        }}
      >
        <Space wrap size={[10, 4]}>
          {singleIndicatorId ? (
            <Tag color="blue" style={{ marginInlineEnd: 0 }}>
              {indicatorName}
            </Tag>
          ) : (
            <Select
              value={indicatorId}
              style={{ width: 224 }}
              options={Object.entries(INDICATOR_NAMES).map(([id, name]) => ({
                value: Number(id),
                label: `${id} ${name}`,
              }))}
              onChange={value => changeIndicator(Number(value))}
            />
          )}
          <span style={{ color: '#8c8c8c' }}>时间维度</span>
          {TIME_ORDER.map(dim => renderDim(dim, TIME_LABEL[dim]))}
          <span style={{ color: '#8c8c8c' }}>组织维度</span>
          {ORG_ORDER.map(dim => renderDim(dim, ORG_LABEL[dim]))}
          {isDistribution && renderDim('education', categoryLabel)}
          <Button size="small" onClick={exportCsv} disabled={rows.length === 0}>
            导出 CSV
          </Button>
        </Space>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          {indicatorId === 20025 && (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              工作年限为按人数加权的平均值
            </Typography.Text>
          )}
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            列顺序 = 勾选顺序；不选时间维度时取最新快照。
          </Typography.Text>
          {data.length >= 99000 && (
            <Typography.Text type="warning" style={{ fontSize: 12 }}>
              数据量接近上限，请用指标筛选器缩小范围。
            </Typography.Text>
          )}
        </div>
      </div>
      <div style={{ flex: '1 1 auto', minHeight: 0, padding: '0 8px 8px' }}>
        <Table<CubeRow>
          size="small"
          bordered
          columns={columns}
          dataSource={rows}
          rowKey={row =>
            [
              row.grain_key,
              row.stat_year,
              row.stat_quarter,
              row.stat_month,
              row.stat_day,
              row.hospital_scope,
              row.ward_name,
              row.dept_name,
              row.category,
            ].join('|')
          }
          pagination={{
            pageSize: 20,
            showSizeChanger: true,
            pageSizeOptions: ['10', '20', '50', '100'],
            showTotal: total => `共 ${total} 行`,
          }}
          scroll={{ x: 'max-content', y: tableHeight }}
          locale={{ emptyText }}
        />
      </div>
    </div>
  );
};

export default NurseKpiTable;
