// src/components/DashboardPanel.jsx
import React from 'react';
import { useEngine } from '../contexts/EngineContext';
import ReactECharts from 'echarts-for-react';
import { BarChart2, Shield, Sliders } from 'lucide-react';

export default function DashboardPanel() {
  const { history, savedItems, dailyUsage } = useEngine();

  // 1. Gather Analytics Data
  // Average confidence score
  const cachedHistory = history.map(item => {
    try {
      const data = localStorage.getItem(`te_res_${item.id}`);
      return data ? JSON.parse(data) : null;
    } catch (_) {
      return null;
    }
  }).filter(Boolean);

  const avgConfidence = cachedHistory.length > 0
    ? Math.round(cachedHistory.reduce((sum, h) => sum + (h.confidenceScore || 0), 0) / cachedHistory.length)
    : 0;

  // Domain types count for pie chart
  const sourceTypes = {};
  cachedHistory.forEach(item => {
    (item.sources || []).forEach(source => {
      sourceTypes[source.type] = (sourceTypes[source.type] || 0) + 1;
    });
  });

  const pieChartData = Object.entries(sourceTypes).map(([name, value]) => ({ name, value }));
  const defaultPieData = pieChartData.length > 0 ? pieChartData : [
    { name: 'Government', value: 3 },
    { name: 'Academic', value: 2 },
    { name: 'Official Docs', value: 4 },
    { name: 'Reference (Wikipedia)', value: 5 },
    { name: 'General Web', value: 6 }
  ];

  // Daily searches histogram data
  const dayBuckets = {};
  history.forEach(item => {
    const dayStr = new Date(item.timestamp).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
    dayBuckets[dayStr] = (dayBuckets[dayStr] || 0) + 1;
  });

  const histogramX = Object.keys(dayBuckets).reverse().slice(-7);
  const histogramY = Object.values(dayBuckets).reverse().slice(-7);

  const defaultX = histogramX.length > 0 ? histogramX : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const defaultY = histogramY.length > 0 ? histogramY : [0, 0, 0, 0, 0, 0, dailyUsage.count];

  // ECharts Configurations
  const usageChartOption = {
    title: { text: 'Queries (Last 7 Days)', textStyle: { color: 'var(--text-primary)', fontSize: 13, fontFamily: 'DM Sans' } },
    tooltip: { trigger: 'axis', backgroundColor: 'rgba(9, 9, 11, 0.9)', borderColor: 'var(--card-border)', textStyle: { color: '#ffffff' } },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: { type: 'category', data: defaultX, axisLabel: { color: 'var(--text-secondary)' } },
    yAxis: { type: 'value', axisLabel: { color: 'var(--text-secondary)' } },
    series: [{
      data: defaultY,
      type: 'bar',
      color: '#6366f1',
      barWidth: '40%',
      itemStyle: { borderRadius: [4, 4, 0, 0] }
    }]
  };

  const sourcesPieOption = {
    title: { text: 'Source Verification Categories', textStyle: { color: 'var(--text-primary)', fontSize: 13, fontFamily: 'DM Sans' } },
    tooltip: { trigger: 'item', backgroundColor: 'rgba(9, 9, 11, 0.9)', borderColor: 'var(--card-border)', textStyle: { color: '#ffffff' } },
    legend: { bottom: '0', textStyle: { color: 'var(--text-secondary)' } },
    series: [{
      name: 'Source Types',
      type: 'pie',
      radius: ['40%', '70%'],
      avoidLabelOverlap: false,
      itemStyle: { borderRadius: 8, borderColor: 'var(--card-bg)', borderWidth: 2 },
      label: { show: false },
      data: defaultPieData,
      color: ['#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b']
    }]
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* KPI Stats Row */}
      <div className="stat-card-row">
        <div className="stat-card card">
          <div>
            <span className="stat-label">Queries Made Today</span>
            <div className="stat-value">{dailyUsage.count}</div>
          </div>
          <BarChart2 size={24} style={{ color: 'var(--accent)' }} />
        </div>
        <div className="stat-card card">
          <div>
            <span className="stat-label">Total Saved Reports</span>
            <div className="stat-value">{savedItems.length}</div>
          </div>
          <Sliders size={24} style={{ color: 'var(--success)' }} />
        </div>
        <div className="stat-card card">
          <div>
            <span className="stat-label">Avg Verification Confidence</span>
            <div className="stat-value">{avgConfidence}%</div>
          </div>
          <Shield size={24} style={{ color: avgConfidence > 75 ? 'var(--success)' : 'var(--warning)' }} />
        </div>
      </div>

      {/* Analytics Charts Grid */}
      <div className="dashboard-grid">
        <div className="card" style={{ height: '320px', padding: '1.25rem' }}>
          <ReactECharts option={usageChartOption} style={{ height: '100%' }} />
        </div>
        <div className="card" style={{ height: '320px', padding: '1.25rem' }}>
          <ReactECharts option={sourcesPieOption} style={{ height: '100%' }} />
        </div>
      </div>
    </div>
  );
}
