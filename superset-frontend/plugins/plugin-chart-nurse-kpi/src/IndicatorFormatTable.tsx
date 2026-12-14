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

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Button,
  Checkbox,
  Pagination,
  Select,
  Space,
  Table,
  Typography,
} from 'antd';
import * as echarts from 'echarts';
import { FormatRow, IndicatorFormatProps } from './formatTypes';

const TIME_ORDER = ['year', 'quarter', 'month', 'day'];
const ORG_ORDER = ['all', 'ward', 'dept'];
const TIME_LABEL: Record<string, string> = {
  year: '年',
  quarter: '季度',
  month: '月',
  day: '日',
};
const ORG_LABEL: Record<string, string> = {
  all: '全院',
  ward: '病区',
  dept: '科室',
};
const ORG_TYPE: Record<string, number> = {
  all: 1,
  ward: 2,
  dept: 3,
};
const TIME_LEVEL: Record<string, number> = {
  year: 1,
  quarter: 2,
  month: 3,
  day: 4,
};
const CHART_OPTIONS = [
  { label: '不显示', value: 'none' },
  { label: '条形图', value: 'bar' },
  { label: '折线图', value: 'line' },
  { label: '饼图', value: 'pie' },
];
const CHART_LABEL: Record<string, string> = {
  bar: '条形图',
  line: '折线图',
  pie: '饼图',
};
const CHART_PANEL_HEIGHT = 420;
const MAX_BAR_LINE_POINTS = 30;
const MAX_PIE_POINTS = 12;

const numberFormatter = new Intl.NumberFormat('zh-CN', {
  maximumFractionDigits: 2,
});

function periodKey(row: FormatRow, timeLevel: number): string {
  if (timeLevel === 1) return String(row.stat_year);
  if (timeLevel === 2) return `${row.stat_year}|${row.stat_quarter}`;
  if (timeLevel === 3) {
    return `${row.stat_year}|${row.stat_quarter}|${row.stat_month}`;
  }
  if (timeLevel === 4) return String(row.stat_date);
  return 'latest';
}

function csvCell(value: string): string {
  return `"${String(value).replace(/"/g, '""')}"`;
}

const STORAGE_KEY = 'indicator-format-table-state';

function readStoredState(): {
  dims?: string[];
  hospitals?: string[];
  chartType?: string;
} | null {
  if (typeof window === 'undefined') return null;
  try {
    return JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) || 'null');
  } catch {
    return null;
  }
}

const IndicatorFormatTable: React.FC<IndicatorFormatProps> = ({
  data,
  height,
}) => {
  const [selectedDims, setSelectedDims] = useState<string[]>(
    () => readStoredState()?.dims ?? ['year', 'quarter', 'all'],
  );
  const [selectedHospitals, setSelectedHospitals] = useState<string[]>(
    () => readStoredState()?.hospitals ?? ['3'],
  );
  const [chartType, setChartType] = useState<string>(() => {
    const stored = readStoredState()?.chartType;
    return stored && CHART_LABEL[stored] ? stored : 'none';
  });
  const [selectedIndicatorId, setSelectedIndicatorId] = useState<number>(20022);
  const [pageNo, setPageNo] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(20);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          dims: selectedDims,
          hospitals: selectedHospitals,
          chartType,
        }),
      );
    } catch {
      // ignore storage errors
    }
  }, [selectedDims, selectedHospitals, chartType]);

  const hospitalOptions = useMemo(
    () =>
      Array.from(
        new Map(
          data.map(row => [
            String(row.hospital_id),
            String(row.hospital_name ?? row.hospital_id),
          ]),
        ).entries(),
      )
        .sort((a, b) => a[0].localeCompare(b[0], 'zh-CN', { numeric: true }))
        .map(([value, label]) => ({ value, label })),
    [data],
  );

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
      ?.indicator_name ?? '';

  const selectedTimes = selectedDims.filter(dim => TIME_ORDER.includes(dim));
  const selectedOrgs = selectedDims.filter(dim => ORG_ORDER.includes(dim));
  const timeLevel = selectedTimes.length
    ? Math.max(...selectedTimes.map(dim => TIME_LEVEL[dim]))
    : 0;

  const rows = useMemo(() => {
    const source = data.filter(row => Number(row.indicator_id) === indicatorId);
    const levels = selectedOrgs.length ? selectedOrgs : ['all'];
    const result: {
      key: string;
      hospital_id: string;
      hospital_name: string;
      org_level: string;
      org_name: string;
      stat_year: number;
      stat_quarter: number;
      stat_month: number;
      stat_day: number;
      value: number;
      stat_date: string;
    }[] = [];

    selectedHospitals.forEach(hospitalId => {
      const hospitalRows = source.filter(
        row => String(row.hospital_id) === String(hospitalId),
      );
      if (!hospitalRows.length) return;
      const hospitalName = String(hospitalRows[0].hospital_name ?? hospitalId);

      levels.forEach(level => {
        const dimType = ORG_TYPE[level];
        let levelRows = hospitalRows.filter(
          row => Number(row.dimension_type) === dimType,
        );
        const latestDate = levelRows.reduce(
          (max, row) => (row.stat_date > max ? row.stat_date : max),
          '',
        );
        if (timeLevel === 0) {
          levelRows = levelRows.filter(row => row.stat_date === latestDate);
        }

        const groups = new Map<string, FormatRow>();
        levelRows.forEach(row => {
          const orgName = level === 'all' ? '全院' : row.dimension_name;
          const key = `${periodKey(row, timeLevel)}|${orgName}`;
          const previous = groups.get(key);
          if (!previous || row.stat_date > previous.stat_date) {
            groups.set(key, row);
          }
        });

        groups.forEach(row => {
          const orgName = level === 'all' ? '全院' : row.dimension_name;
          result.push({
            key: `${hospitalId}|${level}|${periodKey(row, timeLevel)}|${orgName}`,
            hospital_id: String(hospitalId),
            hospital_name: hospitalName,
            org_level: level,
            org_name: orgName,
            stat_year: Number(row.stat_year),
            stat_quarter: Number(row.stat_quarter),
            stat_month: Number(row.stat_month),
            stat_day: Number(row.stat_day),
            value: Number(row.value),
            stat_date: row.stat_date,
          });
        });
      });
    });

    return result.sort((a, b) => {
      const hospitalCompare =
        selectedHospitals.indexOf(a.hospital_id) -
        selectedHospitals.indexOf(b.hospital_id);
      if (hospitalCompare !== 0) return hospitalCompare;

      const timeCompare =
        a.stat_year - b.stat_year ||
        a.stat_quarter - b.stat_quarter ||
        a.stat_month - b.stat_month ||
        a.stat_day - b.stat_day;
      if (timeCompare !== 0) return timeCompare;
      const levelCompare =
        levels.indexOf(a.org_level) - levels.indexOf(b.org_level);
      if (levelCompare !== 0) return levelCompare;
      return a.org_name.localeCompare(b.org_name, 'zh-CN');
    });
  }, [data, indicatorId, timeLevel, selectedOrgs, selectedHospitals]);

  // 数据或筛选变化后回到第一页
  useEffect(() => {
    setPageNo(1);
  }, [rows]);

  const chartVisible = chartType !== 'none';
  const chartRows = useMemo(() => {
    if (!chartVisible) return [];
    const sorted =
      chartType === 'pie' ? [...rows].sort((a, b) => b.value - a.value) : rows;
    return sorted.slice(
      0,
      chartType === 'pie' ? MAX_PIE_POINTS : MAX_BAR_LINE_POINTS,
    );
  }, [rows, chartType, chartVisible]);

  const chartLabels = useMemo(() => {
    const multiplePeriods =
      new Set(rows.map(row => periodKey(row as any, timeLevel))).size > 1;
    const multipleHospitals = selectedHospitals.length > 1;
    return chartRows.map(row => {
      const parts: string[] = [];
      if (multipleHospitals) parts.push(row.hospital_name);
      if (multiplePeriods) {
        selectedDims.forEach(dim => {
          if (!TIME_ORDER.includes(dim)) return;
          const value = (row as any)[`stat_${dim}`];
          parts.push(dim === 'quarter' ? `Q${value}` : String(value));
        });
      }
      parts.push(row.org_name);
      return parts.filter(Boolean).join(' / ');
    });
  }, [chartRows, rows, selectedDims, selectedHospitals, timeLevel]);

  const chartOption = useMemo<any>(() => {
    if (!chartVisible || !chartRows.length) return null;
    const values = chartRows.map(row => Number(row.value) || 0);

    if (chartType === 'pie') {
      return {
        tooltip: { trigger: 'item', formatter: '{b}<br/>{c} ({d}%)' },
        legend: {
          type: 'scroll',
          bottom: 0,
          textStyle: { fontSize: 10 },
        },
        series: [
          {
            name: '指标值',
            type: 'pie',
            radius: ['32%', '62%'],
            center: ['50%', '45%'],
            data: chartLabels.map((name, index) => ({
              name,
              value: values[index],
            })),
            label: { show: false },
            labelLine: { show: false },
          },
        ],
      };
    }

    return {
      tooltip: { trigger: 'axis' },
      grid: { left: 50, right: 16, top: 24, bottom: 78 },
      xAxis: {
        type: 'category',
        data: chartLabels,
        axisLabel: {
          rotate: 35,
          interval: 0,
          overflow: 'truncate',
          width: 105,
          fontSize: 10,
        },
      },
      yAxis: {
        type: 'value',
        axisLabel: { fontSize: 10 },
        splitLine: { lineStyle: { color: '#f0f0f0' } },
      },
      series: [
        {
          name: '指标值',
          type: chartType === 'line' ? 'line' : 'bar',
          data: values,
          barMaxWidth: 26,
          symbolSize: 5,
          smooth: false,
          itemStyle: { color: '#1677ff' },
          ...(chartType === 'line' ? { areaStyle: { opacity: 0.08 } } : {}),
        },
      ],
    };
  }, [chartType, chartRows, chartLabels, chartVisible]);

  const chartRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!chartVisible || !chartOption || !chartRef.current) {
      return undefined;
    }
    const chart = echarts.init(chartRef.current);
    chart.setOption(chartOption, true);
    const handleResize = () => chart.resize();
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      chart.dispose();
    };
  }, [chartVisible, chartOption]);

  const toggleDim = (dim: string, checked: boolean) => {
    setSelectedDims(previous => {
      if (checked) {
        return previous.includes(dim) ? previous : [...previous, dim];
      }
      return previous.filter(item => item !== dim);
    });
  };

  const columns: any[] = [];
  columns.push({
    title: '医院',
    dataIndex: 'hospital_name',
    width: 200,
    sorter: (a: any, b: any) =>
      a.hospital_name.localeCompare(b.hospital_name, 'zh-CN'),
  });
  selectedDims.forEach(dim => {
    if (ORG_ORDER.includes(dim)) {
      columns.push({
        title: ORG_LABEL[dim],
        dataIndex: 'org_name',
        width: dim === 'all' ? 90 : 170,
        render: (_: string, row: any) =>
          row.org_level === dim ? row.org_name : '',
        sorter: (a: any, b: any) =>
          a.org_name.localeCompare(b.org_name, 'zh-CN'),
      });
      return;
    }
    if (!TIME_ORDER.includes(dim)) return;
    const dataIndex = `stat_${dim}` as 'stat_year';
    columns.push({
      title: TIME_LABEL[dim],
      dataIndex,
      width: dim === 'year' || dim === 'quarter' ? 84 : 72,
      sorter: (a: any, b: any) => Number(a[dataIndex]) - Number(b[dataIndex]),
      render:
        dim === 'quarter'
          ? (value: number) => (Number(value) ? `Q${value}` : '-')
          : undefined,
    });
  });

  columns.push({
    title: '合计',
    dataIndex: 'value',
    width: 130,
    align: 'right',
    sorter: (a: any, b: any) => Number(a.value) - Number(b.value),
    render: (value: number) => numberFormatter.format(Number(value) || 0),
  });

  const exportCsv = () => {
    const headers: string[] = ['医院'];
    const getters: ((row: any) => string)[] = [row => row.hospital_name];

    selectedDims.forEach(dim => {
      if (ORG_ORDER.includes(dim)) {
        headers.push(ORG_LABEL[dim]);
        getters.push(row => (row.org_level === dim ? row.org_name : ''));
        return;
      }
      if (!TIME_ORDER.includes(dim)) return;
      headers.push(TIME_LABEL[dim]);
      getters.push(row => {
        const value = row[`stat_${dim}`];
        return dim === 'quarter' ? `Q${value}` : String(value);
      });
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
    link.download = `${indicatorName || '指标'}_${timeLevel}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const tableHeight = Math.max(
    100,
    (height || 400) - 142 - 36 - (chartVisible ? CHART_PANEL_HEIGHT + 30 : 0),
  );
  const emptyText =
    data.length === 0
      ? '当前时间范围无数据'
      : rows.length === 0
        ? '当前指标/维度无数据'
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
          {!singleIndicatorId && (
            <Select
              value={indicatorId}
              style={{ width: 260 }}
              options={Array.from(
                new Map(
                  data.map(row => [
                    Number(row.indicator_id),
                    `${row.indicator_id} ${row.indicator_name}`,
                  ]),
                ).entries(),
              )
                .sort((a, b) => a[0] - b[0])
                .map(([value, label]) => ({ value, label }))}
              onChange={value => setSelectedIndicatorId(Number(value))}
            />
          )}
          <span style={{ color: '#8c8c8c' }}>时间维度</span>
          {TIME_ORDER.map(dim => renderDim(dim, TIME_LABEL[dim]))}
          <span style={{ color: '#8c8c8c' }}>医院</span>
          <Select
            mode="multiple"
            value={selectedHospitals}
            style={{ minWidth: 320, maxWidth: 520 }}
            options={hospitalOptions}
            maxTagCount={3}
            maxTagPlaceholder={(omitted: unknown[]) => `+${omitted.length} 家`}
            placeholder="选择医院"
            onChange={values => setSelectedHospitals(values.map(String))}
          />
          <Button
            size="small"
            type="link"
            disabled={hospitalOptions.length === 0}
            onClick={() =>
              setSelectedHospitals(hospitalOptions.map(option => option.value))
            }
          >
            全选
          </Button>
          <Button
            size="small"
            type="link"
            disabled={selectedHospitals.length === 0}
            onClick={() => setSelectedHospitals([])}
          >
            全取消
          </Button>
          <span style={{ color: '#8c8c8c' }}>组织维度</span>
          {ORG_ORDER.map(dim => renderDim(dim, ORG_LABEL[dim]))}
          <span style={{ color: '#8c8c8c' }}>图表类型</span>
          <Select
            value={chartType}
            size="small"
            style={{ width: 110 }}
            options={CHART_OPTIONS}
            onChange={value => setChartType(String(value))}
          />
          <Button size="small" onClick={exportCsv} disabled={rows.length === 0}>
            导出 CSV
          </Button>
        </Space>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          {!singleIndicatorId && data.length > 0 && (
            <Typography.Text type="warning" style={{ fontSize: 12 }}>
              请用仪表盘“指标”筛选器只选一个指标，避免数据量过大。
            </Typography.Text>
          )}
          {data.length >= 99000 && (
            <Typography.Text type="warning" style={{ fontSize: 12 }}>
              数据量接近上限，请用指标筛选器缩小范围。
            </Typography.Text>
          )}
        </div>
      </div>
      <div
        style={{
          flex: '1 1 auto',
          minHeight: 0,
          padding: '0 8px',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div style={{ flex: '1 1 auto', minHeight: 0, overflow: 'hidden' }}>
          <Table
            size="small"
            bordered
            columns={columns}
            dataSource={rows}
            rowKey={row => row.key}
            pagination={false}
            scroll={{ x: 'max-content', y: tableHeight }}
            locale={{ emptyText }}
          />
        </div>
        {/* 分页器固定在表格区底部、图表面板上方，不随表格行数多少上下跳动 */}
        <div
          style={{
            flex: '0 0 auto',
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
            padding: '2px 0 6px',
            borderTop: '1px solid #f0f0f0',
          }}
        >
          <Pagination
            size="small"
            current={pageNo}
            pageSize={pageSize}
            total={rows.length}
            showSizeChanger
            pageSizeOptions={['10', '20', '50', '100']}
            onChange={(nextPage, nextSize) => {
              setPageNo(nextSize !== pageSize ? 1 : nextPage);
              setPageSize(nextSize);
            }}
            onShowSizeChange={() => setPageNo(1)}
          />
        </div>
      </div>
      {chartVisible && (
        <div
          style={{
            flex: `0 0 ${CHART_PANEL_HEIGHT}px`,
            borderTop: '1px solid #f0f0f0',
            padding: '4px 8px 4px',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flex: '0 0 auto',
            }}
          >
            <Typography.Text strong style={{ fontSize: 12 }}>
              {CHART_LABEL[chartType]}
            </Typography.Text>
            {chartRows.length < rows.length && (
              <Typography.Text type="secondary" style={{ fontSize: 11 }}>
                仅显示前 {chartRows.length} 行
              </Typography.Text>
            )}
          </div>
          <div ref={chartRef} style={{ flex: '1 1 auto', minHeight: 0 }} />
        </div>
      )}
    </div>
  );
};

export default IndicatorFormatTable;
